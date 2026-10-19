import { importPKCS8, SignJWT } from 'jose';

async function getAccessToken(env: any) {
  const privateKeyPem = env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  const clientEmail = env.FIREBASE_SERVICE_ACCOUNT_EMAIL;
  const projectId = env.FIREBASE_PROJECT_ID;

  if (!privateKeyPem || !clientEmail || !projectId) {
    throw new Error('Missing Firebase Service Account environment variables');
  }

  const privateKey = await importPKCS8(privateKeyPem, 'RS256');
  
  const jwt = await new SignJWT({
    scope: 'https://www.googleapis.com/auth/datastore',
  })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
    .setIssuer(clientEmail)
    .setSubject(clientEmail)
    .setAudience('https://oauth2.googleapis.com/token')
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(privateKey);

  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  });

  const tokenData: any = await tokenResponse.json();
  if (!tokenResponse.ok) {
    throw new Error(`Failed to get OAuth token: ${JSON.stringify(tokenData)}`);
  }

  return tokenData.access_token;
}

function parseFirestoreValue(val: any): any {
  if (!val || typeof val !== 'object') return val;
  if (val.stringValue !== undefined) return val.stringValue;
  if (val.timestampValue !== undefined) return val.timestampValue;
  if (val.integerValue !== undefined) {
    const num = Number(val.integerValue);
    return isNaN(num) ? val.integerValue : num;
  }
  if (val.doubleValue !== undefined) return Number(val.doubleValue);
  if (val.booleanValue !== undefined) return Boolean(val.booleanValue);
  if (val.nullValue !== undefined) return null;
  if (val.arrayValue !== undefined) {
    return (val.arrayValue.values || []).map(parseFirestoreValue);
  }
  if (val.mapValue !== undefined) {
    const obj: any = {};
    for (const [k, v] of Object.entries(val.mapValue.fields || {})) {
      obj[k] = parseFirestoreValue(v);
    }
    return obj;
  }
  return null;
}

function extractCreatedAt(parsed: any, doc: any): string {
  const candidate = parsed.createdAt ?? parsed.timestamp ?? parsed.date ?? parsed.created_at ?? doc?.createTime;
  if (!candidate) return '';

  if (typeof candidate === 'number') {
    const ms = candidate < 1e11 ? candidate * 1000 : candidate;
    const d = new Date(ms);
    return isNaN(d.getTime()) ? '' : d.toISOString();
  }

  if (typeof candidate === 'string') {
    const d = new Date(candidate);
    return isNaN(d.getTime()) ? '' : d.toISOString();
  }

  if (typeof candidate === 'object') {
    const sec = candidate.seconds ?? candidate._seconds;
    if (typeof sec === 'number') {
      const d = new Date(sec * 1000);
      return isNaN(d.getTime()) ? '' : d.toISOString();
    }
  }

  return '';
}

function normalizeSpaceSize(parsed: any): string {
  const raw = parsed.spaceSize ?? parsed.pyeong ?? parsed.pyeongNumber ?? parsed.area ?? parsed.size;
  if (raw === undefined || raw === null || raw === '') return '평수 미입력';
  const str = String(raw).trim();
  const unit = parsed.areaUnit ? String(parsed.areaUnit).trim() : '';

  if (str.includes('평') || str.includes('㎡') || str.includes('m2')) {
    return str;
  }
  if (unit) {
    return `${str}${unit}`;
  }
  return `${str}평`;
}

function normalizeBalcony(parsed: any): string {
  if (parsed.balconyCount !== undefined && parsed.balconyCount !== null && parsed.balconyCount !== '') {
    const match = String(parsed.balconyCount).match(/\d+/);
    if (match) return `베란다 ${match[0]}개`;
  }
  const text = `${parsed.roomInfo || ''} ${parsed.dwellingInfo || ''}`;
  if (text.includes('베란다')) {
    const segment = text.split(/[\/,·]/).find((s: string) => s.includes('베란다')) || text;
    const match = segment.match(/\d+/);
    if (match) return `베란다 ${match[0]}개`;
  }
  if (parsed.roomInfo) return String(parsed.roomInfo);
  return '정보 없음';
}

function normalizeAdditionalCare(parsed: any): string {
  const items: string[] = [];
  if (Array.isArray(parsed.additionalServices)) {
    items.push(...parsed.additionalServices);
  } else if (typeof parsed.additionalServices === 'string') {
    items.push(...parsed.additionalServices.split(','));
  }
  if (typeof parsed.additionalCare === 'string') {
    items.push(...parsed.additionalCare.split(','));
  }

  const cleanList: string[] = [];
  for (const it of items) {
    if (!it) continue;
    const s = String(it).trim();
    if (['false', '미선택', '선택 안 함', '없음', '신청 안 함'].includes(s)) continue;
    if (s.includes('줄눈') && !cleanList.includes('줄눈시공')) cleanList.push('줄눈시공');
    if ((s.includes('탄성코트') || s.includes('탄성')) && !cleanList.includes('탄성코트')) cleanList.push('탄성코트');
  }
  return cleanList.join(', ');
}

function formatKoreanDate(isoString: string): string {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleString('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export async function fetchFirestoreInquiries(env: any) {
  const accessToken = await getAccessToken(env);
  const projectId = env.FIREBASE_PROJECT_ID;

  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/inquiries`;
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const data: any = await response.json();
  if (!response.ok) {
    throw new Error(`Firestore GET error: ${JSON.stringify(data)}`);
  }

  const documents = data.documents || [];
  return documents.map((doc: any) => {
    const id = doc.name.split('/').pop();
    const fields = doc.fields || {};
    const parsed: any = {};
    for (const [key, valObj] of Object.entries(fields) as [string, any]) {
      parsed[key] = parseFirestoreValue(valObj);
    }

    const createdAt = extractCreatedAt(parsed, doc);
    const dateStr = parsed.dateStr || (createdAt ? formatKoreanDate(createdAt) : '2026. 10. 15. 오전 10:00');

    return {
      ...parsed,
      id,
      code: parsed.code || id.slice(0, 15),
      createdAt,
      dateStr,
      tag: parsed.tag || '신규 문의',
      status: parsed.status || '대기 중',
      serviceType: parsed.serviceType || '입주청소',
      customerName: parsed.customerName || parsed.name || '고객',
      phone: parsed.phone || parsed.phoneNumber || '010-0000-0000',
      address: parsed.address || parsed.region || '주소 미입력',
      detailedAddress: parsed.detailedAddress || parsed.addressDetail || '',
      housingStructure: parsed.housingStructure || parsed.housingType || parsed.dwellingType || parsed.dwellingInfo || parsed.buildingType || '아파트',
      assignedManager: parsed.assignedManager || '상담사',
      desiredDate: parsed.desiredDate || '미정',
      spaceSize: normalizeSpaceSize(parsed),
      roomInfo: normalizeBalcony(parsed),
      balconyCount: parsed.balconyCount,
      additionalCare: normalizeAdditionalCare(parsed),
      additionalServices: parsed.additionalServices || [],
      memo: parsed.memo || '',
      customerMemo: parsed.customerMemo || parsed.customerNotes || parsed.specialRequests || parsed.message || parsed.content || '',
      agreePrivacy: parsed.agreePrivacy ?? parsed.privacyConsent ?? true,
      category: parsed.category || 'residential',
    };
  });
}

export async function updateFirestoreInquiry(env: any, id: string, updateData: { status?: string; assignedManager?: string; memo?: string }) {
  const accessToken = await getAccessToken(env);
  const projectId = env.FIREBASE_PROJECT_ID;

  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/inquiries/${id}?updateMask.fieldPaths=status&updateMask.fieldPaths=assignedManager&updateMask.fieldPaths=memo`;
  
  const fields: any = {};
  if (updateData.status !== undefined) fields.status = { stringValue: updateData.status };
  if (updateData.assignedManager !== undefined) fields.assignedManager = { stringValue: updateData.assignedManager };
  if (updateData.memo !== undefined) fields.memo = { stringValue: updateData.memo };

  const response = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fields }),
  });

  const data: any = await response.json();
  if (!response.ok) {
    throw new Error(`Firestore PATCH error: ${JSON.stringify(data)}`);
  }

  return true;
}

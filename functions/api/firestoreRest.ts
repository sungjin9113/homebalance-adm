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

const KNOWN_DISTRICTS: { [key: string]: string } = {
  '강남': '강남구', '강동': '강동구', '강북': '강북구', '강서': '강서구',
  '관악': '관악구', '광진': '광진구', '구로': '구로구', '금천': '금천구',
  '노원': '노원구', '도봉': '도봉구', '동대문': '동대문구', '동작': '동작구',
  '마포': '마포구', '서대문': '서대문구', '서초': '서초구', '성동': '성동구',
  '성북': '성북구', '송파': '송파구', '양천': '양천구', '영등포': '영등포구',
  '용산': '용산구', '은평': '은평구', '종로': '종로구', '중랑': '중랑구',
  '해운대': '해운대구', '수영': '수영구', '동래': '동래구', '부산진': '부산진구',
  '연제': '연제구', '금정': '금정구', '사상': '사상구', '사하': '사하구', '영도': '영도구',
  '수성': '수성구', '달서': '달서구', '달성': '달성군', '군위': '군위군',
  '연수': '연수구', '남동': '남동구', '부평': '부평구', '계양': '계양구',
  '미추홀': '미추홀구', '강화': '강화군', '옹진': '옹진군',
  '광산': '광산구', '유성': '유성구', '대덕': '대덕구', '울주': '울주군',
  '분당': '분당구', '수정': '수정구', '중원': '중원구',
  '일산동': '일산동구', '일산서': '일산서구', '덕양': '덕양구',
  '수지': '수지구', '기흥': '기흥구', '처인': '처인구',
  '팔달': '팔달구', '영통': '영통구', '장안': '장안구', '권선': '권선구',
  '동안': '동안구', '만안': '만안구', '상록': '상록구', '단원': '단원구',
  '원미': '원미구', '소사': '소사구', '오정': '오정구',
  '상당': '상당구', '서원': '서원구', '흥덕': '흥덕구', '청원': '청원구',
  '동남': '동남구', '서북': '서북구', '완산': '완산구', '덕진': '덕진구',
  '의창': '의창구', '성산': '성산구', '마산합포': '마산합포구',
  '마산회원': '마산회원구', '진해': '진해구',
};

function normalizeAddress(parsed: any): string {
  const raw = parsed.address || parsed.region || '';
  if (!raw) return '주소 미입력';
  const str = String(raw).trim();
  const parts = str.split(/\s+/);
  const updatedParts = parts.map((part) => KNOWN_DISTRICTS[part] || part);
  return updatedParts.join(' ');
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

function parseInquiryDoc(doc: any) {
  const id = doc.name.split('/').pop();
  const fields = doc.fields || {};
  const parsed: any = {};
  for (const [key, valObj] of Object.entries(fields) as [string, any]) {
    parsed[key] = parseFirestoreValue(valObj);
  }

  const rawSido = parsed.sido || '';
  const rawSigungu = parsed.sigungu || '';
  const constructedAddress = (rawSido || rawSigungu) ? `${rawSido} ${rawSigungu}`.trim() : '';

  const rawServiceType = parsed.serviceType || parsed.cleaningType || '';
  const serviceType = rawServiceType === 'regular' ? '정기청소' : rawServiceType === 'one_time' ? '일회성 대청소' : (rawServiceType || '입주청소');

  const rawSpaceType = parsed.spaceType || '';
  const spaceType = rawSpaceType === 'office' ? '사무실' : rawSpaceType === 'store' ? '상가' : rawSpaceType === 'hospital' ? '병원' : rawSpaceType === 'academy' ? '학원' : rawSpaceType === 'etc' ? '기타' : (rawSpaceType || '사무실/상가');

  const rawStatus = parsed.status || '';
  const status = rawStatus === 'new' ? '대기 중' : rawStatus === 'consulting' ? '상담 중' : rawStatus === 'completed' ? '상담 완료' : (rawStatus || '대기 중');

  const createdAt = extractCreatedAt(parsed, doc);
  const dateStr = parsed.dateStr || (createdAt ? formatKoreanDate(createdAt) : '2026. 10. 15. 오전 10:00');

  const rawCategory = parsed.category || (parsed.source === 'commercial' ? 'commercial' : parsed.source === 'residential' ? 'residential' : null);
  const category = rawCategory || (parsed.source === 'commercial' || serviceType.includes('상가') || serviceType.includes('사무실') || serviceType.includes('정기청소') ? 'commercial' : 'residential');
  const contactedAt = parsed.contactedAt || parsed.contacted_at || null;

  return {
    ...parsed,
    id,
    code: parsed.code || id.slice(0, 15),
    createdAt,
    contactedAt,
    dateStr,
    tag: parsed.tag || '신규 문의',
    status,
    serviceType,
    spaceType,
    customerName: parsed.customerName || parsed.name || '고객사',
    phone: parsed.phone || parsed.phoneNumber || '010-0000-0000',
    address: constructedAddress || normalizeAddress(parsed),
    detailedAddress: parsed.detailedAddress || parsed.addressDetail || '',
    housingStructure: spaceType,
    assignedManager: parsed.assignedManager || parsed.assignedTo || '상담사',
    desiredDate: parsed.desiredDate || '미정',
    spaceSize: normalizeSpaceSize(parsed),
    roomInfo: normalizeBalcony(parsed),
    balconyCount: parsed.balconyCount,
    additionalCare: normalizeAdditionalCare(parsed),
    additionalServices: parsed.additionalServices || [],
    memo: parsed.memo || '',
    customerMemo: parsed.customerMemo || parsed.customerNotes || parsed.specialRequests || parsed.additionalRequests || parsed.message || parsed.content || '',
    agreePrivacy: parsed.agreePrivacy ?? parsed.privacyAgreed ?? parsed.privacyConsent ?? true,
    category,
  };
}

let cachedInquiries: any[] | null = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 30 * 1000; // 30 seconds server-side cache to protect Firestore read limits

export function invalidateInquiriesCache() {
  cachedInquiries = null;
  cacheTimestamp = 0;
}

export async function fetchFirestoreInquiries(env: any) {
  const now = Date.now();
  if (cachedInquiries && (now - cacheTimestamp < CACHE_TTL_MS)) {
    return cachedInquiries;
  }

  const accessToken = await getAccessToken(env);
  const projectId = env.FIREBASE_PROJECT_ID;

  let allDocuments: any[] = [];
  let pageToken: string | null = null;
  let pageCount = 0;
  const maxPages = 50; // Up to 5000 inquiries to ensure all past inquiries are fully retrieved without truncation

  do {
    let url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/inquiries?pageSize=100`;
    if (pageToken) {
      url += `&pageToken=${encodeURIComponent(pageToken)}`;
    }

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    const data: any = await response.json();
    if (!response.ok) {
      throw new Error(`Firestore GET error: ${JSON.stringify(data)}`);
    }

    const documents = data.documents || [];
    allDocuments.push(...documents);
    pageToken = data.nextPageToken || null;
    pageCount++;
  } while (pageToken && pageCount < maxPages);

  // Deduplicate by document name / ID
  const uniqueDocsMap = new Map();
  allDocuments.forEach(doc => {
    if (doc && doc.name) {
      uniqueDocsMap.set(doc.name, doc);
    }
  });

  cachedInquiries = Array.from(uniqueDocsMap.values()).map(parseInquiryDoc);
  cacheTimestamp = Date.now();
  return cachedInquiries;
}

export async function fetchFirestoreInquiryById(env: any, id: string) {
  const accessToken = await getAccessToken(env);
  const projectId = env.FIREBASE_PROJECT_ID;

  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/inquiries/${id}`;
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const doc: any = await response.json();
  if (!response.ok) {
    throw new Error(`Firestore GET doc error: ${JSON.stringify(doc)}`);
  }

  return parseInquiryDoc(doc);
}

export async function updateFirestoreInquiry(env: any, id: string, updateData: { status?: string; assignedManager?: string; memo?: string }) {
  const accessToken = await getAccessToken(env);
  const projectId = env.FIREBASE_PROJECT_ID;

  let existingContactedAt = null;
  try {
    const currentDoc = await fetchFirestoreInquiryById(env, id);
    existingContactedAt = currentDoc.contactedAt;
  } catch (e) {
    // ignore
  }

  const isConsulting = updateData.status === '상담 중' || updateData.status === '상담중' || updateData.status === 'consulting';
  let newContactedAt = existingContactedAt;

  if (isConsulting && !existingContactedAt) {
    newContactedAt = new Date().toISOString();
  }

  const fieldPaths = ['status', 'assignedManager', 'memo'];
  const fields: any = {};
  if (updateData.status !== undefined) fields.status = { stringValue: updateData.status };
  if (updateData.assignedManager !== undefined) fields.assignedManager = { stringValue: updateData.assignedManager };
  if (updateData.memo !== undefined) fields.memo = { stringValue: updateData.memo };

  if (newContactedAt && !existingContactedAt) {
    fields.contactedAt = { timestampValue: newContactedAt };
    fieldPaths.push('contactedAt');
  }

  const updateMaskParams = fieldPaths.map(p => `updateMask.fieldPaths=${p}`).join('&');
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/inquiries/${id}?${updateMaskParams}`;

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

  invalidateInquiriesCache();
  return true;
}

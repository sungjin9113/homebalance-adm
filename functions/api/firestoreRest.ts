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

  const parseFirestoreValue = (val: any): any => {
    if (val.stringValue !== undefined) return val.stringValue;
    if (val.integerValue !== undefined) return val.integerValue;
    if (val.doubleValue !== undefined) return val.doubleValue;
    if (val.booleanValue !== undefined) return val.booleanValue;
    if (val.arrayValue !== undefined) return (val.arrayValue.values || []).map(parseFirestoreValue);
    if (val.mapValue !== undefined) {
      const obj: any = {};
      Object.entries(val.mapValue.fields || {}).forEach(([k, v]) => { obj[k] = parseFirestoreValue(v); });
      return obj;
    }
    return null;
  };

  const documents = data.documents || [];
  return documents.map((doc: any) => {
    const id = doc.name.split('/').pop();
    const fields = doc.fields || {};
    const parsed: any = {};
    for (const [key, valObj] of Object.entries(fields) as [string, any]) {
      parsed[key] = parseFirestoreValue(valObj);
    }

    const createdAt = parsed.createdAt || parsed.timestamp || parsed.date || new Date().toISOString();

    return {
      ...parsed,
      id,
      code: parsed.code || id.slice(0, 15),
      createdAt,
      dateStr: parsed.dateStr || new Date(createdAt).toLocaleString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }),
      tag: parsed.tag || '신규 문의',
      status: parsed.status || '대기 중',
      serviceType: parsed.serviceType || '입주청소',
      customerName: parsed.customerName || parsed.name || '고객',
      phone: parsed.phone || parsed.phoneNumber || '010-0000-0000',
      address: parsed.address || parsed.region || '주소 미입력',
      assignedManager: parsed.assignedManager || '상담사',
      desiredDate: parsed.desiredDate || '미정',
      spaceSize: parsed.spaceSize || parsed.pyeong || parsed.area || parsed.size || '평수 미입력',
      roomInfo: parsed.balconyCount ? `베란다 ${parsed.balconyCount}개` : (parsed.roomInfo || '정보 없음'),
      additionalCare: Array.isArray(parsed.additionalServices) ? parsed.additionalServices.join(', ') : (parsed.additionalCare || '없음'),
      memo: parsed.memo || '',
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

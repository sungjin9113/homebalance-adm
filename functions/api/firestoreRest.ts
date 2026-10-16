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

  const documents = data.documents || [];
  return documents.map((doc: any) => {
    const id = doc.name.split('/').pop();
    const fields = doc.fields || {};
    const parsed: any = { id };
    for (const [key, valObj] of Object.entries(fields) as [string, any]) {
      const typeKey = Object.keys(valObj)[0]; // stringValue, integerValue, timestampValue, etc.
      parsed[key] = valObj[typeKey];
    }
    return parsed;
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

import { Plugin } from 'vite';
// @ts-ignore
import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify, importPKCS8 } from 'jose';
import dotenv from 'dotenv';
import { initialInquiries } from './data/mockInquiries';

dotenv.config();

export function apiServerPlugin(): Plugin {
  return {
    name: 'api-server-plugin',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const urlPath = req.url?.split('?')[0] || '';
        if (!urlPath.startsWith('/api/')) {
          return next();
        }

        const env = process.env;
        const getSessionSecret = () => new TextEncoder().encode(env.SESSION_SECRET || 'dev_preview_secret_key_123456');

        async function verifySession(token: string) {
          try {
            const { payload } = await jwtVerify(token, getSessionSecret());
            return payload;
          } catch {
            return null;
          }
        }

        async function getAccessToken() {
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

        const getBody = () => new Promise<any>((resolve) => {
          let body = '';
          req.on('data', chunk => { body += chunk; });
          req.on('end', () => {
            try {
              resolve(JSON.parse(body || '{}'));
            } catch {
              resolve({});
            }
          });
          req.on('error', () => {
            resolve({});
          });
        });

        const cookies: any = {};
        const rc = req.headers.cookie;
        rc && rc.split(';').forEach((cookie: string) => {
          const parts = cookie.split('=');
          cookies[parts.shift()?.trim() || ''] = decodeURIComponent(parts.join('='));
        });

        const sendJson = (statusCode: number, data: any, headers: any = {}) => {
          res.statusCode = statusCode;
          res.setHeader('Content-Type', 'application/json');
          for (const [k, v] of Object.entries(headers)) {
            res.setHeader(k, v as string);
          }
          res.end(JSON.stringify(data));
        };

        try {
          // 1. POST /api/login
          if (urlPath === '/api/login' && req.method === 'POST') {
            const adminUser = env.ADMIN_USERNAME || 'homebalance';
            const adminPassHash = env.ADMIN_PASSWORD_HASH;

            const body = await getBody();
            const { username, password } = body;

            const isValid = adminPassHash
              ? (username === adminUser && bcrypt.compareSync(password, adminPassHash))
              : (username === 'homebalance' && password === 'skalfl1563!A');

            if (!isValid) {
              return sendJson(401, { error: '아이디 또는 비밀번호가 올바르지 않습니다.' });
            }

            const token = await new SignJWT({ username })
              .setProtectedHeader({ alg: 'HS256' })
              .setIssuedAt()
              .setExpirationTime('24h')
              .sign(getSessionSecret());

            return sendJson(200, { success: true }, {
              'Set-Cookie': `session=${token}; HttpOnly; Secure; SameSite=None; Path=/; Max-Age=86400`,
            });
          }

          // 2. POST /api/logout
          if (urlPath === '/api/logout' && req.method === 'POST') {
            return sendJson(200, { success: true }, {
              'Set-Cookie': `session=; HttpOnly; Secure; SameSite=None; Path=/; Max-Age=0`,
            });
          }

          // 3. GET /api/verify
          if (urlPath === '/api/verify' && req.method === 'GET') {
            const token = cookies.session;
            if (!token || !(await verifySession(token))) {
              return sendJson(401, { authenticated: false });
            }
            return sendJson(200, { authenticated: true });
          }

          // 4. GET /api/inquiries
          if (urlPath === '/api/inquiries' && req.method === 'GET') {
            const token = cookies.session;
            if (!token || !(await verifySession(token))) {
              return sendJson(401, { error: 'Unauthorized' });
            }

            // If Firebase credentials are not set (AI Studio Preview mode), return mock initialInquiries
            if (!env.FIREBASE_PRIVATE_KEY || !env.FIREBASE_PROJECT_ID) {
              return sendJson(200, initialInquiries, { 'Cache-Control': 'no-store' });
            }

            const accessToken = await getAccessToken();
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
            const inquiries = documents.map((doc: any) => {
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

            return sendJson(200, inquiries, { 'Cache-Control': 'no-store' });
          }

          // 5. PATCH /api/inquiries
          if (urlPath === '/api/inquiries' && req.method === 'PATCH') {
            const token = cookies.session;
            if (!token || !(await verifySession(token))) {
              return sendJson(401, { error: 'Unauthorized' });
            }

            if (!env.FIREBASE_PRIVATE_KEY || !env.FIREBASE_PROJECT_ID) {
              return sendJson(200, { success: true });
            }

            const body = await getBody();
            const { id, status, assignedManager, memo } = body;
            const accessToken = await getAccessToken();
            const projectId = env.FIREBASE_PROJECT_ID;

            const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/inquiries/${id}?updateMask.fieldPaths=status&updateMask.fieldPaths=assignedManager&updateMask.fieldPaths=memo`;
            
            const fields: any = {};
            if (status !== undefined) fields.status = { stringValue: status };
            if (assignedManager !== undefined) fields.assignedManager = { stringValue: assignedManager };
            if (memo !== undefined) fields.memo = { stringValue: memo };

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

            return sendJson(200, { success: true });
          }

          return next();
        } catch (err: any) {
          console.error('API Middleware Error:', err);
          return sendJson(500, { error: err.message || 'Internal Server Error' });
        }
      });
    }
  };
}

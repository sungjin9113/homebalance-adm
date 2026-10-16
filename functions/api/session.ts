import { SignJWT, jwtVerify } from 'jose';

const SESSION_KEY = new TextEncoder().encode(process.env.SESSION_SECRET);

export async function createSession(username: string) {
  return await new SignJWT({ username })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(SESSION_KEY);
}

export async function verifySession(token: string) {
  try {
    const { payload } = await jwtVerify(token, SESSION_KEY);
    return payload;
  } catch {
    return null;
  }
}

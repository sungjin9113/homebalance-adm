import { compareSync } from 'bcryptjs';
import { createSession } from './session';

export const onRequestPost: PagesFunction = async (context) => {
  const { ADMIN_USERNAME, ADMIN_PASSWORD_HASH } = context.env;
  
  if (!ADMIN_USERNAME || !ADMIN_PASSWORD_HASH || !context.env.SESSION_SECRET) {
    return new Response(JSON.stringify({ error: 'Server configuration missing' }), { status: 500 });
  }

  const { username, password } = await context.request.json();

  if (username !== ADMIN_USERNAME || !compareSync(password, ADMIN_PASSWORD_HASH)) {
    return new Response(JSON.stringify({ error: 'Invalid credentials' }), { status: 401 });
  }

  const token = await createSession(username);
  
  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: {
      'Set-Cookie': `session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=86400`,
      'Content-Type': 'application/json',
    },
  });
};

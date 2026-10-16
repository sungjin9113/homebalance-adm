import { verifySession } from './session';

export const onRequestGet: PagesFunction = async (context) => {
  const cookieHeader = context.request.headers.get('Cookie') || '';
  const token = cookieHeader.split('; ').find(row => row.startsWith('session='))?.split('=')[1];

  if (!token) {
    return new Response(JSON.stringify({ authenticated: false }), { status: 401 });
  }

  const payload = await verifySession(token);
  if (!payload) {
    return new Response(JSON.stringify({ authenticated: false }), { status: 401 });
  }

  return new Response(JSON.stringify({ authenticated: true, user: payload.username }), {
    status: 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
};

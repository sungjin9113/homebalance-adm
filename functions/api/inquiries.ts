import { jwtVerify } from 'jose';
import { fetchFirestoreInquiries, fetchFirestoreInquiryById, updateFirestoreInquiry } from './firestoreRest';

export const onRequest: PagesFunction = async (context) => {
  const method = context.request.method;
  const env = context.env || {};

  const secretStr = (env as any).SESSION_SECRET || process.env.SESSION_SECRET;
  if (!secretStr) {
    return new Response(JSON.stringify({ error: 'Server configuration missing: SESSION_SECRET is required' }), { status: 500 });
  }
  const sessionSecret = new TextEncoder().encode(secretStr);

  const cookieHeader = context.request.headers.get('Cookie') || '';
  const token = cookieHeader.split('; ').find(row => row.startsWith('session='))?.split('=')[1];

  if (!token) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  try {
    await jwtVerify(token, sessionSecret);
  } catch {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  if (method === 'GET') {
    try {
      const urlObj = new URL(context.request.url);
      const idParam = urlObj.searchParams.get('id');
      if (idParam) {
        const inquiry = await fetchFirestoreInquiryById(env, idParam);
        return new Response(JSON.stringify(inquiry), {
          status: 200,
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
        });
      }

      const inquiries = await fetchFirestoreInquiries(env);
      return new Response(JSON.stringify(inquiries), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store'
        }
      });
    } catch (err: any) {
      return new Response(
        JSON.stringify({ error: err.message || 'Failed to fetch inquiries' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }
  }

  if (method === 'PATCH') {
    try {
      const body: any = await context.request.json();
      const { id, status, assignedManager, memo } = body;
      if (!id) {
        return new Response(JSON.stringify({ error: 'Missing ID' }), { status: 400 });
      }
      await updateFirestoreInquiry(env, id, { status, assignedManager, memo });
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (err: any) {
      return new Response(
        JSON.stringify({ error: err.message || 'Failed to update inquiry' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }
  }

  return new Response(null, { status: 405 });
};

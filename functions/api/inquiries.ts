import { fetchFirestoreInquiries, updateFirestoreInquiry } from './firestoreRest';
import { verifySession } from './session';

export const onRequest: PagesFunction = async (context) => {
  const cookieHeader = context.request.headers.get('Cookie') || '';
  const token = cookieHeader.split('; ').find(row => row.startsWith('session='))?.split('=')[1];

  if (!token || !(await verifySession(token))) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const method = context.request.method;

  try {
    if (method === 'GET') {
      const inquiries = await fetchFirestoreInquiries(context.env);
      return new Response(JSON.stringify(inquiries), {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
      });
    } 
    
    if (method === 'PATCH') {
      const { id, status, assignedManager, memo } = await context.request.json();
      await updateFirestoreInquiry(context.env, id, { status, assignedManager, memo });
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    }

    return new Response(null, { status: 405 });
  } catch (error: any) {
    console.error('API Error:', error.message);
    return new Response(JSON.stringify({ error: 'Internal Server Error' }), { status: 500 });
  }
};

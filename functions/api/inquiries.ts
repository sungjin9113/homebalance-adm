


export const onRequest: PagesFunction = async (context) => {
  const method = context.request.method;

  // TEMPORARY: Firestore API paused
  // No database reads or writes will be performed here.

  if (method === 'GET') {
    return new Response(JSON.stringify([]), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store'
      }
    });
  }

  if (method === 'PATCH') {
    return new Response(
      JSON.stringify({
        error: 'Database temporarily paused'
      }),
      {
        status: 503,
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );
  }

  return new Response(null, { status: 405 });
};

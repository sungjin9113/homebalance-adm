import { jwtVerify } from 'jose';

function utf8ToBase64Url(str: string): string {
  const utf8Bytes = new TextEncoder().encode(str);
  let binString = '';
  for (let i = 0; i < utf8Bytes.length; i++) {
    binString += String.fromCharCode(utf8Bytes[i]);
  }
  const base64 = btoa(binString);
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export const onRequestGet: PagesFunction = async (context) => {
  const env = context.env || {};
  const sessionSecretStr = (env as any).SESSION_SECRET || process.env.SESSION_SECRET;
  const wsTicketSecret = (env as any).WS_TICKET_SECRET || process.env.WS_TICKET_SECRET;

  if (!sessionSecretStr || !wsTicketSecret) {
    return new Response(JSON.stringify({ error: 'Server configuration missing' }), { status: 500 });
  }

  // Verify session cookie
  const cookieHeader = context.request.headers.get('Cookie') || '';
  const token = cookieHeader.split('; ').find(row => row.startsWith('session='))?.split('=')[1];

  if (!token) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  try {
    const sessionSecret = new TextEncoder().encode(sessionSecretStr);
    await jwtVerify(token, sessionSecret);
  } catch {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  try {
    // Generate HMAC-SHA256 signed ticket
    const exp = Math.floor(Date.now() / 1000) + 60; // 60 seconds validity
    const payloadObj = { scope: 'admin-ws', exp };
    const payloadStr = JSON.stringify(payloadObj);
    const base64UrlPayload = utf8ToBase64Url(payloadStr);

    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      enc.encode(wsTicketSecret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );

    const signatureBytes = await crypto.subtle.sign(
      'HMAC',
      key,
      enc.encode(base64UrlPayload)
    );

    let sigBinString = '';
    const sigBytesView = new Uint8Array(signatureBytes);
    for (let i = 0; i < sigBytesView.length; i++) {
      sigBinString += String.fromCharCode(sigBytesView[i]);
    }
    const base64Sig = btoa(sigBinString);
    const base64UrlSig = base64Sig.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

    const ticket = `${base64UrlPayload}.${base64UrlSig}`;

    return new Response(JSON.stringify({ ticket }), {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message || 'Failed to issue ticket' }), { status: 500 });
  }
};

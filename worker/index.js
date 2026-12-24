// Cloudflare Worker: Serves React SPA assets, verifies admin uploads to R2, and serves /cdn/*

const ALLOWED_TYPES = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
  ['image/gif', 'gif'],
  ['image/avif', 'avif'],
  ['application/pdf', 'pdf'],
]);

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

async function verifyAdmin(request, env) {
  const authHeader = request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return { error: 'Missing Authorization Bearer token.', status: 401 };
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return { error: 'Empty Bearer token.', status: 401 };
  }

  const supabaseUrl = (env.SUPABASE_URL || '').replace(/\/+$/, '');
  const apiKey = env.SUPABASE_ANON_KEY || '';
  if (!supabaseUrl || !apiKey) {
    return { error: 'Worker Supabase environment is not configured.', status: 500 };
  }

  // Validate token with Supabase Auth
  const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: {
      apikey: apiKey,
      Authorization: `Bearer ${token}`,
    },
  });
  if (!userRes.ok) {
    return { error: 'Invalid or expired session token.', status: 401 };
  }
  const user = await userRes.json();
  if (!user?.id) {
    return { error: 'Unable to resolve authenticated user.', status: 401 };
  }

  // Check profiles.is_admin with the user's token (respects RLS)
  const profileUrl = `${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(
    user.id
  )}&select=is_admin`;
  const profileRes = await fetch(profileUrl, {
    headers: {
      apikey: apiKey,
      Authorization: `Bearer ${token}`,
    },
  });
  if (!profileRes.ok) {
    return { error: 'Unable to verify admin role.', status: 403 };
  }
  const rows = await profileRes.json();
  if (!Array.isArray(rows) || rows[0]?.is_admin !== true) {
    return { error: 'Admin privileges required.', status: 403 };
  }

  return { user, token, supabaseUrl, apiKey };
}

function buildSafeObjectKey(mimeType) {
  const ext = ALLOWED_TYPES.get(mimeType) || 'bin';
  const now = new Date();
  const folder = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(
    2,
    '0'
  )}`;
  const prefix = mimeType === 'application/pdf' ? 'files' : 'images';
  return `${prefix}/${folder}/${crypto.randomUUID()}.${ext}`;
}

async function handleUpload(request, env) {
  const auth = await verifyAdmin(request, env);
  if (auth.error) {
    return jsonResponse({ error: auth.error }, auth.status);
  }

  if (!env.R2_BUCKET) {
    return jsonResponse({ error: 'R2_BUCKET binding is not configured.' }, 500);
  }

  const formData = await request.formData();
  const file = formData.get('file');
  const altText = String(formData.get('alt_text') || '').trim().slice(0, 300);

  if (!file || typeof file.arrayBuffer !== 'function') {
    return jsonResponse({ error: 'No file provided.' }, 400);
  }

  const mimeType = String(file.type || '').toLowerCase();
  if (!ALLOWED_TYPES.has(mimeType)) {
    return jsonResponse(
      { error: 'Unsupported file type. Allowed: JPEG, PNG, WebP, GIF, AVIF, PDF.' },
      400
    );
  }

  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    return jsonResponse({ error: 'File must be between 1 byte and 15 MB.' }, 400);
  }

  const objectKey = buildSafeObjectKey(mimeType);
  const buffer = await file.arrayBuffer();

  await env.R2_BUCKET.put(objectKey, buffer, {
    httpMetadata: {
      contentType: mimeType,
      cacheControl: 'public, max-age=31536000, immutable',
    },
  });

  const baseCdn = (env.PUBLIC_CDN_BASE || '').replace(/\/+$/, '');
  const publicUrl = baseCdn ? `${baseCdn}/${objectKey}` : `/cdn/${objectKey}`;

  const insertRes = await fetch(`${auth.supabaseUrl}/rest/v1/media`, {
    method: 'POST',
    headers: {
      apikey: auth.apiKey,
      Authorization: `Bearer ${auth.token}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify({
      uploaded_by: auth.user.id,
      object_key: objectKey,
      public_url: publicUrl,
      file_name: String(file.name || objectKey).slice(0, 200),
      mime_type: mimeType,
      size_bytes: file.size,
      alt_text: altText,
    }),
  });

  if (!insertRes.ok) {
    await env.R2_BUCKET.delete(objectKey);
    const errText = await insertRes.text();
    return jsonResponse({ error: `Failed to save media record: ${errText}` }, 500);
  }

  const inserted = await insertRes.json();
  return jsonResponse(inserted[0] || { object_key: objectKey, public_url: publicUrl }, 201);
}

async function handleDeleteMedia(request, env, mediaId) {
  const auth = await verifyAdmin(request, env);
  if (auth.error) {
    return jsonResponse({ error: auth.error }, auth.status);
  }

  if (!env.R2_BUCKET) {
    return jsonResponse({ error: 'R2_BUCKET binding is not configured.' }, 500);
  }

  const lookupRes = await fetch(
    `${auth.supabaseUrl}/rest/v1/media?id=eq.${encodeURIComponent(
      mediaId
    )}&select=id,object_key`,
    {
      headers: {
        apikey: auth.apiKey,
        Authorization: `Bearer ${auth.token}`,
      },
    }
  );
  if (!lookupRes.ok) {
    return jsonResponse({ error: 'Failed to look up media record.' }, 500);
  }
  const rows = await lookupRes.json();
  const record = rows[0];
  if (!record) {
    return jsonResponse({ error: 'Media item not found.' }, 404);
  }

  await env.R2_BUCKET.delete(record.object_key);

  const deleteRes = await fetch(
    `${auth.supabaseUrl}/rest/v1/media?id=eq.${encodeURIComponent(mediaId)}`,
    {
      method: 'DELETE',
      headers: {
        apikey: auth.apiKey,
        Authorization: `Bearer ${auth.token}`,
      },
    }
  );
  if (!deleteRes.ok) {
    return jsonResponse({ error: 'Deleted from R2, but failed to remove DB row.' }, 500);
  }

  return jsonResponse({ ok: true, id: mediaId });
}

async function handleCdnGet(url, env) {
  if (!env.R2_BUCKET) {
    return new Response('Storage not configured', { status: 500 });
  }

  const rawKey = decodeURIComponent(url.pathname.slice('/cdn/'.length));
  if (!rawKey || rawKey.startsWith('/') || rawKey.includes('..') || rawKey.includes('\\')) {
    return new Response('Invalid path', { status: 400 });
  }

  const object = await env.R2_BUCKET.get(rawKey);
  if (!object) {
    return new Response('Not found', { status: 404 });
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Cache-Control', 'public, max-age=31536000, immutable');

  const contentType = headers.get('content-type') || 'application/octet-stream';
  if (!ALLOWED_TYPES.has(contentType.toLowerCase())) {
    headers.set('Content-Disposition', 'attachment');
  }

  return new Response(object.body, { headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/upload' && request.method === 'POST') {
      return handleUpload(request, env);
    }

    if (url.pathname.startsWith('/api/media/') && request.method === 'DELETE') {
      const mediaId = url.pathname.slice('/api/media/'.length).trim();
      if (!mediaId) {
        return jsonResponse({ error: 'Missing media ID.' }, 400);
      }
      return handleDeleteMedia(request, env, mediaId);
    }

    if (url.pathname.startsWith('/cdn/') && request.method === 'GET') {
      return handleCdnGet(url, env);
    }

    // Serve built React app static assets with SPA fallback
    const assetRes = await env.ASSETS.fetch(request);
    if (assetRes.status === 404 && !url.pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(new Request(new URL('/index.html', url.origin), request));
    }
    return assetRes;
  },
};

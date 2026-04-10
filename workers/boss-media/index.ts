/**
 * BOSS Media Worker — Cloudflare R2 + KV
 * Central storage for ALL BOSS tools: Videos, Captures, Scribe, Documents.
 * R2 = binary files (MP4, PDF, images). KV = metadata/compositions (JSON).
 *
 * Routes:
 *   POST   /save          — save video composition (KV) or file (R2)
 *   GET    /get/:id       — get composition or file
 *   GET    /list          — list by user or public
 *   DELETE /delete/:id    — delete
 *   POST   /upload        — upload binary file to R2
 *   GET    /file/:key     — serve file from R2
 */

export interface Env {
  BOSS_MEDIA: KVNamespace;
  BOSS_R2: R2Bucket;
}

interface MediaItem {
  id: string;
  type: 'video' | 'capture' | 'scribe' | 'document' | 'image';
  title: string;
  data: any; // composition JSON for videos, metadata for files
  fileKey?: string; // R2 key for binary files
  fileSize?: number;
  mimeType?: string;
  userId: string;
  createdAt: string;
  isPublic: boolean;
}

function genId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function cors(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Boss-User',
  };
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors() });

    const url = new URL(req.url);
    const path = url.pathname;
    const userId = req.headers.get('x-boss-user') || 'anonymous';

    try {
      // ── SAVE (JSON data — video compositions, metadata) ──
      if (path === '/save' && req.method === 'POST') {
        const body = await req.json() as {
          type?: string; title?: string; data: any;
          userId?: string; isPublic?: boolean;
        };
        if (!body.data) return Response.json({ error: 'data required' }, { status: 400, headers: cors() });

        const id = genId();
        const item: MediaItem = {
          id,
          type: (body.type as any) || 'video',
          title: body.title || body.data?.title || body.data?.composition?.title || 'Untitled',
          data: body.data,
          userId: body.userId || userId,
          createdAt: new Date().toISOString(),
          isPublic: body.isPublic ?? true,
        };

        await env.BOSS_MEDIA.put(`item:${id}`, JSON.stringify(item), {
          metadata: { type: item.type, title: item.title, userId: item.userId, createdAt: item.createdAt },
        });

        // Update user list
        const listKey = `list:${item.userId}:${item.type}`;
        const list = (await env.BOSS_MEDIA.get(listKey, 'json') as string[]) || [];
        list.unshift(id);
        await env.BOSS_MEDIA.put(listKey, JSON.stringify(list.slice(0, 200)));

        // Update public list
        if (item.isPublic) {
          const pubKey = `list:public:${item.type}`;
          const pubList = (await env.BOSS_MEDIA.get(pubKey, 'json') as string[]) || [];
          pubList.unshift(id);
          await env.BOSS_MEDIA.put(pubKey, JSON.stringify(pubList.slice(0, 200)));
        }

        return Response.json({ ok: true, id, title: item.title, type: item.type }, { headers: cors() });
      }

      // ── UPLOAD (binary files to R2) ──────────────────────
      if (path === '/upload' && (req.method === 'POST' || req.method === 'PUT')) {
        const contentType = req.headers.get('content-type') || 'application/octet-stream';
        const filename = url.searchParams.get('filename') || `file-${genId()}`;
        const type = url.searchParams.get('type') || 'document';
        const title = url.searchParams.get('title') || filename;

        const fileKey = `${userId}/${type}/${filename}`;
        const body = await req.arrayBuffer();

        await env.BOSS_R2.put(fileKey, body, {
          httpMetadata: { contentType },
          customMetadata: { userId, type, title, uploadedAt: new Date().toISOString() },
        });

        // Save metadata to KV
        const id = genId();
        const item: MediaItem = {
          id,
          type: type as any,
          title,
          data: { filename, contentType },
          fileKey,
          fileSize: body.byteLength,
          mimeType: contentType,
          userId,
          createdAt: new Date().toISOString(),
          isPublic: url.searchParams.get('public') === 'true',
        };

        await env.BOSS_MEDIA.put(`item:${id}`, JSON.stringify(item), {
          metadata: { type: item.type, title, userId, fileKey },
        });

        const listKey = `list:${userId}:${type}`;
        const list = (await env.BOSS_MEDIA.get(listKey, 'json') as string[]) || [];
        list.unshift(id);
        await env.BOSS_MEDIA.put(listKey, JSON.stringify(list.slice(0, 200)));

        return Response.json({
          ok: true, id, fileKey, title, size: body.byteLength,
          url: `${url.origin}/file/${fileKey}`,
        }, { headers: cors() });
      }

      // ── GET (JSON item) ─────────────────────────────────
      if (path.startsWith('/get/') && req.method === 'GET') {
        const id = path.slice(5);
        const item = await env.BOSS_MEDIA.get(`item:${id}`, 'json') as MediaItem | null;
        if (!item) return Response.json({ error: 'Not found' }, { status: 404, headers: cors() });
        return Response.json(item, { headers: cors() });
      }

      // ── FILE (serve from R2) ────────────────────────────
      if (path.startsWith('/file/') && req.method === 'GET') {
        const key = path.slice(6);
        const obj = await env.BOSS_R2.get(key);
        if (!obj) return new Response('Not found', { status: 404, headers: cors() });

        // Detect content-type from file extension
        const ext = key.split('.').pop()?.toLowerCase() || '';
        const mimeMap: Record<string, string> = {
          mp4: 'video/mp4',
          webm: 'video/webm',
          mov: 'video/quicktime',
          mp3: 'audio/mpeg',
          wav: 'audio/wav',
          ogg: 'audio/ogg',
          jpg: 'image/jpeg',
          jpeg: 'image/jpeg',
          png: 'image/png',
          gif: 'image/gif',
          webp: 'image/webp',
          svg: 'image/svg+xml',
          pdf: 'application/pdf',
          json: 'application/json',
        };
        const contentType = mimeMap[ext] || obj.httpMetadata?.contentType || 'application/octet-stream';

        return new Response(obj.body, {
          headers: {
            'Content-Type': contentType,
            'Cache-Control': 'public, max-age=86400',
            'Accept-Ranges': 'bytes',
            'Access-Control-Allow-Origin': '*',
          },
        });
      }

      // ── LIST ────────────────────────────────────────────
      if (path === '/list' && req.method === 'GET') {
        const type = url.searchParams.get('type') || 'video';
        const listUserId = url.searchParams.get('userId') || userId;
        const isPublic = url.searchParams.get('public') === 'true';
        const listKey = isPublic ? `list:public:${type}` : `list:${listUserId}:${type}`;

        const ids = (await env.BOSS_MEDIA.get(listKey, 'json') as string[]) || [];
        const items = await Promise.all(
          ids.slice(0, 20).map(async (id) => {
            const item = await env.BOSS_MEDIA.get(`item:${id}`, 'json') as MediaItem | null;
            if (!item) return null;
            return {
              id: item.id, type: item.type, title: item.title,
              createdAt: item.createdAt, isPublic: item.isPublic,
              fileKey: item.fileKey, fileSize: item.fileSize, mimeType: item.mimeType,
              scenes: item.data?.composition?.scenes?.length || item.data?.scenes?.length || 0,
              duration: item.data?.composition?.totalDuration || item.data?.totalDuration || 0,
            };
          })
        );

        return Response.json({ items: items.filter(Boolean), total: ids.length }, { headers: cors() });
      }

      // ── DELETE ──────────────────────────────────────────
      if (path.startsWith('/delete/') && req.method === 'DELETE') {
        const id = path.slice(8);
        const item = await env.BOSS_MEDIA.get(`item:${id}`, 'json') as MediaItem | null;
        if (item?.fileKey) await env.BOSS_R2.delete(item.fileKey);
        await env.BOSS_MEDIA.delete(`item:${id}`);
        return Response.json({ ok: true }, { headers: cors() });
      }

      return Response.json({
        service: 'BOSS Media',
        routes: ['POST /save', 'POST /upload', 'GET /get/:id', 'GET /file/:key', 'GET /list', 'DELETE /delete/:id'],
      }, { headers: cors() });
    } catch (e: any) {
      return Response.json({ error: e.message }, { status: 500, headers: cors() });
    }
  },
};

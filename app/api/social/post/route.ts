import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { content, platforms, mediaUrl, scheduleAt } = body;

    if (!content || !platforms || !Array.isArray(platforms) || platforms.length === 0) {
      return NextResponse.json({ error: 'content and platforms[] are required' }, { status: 400 });
    }

    // Generate a deterministic post ID
    const postId = `post_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const status = scheduleAt ? 'scheduled' : 'queued';

    // If a Composio key is configured, attempt real posting (not scheduled)
    if (!scheduleAt && process.env.COMPOSIO_API_KEY) {
      const { postToAll } = await import('@/lib/social/composio');
      const results = await postToAll({ content, platforms, mediaUrl, scheduleAt });
      return NextResponse.json({ postId, status: 'posted', results });
    }

    // Otherwise: store as queued / scheduled (client handles localStorage persistence)
    return NextResponse.json({
      postId,
      status,
      message: scheduleAt
        ? `Post scheduled for ${new Date(scheduleAt).toLocaleString()}`
        : 'Post queued. Configure Composio to enable real posting.',
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal error' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';

/**
 * Scheduled posts are stored client-side in localStorage.
 * This route validates payloads and acts as the persistence layer
 * for the free tier (no server-side DB required).
 *
 * POST   — create a scheduled post record
 * GET    — list all scheduled posts (returns empty; client stores them)
 * DELETE — cancel a scheduled post by ID
 */

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { content, platforms, mediaUrl, scheduleAt } = body;

    if (!content || !platforms || !scheduleAt) {
      return NextResponse.json({ error: 'content, platforms[], and scheduleAt are required' }, { status: 400 });
    }

    const scheduled = new Date(scheduleAt);
    if (isNaN(scheduled.getTime()) || scheduled <= new Date()) {
      return NextResponse.json({ error: 'scheduleAt must be a future date-time' }, { status: 400 });
    }

    const postId = `sched_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    return NextResponse.json({
      postId,
      status: 'scheduled',
      scheduledFor: scheduled.toISOString(),
      platforms,
      message: `Scheduled for ${scheduled.toLocaleString()}`,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal error' }, { status: 500 });
  }
}

export async function GET() {
  // Client stores scheduled posts in localStorage; server acknowledges
  return NextResponse.json({ posts: [], message: 'Scheduled posts are stored client-side.' });
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });

    return NextResponse.json({ success: true, id, message: 'Post cancelled.' });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal error' }, { status: 500 });
  }
}

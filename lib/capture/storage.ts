/**
 * BOSS Capture — Storage Layer
 * Full CRUD + share with expiration + notes + social
 */

import { supabase } from '@/lib/supabase';
import { trackCaptureEvent } from './analytics';
import type { GuideStep, UploadResult } from './types';

const BUCKET = 'captures';

/* ── Upload ──────────────────────────────────────────────── */

export async function uploadVideo(blob: Blob, title: string, duration: number = 0): Promise<UploadResult> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Not authenticated');

  const userId = session.user.id;
  const timestamp = Date.now();
  const fileName = `${userId}/${timestamp}.webm`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(fileName, blob, { contentType: 'video/webm', upsert: false });

  if (uploadError) {
    trackCaptureEvent({ type: 'upload_failure', error: uploadError.message });
    throw new Error('Upload failed: ' + uploadError.message);
  }

  const { data: urlData } = supabase.storage.from(BUCKET).getPublicUrl(fileName);

  const { data: project, error: dbError } = await supabase.from('boss_projects').insert({
    user_id: userId,
    app: 'capture',
    title: title || 'Screen Recording',
    content: {
      type: 'video',
      videoUrl: urlData.publicUrl,
      fileName,
      size: blob.size,
      duration,
      notes: [],
      reactions: {},
      views: 0,
      shareExpiry: null,
    },
    is_public: true,
  }).select('id').single();

  if (dbError) throw new Error('Save failed: ' + dbError.message);

  const captureId = project.id;
  const shareUrl = `${window.location.origin}/capture/view/${captureId}`;

  trackCaptureEvent({ type: 'upload_success', captureId, size: blob.size });
  return { captureId, shareUrl, videoUrl: urlData.publicUrl };
}

export async function saveSOP(title: string, steps: GuideStep[]): Promise<UploadResult> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Not authenticated');

  const { data: project, error } = await supabase.from('boss_projects').insert({
    user_id: session.user.id,
    app: 'capture',
    title: title || 'SOP Guide',
    content: {
      type: 'guide',
      steps,
      generatedAt: new Date().toISOString(),
      notes: [],
      reactions: {},
      views: 0,
      shareExpiry: null,
    },
    is_public: true,
  }).select('id').single();

  if (error) throw new Error('Save failed: ' + error.message);

  const captureId = project.id;
  const shareUrl = `${window.location.origin}/capture/view/${captureId}`;

  trackCaptureEvent({ type: 'upload_success', captureId, size: JSON.stringify(steps).length });
  return { captureId, shareUrl };
}

/* ── CRUD ────────────────────────────────────────────────── */

export async function listCaptures() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return [];

  const { data } = await supabase
    .from('boss_projects')
    .select('id, title, content, created_at, updated_at, is_public')
    .eq('user_id', session.user.id)
    .eq('app', 'capture')
    .order('created_at', { ascending: false })
    .limit(50);

  return data || [];
}

export async function getCapture(id: string) {
  const { data } = await supabase
    .from('boss_projects')
    .select('*')
    .eq('id', id)
    .eq('app', 'capture')
    .single();

  return data;
}

export async function updateCapture(id: string, updates: { title?: string; content?: any; is_public?: boolean }) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Not authenticated');

  const { error } = await supabase
    .from('boss_projects')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', session.user.id);

  if (error) throw new Error(error.message);
}

export async function deleteCapture(id: string) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return;

  const { data } = await supabase.from('boss_projects').select('content').eq('id', id).single();
  if (data?.content?.fileName) {
    await supabase.storage.from(BUCKET).remove([data.content.fileName]);
  }

  await supabase.from('boss_projects').delete().eq('id', id).eq('user_id', session.user.id);
}

/* ── Share with expiration ───────────────────────────────── */

export async function setShareExpiry(id: string, expiresIn: '1h' | '24h' | '7d' | '30d' | 'never') {
  const expiryMap: Record<string, number | null> = {
    '1h': 60 * 60 * 1000,
    '24h': 24 * 60 * 60 * 1000,
    '7d': 7 * 24 * 60 * 60 * 1000,
    '30d': 30 * 24 * 60 * 60 * 1000,
    'never': null,
  };

  const ms = expiryMap[expiresIn];
  const expiry = ms ? new Date(Date.now() + ms).toISOString() : null;

  const capture = await getCapture(id);
  if (!capture) throw new Error('Not found');

  await updateCapture(id, {
    content: { ...capture.content, shareExpiry: expiry },
  });

  return expiry;
}

export function isShareExpired(content: any): boolean {
  if (!content?.shareExpiry) return false;
  return new Date(content.shareExpiry) < new Date();
}

/* ── Notes ───────────────────────────────────────────────── */

export interface CaptureNote {
  id: string;
  userId: string;
  userName: string;
  text: string;
  timestamp: number; // video timestamp or step number
  createdAt: string;
}

export async function addNote(captureId: string, text: string, timestamp: number = 0) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Not authenticated');

  const capture = await getCapture(captureId);
  if (!capture) throw new Error('Not found');

  const notes: CaptureNote[] = capture.content?.notes || [];
  const note: CaptureNote = {
    id: Date.now().toString(),
    userId: session.user.id,
    userName: session.user.user_metadata?.full_name || session.user.email?.split('@')[0] || 'User',
    text,
    timestamp,
    createdAt: new Date().toISOString(),
  };

  notes.push(note);
  await updateCapture(captureId, { content: { ...capture.content, notes } });
  return note;
}

export async function deleteNote(captureId: string, noteId: string) {
  const capture = await getCapture(captureId);
  if (!capture) throw new Error('Not found');

  const notes = (capture.content?.notes || []).filter((n: CaptureNote) => n.id !== noteId);
  await updateCapture(captureId, { content: { ...capture.content, notes } });
}

/* ── Social / Reactions ──────────────────────────────────── */

export type ReactionType = 'like' | 'helpful' | 'outdated' | 'question';

export async function addReaction(captureId: string, reaction: ReactionType) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Not authenticated');

  const capture = await getCapture(captureId);
  if (!capture) throw new Error('Not found');

  const reactions: Record<string, string[]> = capture.content?.reactions || {};
  if (!reactions[reaction]) reactions[reaction] = [];

  const userId = session.user.id;
  if (reactions[reaction].includes(userId)) {
    // Toggle off
    reactions[reaction] = reactions[reaction].filter((id: string) => id !== userId);
  } else {
    reactions[reaction].push(userId);
  }

  await updateCapture(captureId, { content: { ...capture.content, reactions } });
  return reactions;
}

export async function incrementViews(captureId: string) {
  const capture = await getCapture(captureId);
  if (!capture) return;

  const views = (capture.content?.views || 0) + 1;
  await updateCapture(captureId, { content: { ...capture.content, views } });
}

/**
 * BOSS Capture — Video Editor Utilities
 * Trim, thumbnail, annotation — all browser-side
 */

/**
 * Extract a thumbnail frame from a video at a specific time
 */
export function extractThumbnail(videoUrl: string, timeSeconds: number = 1): Promise<string> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.src = videoUrl;
    video.currentTime = timeSeconds;

    video.onloadeddata = () => {
      video.currentTime = timeSeconds;
    };

    video.onseeked = () => {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) { reject('No canvas context'); return; }
      ctx.drawImage(video, 0, 0);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };

    video.onerror = () => reject('Video load failed');
  });
}

/**
 * Trim a video blob between start and end times
 * Uses MediaRecorder to re-record the trimmed segment
 */
export function trimVideo(videoUrl: string, startTime: number, endTime: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.src = videoUrl;
    video.muted = true;

    video.onloadedmetadata = () => {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) { reject('No canvas context'); return; }

      const stream = canvas.captureStream(30);

      // Add audio if present
      try {
        const audioCtx = new AudioContext();
        const source = audioCtx.createMediaElementSource(video);
        const dest = audioCtx.createMediaStreamDestination();
        source.connect(dest);
        source.connect(audioCtx.destination);
        for (const track of dest.stream.getAudioTracks()) {
          stream.addTrack(track);
        }
      } catch { /* no audio */ }

      const recorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm',
      });

      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));

      video.currentTime = startTime;
      video.onseeked = () => {
        recorder.start();
        video.play();

        const drawFrame = () => {
          if (video.currentTime >= endTime || video.ended) {
            recorder.stop();
            video.pause();
            return;
          }
          ctx.drawImage(video, 0, 0);
          requestAnimationFrame(drawFrame);
        };
        drawFrame();
      };
    };

    video.onerror = () => reject('Video load failed');
  });
}

/**
 * Draw annotation on an image (returns annotated image data URL)
 */
export function createAnnotationCanvas(
  imageDataUrl: string,
  width: number,
  height: number,
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const img = new Image();
  img.onload = () => ctx.drawImage(img, 0, 0, width, height);
  img.src = imageDataUrl;

  return { canvas, ctx };
}

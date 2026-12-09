import fs from 'node:fs';

export const MAX_YOUTUBE_THUMBNAIL_BYTES = 2 * 1024 * 1024; // 2MB YouTube Data API limit

/**
 * Resolve the crisp peak frame index inside WeeklyScheduleIntro (where HACTTO logo,
 * TODAY spotlight card, and all 7 lineup rows are fully settled at opacity 1.0).
 * Falls back to scenes[0] if WeeklyScheduleIntro is disabled.
 */
export function resolveIntroThumbnailFrame(manifest) {
  const scenes = Array.isArray(manifest?.scenes) ? manifest.scenes : [];
  const totalFrames = Math.max(Number(manifest?.totalFrames) || 1, 1);

  const targetScene =
    scenes.find(
      (s) =>
        s?.id === 'scene-weekly-intro' ||
        s?.visualData?.phase === 'WEEKLY_INTRO',
    ) || scenes[0];

  if (!targetScene) {
    return Math.min(20, Math.max(0, totalFrames - 1));
  }

  const startFrame = Math.max(0, Number(targetScene.startFrame) || 0);
  const duration = Math.max(1, Number(targetScene.durationInFrames) || 60);
  // heroScale and lineup fade-in settle by frame 10; fade-out begins at ~88% of duration
  const offset = Math.min(20, Math.floor(duration * 0.35));
  return Math.min(startFrame + offset, totalFrames - 1);
}

/**
 * Poll YouTube videos.list(part=processingDetails) until processingStatus === 'succeeded',
 * then upload the captured 1080x1920 JPEG frame via thumbnails.set.
 * Never throws; returns { status: 'APPLIED' | 'SKIPPED' | 'FAILED', reason?: string }.
 */
export async function waitForYoutubeProcessingAndSetThumbnail({
  accessToken,
  videoId,
  jpegBuffer,
  fetchImpl = fetch,
  pollIntervalMs = 5000,
  maxWaitMs = 90000,
  skipProcessingWait = false,
}) {
  if (!videoId) {
    return { status: 'SKIPPED', reason: 'Missing videoId' };
  }
  if (!jpegBuffer || !Buffer.isBuffer(jpegBuffer) || jpegBuffer.length === 0) {
    return { status: 'SKIPPED', reason: 'No thumbnail JPEG buffer captured' };
  }
  if (jpegBuffer.length > MAX_YOUTUBE_THUMBNAIL_BYTES) {
    return {
      status: 'SKIPPED',
      reason: `Thumbnail size (${jpegBuffer.length} bytes) exceeds YouTube 2MB limit`,
    };
  }

  try {
    if (!skipProcessingWait) {
      const deadline = Date.now() + maxWaitMs;
      let processingStatus = 'unknown';

      while (true) {
        const pollRes = await fetchImpl(
          `https://www.googleapis.com/youtube/v3/videos?part=processingDetails&id=${encodeURIComponent(videoId)}`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
            signal: AbortSignal.timeout(15000),
          },
        );

        if (pollRes.ok) {
          const pollData = await pollRes.json();
          processingStatus =
            pollData?.items?.[0]?.processingDetails?.processingStatus ||
            'unknown';

          if (processingStatus === 'succeeded') {
            break;
          }
          if (
            processingStatus === 'failed' ||
            processingStatus === 'terminated'
          ) {
            return {
              status: 'FAILED',
              reason: `YouTube video processing ended with status: ${processingStatus}`,
            };
          }
        }

        if (Date.now() >= deadline) {
          return {
            status: 'FAILED',
            reason: `Timed out after ${maxWaitMs}ms waiting for processingStatus=succeeded (last: ${processingStatus})`,
          };
        }

        await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
      }
    }

    const uploadRes = await fetchImpl(
      `https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${encodeURIComponent(videoId)}&uploadType=media`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'image/jpeg',
          'Content-Length': String(jpegBuffer.length),
        },
        body: jpegBuffer,
        signal: AbortSignal.timeout(20000),
      },
    );

    if (!uploadRes.ok) {
      const errText = await uploadRes.text();
      return {
        status: 'FAILED',
        reason: `thumbnails.set HTTP ${uploadRes.status}: ${errText.slice(0, 300)}`,
      };
    }

    return { status: 'APPLIED' };
  } catch (err) {
    return {
      status: 'FAILED',
      reason: err?.message || String(err),
    };
  }
}

export function appendThumbnailStepSummary(
  videoId,
  result,
  sourceLabel = 'ShortsThumbnailCanvas',
) {
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (!summaryPath) return;
  try {
    const lines = [
      '',
      '### YouTube Shorts Custom Thumbnail',
      `- **Video ID**: \`${videoId}\``,
      `- **Source**: \`${sourceLabel}\``,
      `- **Status**: \`${result?.status || 'UNKNOWN'}\`${result?.reason ? ` (${result.reason})` : ''}`,
      '',
    ];
    fs.appendFileSync(summaryPath, lines.join('\n'), 'utf8');
  } catch {
    // Non-blocking summary write
  }
}

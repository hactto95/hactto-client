import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_YOUTUBE_THUMBNAIL_BYTES,
  resolveIntroThumbnailFrame,
  waitForYoutubeProcessingAndSetThumbnail,
} from './shorts-thumbnail.mjs';

describe('resolveIntroThumbnailFrame', () => {
  it('picks startFrame + 20 of WeeklyScheduleIntro when present', () => {
    const manifest = {
      totalFrames: 600,
      scenes: [
        {
          id: 'scene-weekly-intro',
          startFrame: 0,
          durationInFrames: 60,
          visualData: { phase: 'WEEKLY_INTRO' },
        },
        { id: 'tue-intro', startFrame: 60, durationInFrames: 180 },
      ],
    };
    assert.equal(resolveIntroThumbnailFrame(manifest), 20);
  });

  it('falls back to scenes[0] when WeeklyScheduleIntro is disabled', () => {
    const manifest = {
      totalFrames: 500,
      scenes: [{ id: 'tue-intro', startFrame: 0, durationInFrames: 150 }],
    };
    assert.equal(resolveIntroThumbnailFrame(manifest), 20);
  });

  it('clamps to safe frame when intro is very short', () => {
    const manifest = {
      totalFrames: 300,
      scenes: [
        { id: 'scene-weekly-intro', startFrame: 0, durationInFrames: 18 },
      ],
    };
    assert.equal(resolveIntroThumbnailFrame(manifest), 6);
  });

  it('resolves frame 20 inside 2.0s (60f) WeeklyScheduleIntro for all evening & weekend evening dayTypes', () => {
    const eveningDayTypes = [
      'MON_EVENING_TREND',
      'TUE_EVENING_BACKTEST',
      'WED_EVENING_FACTCHECK',
      'THU_EVENING_SIGNAL',
      'FRI_PREMIUM_ANALYSIS',
      'SAT_USER_WINNERS',
      'SUN_WINNING_PREMIUM',
    ];
    for (const dayType of eveningDayTypes) {
      const manifest = {
        dayType,
        totalFrames: 900,
        scenes: [
          {
            id: 'scene-weekly-intro',
            startFrame: 0,
            durationInFrames: 60,
            visualData: { phase: 'WEEKLY_INTRO' },
          },
          { id: 'body-1', startFrame: 60, durationInFrames: 240 },
        ],
      };
      assert.equal(resolveIntroThumbnailFrame(manifest), 20);
    }
  });
});

describe('waitForYoutubeProcessingAndSetThumbnail', () => {
  it('polls until processingStatus is succeeded and uploads JPEG thumbnail', async () => {
    let pollCount = 0;
    let uploadedBytes = 0;
    const mockFetch = async (url, init) => {
      if (url.includes('videos?part=processingDetails')) {
        pollCount += 1;
        const status = pollCount >= 2 ? 'succeeded' : 'processing';
        return {
          ok: true,
          json: async () => ({
            items: [{ processingDetails: { processingStatus: status } }],
          }),
        };
      }
      if (url.includes('thumbnails/set')) {
        uploadedBytes = init.body.length;
        return {
          ok: true,
          json: async () => ({
            items: [
              { default: { url: 'https://i.ytimg.com/vi/abc/default.jpg' } },
            ],
          }),
        };
      }
      throw new Error(`Unexpected URL: ${url}`);
    };

    const result = await waitForYoutubeProcessingAndSetThumbnail({
      accessToken: 'token',
      videoId: 'vid123',
      jpegBuffer: Buffer.from('fake-jpeg-bytes'),
      fetchImpl: mockFetch,
      pollIntervalMs: 1,
      maxWaitMs: 500,
    });

    assert.equal(result.status, 'APPLIED');
    assert.equal(pollCount, 2);
    assert.equal(uploadedBytes, Buffer.from('fake-jpeg-bytes').length);
  });

  it('returns FAILED non-blockingly if thumbnails.set returns 403', async () => {
    const mockFetch = async (url) => {
      if (url.includes('videos?part=processingDetails')) {
        return {
          ok: true,
          json: async () => ({
            items: [{ processingDetails: { processingStatus: 'succeeded' } }],
          }),
        };
      }
      return {
        ok: false,
        status: 403,
        text: async () => 'forbidden: channel not verified',
      };
    };

    const result = await waitForYoutubeProcessingAndSetThumbnail({
      accessToken: 'token',
      videoId: 'vid123',
      jpegBuffer: Buffer.from('fake-jpeg-bytes'),
      fetchImpl: mockFetch,
      pollIntervalMs: 1,
      maxWaitMs: 500,
    });

    assert.equal(result.status, 'FAILED');
    assert.match(result.reason, /403/);
  });

  it('returns SKIPPED if JPEG buffer exceeds 2MB', async () => {
    const oversized = Buffer.alloc(MAX_YOUTUBE_THUMBNAIL_BYTES + 1, 0);
    const result = await waitForYoutubeProcessingAndSetThumbnail({
      accessToken: 'token',
      videoId: 'vid123',
      jpegBuffer: oversized,
    });

    assert.equal(result.status, 'SKIPPED');
    assert.match(result.reason, /2MB/);
  });

  it('skips processingStatus polling when skipProcessingWait is true (thumbnail_only mode)', async () => {
    let pollCalled = false;
    let setCalled = false;
    const mockFetch = async (url) => {
      if (url.includes('videos?part=processingDetails')) {
        pollCalled = true;
      }
      if (url.includes('thumbnails/set')) {
        setCalled = true;
        return { ok: true, json: async () => ({ items: [] }) };
      }
      throw new Error(`Unexpected URL: ${url}`);
    };

    const result = await waitForYoutubeProcessingAndSetThumbnail({
      accessToken: 'token',
      videoId: 'vid-existing',
      jpegBuffer: Buffer.from('fake-jpeg'),
      fetchImpl: mockFetch,
      skipProcessingWait: true,
    });

    assert.equal(result.status, 'APPLIED');
    assert.equal(pollCalled, false);
    assert.equal(setCalled, true);
  });
});

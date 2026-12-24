import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createAudioStreamResponse,
  parseTrackMetadataFromFilename,
  resolveSafeTrackPath,
  scanMusicDirectory,
} from '../electron/music';
import {
  formatDuration,
  pickNextTrackIndex,
  pickPreviousTrackIndex,
} from '../src/utils/music';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'radins-music-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('electron music scanner and streaming', () => {
  it('parses artist and title cleanly from audio filenames', () => {
    expect(parseTrackMetadataFromFilename('Daft Punk - Instant Crush.mp3')).toEqual({
      artist: 'Daft Punk',
      title: 'Instant Crush',
    });
    expect(parseTrackMetadataFromFilename('03 - Coldplay - Clocks.flac')).toEqual({
      artist: 'Coldplay',
      title: 'Clocks',
    });
    expect(parseTrackMetadataFromFilename('Midnight Drive.wav')).toEqual({
      artist: 'Local Library',
      title: 'Midnight Drive',
    });
  });

  it('scans supported audio files recursively and ignores non-audio files', () => {
    const dir = makeTempDir();
    fs.writeFileSync(path.join(dir, 'Artist A - Song One.mp3'), Buffer.alloc(128));
    fs.writeFileSync(path.join(dir, 'notes.txt'), 'not audio');
    const subDir = path.join(dir, 'Chill');
    fs.mkdirSync(subDir);
    fs.writeFileSync(path.join(subDir, 'Ocean Waves.wav'), Buffer.alloc(256));

    const result = scanMusicDirectory(dir);
    expect(result.folderPath).toBe(dir);
    expect(result.tracks).toHaveLength(2);

    const rootTrack = result.tracks.find((t) => t.fileName === 'Artist A - Song One.mp3');
    const subTrack = result.tracks.find((t) => t.fileName === 'Ocean Waves.wav');

    expect(rootTrack?.artist).toBe('Artist A');
    expect(rootTrack?.title).toBe('Song One');
    expect(rootTrack?.folder).toBe('');
    expect(rootTrack?.id).toBe('Artist A - Song One.mp3');

    expect(subTrack?.folder).toBe('Chill');
    expect(subTrack?.id).toBe('Chill/Ocean Waves.wav');
    expect(subTrack?.url).toBe(`radin-media://track/${encodeURIComponent('Chill/Ocean Waves.wav')}`);
  });

  it('prevents path traversal and serves 206 Partial Content for range requests', async () => {
    const dir = makeTempDir();
    const audioPath = path.join(dir, 'sample.mp3');
    const bytes = Buffer.from('0123456789abcdefghijklmnopqrstuvwxyz');
    fs.writeFileSync(audioPath, bytes);

    expect(resolveSafeTrackPath(dir, encodeURIComponent('sample.mp3'))).toBe(audioPath);
    expect(resolveSafeTrackPath(dir, encodeURIComponent('../outside.mp3'))).toBeNull();

    const partial = createAudioStreamResponse(audioPath, 'bytes=10-19');
    expect(partial.status).toBe(206);
    expect(partial.headers.get('Content-Range')).toBe(`bytes 10-19/${bytes.length}`);
    expect(partial.headers.get('Accept-Ranges')).toBe('bytes');
    const bodyText = await partial.text();
    expect(bodyText).toBe('abcdefghij');
  });
});

describe('music playback queue utilities', () => {
  it('formats durations cleanly', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(65)).toBe('1:05');
    expect(formatDuration(3661)).toBe('1:01:01');
  });

  it('picks next track sequentially, with repeat modes, and never repeats current on shuffle', () => {
    expect(pickNextTrackIndex(3, 0, false, 'all')).toBe(1);
    expect(pickNextTrackIndex(3, 2, false, 'all')).toBe(0);
    expect(pickNextTrackIndex(3, 2, false, 'off')).toBeNull();

    // Shuffle with 3 tracks should never return current index
    for (let current = 0; current < 3; current += 1) {
      const next = pickNextTrackIndex(3, current, true, 'all', () => 0.4);
      expect(next).not.toBe(current);
      expect(next).toBeGreaterThanOrEqual(0);
      expect(next).toBeLessThan(3);
    }
  });

  it('prefers recently played history when stepping to previous track', () => {
    const ids = ['a.mp3', 'b.mp3', 'c.mp3'];
    expect(pickPreviousTrackIndex(3, 2, ['a.mp3'], ids)).toBe(0);
    expect(pickPreviousTrackIndex(3, 0, [], ids)).toBe(2);
  });
});

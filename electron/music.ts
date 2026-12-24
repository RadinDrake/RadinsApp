import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import type { MusicScanResult, MusicTrack } from '../src/types/music';

export const AUDIO_MIME_TYPES: Record<string, string> = {
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.flac': 'audio/flac',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.opus': 'audio/opus',
  '.webm': 'audio/webm',
};

export function isSupportedAudioFile(fileName: string): boolean {
  const ext = path.extname(fileName).toLowerCase();
  return Object.prototype.hasOwnProperty.call(AUDIO_MIME_TYPES, ext);
}

export function getAudioMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  return AUDIO_MIME_TYPES[ext] ?? 'application/octet-stream';
}

export function parseTrackMetadataFromFilename(fileName: string): {
  title: string;
  artist: string;
} {
  const ext = path.extname(fileName);
  const rawBase = fileName.slice(0, fileName.length - ext.length).trim();
  // Remove leading track numbering like "01 - " or "02. "
  const cleaned = rawBase.replace(/^\d{1,3}\s*[-._)]\s*/, '').trim() || rawBase;

  const dashIndex = cleaned.indexOf(' - ');
  if (dashIndex > 0 && dashIndex < cleaned.length - 3) {
    const artist = cleaned.slice(0, dashIndex).trim();
    const title = cleaned.slice(dashIndex + 3).trim();
    if (artist && title) {
      return { artist, title };
    }
  }

  return {
    artist: 'Local Library',
    title: cleaned || fileName,
  };
}

export function scanMusicDirectory(musicDir: string): MusicScanResult {
  fs.mkdirSync(musicDir, { recursive: true });
  const tracks: MusicTrack[] = [];

  const walk = (currentDir: string) => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(currentDir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && isSupportedAudioFile(entry.name)) {
        try {
          const stat = fs.statSync(fullPath);
          const relPath = path.relative(musicDir, fullPath).split(path.sep).join('/');
          const relDir = path.dirname(relPath);
          const folder = relDir === '.' ? '' : relDir;
          const ext = path.extname(entry.name).toLowerCase();
          const { title, artist } = parseTrackMetadataFromFilename(entry.name);

          tracks.push({
            id: relPath,
            title,
            artist,
            folder,
            fileName: entry.name,
            extension: ext.replace(/^\./, '').toUpperCase(),
            fileSize: stat.size,
            modifiedAt: stat.mtime.toISOString(),
            url: `radin-media://track/${encodeURIComponent(relPath)}`,
          });
        } catch {
          // Skip unreadable files
        }
      }
    }
  };

  walk(musicDir);

  tracks.sort((a, b) => {
    const folderCmp = a.folder.localeCompare(b.folder, undefined, { sensitivity: 'base' });
    if (folderCmp !== 0) return folderCmp;
    return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
  });

  return {
    folderPath: musicDir,
    tracks,
  };
}

export function resolveSafeTrackPath(musicDir: string, encodedId: string): string | null {
  try {
    const decoded = decodeURIComponent(encodedId);
    const root = path.resolve(musicDir);
    const resolved = path.resolve(root, decoded);
    const relative = path.relative(root, resolved);
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      return null;
    }
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      return null;
    }
    return resolved;
  } catch {
    return null;
  }
}

export function createAudioStreamResponse(filePath: string, rangeHeader: string | null): Response {
  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const contentType = getAudioMimeType(filePath);

  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
    if (match) {
      const start = match[1] ? Number(match[1]) : 0;
      const end = match[2] ? Math.min(Number(match[2]), fileSize - 1) : fileSize - 1;

      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= fileSize) {
        return new Response(null, {
          status: 416,
          headers: {
            'Content-Range': `bytes */${fileSize}`,
          },
        });
      }

      const chunkSize = end - start + 1;
      const nodeStream = fs.createReadStream(filePath, { start, end });
      const webStream = Readable.toWeb(nodeStream) as ReadableStream;

      return new Response(webStream, {
        status: 206,
        headers: {
          'Content-Type': contentType,
          'Content-Length': String(chunkSize),
          'Content-Range': `bytes ${start}-${end}/${fileSize}`,
          'Accept-Ranges': 'bytes',
        },
      });
    }
  }

  const nodeStream = fs.createReadStream(filePath);
  const webStream = Readable.toWeb(nodeStream) as ReadableStream;

  return new Response(webStream, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Length': String(fileSize),
      'Accept-Ranges': 'bytes',
    },
  });
}

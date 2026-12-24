export type RepeatMode = 'off' | 'all' | 'one';

export interface MusicTrack {
  /** Stable relative path inside the music folder (forward slashes), e.g. "Artist - Song.mp3" */
  id: string;
  title: string;
  artist: string;
  /** Subfolder name inside music/, or "" if directly in music/ */
  folder: string;
  fileName: string;
  extension: string;
  fileSize: number;
  modifiedAt: string;
  /** Playback URL (radin-media://track/...) */
  url: string;
}

export interface MusicScanResult {
  folderPath: string;
  tracks: MusicTrack[];
}

export interface MusicData {
  lastTrackId: string | null;
  lastPosition: number;
  shuffle: boolean;
  repeat: RepeatMode;
  volume: number;
  muted: boolean;
  likedTrackIds: string[];
}

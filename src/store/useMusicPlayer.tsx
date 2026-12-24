import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { MusicTrack, RepeatMode } from '../types/music';
import { pickNextTrackIndex, pickPreviousTrackIndex } from '../utils/music';
import { useAppStore } from './useAppStore';

interface MusicPlayerValue {
  folderPath: string;
  tracks: MusicTrack[];
  isScanning: boolean;
  currentTrack: MusicTrack | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  shuffle: boolean;
  repeat: RepeatMode;
  volume: number;
  muted: boolean;
  likedTrackIds: string[];
  refreshLibrary: (silent?: boolean) => Promise<void>;
  openMusicFolder: () => Promise<void>;
  playTrack: (trackId: string, queueIds?: string[]) => void;
  togglePlayPause: () => void;
  nextTrack: () => void;
  previousTrack: () => void;
  seek: (seconds: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setVolume: (value: number) => void;
  toggleMute: () => void;
  toggleLike: (trackId: string) => void;
}

const MusicPlayerContext = createContext<MusicPlayerValue | null>(null);

export function MusicPlayerProvider({ children }: { children: React.ReactNode }) {
  const { data, isLoaded, updateMusicData, toggleLikedTrack, showToast } = useAppStore();

  const [folderPath, setFolderPath] = useState<string>('music');
  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [queueTrackIds, setQueueTrackIds] = useState<string[] | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const restoredInitialRef = useRef(false);
  const pendingSeekRef = useRef<number | null>(null);
  const historyRef = useRef<string[]>([]);
  const lastSavedPosRef = useRef<number>(0);

  // Refs for stable access inside audio event handlers
  const tracksRef = useRef<MusicTrack[]>([]);
  const queueIdsRef = useRef<string[] | null>(null);
  const currentTrackIdRef = useRef<string | null>(null);
  const musicSettingsRef = useRef(data.music);

  tracksRef.current = tracks;
  queueIdsRef.current = queueTrackIds;
  currentTrackIdRef.current = currentTrackId;
  musicSettingsRef.current = data.music;

  const currentTrack = useMemo(
    () => tracks.find((t) => t.id === currentTrackId) ?? null,
    [tracks, currentTrackId],
  );

  // Active playback queue (falls back to all tracks)
  const getActiveQueue = useCallback((): MusicTrack[] => {
    const all = tracksRef.current;
    const customIds = queueIdsRef.current;
    if (!customIds || customIds.length === 0) return all;
    const map = new Map(all.map((t) => [t.id, t]));
    const resolved = customIds
      .map((id) => map.get(id))
      .filter((t): t is MusicTrack => Boolean(t));
    return resolved.length > 0 ? resolved : all;
  }, []);

  const loadTrackIntoAudio = useCallback(
    (track: MusicTrack, options: { autoPlay: boolean; startPosition?: number }) => {
      const audio = audioRef.current;
      setCurrentTrackId(track.id);
      currentTrackIdRef.current = track.id;

      const startPos = Math.max(0, options.startPosition ?? 0);
      setCurrentTime(startPos);
      setDuration(0);

      if (audio) {
        pendingSeekRef.current = startPos > 0 ? startPos : null;
        if (audio.src !== track.url) {
          audio.src = track.url;
          audio.load();
        } else if (startPos >= 0) {
          try {
            audio.currentTime = startPos;
          } catch {
            // Will apply on loadedmetadata
          }
        }

        if (options.autoPlay) {
          const playPromise = audio.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {
              setIsPlaying(false);
            });
          }
          setIsPlaying(true);
        } else {
          audio.pause();
          setIsPlaying(false);
        }
      } else {
        setIsPlaying(options.autoPlay);
      }
    },
    [],
  );

  const playTrack = useCallback(
    (trackId: string, queueIds?: string[]) => {
      const target = tracksRef.current.find((t) => t.id === trackId);
      if (!target) return;

      if (queueIds) {
        setQueueTrackIds(queueIds);
        queueIdsRef.current = queueIds;
      }

      const prevId = currentTrackIdRef.current;
      if (prevId && prevId !== trackId) {
        historyRef.current = [...historyRef.current.slice(-49), prevId];
      }

      lastSavedPosRef.current = 0;
      updateMusicData({ lastTrackId: target.id, lastPosition: 0 });
      loadTrackIntoAudio(target, { autoPlay: true, startPosition: 0 });
    },
    [loadTrackIntoAudio, updateMusicData],
  );

  const nextTrack = useCallback(
    (fromEnded = false) => {
      const queue = getActiveQueue();
      if (queue.length === 0) return;

      const currentIdx = queue.findIndex((t) => t.id === currentTrackIdRef.current);
      const { shuffle, repeat } = musicSettingsRef.current;

      if (fromEnded && repeat === 'one' && currentIdx >= 0) {
        const current = queue[currentIdx];
        loadTrackIntoAudio(current, { autoPlay: true, startPosition: 0 });
        return;
      }

      const nextIdx = pickNextTrackIndex(
        queue.length,
        currentIdx < 0 ? 0 : currentIdx,
        shuffle,
        fromEnded ? repeat : repeat === 'off' ? 'all' : repeat,
      );

      if (nextIdx === null) {
        setIsPlaying(false);
        setCurrentTime(0);
        updateMusicData({ lastPosition: 0 });
        return;
      }

      const next = queue[nextIdx];
      if (currentTrackIdRef.current && currentTrackIdRef.current !== next.id) {
        historyRef.current = [...historyRef.current.slice(-49), currentTrackIdRef.current];
      }
      lastSavedPosRef.current = 0;
      updateMusicData({ lastTrackId: next.id, lastPosition: 0 });
      loadTrackIntoAudio(next, { autoPlay: true, startPosition: 0 });
    },
    [getActiveQueue, loadTrackIntoAudio, updateMusicData],
  );

  const previousTrack = useCallback(() => {
    const queue = getActiveQueue();
    if (queue.length === 0) return;

    const audio = audioRef.current;
    // Standard Spotify behavior: if >3s into track, restart current track first
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      lastSavedPosRef.current = 0;
      updateMusicData({ lastPosition: 0 });
      return;
    }

    const currentIdx = queue.findIndex((t) => t.id === currentTrackIdRef.current);
    const prevIdx = pickPreviousTrackIndex(
      queue.length,
      currentIdx < 0 ? 0 : currentIdx,
      historyRef.current,
      queue.map((t) => t.id),
    );
    if (prevIdx === null) return;

    const prevTrack = queue[prevIdx];
    if (historyRef.current[historyRef.current.length - 1] === prevTrack.id) {
      historyRef.current = historyRef.current.slice(0, -1);
    }

    lastSavedPosRef.current = 0;
    updateMusicData({ lastTrackId: prevTrack.id, lastPosition: 0 });
    loadTrackIntoAudio(prevTrack, { autoPlay: true, startPosition: 0 });
  }, [getActiveQueue, loadTrackIntoAudio, updateMusicData]);

  const togglePlayPause = useCallback(() => {
    const queue = getActiveQueue();
    const audio = audioRef.current;

    if (!currentTrackIdRef.current) {
      if (queue.length > 0) {
        playTrack(queue[0].id);
      }
      return;
    }

    if (!audio) {
      setIsPlaying((p) => !p);
      return;
    }

    if (audio.paused) {
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => setIsPlaying(false));
      }
      setIsPlaying(true);
    } else {
      audio.pause();
      setIsPlaying(false);
      const pos = Math.floor(audio.currentTime || 0);
      lastSavedPosRef.current = pos;
      updateMusicData({
        lastTrackId: currentTrackIdRef.current,
        lastPosition: pos,
      });
    }
  }, [getActiveQueue, playTrack, updateMusicData]);

  const seek = useCallback(
    (seconds: number) => {
      const clamped = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
      setCurrentTime(clamped);
      if (audioRef.current) {
        try {
          audioRef.current.currentTime = clamped;
        } catch {
          pendingSeekRef.current = clamped;
        }
      }
      lastSavedPosRef.current = Math.floor(clamped);
      if (currentTrackIdRef.current) {
        updateMusicData({
          lastTrackId: currentTrackIdRef.current,
          lastPosition: Math.floor(clamped),
        });
      }
    },
    [updateMusicData],
  );

  const toggleShuffle = useCallback(() => {
    updateMusicData({ shuffle: !musicSettingsRef.current.shuffle });
  }, [updateMusicData]);

  const cycleRepeat = useCallback(() => {
    const current = musicSettingsRef.current.repeat;
    const next: RepeatMode = current === 'off' ? 'all' : current === 'all' ? 'one' : 'off';
    updateMusicData({ repeat: next });
  }, [updateMusicData]);

  const setVolume = useCallback(
    (value: number) => {
      const clamped = Math.max(0, Math.min(1, value));
      updateMusicData({ volume: clamped, muted: clamped === 0 });
    },
    [updateMusicData],
  );

  const toggleMute = useCallback(() => {
    updateMusicData({ muted: !musicSettingsRef.current.muted });
  }, [updateMusicData]);

  const refreshLibrary = useCallback(
    async (silent = true) => {
      if (!window.radinApi?.scanMusic) return;
      setIsScanning(true);
      try {
        const result = await window.radinApi.scanMusic();
        setFolderPath(result.folderPath);
        setTracks(result.tracks);
        tracksRef.current = result.tracks;
        if (!silent) {
          showToast(
            `Found ${result.tracks.length} ${result.tracks.length === 1 ? 'song' : 'songs'} in music folder`,
          );
        }
      } finally {
        setIsScanning(false);
      }
    },
    [showToast],
  );

  const openMusicFolder = useCallback(async () => {
    if (window.radinApi?.openMusicFolder) {
      await window.radinApi.openMusicFolder();
    }
  }, []);

  // Scan music folder automatically once app data finishes loading
  useEffect(() => {
    if (!isLoaded) return;
    void refreshLibrary(true);
  }, [isLoaded, refreshLibrary]);

  // Restore last listened song ON PAUSE once both data and tracks are loaded
  useEffect(() => {
    if (!isLoaded || restoredInitialRef.current) return;
    if (tracks.length === 0) return;

    restoredInitialRef.current = true;
    const savedId = data.music.lastTrackId;
    const savedPos = data.music.lastPosition;

    const matched = savedId ? tracks.find((t) => t.id === savedId) : null;
    if (matched) {
      loadTrackIntoAudio(matched, { autoPlay: false, startPosition: savedPos });
    } else {
      // Preload first song paused so the bottom player shortcut is ready right away
      loadTrackIntoAudio(tracks[0], { autoPlay: false, startPosition: 0 });
    }
  }, [isLoaded, tracks, data.music.lastTrackId, data.music.lastPosition, loadTrackIntoAudio]);

  // Keep audio element volume & mute in sync with persisted settings
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = data.music.volume;
    audio.muted = data.music.muted;
  }, [data.music.volume, data.music.muted]);

  // Re-scan music folder cleanly when user returns focus to the window (e.g. after dropping MP3s in Explorer)
  useEffect(() => {
    const onFocus = () => {
      void refreshLibrary(true);
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refreshLibrary]);

  // Spacebar toggles play/pause when not typing in an input, textarea, or select
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        tag === 'button' ||
        target?.isContentEditable
      ) {
        return;
      }
      if (tracksRef.current.length === 0) return;
      e.preventDefault();
      togglePlayPause();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePlayPause]);

  // Windows 11 hardware media keys & taskbar overlay integration
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    if (currentTrack && typeof MediaMetadata !== 'undefined') {
      ms.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: currentTrack.folder || "Radin's App Music",
      });
    }
    ms.playbackState = isPlaying ? 'playing' : 'paused';
    try {
      ms.setActionHandler('play', () => togglePlayPause());
      ms.setActionHandler('pause', () => togglePlayPause());
      ms.setActionHandler('previoustrack', () => previousTrack());
      ms.setActionHandler('nexttrack', () => nextTrack(false));
    } catch {
      // Ignore unsupported media session actions
    }
  }, [currentTrack, isPlaying, nextTrack, previousTrack, togglePlayPause]);

  // Save current position right before window closes
  useEffect(() => {
    const onBeforeUnload = () => {
      const audio = audioRef.current;
      const trackId = currentTrackIdRef.current;
      if (audio && trackId) {
        updateMusicData({
          lastTrackId: trackId,
          lastPosition: Math.floor(audio.currentTime || 0),
        });
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [updateMusicData]);

  const value = useMemo<MusicPlayerValue>(
    () => ({
      folderPath,
      tracks,
      isScanning,
      currentTrack,
      isPlaying,
      currentTime,
      duration,
      shuffle: data.music.shuffle,
      repeat: data.music.repeat,
      volume: data.music.volume,
      muted: data.music.muted,
      likedTrackIds: data.music.likedTrackIds,
      refreshLibrary,
      openMusicFolder,
      playTrack,
      togglePlayPause,
      nextTrack: () => nextTrack(false),
      previousTrack,
      seek,
      toggleShuffle,
      cycleRepeat,
      setVolume,
      toggleMute,
      toggleLike: toggleLikedTrack,
    }),
    [
      folderPath,
      tracks,
      isScanning,
      currentTrack,
      isPlaying,
      currentTime,
      duration,
      data.music.shuffle,
      data.music.repeat,
      data.music.volume,
      data.music.muted,
      data.music.likedTrackIds,
      refreshLibrary,
      openMusicFolder,
      playTrack,
      togglePlayPause,
      nextTrack,
      previousTrack,
      seek,
      toggleShuffle,
      cycleRepeat,
      setVolume,
      toggleMute,
      toggleLikedTrack,
    ],
  );

  return (
    <MusicPlayerContext.Provider value={value}>
      {children}
      {/* Single persistent audio element so playback never stops when switching between Plans, Diary, and Music */}
      <audio
        ref={audioRef}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const audio = e.currentTarget;
          const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
          setDuration(dur);
          if (pendingSeekRef.current !== null) {
            const target = Math.min(pendingSeekRef.current, dur > 1 ? dur - 1 : dur);
            pendingSeekRef.current = null;
            try {
              audio.currentTime = Math.max(0, target);
              setCurrentTime(Math.max(0, target));
            } catch {
              // Ignore seek errors on unloaded media
            }
          }
        }}
        onTimeUpdate={(e) => {
          const time = e.currentTarget.currentTime || 0;
          setCurrentTime(time);
          const whole = Math.floor(time);
          if (
            currentTrackIdRef.current &&
            Math.abs(whole - lastSavedPosRef.current) >= 5
          ) {
            lastSavedPosRef.current = whole;
            updateMusicData({
              lastTrackId: currentTrackIdRef.current,
              lastPosition: whole,
            });
          }
        }}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => nextTrack(true)}
      />
    </MusicPlayerContext.Provider>
  );
}

export function useMusicPlayer(): MusicPlayerValue {
  const ctx = useContext(MusicPlayerContext);
  if (!ctx) {
    throw new Error('useMusicPlayer must be used inside MusicPlayerProvider');
  }
  return ctx;
}

import {
  AudioLines,
  Folder,
  FolderOpen,
  Heart,
  Library,
  Music,
  Pause,
  Play,
  RefreshCw,
  Shuffle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { useMusicPlayer } from '../../store/useMusicPlayer';
import { formatFileSize } from '../../utils/music';

type MusicFilter =
  | { kind: 'all' }
  | { kind: 'liked' }
  | { kind: 'folder'; folder: string };

export function MusicModule() {
  const { searchQuery } = useAppStore();
  const {
    folderPath,
    tracks,
    isScanning,
    currentTrack,
    isPlaying,
    shuffle,
    likedTrackIds,
    refreshLibrary,
    openMusicFolder,
    playTrack,
    togglePlayPause,
    toggleShuffle,
    toggleLike,
  } = useMusicPlayer();

  const [filter, setFilter] = useState<MusicFilter>({ kind: 'all' });

  const normalizedSearch = searchQuery.trim().toLowerCase();

  // Discover subfolders inside music/ as playlist-like collections
  const folders = useMemo(() => {
    const counts = new Map<string, number>();
    for (const track of tracks) {
      if (track.folder) {
        counts.set(track.folder, (counts.get(track.folder) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [tracks]);

  const likedSet = useMemo(() => new Set(likedTrackIds), [likedTrackIds]);
  const likedCount = useMemo(
    () => tracks.filter((t) => likedSet.has(t.id)).length,
    [tracks, likedSet],
  );

  const visibleTracks = useMemo(() => {
    return tracks.filter((t) => {
      if (filter.kind === 'liked' && !likedSet.has(t.id)) return false;
      if (filter.kind === 'folder' && t.folder !== filter.folder) return false;
      if (normalizedSearch) {
        return (
          t.title.toLowerCase().includes(normalizedSearch) ||
          t.artist.toLowerCase().includes(normalizedSearch) ||
          t.folder.toLowerCase().includes(normalizedSearch) ||
          t.fileName.toLowerCase().includes(normalizedSearch)
        );
      }
      return true;
    });
  }, [tracks, filter, likedSet, normalizedSearch]);

  const visibleIds = useMemo(() => visibleTracks.map((t) => t.id), [visibleTracks]);

  const collectionTitle =
    normalizedSearch
      ? `Search: "${searchQuery.trim()}"`
      : filter.kind === 'liked'
        ? 'Liked Songs'
        : filter.kind === 'folder'
          ? filter.folder
          : 'All Songs';

  const isPlayingFromVisible = Boolean(
    isPlaying && currentTrack && visibleIds.includes(currentTrack.id),
  );

  const handleHeroPlay = () => {
    if (visibleTracks.length === 0) return;
    if (currentTrack && visibleIds.includes(currentTrack.id)) {
      togglePlayPause();
      return;
    }
    if (shuffle) {
      const randomIdx = Math.floor(Math.random() * visibleTracks.length);
      playTrack(visibleTracks[randomIdx].id, visibleIds);
    } else {
      playTrack(visibleTracks[0].id, visibleIds);
    }
  };

  return (
    <div className="flex-1 flex min-w-0 min-h-0 overflow-hidden">
      {/* Left Library Sidebar */}
      <aside
        aria-label="Music library"
        className="w-[236px] shrink-0 flex flex-col border-r select-none theme-sidebar"
        style={{
          borderColor: 'var(--win-border)',
        }}
      >
        <div className="p-2.5 space-y-0.5">
          <button
            type="button"
            onClick={() => setFilter({ kind: 'all' })}
            className="relative w-full flex items-center justify-between px-3 py-2 theme-control text-[13px] transition-colors cursor-pointer"
            style={{
              backgroundColor: filter.kind === 'all' ? 'var(--win-bg-hover)' : 'transparent',
              color: 'var(--win-text-primary)',
              fontWeight: filter.kind === 'all' ? 600 : 400,
            }}
          >
            {filter.kind === 'all' && (
              <span
                className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full"
                style={{ backgroundColor: 'var(--win-accent)' }}
              />
            )}
            <span className="inline-flex items-center gap-2.5">
              <Library className="w-4 h-4" style={{ color: 'var(--win-accent)' }} />
              <span>All Songs</span>
            </span>
            <span className="text-xs tabular-nums" style={{ color: 'var(--win-text-secondary)' }}>
              {tracks.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFilter({ kind: 'liked' })}
            className="relative w-full flex items-center justify-between px-3 py-2 theme-control text-[13px] transition-colors cursor-pointer"
            style={{
              backgroundColor: filter.kind === 'liked' ? 'var(--win-bg-hover)' : 'transparent',
              color: 'var(--win-text-primary)',
              fontWeight: filter.kind === 'liked' ? 600 : 400,
            }}
          >
            {filter.kind === 'liked' && (
              <span
                className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full"
                style={{ backgroundColor: 'var(--win-accent)' }}
              />
            )}
            <span className="inline-flex items-center gap-2.5">
              <Heart className="w-4 h-4 text-rose-500" fill={likedCount > 0 ? '#f43f5e' : 'none'} />
              <span>Liked Songs</span>
            </span>
            {likedCount > 0 && (
              <span className="text-xs tabular-nums" style={{ color: 'var(--win-text-secondary)' }}>
                {likedCount}
              </span>
            )}
          </button>
        </div>

        <div className="mx-3 border-t" style={{ borderColor: 'var(--win-border)' }} />

        {/* Subfolders inside music/ */}
        <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
          <div className="px-2 py-1">
            <span
              className="text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--win-text-tertiary)' }}
            >
              Folders
            </span>
          </div>

          {folders.length === 0 ? (
            <p className="px-2.5 py-2 text-[11px] leading-relaxed" style={{ color: 'var(--win-text-tertiary)' }}>
              Subfolders inside <span className="font-mono">music/</span> show up here like playlists.
            </p>
          ) : (
            folders.map((f) => {
              const isActive = filter.kind === 'folder' && filter.folder === f.name;
              return (
                <button
                  key={f.name}
                  type="button"
                  onClick={() => setFilter({ kind: 'folder', folder: f.name })}
                  className="relative w-full flex items-center justify-between px-3 py-2 theme-control text-[13px] transition-colors cursor-pointer"
                  style={{
                    backgroundColor: isActive ? 'var(--win-bg-hover)' : 'transparent',
                    color: 'var(--win-text-primary)',
                    fontWeight: isActive ? 600 : 400,
                  }}
                >
                  {isActive && (
                    <span
                      className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full"
                      style={{ backgroundColor: 'var(--win-accent)' }}
                    />
                  )}
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <Folder className="w-4 h-4 shrink-0" style={{ color: 'var(--win-accent)' }} />
                    <span className="truncate">{f.name}</span>
                  </span>
                  <span className="text-xs tabular-nums" style={{ color: 'var(--win-text-secondary)' }}>
                    {f.count}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Local music folder footer */}
        <div className="p-2.5 border-t space-y-2" style={{ borderColor: 'var(--win-border)' }}>
          <div className="px-1.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--win-text-tertiary)' }}>
              Music Folder
            </div>
            <div
              className="text-[11px] font-mono truncate mt-0.5"
              title={folderPath}
              style={{ color: 'var(--win-text-secondary)' }}
            >
              {folderPath}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => void openMusicFolder()}
              className="inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg border text-[11px] font-medium hover:bg-[var(--win-bg-hover)] cursor-pointer"
              style={{
                backgroundColor: 'var(--win-bg-card)',
                borderColor: 'var(--win-border-strong)',
                color: 'var(--win-text-primary)',
              }}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Open</span>
            </button>

            <button
              type="button"
              onClick={() => void refreshLibrary(false)}
              disabled={isScanning}
              className="inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg border text-[11px] font-medium hover:bg-[var(--win-bg-hover)] cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: 'var(--win-bg-card)',
                borderColor: 'var(--win-border-strong)',
                color: 'var(--win-text-primary)',
              }}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Spotify-style Track Workspace */}
      <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden theme-canvas">
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-5">
          <div className="max-w-5xl mx-auto space-y-5">
            {/* Hero Header */}
            <div
              className="theme-card p-6 border flex flex-wrap items-end justify-between gap-4"
              style={{
                background: 'var(--win-hero-wash)',
                borderColor: 'var(--win-border-strong)',
              }}
            >
              <div className="flex items-center gap-4 min-w-0">
                <div
                  className="w-16 h-16 theme-control flex items-center justify-center shrink-0 shadow-md"
                  style={{
                    background:
                      filter.kind === 'liked'
                        ? 'linear-gradient(135deg, #e11d48 0%, #7c3aed 100%)'
                        : 'var(--win-hero-gradient)',
                    color: filter.kind === 'liked' ? '#ffffff' : 'var(--win-accent-contrast)',
                  }}
                >
                  {filter.kind === 'liked' ? (
                    <Heart className="w-8 h-8 fill-current" />
                  ) : (
                    <Music className="w-8 h-8" />
                  )}
                </div>

                <div className="min-w-0">
                  <span
                    className="text-[11px] font-bold uppercase tracking-wider"
                    style={{ color: 'var(--win-accent-text)' }}
                  >
                    Offline Music Library
                  </span>
                  <h1
                    className="text-2xl font-bold tracking-tight truncate mt-0.5"
                    style={{ color: 'var(--win-text-primary)' }}
                  >
                    {collectionTitle}
                  </h1>
                  <p className="text-xs mt-1" style={{ color: 'var(--win-text-secondary)' }}>
                    {visibleTracks.length} {visibleTracks.length === 1 ? 'song' : 'songs'} · Reading offline from{' '}
                    <span className="font-mono">music/</span>
                  </p>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleHeroPlay}
                  disabled={visibleTracks.length === 0}
                  aria-label={isPlayingFromVisible ? 'Pause playlist' : 'Play playlist'}
                  className="w-12 h-12 rounded-full flex items-center justify-center shadow-md transition-transform hover:scale-105 active:scale-95 disabled:opacity-40 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--win-accent)',
                    color: 'var(--win-accent-contrast)',
                  }}
                >
                  {isPlayingFromVisible ? (
                    <Pause className="w-5 h-5 fill-current" />
                  ) : (
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={toggleShuffle}
                  aria-pressed={shuffle}
                  className="inline-flex items-center justify-center gap-1.5 min-w-[92px] px-3.5 py-2 rounded-full border text-xs font-semibold transition-colors cursor-pointer"
                  style={{
                    backgroundColor: shuffle ? 'var(--win-accent-soft)' : 'var(--win-bg-card)',
                    borderColor: shuffle ? 'var(--win-accent)' : 'var(--win-border-strong)',
                    color: shuffle ? 'var(--win-accent-text)' : 'var(--win-text-primary)',
                  }}
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Shuffle</span>
                </button>

                <button
                  type="button"
                  onClick={() => void refreshLibrary(false)}
                  disabled={isScanning}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border text-xs font-medium hover:bg-[var(--win-bg-hover)] cursor-pointer disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--win-bg-card)',
                    borderColor: 'var(--win-border-strong)',
                    color: 'var(--win-text-primary)',
                  }}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>
            </div>

            {/* Track List or Empty State */}
            {visibleTracks.length === 0 ? (
              <div
                className="flex flex-col items-center justify-center text-center py-14 px-6 theme-card border border-dashed space-y-3"
                style={{
                  borderColor: 'var(--win-border-strong)',
                }}
              >
                <Music className="w-10 h-10 opacity-65" style={{ color: 'var(--win-accent)' }} />
                <div className="space-y-1">
                  <h2 className="text-sm font-semibold" style={{ color: 'var(--win-text-primary)' }}>
                    {normalizedSearch
                      ? 'No matching songs found'
                      : filter.kind === 'liked'
                        ? 'No liked songs yet'
                        : 'Your offline music folder is empty'}
                  </h2>
                  <p className="text-xs max-w-md" style={{ color: 'var(--win-text-secondary)' }}>
                    {normalizedSearch
                      ? 'Try searching for a different title, artist, or folder name.'
                      : filter.kind === 'liked'
                        ? 'Click the heart icon next to any song to save it to Liked Songs.'
                        : 'Drop .mp3, .wav, .flac, .m4a, .ogg, or .aac files into your music folder right next to electron and src, then click Refresh.'}
                  </p>
                </div>

                {filter.kind === 'all' && !normalizedSearch && (
                  <>
                    <div
                      className="px-3 py-1.5 rounded-lg font-mono text-[11px] border max-w-full break-all"
                      style={{
                        backgroundColor: 'var(--win-bg-layer)',
                        borderColor: 'var(--win-border)',
                        color: 'var(--win-text-secondary)',
                      }}
                    >
                      {folderPath}
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => void openMusicFolder()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 theme-control text-xs font-semibold cursor-pointer"
                        style={{
                          backgroundColor: 'var(--win-accent)',
                          color: 'var(--win-accent-contrast)',
                        }}
                      >
                        <FolderOpen className="w-4 h-4" />
                        <span>Open music Folder</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void refreshLibrary(false)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 theme-control border text-xs font-medium hover:bg-[var(--win-bg-hover)] cursor-pointer"
                        style={{
                          backgroundColor: 'var(--win-bg-card)',
                          borderColor: 'var(--win-border-strong)',
                          color: 'var(--win-text-primary)',
                        }}
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Refresh Library</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div
                className="theme-card border overflow-hidden"
                style={{
                  borderColor: 'var(--win-border)',
                }}
              >
                {/* Table Header */}
                <div
                  className="grid grid-cols-[44px_minmax(0,1fr)_140px_72px_72px_44px] items-center gap-2 px-4 py-2.5 border-b text-[11px] font-semibold uppercase tracking-wider"
                  style={{
                    borderColor: 'var(--win-border)',
                    color: 'var(--win-text-tertiary)',
                  }}
                >
                  <span className="text-center">#</span>
                  <span>Title</span>
                  <span>Folder</span>
                  <span>Format</span>
                  <span className="text-right">Size</span>
                  <span />
                </div>

                {/* Track Rows */}
                <div className="divide-y" style={{ borderColor: 'var(--win-border)' }}>
                  {visibleTracks.map((track, idx) => {
                    const isCurrent = currentTrack?.id === track.id;
                    const isTrackPlaying = isCurrent && isPlaying;
                    const liked = likedSet.has(track.id);

                    return (
                      <div
                        key={track.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          if (isCurrent) {
                            togglePlayPause();
                          } else {
                            playTrack(track.id, visibleIds);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            if (isCurrent) {
                              togglePlayPause();
                            } else {
                              playTrack(track.id, visibleIds);
                            }
                          }
                        }}
                        className="group grid grid-cols-[44px_minmax(0,1fr)_140px_72px_72px_44px] items-center gap-2 px-4 py-2.5 transition-colors hover:bg-[var(--win-bg-hover)] cursor-pointer"
                        style={{
                          backgroundColor: isCurrent ? 'var(--win-accent-soft)' : undefined,
                          borderColor: 'var(--win-border)',
                        }}
                      >
                        {/* Index / Playing indicator */}
                        <div className="flex items-center justify-center">
                          {isTrackPlaying ? (
                            <>
                              <AudioLines className="w-4 h-4 group-hover:hidden" style={{ color: 'var(--win-accent-text)' }} />
                              <Pause className="w-4 h-4 hidden group-hover:block fill-current" style={{ color: 'var(--win-accent-text)' }} />
                            </>
                          ) : (
                            <>
                              <span
                                className="text-xs tabular-nums group-hover:hidden"
                                style={{
                                  color: isCurrent ? 'var(--win-accent-text)' : 'var(--win-text-tertiary)',
                                  fontWeight: isCurrent ? 700 : 400,
                                }}
                              >
                                {idx + 1}
                              </span>
                              <Play
                                className="w-4 h-4 hidden group-hover:block fill-current"
                                style={{ color: isCurrent ? 'var(--win-accent-text)' : 'var(--win-text-primary)' }}
                              />
                            </>
                          )}
                        </div>

                        {/* Title & Artist */}
                        <div className="min-w-0">
                          <div
                            className="text-[13.5px] font-medium truncate"
                            style={{
                              color: isCurrent ? 'var(--win-accent-text)' : 'var(--win-text-primary)',
                            }}
                          >
                            {track.title}
                          </div>
                          <div
                            className="text-[11.5px] truncate"
                            style={{ color: 'var(--win-text-secondary)' }}
                          >
                            {track.artist}
                          </div>
                        </div>

                        {/* Folder */}
                        <div
                          className="text-xs truncate"
                          style={{ color: 'var(--win-text-secondary)' }}
                        >
                          {track.folder || 'music'}
                        </div>

                        {/* Format badge */}
                        <div>
                          <span
                            className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold"
                            style={{
                              backgroundColor: 'var(--win-bg-subtle)',
                              color: 'var(--win-text-secondary)',
                            }}
                          >
                            {track.extension}
                          </span>
                        </div>

                        {/* File size */}
                        <div
                          className="text-xs text-right tabular-nums"
                          style={{ color: 'var(--win-text-tertiary)' }}
                        >
                          {formatFileSize(track.fileSize)}
                        </div>

                        {/* Like button */}
                        <div className="flex justify-center">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleLike(track.id);
                            }}
                            aria-label={liked ? `Unlike ${track.title}` : `Like ${track.title}`}
                            className={`p-1.5 rounded-md transition-opacity hover:bg-[var(--win-bg-hover)] cursor-pointer ${
                              liked ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                            }`}
                            style={{ color: liked ? 'var(--win-accent-text)' : 'var(--win-text-secondary)' }}
                          >
                            <Heart className="w-4 h-4" fill={liked ? 'currentColor' : 'none'} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

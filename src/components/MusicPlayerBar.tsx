import {
  Disc3,
  Heart,
  ListMusic,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useMusicPlayer } from '../store/useMusicPlayer';
import { formatDuration } from '../utils/music';

export function MusicPlayerBar() {
  const { activeModule, setActiveModule } = useAppStore();
  const {
    tracks,
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    shuffle,
    repeat,
    volume,
    muted,
    likedTrackIds,
    togglePlayPause,
    nextTrack,
    previousTrack,
    seek,
    toggleShuffle,
    cycleRepeat,
    setVolume,
    toggleMute,
    toggleLike,
  } = useMusicPlayer();

  const hasTracks = tracks.length > 0;
  const isLiked = currentTrack ? likedTrackIds.includes(currentTrack.id) : false;
  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const effectiveVolume = muted ? 0 : volume;

  const VolumeIcon = effectiveVolume === 0 ? VolumeX : effectiveVolume < 0.5 ? Volume1 : Volume2;

  return (
    <footer
      aria-label="Music player bar"
      className="h-[76px] shrink-0 border-t px-4 flex items-center justify-between gap-4 select-none"
      style={{
        backgroundColor: 'var(--win-bg-layer)',
        borderColor: 'var(--win-border-strong)',
      }}
    >
      {/* Left: Now Playing Info (shortcut to Music section) */}
      <div className="flex items-center gap-3 w-[28%] min-w-[180px] max-w-[320px]">
        <button
          type="button"
          onClick={() => setActiveModule('music')}
          title="Open Music section"
          className="flex items-center gap-3 min-w-0 text-left group cursor-pointer"
        >
          <div
            className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-105"
            style={{
              background: currentTrack ? 'var(--music-gradient)' : 'var(--win-bg-subtle)',
              color: currentTrack ? 'var(--music-accent-contrast)' : 'var(--win-text-tertiary)',
            }}
          >
            <Disc3 className={`w-5 h-5 ${isPlaying ? 'animate-spin' : ''}`} style={{ animationDuration: '6s' }} />
          </div>

          <div className="min-w-0">
            <div
              className="text-[13px] font-semibold truncate group-hover:underline"
              style={{ color: 'var(--win-text-primary)' }}
            >
              {currentTrack ? currentTrack.title : 'Offline Music Player'}
            </div>
            <div
              className="text-[11px] truncate"
              style={{ color: 'var(--win-text-secondary)' }}
            >
              {currentTrack
                ? currentTrack.artist
                : hasTracks
                  ? `${tracks.length} songs ready`
                  : 'Add songs to music folder'}
            </div>
          </div>
        </button>

        {currentTrack && (
          <button
            type="button"
            onClick={() => toggleLike(currentTrack.id)}
            aria-label={isLiked ? 'Remove from Liked Songs' : 'Add to Liked Songs'}
            title={isLiked ? 'Liked' : 'Like song'}
            className="p-1.5 rounded-md hover:bg-[var(--win-bg-hover)] cursor-pointer shrink-0"
            style={{ color: isLiked ? 'var(--music-accent-text)' : 'var(--win-text-tertiary)' }}
          >
            <Heart className="w-4 h-4" fill={isLiked ? 'currentColor' : 'none'} />
          </button>
        )}
      </div>

      {/* Center: Playback controls + seek bar */}
      <div className="flex-1 max-w-[540px] flex flex-col items-center gap-1.5 min-w-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleShuffle}
            aria-label="Toggle shuffle"
            aria-pressed={shuffle}
            title={shuffle ? 'Shuffle: On' : 'Shuffle: Off'}
            className="relative p-1.5 rounded-full transition-colors hover:bg-[var(--win-bg-hover)] cursor-pointer"
            style={{ color: shuffle ? 'var(--music-accent-text)' : 'var(--win-text-secondary)' }}
          >
            <Shuffle className="w-4 h-4" />
            {shuffle && (
              <span
                className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full"
                style={{ backgroundColor: 'var(--music-accent)' }}
              />
            )}
          </button>

          <button
            type="button"
            onClick={previousTrack}
            disabled={!hasTracks}
            aria-label="Previous song"
            title="Previous song"
            className="p-1.5 rounded-full transition-colors hover:bg-[var(--win-bg-hover)] disabled:opacity-35 cursor-pointer"
            style={{ color: 'var(--win-text-primary)' }}
          >
            <SkipBack className="w-4 h-4 fill-current" />
          </button>

          <button
            type="button"
            onClick={togglePlayPause}
            disabled={!hasTracks}
            aria-label={isPlaying ? 'Pause music' : 'Play music'}
            title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            className="w-9 h-9 rounded-full flex items-center justify-center transition-transform active:scale-95 disabled:opacity-55 cursor-pointer shadow-sm"
            style={{
              backgroundColor: 'var(--music-accent)',
              color: 'var(--music-accent-contrast)',
            }}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={nextTrack}
            disabled={!hasTracks}
            aria-label="Next song"
            title="Next song"
            className="p-1.5 rounded-full transition-colors hover:bg-[var(--win-bg-hover)] disabled:opacity-35 cursor-pointer"
            style={{ color: 'var(--win-text-primary)' }}
          >
            <SkipForward className="w-4 h-4 fill-current" />
          </button>

          <button
            type="button"
            onClick={cycleRepeat}
            aria-label={`Repeat mode: ${repeat}`}
            title={
              repeat === 'off'
                ? 'Repeat: Off'
                : repeat === 'all'
                  ? 'Repeat: All'
                  : 'Repeat: One'
            }
            className="relative p-1.5 rounded-full transition-colors hover:bg-[var(--win-bg-hover)] cursor-pointer"
            style={{ color: repeat !== 'off' ? 'var(--music-accent-text)' : 'var(--win-text-secondary)' }}
          >
            {repeat === 'one' ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
            {repeat !== 'off' && (
              <span
                className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full"
                style={{ backgroundColor: 'var(--music-accent)' }}
              />
            )}
          </button>
        </div>

        {/* Progress bar */}
        <div className="w-full flex items-center gap-2">
          <span
            className="text-[10.5px] tabular-nums w-9 text-right shrink-0"
            style={{ color: 'var(--win-text-tertiary)' }}
          >
            {formatDuration(currentTime)}
          </span>

          <div className="relative flex-1 h-4 flex items-center group">
            <div
              className="w-full h-1 rounded-full overflow-hidden"
              style={{ backgroundColor: 'var(--win-border-strong)' }}
            >
              <div
                className="h-full rounded-full transition-[width] duration-100"
                style={{
                  width: `${progressPercent}%`,
                  backgroundColor: 'var(--music-accent)',
                }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.5}
              value={duration > 0 ? Math.min(currentTime, duration) : 0}
              disabled={!currentTrack || duration <= 0}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Seek track position"
              className="absolute inset-0 w-full opacity-0 cursor-pointer disabled:cursor-default"
            />
          </div>

          <span
            className="text-[10.5px] tabular-nums w-9 shrink-0"
            style={{ color: 'var(--win-text-tertiary)' }}
          >
            {formatDuration(duration)}
          </span>
        </div>
      </div>

      {/* Right: Volume + Music Library Shortcut */}
      <div className="flex items-center justify-end gap-2.5 w-[24%] min-w-[140px] max-w-[240px]">
        {activeModule !== 'music' && (
          <button
            type="button"
            onClick={() => setActiveModule('music')}
            title="Open Music library"
            aria-label="Open Music library"
            className="p-1.5 rounded-md hover:bg-[var(--win-bg-hover)] cursor-pointer"
            style={{ color: 'var(--win-text-secondary)' }}
          >
            <ListMusic className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? 'Unmute' : 'Mute'}
          title={muted ? 'Unmute' : 'Mute'}
          className="p-1.5 rounded-md hover:bg-[var(--win-bg-hover)] cursor-pointer"
          style={{ color: 'var(--win-text-secondary)' }}
        >
          <VolumeIcon className="w-4 h-4" />
        </button>

        <div className="relative w-24 h-4 flex items-center">
          <div
            className="w-full h-1 rounded-full overflow-hidden"
            style={{ backgroundColor: 'var(--win-border-strong)' }}
          >
            <div
              className="h-full rounded-full"
              style={{
                width: `${effectiveVolume * 100}%`,
                backgroundColor: 'var(--music-accent)',
              }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={effectiveVolume}
            onChange={(e) => setVolume(Number(e.target.value))}
            aria-label="Volume"
            className="absolute inset-0 w-full opacity-0 cursor-pointer"
          />
        </div>
      </div>
    </footer>
  );
}

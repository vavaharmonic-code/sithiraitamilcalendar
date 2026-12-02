import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Heart,
  Loader2,
  Menu,
  Music,
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { triggerHaptic } from '../utils/haptics';

export type BakthiDeityFilter =
  | 'all'
  | 'vinayagar'
  | 'murugan'
  | 'shiva'
  | 'amman'
  | 'perumal'
  | 'hanuman'
  | 'kaaval'
  | 'nadaswaram';

export interface BakthiSongClientItem {
  id: string;
  category: Exclude<BakthiDeityFilter, 'all'>;
  trackNumber: number;
  titleTa: string;
  titleEn: string;
  fileName: string;
  streamUrl: string;
}

export interface BakthiPlaybackSnapshot {
  song: BakthiSongClientItem | null;
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  duration: number;
  togglePlay: () => void;
  playNext: () => void;
  stopAndClose: () => void;
}

interface BakthiAudioPlayerProps {
  category: BakthiDeityFilter;
  onToast?: (msg: string) => void;
  onActiveCategoryChange?: (activeCategory: Exclude<BakthiDeityFilter, 'all'> | null) => void;
  onPlaybackChange?: (snapshot: BakthiPlaybackSnapshot) => void;
}

const FAVORITES_STORAGE_KEY = 'sithirai_bakthi_favorites_v1';
const songsClientCache = new Map<BakthiDeityFilter, BakthiSongClientItem[]>();

function loadFavorites(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export const BakthiAudioPlayer: React.FC<BakthiAudioPlayerProps> = ({
  category,
  onToast,
  onActiveCategoryChange,
  onPlaybackChange,
}) => {
  const { isEn, t } = useLanguage();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const onToastRef = useRef(onToast);
  onToastRef.current = onToast;
  const onActiveCategoryChangeRef = useRef(onActiveCategoryChange);
  onActiveCategoryChangeRef.current = onActiveCategoryChange;
  const onPlaybackChangeRef = useRef(onPlaybackChange);
  onPlaybackChangeRef.current = onPlaybackChange;

  // Songs currently displayed in the selected deity tab
  const [songs, setSongs] = useState<BakthiSongClientItem[]>(
    () => songsClientCache.get(category) ?? []
  );
  const [loadingList, setLoadingList] = useState<boolean>(
    () => !songsClientCache.has(category)
  );
  const [listError, setListError] = useState<string | null>(null);

  // Active playback queue & song (persists smoothly when user switches deity tabs or app sections)
  const [playingQueue, setPlayingQueue] = useState<BakthiSongClientItem[]>([]);
  const [playingIndex, setPlayingIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showPlaylist, setShowPlaylist] = useState(true);
  const [favorites, setFavorites] = useState<string[]>(loadFavorites);

  const loadedSong = playingIndex >= 0 ? (playingQueue[playingIndex] ?? null) : null;
  const displaySong = loadedSong ?? songs[0] ?? null;
  const displayQueue = loadedSong ? playingQueue : songs;
  const displayIndex = loadedSong ? playingIndex : songs.length > 0 ? 0 : -1;

  const songsRef = useRef(songs);
  songsRef.current = songs;
  const playingQueueRef = useRef(playingQueue);
  playingQueueRef.current = playingQueue;
  const playingIndexRef = useRef(playingIndex);
  playingIndexRef.current = playingIndex;
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  // Notify parent of active song's deity category
  useEffect(() => {
    onActiveCategoryChangeRef.current?.(displaySong?.category ?? null);
  }, [displaySong?.category]);

  // Persist favorites
  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore storage errors
    }
  }, [favorites]);

  // Fetch songs ONLY when deity category changes — NEVER interrupt an actively playing song
  useEffect(() => {
    let cancelled = false;

    const applyList = (list: BakthiSongClientItem[]) => {
      setSongs(list);
      // Only reset player display if nothing is currently loaded/playing
      if (!isPlayingRef.current && playingIndexRef.current < 0) {
        setCurrentTime(0);
        setDuration(0);
      }
    };

    const cached = songsClientCache.get(category);
    if (cached) {
      setLoadingList(false);
      setListError(null);
      applyList(cached);
      return;
    }

    setLoadingList(true);
    setListError(null);

    fetch(`/api/bakthi/songs?category=${encodeURIComponent(category)}`, {
      cache: 'no-store',
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('Failed to load songs');
        return (await res.json()) as { songs?: BakthiSongClientItem[] };
      })
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data.songs) ? data.songs : [];
        songsClientCache.set(category, list);
        applyList(list);
      })
      .catch(() => {
        if (cancelled) return;
        setSongs([]);
        setListError('load_error');
      })
      .finally(() => {
        if (!cancelled) setLoadingList(false);
      });

    return () => {
      cancelled = true;
    };
  }, [category]);

  // Play a specific track from a given queue immediately inside the user click gesture
  const playFromQueue = useCallback((queue: BakthiSongClientItem[], index: number) => {
    const target = queue[index];
    const audio = audioRef.current;
    if (!target || !audio) return;

    setPlayingQueue(queue);
    setPlayingIndex(index);
    playingQueueRef.current = queue;
    playingIndexRef.current = index;
    setCurrentTime(0);
    setDuration(0);
    setIsBuffering(true);

    audio.pause();
    audio.src = target.streamUrl;
    audio.currentTime = 0;

    const p = audio.play();
    if (p && typeof p.catch === 'function') {
      p.catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setIsPlaying(false);
        setIsBuffering(false);
        onToastRef.current?.(
          'பாடலை இயக்க முடியவில்லை. மீண்டும் Play பொத்தானைத் தொடவும்.'
        );
      });
    }
  }, []);

  const handleTogglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    triggerHaptic('light');

    const currentQueue =
      playingIndexRef.current >= 0 && playingQueueRef.current.length > 0
        ? playingQueueRef.current
        : songsRef.current;
    const currentIdx = playingIndexRef.current >= 0 ? playingIndexRef.current : 0;
    const current = currentQueue[currentIdx];
    if (!current) return;

    if (audio.paused) {
      if (playingIndexRef.current < 0) {
        setPlayingQueue(currentQueue);
        setPlayingIndex(currentIdx);
        playingQueueRef.current = currentQueue;
        playingIndexRef.current = currentIdx;
      }

      const expectedPath = current.streamUrl;
      if (
        !audio.getAttribute('src') ||
        audio.error ||
        (!audio.currentSrc.endsWith(expectedPath) && !audio.src.endsWith(expectedPath))
      ) {
        audio.src = expectedPath;
      }
      setIsBuffering(true);
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch((err: unknown) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setIsPlaying(false);
          setIsBuffering(false);
          onToastRef.current?.(
            'பாடலை இயக்க முடியவில்லை. மீண்டும் தொடவும்.'
          );
        });
      }
    } else {
      audio.pause();
    }
  }, []);

  const handleSelectTrack = useCallback(
    (index: number) => {
      triggerHaptic('light');
      const list = songsRef.current;
      const target = list[index];
      if (!target) return;

      const currentLoaded =
        playingIndexRef.current >= 0
          ? playingQueueRef.current[playingIndexRef.current]
          : null;

      if (currentLoaded && currentLoaded.id === target.id) {
        handleTogglePlay();
        return;
      }
      playFromQueue(list, index);
    },
    [handleTogglePlay, playFromQueue]
  );

  const handlePrev = useCallback(() => {
    const queue =
      playingIndexRef.current >= 0 && playingQueueRef.current.length > 0
        ? playingQueueRef.current
        : songsRef.current;
    if (queue.length === 0) return;
    triggerHaptic('light');
    const audio = audioRef.current;
    if (audio && audio.currentTime > 4) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    const baseIdx = playingIndexRef.current >= 0 ? playingIndexRef.current : 0;
    const prevIdx = (baseIdx - 1 + queue.length) % queue.length;
    playFromQueue(queue, prevIdx);
  }, [playFromQueue]);

  const handleNext = useCallback(() => {
    const queue =
      playingIndexRef.current >= 0 && playingQueueRef.current.length > 0
        ? playingQueueRef.current
        : songsRef.current;
    if (queue.length === 0) return;
    triggerHaptic('light');
    const baseIdx = playingIndexRef.current >= 0 ? playingIndexRef.current : 0;
    const nextIdx = (baseIdx + 1) % queue.length;
    playFromQueue(queue, nextIdx);
  }, [playFromQueue]);

  const handleStopAndClose = useCallback(() => {
    triggerHaptic('light');
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.currentTime = 0;
    }
    setPlayingQueue([]);
    setPlayingIndex(-1);
    playingQueueRef.current = [];
    playingIndexRef.current = -1;
    setIsPlaying(false);
    setIsBuffering(false);
    setCurrentTime(0);
    setDuration(0);
  }, []);

  // Broadcast playback snapshot to App.tsx for the cross-section mini-player
  useEffect(() => {
    onPlaybackChangeRef.current?.({
      song: loadedSong,
      isPlaying,
      isBuffering,
      currentTime,
      duration,
      togglePlay: handleTogglePlay,
      playNext: handleNext,
      stopAndClose: handleStopAndClose,
    });
  }, [
    loadedSong,
    isPlaying,
    isBuffering,
    currentTime,
    duration,
    handleTogglePlay,
    handleNext,
    handleStopAndClose,
  ]);

  // Wire MediaSession API for native lock-screen & OS media controls while browsing
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || !loadedSong) {
      return;
    }
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: isEn ? loadedSong.titleEn : loadedSong.titleTa,
        artist: isEn ? 'Sithirai Bakthi Paadal' : 'சித்திரை பக்தி பாடல்',
        album: isEn ? 'Sithirai Tamil Calendar' : 'சித்திரை தமிழ் நாட்காட்டி',
      });
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
      navigator.mediaSession.setActionHandler('play', () => handleTogglePlay());
      navigator.mediaSession.setActionHandler('pause', () => handleTogglePlay());
      navigator.mediaSession.setActionHandler('previoustrack', () => handlePrev());
      navigator.mediaSession.setActionHandler('nexttrack', () => handleNext());
    } catch {
      // MediaSession not supported in some webviews
    }
  }, [loadedSong, isPlaying, isEn, handleTogglePlay, handlePrev, handleNext]);

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextSec = Number(e.target.value);
    if (audioRef.current && Number.isFinite(nextSec)) {
      audioRef.current.currentTime = nextSec;
      setCurrentTime(nextSec);
    }
  };

  const handleToggleFavorite = () => {
    if (!displaySong) return;
    triggerHaptic('light');
    setFavorites((prev) => {
      const exists = prev.includes(displaySong.id);
      if (exists) {
        return prev.filter((id) => id !== displaySong.id);
      }
      onToastRef.current?.(t('விருப்பப் பாடலில் சேர்க்கப்பட்டது', 'Added to favorites'));
      return [...prev, displaySong.id];
    });
  };

  const isFavorite = displaySong ? favorites.includes(displaySong.id) : false;
  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="space-y-3.5">
      {/* Permanently mounted audio element (kept alive across tab switches) */}
      <audio
        ref={audioRef}
        preload="none"
        playsInline
        onPlay={() => {
          setIsPlaying(true);
          setIsBuffering(false);
        }}
        onPause={() => {
          setIsPlaying(false);
          setIsBuffering(false);
        }}
        onWaiting={() => setIsBuffering(true)}
        onPlaying={() => {
          setIsPlaying(true);
          setIsBuffering(false);
        }}
        onCanPlay={() => setIsBuffering(false)}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onDurationChange={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onTimeUpdate={(e) => {
          setCurrentTime(e.currentTarget.currentTime);
        }}
        onEnded={() => {
          const queue =
            playingIndexRef.current >= 0 && playingQueueRef.current.length > 0
              ? playingQueueRef.current
              : songsRef.current;
          if (queue.length > 0) {
            const baseIdx = playingIndexRef.current >= 0 ? playingIndexRef.current : 0;
            const nextIdx = (baseIdx + 1) % queue.length;
            playFromQueue(queue, nextIdx);
          }
        }}
        onError={(e) => {
          if (!e.currentTarget.getAttribute('src')) return;
          if (playingIndexRef.current < 0 || !playingQueueRef.current[playingIndexRef.current]) {
            return;
          }
          setIsPlaying(false);
          setIsBuffering(false);
          onToastRef.current?.(
            t(
              'இந்தப் பாடலை இப்போது இயக்க முடியவில்லை. அடுத்த பாடலைத் தேர்வு செய்க.',
              'Unable to play this track right now. Please try another song.'
            )
          );
        }}
      />

      {loadingList ? (
        <div className="max-w-2xl mx-auto rounded-[24px] bg-[#0F0E0D] dark:bg-[#F3F1ED]/95 p-8 flex flex-col items-center justify-center gap-2.5 text-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#F59E0B] dark:text-[#14110E]" />
          <p className="text-xs sm:text-sm font-semibold text-[#DCD4CA] dark:text-stone-700">
            {t('பக்தி பாடல்கள் ஏற்றப்படுகின்றன...', 'Loading devotional songs...')}
          </p>
        </div>
      ) : listError ? (
        <div className="max-w-2xl mx-auto rounded-[24px] bg-[#0F0E0D] dark:bg-[#F3F1ED]/95 p-6 text-center">
          <p className="text-xs sm:text-sm font-semibold text-rose-300 dark:text-rose-700">
            {t(
              'பாடல்கள் பட்டியலை ஏற்ற முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
              'Could not load devotional songs right now. Please try again.'
            )}
          </p>
        </div>
      ) : songs.length === 0 ? (
        <div className="max-w-2xl mx-auto rounded-[24px] bg-[#24201C]/95 dark:bg-[#F3F1ED]/95 p-6 sm:p-8 text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 dark:bg-amber-100 text-[#F59E0B] dark:text-amber-700 flex items-center justify-center">
            <Music className="w-7 h-7" />
          </div>
          <h4 className="text-sm sm:text-base font-bold text-[#F8F4EE] dark:text-[#14110E]">
            {t('பக்தி பாடல்கள் விரைவில் சேர்க்கப்படும்', 'Devotional Songs Coming Soon')}
          </h4>
          <p className="text-xs sm:text-sm text-[#B8ABA0] dark:text-stone-600 max-w-md mx-auto leading-relaxed">
            {t(
              'இந்தப் பிரிவிற்கான பக்தி பாடல்கள் விரைவில் இங்கே சேர்க்கப்படும். அதுவரை பிற தெய்வப் பாடல்களையும் நாதஸ்வர இசையையும் கேட்டு மகிழலாம்.',
              'Devotional songs for this collection will be added here soon. In the meantime, you can enjoy the other available deity collections and Nadaswaram.'
            )}
          </p>
        </div>
      ) : (
        <div className="max-w-2xl mx-auto space-y-2.5">
          {/* Compact Slim Rounded Audio Player Bar (clean, no thumbnail) */}
          {displaySong && (
            <div className="rounded-2xl bg-[#0E0E0E] dark:bg-[#F5F4F2]/95 text-white dark:text-[#111111] shadow-sm px-3.5 py-2.5 sm:px-4 sm:py-3">
              <div className="min-w-0 space-y-2">
                {/* Compact Single-Row Song Title & Time */}
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="min-w-0 flex items-baseline gap-2">
                      <p className="text-xs sm:text-sm font-extrabold leading-tight truncate">
                        {isEn ? displaySong.titleEn : displaySong.titleTa}
                      </p>
                      {displaySong.titleTa !== displaySong.titleEn && (
                        <span className="hidden sm:inline text-[11px] text-white/55 dark:text-stone-500 truncate">
                          {isEn ? displaySong.titleTa : displaySong.titleEn}
                        </span>
                      )}
                    </div>
                    <span className="text-[10.5px] sm:text-[11px] font-mono-tabular font-semibold text-white/65 dark:text-stone-500 shrink-0">
                      {displayIndex >= 0 ? `${displayIndex + 1}/${displayQueue.length} · ` : ''}
                      {duration > 0
                        ? `${formatDuration(currentTime)} / ${formatDuration(duration)}`
                        : formatDuration(currentTime)}
                    </span>
                  </div>

                  {/* Slim High-Contrast Progress Slider */}
                  <div className="relative flex items-center h-3.5">
                    <div className="w-full h-1 rounded-full bg-white/25 dark:bg-stone-300 overflow-hidden pointer-events-none">
                      <div
                        className="h-full rounded-full bg-white dark:bg-[#111111] transition-[width] duration-150"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                    <div
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-white dark:bg-[#111111] shadow-xs pointer-events-none"
                      style={{ left: `${progressPercent}%` }}
                    />
                    <input
                      type="range"
                      min={0}
                      max={duration > 0 ? duration : 100}
                      step={0.5}
                      value={duration > 0 ? currentTime : 0}
                      onChange={handleSeek}
                      aria-label={t('பாடல் நேரம்', 'Seek audio position')}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                  </div>

                  {/* Compact 5-Control Row: Playlist Menu · Prev · Circle Play/Pause · Next · Heart */}
                  <div className="flex items-center justify-between max-w-md mx-auto px-1">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setShowPlaylist((prev) => !prev);
                      }}
                      aria-label={t('பாடல்கள் பட்டியல்', 'Toggle song list')}
                      title={t('பாடல்கள் பட்டியல்', 'Song list')}
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-opacity cursor-pointer ${
                        showPlaylist
                          ? 'text-white dark:text-[#111111]'
                          : 'text-white/55 hover:text-white dark:text-stone-400 dark:hover:text-[#111111]'
                      }`}
                    >
                      <Menu className="w-[18px] h-[18px] stroke-[2.25]" />
                    </button>

                    <button
                      type="button"
                      onClick={handlePrev}
                      aria-label={t('முந்தைய பாடல்', 'Previous song')}
                      title={t('முந்தைய பாடல்', 'Previous')}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-white hover:opacity-80 dark:text-[#111111] dark:hover:opacity-75 transition-opacity active:scale-90 cursor-pointer"
                    >
                      <SkipBack className="w-[18px] h-[18px] fill-current" />
                    </button>

                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      aria-label={isPlaying ? t('நிறுத்து', 'Pause') : t('இசை', 'Play')}
                      className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white text-[#0E0E0E] dark:bg-[#111111] dark:text-white hover:scale-[1.03] active:scale-95 shadow-sm flex items-center justify-center transition-all cursor-pointer"
                    >
                      {isBuffering ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : isPlaying ? (
                        <Pause className="w-5 h-5 fill-current" />
                      ) : (
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleNext}
                      aria-label={t('அடுத்த பாடல்', 'Next song')}
                      title={t('அடுத்த பாடல்', 'Next')}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-white hover:opacity-80 dark:text-[#111111] dark:hover:opacity-75 transition-opacity active:scale-90 cursor-pointer"
                    >
                      <SkipForward className="w-[18px] h-[18px] fill-current" />
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleFavorite}
                      aria-label={t('விருப்பம்', 'Favorite song')}
                      title={t('விருப்பம்', 'Favorite')}
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform active:scale-90 cursor-pointer ${
                        isFavorite
                          ? 'text-rose-500'
                          : 'text-white hover:opacity-80 dark:text-[#111111] dark:hover:opacity-75'
                      }`}
                    >
                      <Heart className={`w-[18px] h-[18px] stroke-[2.25] ${isFavorite ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>
            </div>
          )}

          {/* Expanded Song List showing more songs & full details */}
          {showPlaylist && (
            <div className="rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-2 sm:p-2.5 space-y-1 max-h-[540px] overflow-y-auto panchangam-scroll">
              <div className="flex items-center justify-between px-2 py-1 text-[11px] font-bold text-[#B8ABA0] dark:text-stone-600">
                <span>{t('பாடல்கள் பட்டியல்', 'Songs List')}</span>
                <span className="font-mono-tabular">
                  {songs.length} {t('பாடல்கள்', 'Songs')}
                </span>
              </div>

              {songs.map((song, idx) => {
                const isActive = loadedSong
                  ? loadedSong.id === song.id
                  : idx === 0 && displaySong?.id === song.id;
                const isTrackPlaying = Boolean(loadedSong && loadedSong.id === song.id && isPlaying);
                const isFav = favorites.includes(song.id);
                return (
                  <button
                    key={song.id}
                    type="button"
                    onClick={() => handleSelectTrack(idx)}
                    className={`w-full min-h-[44px] px-2.5 py-1.5 rounded-xl flex items-center gap-2.5 text-left transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#0E0E0E] text-white dark:bg-[#111111] dark:text-white shadow-xs'
                        : 'hover:bg-white/5 dark:hover:bg-black/5 text-[#F8F4EE] dark:text-[#14110E]'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 font-mono-tabular text-[11px] font-extrabold ${
                        isActive
                          ? 'bg-white text-[#0E0E0E]'
                          : 'bg-[#171411] dark:bg-white text-[#B8ABA0] dark:text-stone-600'
                      }`}
                    >
                      {isActive && isBuffering ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : isTrackPlaying ? (
                        <Pause className="w-3.5 h-3.5 fill-current" />
                      ) : isActive ? (
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                      ) : (
                        String(song.trackNumber).padStart(2, '0')
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm font-bold leading-snug truncate">
                        {isEn ? song.titleEn : song.titleTa}
                      </p>
                      {song.titleTa !== song.titleEn && (
                        <p
                          className={`text-[11px] truncate ${
                            isActive
                              ? 'text-white/70'
                              : 'text-[#B8ABA0] dark:text-stone-500'
                          }`}
                        >
                          {isEn ? song.titleTa : song.titleEn}
                        </p>
                      )}
                    </div>

                    {isTrackPlaying && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/15 text-amber-300 shrink-0">
                        {t('ஒலிக்கிறது', 'Playing')}
                      </span>
                    )}

                    {isFav && (
                      <Heart className="w-3.5 h-3.5 text-rose-500 fill-current shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

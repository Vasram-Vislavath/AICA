import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  CURATED_STUDY_TRACKS,
  parseYouTubeUrl,
} from '../utils/musicHelpers';
import {
  StudyMusicLanguage,
  StudyMusicMood,
  StudyMusicTrack,
} from '../types/aica';

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          width?: number | string;
          height?: number | string;
          videoId?: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (ev: { target: YTPlayerInstance }) => void;
            onStateChange?: (ev: { data: number; target: YTPlayerInstance }) => void;
            onError?: (ev: { data: number }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState?: {
        UNSTARTED: number;
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
        CUED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  loadVideoById: (videoId: string) => void;
  cueVideoById: (videoId: string) => void;
  loadPlaylist: (opts: { listType: 'playlist'; list: string; index?: number }) => void;
  cuePlaylist: (opts: { listType: 'playlist'; list: string; index?: number }) => void;
  nextVideo: () => void;
  previousVideo: () => void;
  destroy: () => void;
}

const MUSIC_PREFS_KEY = 'aica_study_music_v1';

interface StoredMusicPrefs {
  mood: StudyMusicMood;
  language: StudyMusicLanguage;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeatMode: 'off' | 'all' | 'one';
  favorites: StudyMusicTrack[];
  customTracks: StudyMusicTrack[];
}

const DEFAULT_MUSIC_PREFS: StoredMusicPrefs = {
  mood: 'Deep Focus',
  language: 'Instrumental / No Lyrics',
  volume: 65,
  muted: false,
  shuffle: false,
  repeatMode: 'all',
  favorites: [],
  customTracks: [],
};

function loadMusicPrefs(): StoredMusicPrefs {
  try {
    const raw = localStorage.getItem(MUSIC_PREFS_KEY);
    if (!raw) return DEFAULT_MUSIC_PREFS;
    const parsed = JSON.parse(raw) as Partial<StoredMusicPrefs>;
    return {
      ...DEFAULT_MUSIC_PREFS,
      ...parsed,
      volume: typeof parsed.volume === 'number' ? Math.min(100, Math.max(0, parsed.volume)) : 65,
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
      customTracks: Array.isArray(parsed.customTracks) ? parsed.customTracks : [],
    };
  } catch {
    return DEFAULT_MUSIC_PREFS;
  }
}

export interface MusicContextValue {
  panelOpen: boolean;
  setPanelOpen: (open: boolean) => void;
  miniExpanded: boolean;
  setMiniExpanded: (expanded: boolean) => void;
  mood: StudyMusicMood;
  setMood: (mood: StudyMusicMood) => void;
  language: StudyMusicLanguage;
  setLanguage: (lang: StudyMusicLanguage) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  tracks: StudyMusicTrack[];
  queue: StudyMusicTrack[];
  favorites: StudyMusicTrack[];
  currentTrack: StudyMusicTrack | null;
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeatMode: 'off' | 'all' | 'one';
  loadingTracks: boolean;
  sourceMode: 'youtube_api' | 'curated' | 'curated_fallback';
  searchNotice: string | null;
  playerError: string | null;
  playerHostRef: React.RefObject<HTMLDivElement | null>;
  searchMusic: (override?: { mood?: StudyMusicMood; language?: StudyMusicLanguage; query?: string }) => Promise<void>;
  playTrack: (track: StudyMusicTrack, customQueue?: StudyMusicTrack[]) => void;
  togglePlayPause: () => void;
  nextTrack: () => void;
  previousTrack: () => void;
  seekTo: (seconds: number) => void;
  seekBy: (deltaSeconds: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  toggleFavorite: (track: StudyMusicTrack) => void;
  isFavorite: (trackId: string) => boolean;
  addCustomUrl: (url: string) => Promise<{ ok: boolean; error?: string }>;
  closePlayerDock: () => void;
}

const MusicContext = createContext<MusicContextValue | null>(null);

let ytScriptPromise: Promise<void> | null = null;

function ensureYouTubeIframeApi(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT?.Player) return Promise.resolve();
  if (ytScriptPromise) return ytScriptPromise;

  ytScriptPromise = new Promise<void>((resolve) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevReady?.();
      resolve();
    };
    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    } else if (window.YT?.Player) {
      resolve();
    }
  });
  return ytScriptPromise;
}

export const MusicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialPrefs = useMemo(() => loadMusicPrefs(), []);

  const [panelOpen, setPanelOpen] = useState(false);
  const [miniExpanded, setMiniExpanded] = useState(true);
  const [mood, setMood] = useState<StudyMusicMood>(initialPrefs.mood);
  const [language, setLanguage] = useState<StudyMusicLanguage>(initialPrefs.language);
  const [searchQuery, setSearchQuery] = useState('');

  const [tracks, setTracks] = useState<StudyMusicTrack[]>(() => [
    ...initialPrefs.customTracks,
    ...CURATED_STUDY_TRACKS,
  ]);
  const [queue, setQueue] = useState<StudyMusicTrack[]>(() => CURATED_STUDY_TRACKS);
  const [favorites, setFavorites] = useState<StudyMusicTrack[]>(initialPrefs.favorites);
  const [customTracks, setCustomTracks] = useState<StudyMusicTrack[]>(initialPrefs.customTracks);
  const [currentTrack, setCurrentTrack] = useState<StudyMusicTrack | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(initialPrefs.volume);
  const [muted, setMuted] = useState(initialPrefs.muted);
  const [shuffle, setShuffle] = useState(initialPrefs.shuffle);
  const [repeatMode, setRepeatMode] = useState<'off' | 'all' | 'one'>(initialPrefs.repeatMode);

  const [loadingTracks, setLoadingTracks] = useState(false);
  const [sourceMode, setSourceMode] = useState<'youtube_api' | 'curated' | 'curated_fallback'>('curated');
  const [searchNotice, setSearchNotice] = useState<string | null>(null);
  const [playerError, setPlayerError] = useState<string | null>(null);

  const playerHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const shouldPlayOnLoadRef = useRef(false);
  const repeatModeRef = useRef(repeatMode);
  const shuffleRef = useRef(shuffle);
  const queueRef = useRef(queue);
  const currentTrackRef = useRef(currentTrack);

  repeatModeRef.current = repeatMode;
  shuffleRef.current = shuffle;
  queueRef.current = queue;
  currentTrackRef.current = currentTrack;

  useEffect(() => {
    try {
      const payload: StoredMusicPrefs = {
        mood,
        language,
        volume,
        muted,
        shuffle,
        repeatMode,
        favorites,
        customTracks,
      };
      localStorage.setItem(MUSIC_PREFS_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota errors
    }
  }, [mood, language, volume, muted, shuffle, repeatMode, favorites, customTracks]);

  const searchMusic = useCallback(
    async (override?: { mood?: StudyMusicMood; language?: StudyMusicLanguage; query?: string }) => {
      const m = override?.mood ?? mood;
      const l = override?.language ?? language;
      const q = override?.query ?? searchQuery;
      setLoadingTracks(true);
      try {
        const qs = new URLSearchParams({ mood: m, language: l, q });
        const resp = await fetch(`/api/music/search?${qs.toString()}`);
        const data = await resp.json();
        if (resp.ok && Array.isArray(data.tracks)) {
          const merged = [...customTracks, ...data.tracks].filter(
            (t, idx, arr) => arr.findIndex((x) => x.youtubeId === t.youtubeId) === idx
          );
          setTracks(merged);
          setSourceMode(data.sourceMode || 'curated');
          setSearchNotice(data.notice || null);
        }
      } catch {
        setSearchNotice('Showing curated study playlists offline.');
      } finally {
        setLoadingTracks(false);
      }
    },
    [mood, language, searchQuery, customTracks]
  );

  // Load initial catalog silently when panel opens the first time
  const hasSearchedInitial = useRef(false);
  useEffect(() => {
    if (panelOpen && !hasSearchedInitial.current) {
      hasSearchedInitial.current = true;
      void searchMusic();
    }
  }, [panelOpen, searchMusic]);

  const loadIntoYtPlayer = useCallback(
    async (track: StudyMusicTrack, autoStart: boolean) => {
      setPlayerError(null);
      shouldPlayOnLoadRef.current = autoStart;
      await ensureYouTubeIframeApi();
      const hostEl = playerHostRef.current;
      if (!hostEl || !window.YT?.Player) return;

      const existing = ytPlayerRef.current;
      if (existing) {
        try {
          if (track.kind === 'playlist') {
            if (autoStart) existing.loadPlaylist({ listType: 'playlist', list: track.youtubeId, index: 0 });
            else existing.cuePlaylist({ listType: 'playlist', list: track.youtubeId, index: 0 });
          } else {
            if (autoStart) existing.loadVideoById(track.youtubeId);
            else existing.cueVideoById(track.youtubeId);
          }
          return;
        } catch {
          // recreate player below
        }
      }

      hostEl.innerHTML = '';
      const mountDiv = document.createElement('div');
      hostEl.appendChild(mountDiv);

      ytPlayerRef.current = new window.YT.Player(mountDiv, {
        width: '100%',
        height: '100%',
        videoId: track.kind === 'video' ? track.youtubeId : undefined,
        playerVars: {
          autoplay: autoStart ? 1 : 0,
          controls: 1,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          ...(track.kind === 'playlist' ? { listType: 'playlist', list: track.youtubeId } : {}),
        },
        events: {
          onReady: (ev) => {
            ev.target.setVolume(volume);
            if (muted) ev.target.mute();
            else ev.target.unMute();
            if (shouldPlayOnLoadRef.current) {
              ev.target.playVideo();
            }
          },
          onStateChange: (ev) => {
            // 1: PLAYING, 2: PAUSED, 3: BUFFERING, 0: ENDED
            if (ev.data === 1) {
              setIsPlaying(true);
              setIsBuffering(false);
              setDuration(ev.target.getDuration() || 0);
            } else if (ev.data === 2) {
              setIsPlaying(false);
              setIsBuffering(false);
            } else if (ev.data === 3) {
              setIsBuffering(true);
            } else if (ev.data === 0) {
              setIsPlaying(false);
              setIsBuffering(false);
              const rep = repeatModeRef.current;
              const cur = currentTrackRef.current;
              const qList = queueRef.current;
              if (rep === 'one' && cur) {
                ev.target.seekTo(0, true);
                ev.target.playVideo();
                return;
              }
              if (qList.length > 0 && cur) {
                const idx = qList.findIndex((t) => t.youtubeId === cur.youtubeId);
                let nextIdx = idx + 1;
                if (shuffleRef.current && qList.length > 1) {
                  nextIdx = (idx + 1 + Math.floor(Math.random() * (qList.length - 1))) % qList.length;
                } else if (nextIdx >= qList.length) {
                  if (rep === 'all') nextIdx = 0;
                  else return;
                }
                const nextT = qList[nextIdx];
                if (nextT) {
                  setCurrentTrack(nextT);
                  void loadIntoYtPlayer(nextT, true);
                }
              }
            }
          },
          onError: (ev) => {
            setIsPlaying(false);
            setIsBuffering(false);
            if (ev.data === 101 || ev.data === 150) {
              setPlayerError(
                'Embedding is restricted for this video by its uploader. Click "Open on YouTube" or choose another track.'
              );
            } else {
              setPlayerError(
                'This YouTube track could not be played in the embedded player. Open it on YouTube or switch tracks.'
              );
            }
          },
        },
      });
    },
    [muted, volume]
  );

  // Sync progress ticker cleanly while active
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      const p = ytPlayerRef.current;
      if (!p) return;
      try {
        const cur = p.getCurrentTime?.() || 0;
        const dur = p.getDuration?.() || 0;
        setCurrentTime(cur);
        if (dur > 0) setDuration(dur);
      } catch {
        // ignore transient iframe state
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const playTrack = useCallback(
    (track: StudyMusicTrack, customQueue?: StudyMusicTrack[]) => {
      if (customQueue && customQueue.length > 0) {
        setQueue(customQueue);
      } else if (!queue.some((t) => t.youtubeId === track.youtubeId)) {
        setQueue((prev) => [track, ...prev]);
      }
      setCurrentTrack(track);
      setCurrentTime(0);
      setDuration(0);
      setMiniExpanded(true);
      window.setTimeout(() => {
        void loadIntoYtPlayer(track, true);
      }, 40);
    },
    [queue, loadIntoYtPlayer]
  );

  const togglePlayPause = useCallback(() => {
    const p = ytPlayerRef.current;
    if (!currentTrack) {
      const first = tracks[0] || CURATED_STUDY_TRACKS[0];
      if (first) playTrack(first, tracks);
      return;
    }
    if (!p) {
      void loadIntoYtPlayer(currentTrack, true);
      return;
    }
    try {
      const st = p.getPlayerState?.();
      if (st === 1) {
        p.pauseVideo();
      } else {
        p.playVideo();
      }
    } catch {
      void loadIntoYtPlayer(currentTrack, true);
    }
  }, [currentTrack, tracks, playTrack, loadIntoYtPlayer]);

  const nextTrack = useCallback(() => {
    if (currentTrack?.kind === 'playlist' && ytPlayerRef.current) {
      ytPlayerRef.current.nextVideo?.();
      return;
    }
    const list = queue.length > 0 ? queue : tracks;
    if (list.length === 0) return;
    const idx = currentTrack ? list.findIndex((t) => t.youtubeId === currentTrack.youtubeId) : -1;
    let nextIdx = (idx + 1) % list.length;
    if (shuffle && list.length > 1 && idx >= 0) {
      nextIdx = (idx + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
    }
    const nextT = list[nextIdx];
    if (nextT) playTrack(nextT, list);
  }, [currentTrack, queue, tracks, shuffle, playTrack]);

  const previousTrack = useCallback(() => {
    if (currentTrack?.kind === 'playlist' && ytPlayerRef.current) {
      ytPlayerRef.current.previousVideo?.();
      return;
    }
    const list = queue.length > 0 ? queue : tracks;
    if (list.length === 0) return;
    const idx = currentTrack ? list.findIndex((t) => t.youtubeId === currentTrack.youtubeId) : 0;
    const prevIdx = (idx - 1 + list.length) % list.length;
    const prevT = list[prevIdx];
    if (prevT) playTrack(prevT, list);
  }, [currentTrack, queue, tracks, playTrack]);

  const seekTo = useCallback((seconds: number) => {
    const p = ytPlayerRef.current;
    if (!p) return;
    const target = Math.max(0, seconds);
    p.seekTo(target, true);
    setCurrentTime(target);
  }, []);

  const seekBy = useCallback(
    (deltaSeconds: number) => {
      const p = ytPlayerRef.current;
      const cur = p?.getCurrentTime?.() ?? currentTime;
      seekTo(cur + deltaSeconds);
    },
    [currentTime, seekTo]
  );

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.min(100, Math.max(0, Math.round(vol)));
    setVolumeState(clamped);
    if (clamped > 0 && muted) {
      setMuted(false);
      ytPlayerRef.current?.unMute?.();
    }
    ytPlayerRef.current?.setVolume?.(clamped);
  }, [muted]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      if (next) ytPlayerRef.current?.mute?.();
      else ytPlayerRef.current?.unMute?.();
      return next;
    });
  }, []);

  const toggleShuffle = useCallback(() => setShuffle((p) => !p), []);

  const cycleRepeat = useCallback(() => {
    setRepeatMode((prev) => (prev === 'all' ? 'one' : prev === 'one' ? 'off' : 'all'));
  }, []);

  const toggleFavorite = useCallback((track: StudyMusicTrack) => {
    setFavorites((prev) =>
      prev.some((f) => f.youtubeId === track.youtubeId)
        ? prev.filter((f) => f.youtubeId !== track.youtubeId)
        : [track, ...prev]
    );
  }, []);

  const isFavorite = useCallback(
    (trackId: string) => favorites.some((f) => f.id === trackId || f.youtubeId === trackId),
    [favorites]
  );

  const addCustomUrl = useCallback(
    async (rawUrl: string): Promise<{ ok: boolean; error?: string }> => {
      const parsed = parseYouTubeUrl(rawUrl);
      if (!parsed) {
        return {
          ok: false,
          error: 'Paste a valid YouTube video or playlist URL (youtube.com or youtu.be).',
        };
      }
      try {
        const res = await fetch('/api/music/resolve-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: rawUrl, mood, language }),
        });
        const data = await res.json();
        if (!res.ok || !data.track) {
          return { ok: false, error: data.message || 'Unable to load that YouTube link.' };
        }
        const track: StudyMusicTrack = data.track;
        setCustomTracks((prev) => [
          track,
          ...prev.filter((t) => t.youtubeId !== track.youtubeId),
        ]);
        setTracks((prev) => [
          track,
          ...prev.filter((t) => t.youtubeId !== track.youtubeId),
        ]);
        playTrack(track);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error resolving YouTube URL.' };
      }
    },
    [mood, language, playTrack]
  );

  const closePlayerDock = useCallback(() => {
    try {
      ytPlayerRef.current?.stopVideo?.();
      ytPlayerRef.current?.destroy?.();
    } catch {
      // ignore destroy errors
    }
    ytPlayerRef.current = null;
    setIsPlaying(false);
    setCurrentTrack(null);
    setPlayerError(null);
  }, []);

  useEffect(() => {
    return () => {
      try {
        ytPlayerRef.current?.destroy?.();
      } catch {
        // ignore unmount cleanup
      }
    };
  }, []);

  const value: MusicContextValue = {
    panelOpen,
    setPanelOpen,
    miniExpanded,
    setMiniExpanded,
    mood,
    setMood,
    language,
    setLanguage,
    searchQuery,
    setSearchQuery,
    tracks,
    queue,
    favorites,
    currentTrack,
    isPlaying,
    isBuffering,
    currentTime,
    duration,
    volume,
    muted,
    shuffle,
    repeatMode,
    loadingTracks,
    sourceMode,
    searchNotice,
    playerError,
    playerHostRef,
    searchMusic,
    playTrack,
    togglePlayPause,
    nextTrack,
    previousTrack,
    seekTo,
    seekBy,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    toggleFavorite,
    isFavorite,
    addCustomUrl,
    closePlayerDock,
  };

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
};

export function useStudyMusic(): MusicContextValue {
  const ctx = useContext(MusicContext);
  if (!ctx) throw new Error('useStudyMusic must be used inside MusicProvider');
  return ctx;
}

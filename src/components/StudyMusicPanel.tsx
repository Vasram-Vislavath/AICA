import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Headphones,
  Heart,
  Link2,
  ListMusic,
  Loader2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  RotateCcw,
  RotateCw,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useStudyMusic } from '../context/MusicContext';
import {
  STUDY_LANGUAGES,
  STUDY_MOODS,
  formatPlaybackTime,
} from '../utils/musicHelpers';
import { StudyMusicLanguage, StudyMusicMood, StudyMusicTrack } from '../types/aica';

export const StudyMusicDock: React.FC = () => {
  const music = useStudyMusic();
  const [activeTab, setActiveTab] = useState<'browse' | 'queue' | 'favorites'>('browse');
  const [urlInput, setUrlInput] = useState('');
  const [urlLoading, setUrlLoading] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);

  const displayedList: StudyMusicTrack[] =
    activeTab === 'favorites'
      ? music.favorites
      : activeTab === 'queue'
        ? music.queue
        : music.tracks;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void music.searchMusic();
  };

  const handlePasteUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUrlError(null);
    if (!urlInput.trim()) return;
    setUrlLoading(true);
    const res = await music.addCustomUrl(urlInput);
    setUrlLoading(false);
    if (!res.ok) {
      setUrlError(res.error || 'Could not load URL.');
    } else {
      setUrlInput('');
    }
  };

  return (
    <>
      {/* Persistent Visible Mini Player Dock (always keeps YT iframe visible when active!) */}
      {music.currentTrack && (
        <aside
          aria-label="Study Music Mini Player"
          className="fixed bottom-4 left-4 z-40 w-[min(360px,calc(100vw-5.5rem))] rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden no-print"
        >
          {/* Visible YouTube Video Container (YouTube TOS compliant size >= 220x124) */}
          <div className="bg-slate-950 flex items-center justify-between px-3 py-1.5 text-[11px] text-slate-300 border-b border-slate-800">
            <div className="flex items-center gap-1.5 min-w-0">
              <Headphones className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="truncate font-medium">
                {music.currentTrack.mood} · {music.currentTrack.language}
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => music.setPanelOpen(true)}
                className="px-1.5 py-0.5 rounded hover:bg-slate-800 text-sky-400 cursor-pointer"
              >
                Library
              </button>
              <button
                type="button"
                onClick={() => music.setMiniExpanded(!music.miniExpanded)}
                aria-label={music.miniExpanded ? 'Compact player controls' : 'Expand player controls'}
                className="p-1 rounded hover:bg-slate-800 cursor-pointer"
              >
                {music.miniExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={music.closePlayerDock}
                aria-label="Stop and close study music player"
                className="p-1 rounded hover:bg-slate-800 hover:text-red-400 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Visible YouTube Player Frame */}
          <div className="w-full bg-black flex justify-center">
            <div
              ref={music.playerHostRef}
              className="w-full min-w-[240px] h-[138px]"
            />
          </div>

          {music.playerError && (
            <div className="px-3 py-2 bg-amber-50 dark:bg-amber-950/50 border-t border-amber-200 dark:border-amber-800 text-[11px] text-amber-900 dark:text-amber-200 space-y-1.5">
              <p>{music.playerError}</p>
              <div className="flex items-center gap-2">
                <a
                  href={music.currentTrack.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-sky-400 hover:underline"
                >
                  <span>Open on YouTube</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={music.nextTrack}
                  className="px-2 py-0.5 rounded bg-slate-800 text-white cursor-pointer"
                >
                  Skip Track
                </button>
              </div>
            </div>
          )}

          {/* Track info + compact controls */}
          <div className="p-3 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-950 dark:text-white truncate">
                  {music.currentTrack.title}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {music.currentTrack.channelTitle}
                </div>
              </div>
              <button
                type="button"
                onClick={() => music.toggleFavorite(music.currentTrack!)}
                aria-label={
                  music.isFavorite(music.currentTrack.id)
                    ? 'Remove track from favorites'
                    : 'Save track to favorites'
                }
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              >
                <Heart
                  className={`w-4 h-4 ${
                    music.isFavorite(music.currentTrack.id)
                      ? 'text-rose-500 fill-rose-500'
                      : 'text-slate-400'
                  }`}
                />
              </button>
            </div>

            {/* Progress bar */}
            {music.miniExpanded && (
              <div className="space-y-1">
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, Math.floor(music.duration))}
                  value={Math.min(Math.floor(music.currentTime), Math.max(1, Math.floor(music.duration)))}
                  onChange={(e) => music.seekTo(Number(e.target.value))}
                  aria-label="Seek playback position"
                  className="w-full accent-blue-600 h-1.5 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono tabular-nums text-slate-500">
                  <span>{formatPlaybackTime(music.currentTime)}</span>
                  <span>{music.duration > 0 ? formatPlaybackTime(music.duration) : music.currentTrack.durationLabel || 'Stream'}</span>
                </div>
              </div>
            )}

            {/* Playback buttons */}
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={music.toggleShuffle}
                  aria-label="Toggle shuffle"
                  aria-pressed={music.shuffle}
                  className={`p-1.5 rounded-lg cursor-pointer ${
                    music.shuffle
                      ? 'text-blue-600 dark:text-sky-400 bg-blue-50 dark:bg-blue-950/50'
                      : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Shuffle className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={music.previousTrack}
                  aria-label="Previous track"
                  className="p-1.5 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => music.seekBy(-15)}
                  aria-label="Seek backward 15 seconds"
                  className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={music.togglePlayPause}
                  aria-label={music.isPlaying ? 'Pause music' : 'Play music'}
                  className="p-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                >
                  {music.isBuffering ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : music.isPlaying ? (
                    <Pause className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => music.seekBy(15)}
                  aria-label="Seek forward 15 seconds"
                  className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={music.nextTrack}
                  aria-label="Next track"
                  className="p-1.5 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={music.cycleRepeat}
                  aria-label={`Repeat mode: ${music.repeatMode}`}
                  className={`p-1.5 rounded-lg cursor-pointer ${
                    music.repeatMode !== 'off'
                      ? 'text-blue-600 dark:text-sky-400 bg-blue-50 dark:bg-blue-950/50'
                      : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {music.repeatMode === 'one' ? (
                    <Repeat1 className="w-3.5 h-3.5" />
                  ) : (
                    <Repeat className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Volume slider */}
            {music.miniExpanded && (
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={music.toggleMute}
                  aria-label={music.muted ? 'Unmute audio' : 'Mute audio'}
                  className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  {music.muted || music.volume === 0 ? (
                    <VolumeX className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={music.muted ? 0 : music.volume}
                  onChange={(e) => music.setVolume(Number(e.target.value))}
                  aria-label="Volume"
                  className="flex-1 accent-blue-600 h-1.5 cursor-pointer"
                />
                <span className="text-[10px] font-mono tabular-nums text-slate-500 w-7 text-right">
                  {music.muted ? 0 : music.volume}%
                </span>
              </div>
            )}
          </div>
        </aside>
      )}

      {/* Study Music Explorer Drawer */}
      {music.panelOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="AICA Study Music Player"
        >
          <div className="w-full max-w-xl h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col">
            {/* Drawer Header */}
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-sky-400">
                  <Headphones className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                    Study Music &amp; Soundscapes
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Continuous YouTube focus playback across every AICA page.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => music.setPanelOpen(false)}
                aria-label="Close Study Music drawer"
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mood, Language & Search Controls */}
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 space-y-3 bg-slate-50/70 dark:bg-slate-950/60">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="block">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Study Mood</span>
                  <select
                    value={music.mood}
                    onChange={(e) => {
                      const nextMood = e.target.value as StudyMusicMood;
                      music.setMood(nextMood);
                      void music.searchMusic({ mood: nextMood });
                    }}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm"
                  >
                    {STUDY_MOODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Language / Style</span>
                  <select
                    value={music.language}
                    onChange={(e) => {
                      const nextLang = e.target.value as StudyMusicLanguage;
                      music.setLanguage(nextLang);
                      void music.searchMusic({ language: nextLang });
                    }}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm"
                  >
                    {STUDY_LANGUAGES.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <form onSubmit={handleSearchSubmit} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={music.searchQuery}
                    onChange={(e) => music.setSearchQuery(e.target.value)}
                    placeholder="Search tracks (e.g., Telugu flute, piano, rain, brown noise)..."
                    aria-label="Search study music"
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={music.loadingTracks}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium shrink-0 cursor-pointer"
                >
                  {music.loadingTracks ? 'Searching...' : 'Search'}
                </button>
              </form>

              {/* Direct YouTube URL / Playlist paste */}
              <form onSubmit={handlePasteUrlSubmit} className="flex gap-2">
                <div className="relative flex-1">
                  <Link2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="Paste any YouTube video or playlist URL..."
                    aria-label="Paste YouTube video or playlist URL"
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={urlLoading || !urlInput.trim()}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:border-blue-500 text-xs font-medium shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {urlLoading ? 'Loading...' : 'Play Link'}
                </button>
              </form>

              {urlError && (
                <p className="text-xs text-red-600 dark:text-red-400">{urlError}</p>
              )}

              {music.searchNotice && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {music.searchNotice}
                </p>
              )}
            </div>

            {/* Tabs: Discover / Queue / Favorites */}
            <div className="px-4 pt-3 flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 text-xs font-medium">
              {[
                { id: 'browse' as const, label: `Tracks (${music.tracks.length})` },
                { id: 'queue' as const, label: `Queue (${music.queue.length})` },
                { id: 'favorites' as const, label: `Favorites (${music.favorites.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`pb-2.5 px-2 border-b-2 transition-colors cursor-pointer ${
                    activeTab === tab.id
                      ? 'border-blue-600 text-blue-600 dark:text-sky-400'
                      : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Track List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {displayedList.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
                  <ListMusic className="w-8 h-8 mx-auto text-slate-400" />
                  <p>
                    {activeTab === 'favorites'
                      ? 'No favorite study tracks saved yet. Click the heart icon on any track to save it.'
                      : 'No tracks in this view yet. Pick a mood or paste a YouTube URL above.'}
                  </p>
                </div>
              ) : (
                displayedList.map((track) => {
                  const isCurrent = music.currentTrack?.youtubeId === track.youtubeId;
                  const fav = music.isFavorite(track.id);
                  return (
                    <div
                      key={`${track.id}-${track.youtubeId}`}
                      className={`p-3 rounded-xl border flex items-center gap-3 transition-colors ${
                        isCurrent
                          ? 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-300 dark:border-blue-800'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {track.thumbnailUrl ? (
                        <img
                          src={track.thumbnailUrl}
                          alt=""
                          className="w-16 h-10 rounded-lg object-cover bg-slate-200 dark:bg-slate-800 shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-10 rounded-lg bg-slate-200 dark:bg-slate-800 flex items-center justify-center shrink-0">
                          <Headphones className="w-4 h-4 text-slate-500" />
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <div className="text-xs sm:text-sm font-semibold text-slate-950 dark:text-white truncate">
                          {track.title}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {track.channelTitle} · {track.mood}
                          {track.durationLabel ? ` · ${track.durationLabel}` : ''}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => music.toggleFavorite(track)}
                          aria-label={fav ? 'Remove favorite' : 'Add favorite'}
                          className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Heart
                            className={`w-4 h-4 ${
                              fav ? 'text-rose-500 fill-rose-500' : 'text-slate-400'
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (isCurrent) music.togglePlayPause();
                            else music.playTrack(track, displayedList);
                          }}
                          aria-label={isCurrent && music.isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          {isCurrent && music.isPlaying ? (
                            <>
                              <Pause className="w-3.5 h-3.5" />
                              <span>Pause</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5" />
                              <span>{isCurrent ? 'Resume' : 'Play'}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

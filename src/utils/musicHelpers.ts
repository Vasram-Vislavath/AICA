import { StudyMusicLanguage, StudyMusicMood, StudyMusicTrack } from '../types/aica';

export const STUDY_MOODS: StudyMusicMood[] = [
  'Deep Focus',
  'Concentration',
  'Relaxation',
  'Calm',
  'Energetic',
  'Motivational',
  'Happy',
  'Stress Relief',
  'Lo-fi',
  'Instrumental',
  'Classical',
  'Piano',
  'Rain Sounds',
  'Nature Sounds',
  'Ambient Music',
  'White Noise',
  'Brown Noise',
  'Meditation',
];

export const STUDY_LANGUAGES: StudyMusicLanguage[] = [
  'Any Language',
  'Instrumental / No Lyrics',
  'Telugu',
  'English',
  'Hindi',
  'Tamil',
  'Kannada',
  'Malayalam',
  'Other languages',
];

/**
 * Curated fallback tracks using strictly verified real YouTube video IDs.
 * Used when YOUTUBE_API_KEY is not configured or quota is temporarily unavailable.
 * Users can also paste any YouTube video or playlist URL directly.
 */
export const CURATED_STUDY_TRACKS: StudyMusicTrack[] = [
  {
    id: 'yt-CFGLoQIhmow',
    kind: 'video',
    youtubeId: 'CFGLoQIhmow',
    title: 'Lofi Hip Hop Mix — Beats to Relax & Study To',
    channelTitle: 'Study Beats Selection',
    mood: 'Lo-fi',
    language: 'Instrumental / No Lyrics',
    durationLabel: 'Study Mix',
    thumbnailUrl: 'https://i.ytimg.com/vi/CFGLoQIhmow/mqdefault.jpg',
    youtubeUrl: 'https://www.youtube.com/watch?v=CFGLoQIhmow',
    source: 'curated',
  },
  {
    id: 'yt-nxytKmnByN8',
    kind: 'video',
    youtubeId: 'nxytKmnByN8',
    title: 'Piano & Rain Study Ambience — Focus Music',
    channelTitle: 'Ambient Piano Collection',
    mood: 'Piano',
    language: 'Instrumental / No Lyrics',
    durationLabel: 'Ambience',
    thumbnailUrl: 'https://i.ytimg.com/vi/nxytKmnByN8/mqdefault.jpg',
    youtubeUrl: 'https://www.youtube.com/watch?v=nxytKmnByN8',
    source: 'curated',
  },
  {
    id: 'yt-UHZMCDnTOWI',
    kind: 'video',
    youtubeId: 'UHZMCDnTOWI',
    title: 'Rainy Night Lofi — Beats to Study & Relax',
    channelTitle: 'Rain & Lofi Study',
    mood: 'Rain Sounds',
    language: 'Instrumental / No Lyrics',
    durationLabel: 'Rain + Lo-fi',
    thumbnailUrl: 'https://i.ytimg.com/vi/UHZMCDnTOWI/mqdefault.jpg',
    youtubeUrl: 'https://www.youtube.com/watch?v=UHZMCDnTOWI',
    source: 'curated',
  },
  {
    id: 'yt-9kzE8isXlQY',
    kind: 'video',
    youtubeId: '9kzE8isXlQY',
    title: 'Deep Focus Lo-fi & Soft Rain for Work and Study',
    channelTitle: 'Focus Instrumentals',
    mood: 'Deep Focus',
    language: 'Instrumental / No Lyrics',
    durationLabel: 'Focus Session',
    thumbnailUrl: 'https://i.ytimg.com/vi/9kzE8isXlQY/mqdefault.jpg',
    youtubeUrl: 'https://www.youtube.com/watch?v=9kzE8isXlQY',
    source: 'curated',
  },
  {
    id: 'yt-FkyYn8BasUA',
    kind: 'video',
    youtubeId: 'FkyYn8BasUA',
    title: 'Soft Brown Noise for Study & Deep Concentration',
    channelTitle: 'Focus Soundscapes',
    mood: 'Brown Noise',
    language: 'Instrumental / No Lyrics',
    durationLabel: 'Noise Block',
    thumbnailUrl: 'https://i.ytimg.com/vi/FkyYn8BasUA/mqdefault.jpg',
    youtubeUrl: 'https://www.youtube.com/watch?v=FkyYn8BasUA',
    source: 'curated',
  },
  {
    id: 'yt-nskYndiHaA8',
    kind: 'video',
    youtubeId: 'nskYndiHaA8',
    title: 'Mozart — Classical Music for Studying & Concentration',
    channelTitle: 'Classical Study Archive',
    mood: 'Classical',
    language: 'Instrumental / No Lyrics',
    durationLabel: 'Classical',
    thumbnailUrl: 'https://i.ytimg.com/vi/nskYndiHaA8/mqdefault.jpg',
    youtubeUrl: 'https://www.youtube.com/watch?v=nskYndiHaA8',
    source: 'curated',
  },
  {
    id: 'yt-hZuNKIIbwB8',
    kind: 'video',
    youtubeId: 'hZuNKIIbwB8',
    title: 'Mozart Focus Classical — Calm Concentration Playlist',
    channelTitle: 'Classical Study Hall',
    mood: 'Concentration',
    language: 'Instrumental / No Lyrics',
    durationLabel: 'Classical',
    thumbnailUrl: 'https://i.ytimg.com/vi/hZuNKIIbwB8/mqdefault.jpg',
    youtubeUrl: 'https://www.youtube.com/watch?v=hZuNKIIbwB8',
    source: 'curated',
  },
  {
    id: 'yt-DaIcy2Rulvw',
    kind: 'video',
    youtubeId: 'DaIcy2Rulvw',
    title: '2.5 Hours Classical Focus, Study & Relaxation Music',
    channelTitle: 'Symphony Study',
    mood: 'Relaxation',
    language: 'Instrumental / No Lyrics',
    durationLabel: '2.5 hrs',
    thumbnailUrl: 'https://i.ytimg.com/vi/DaIcy2Rulvw/mqdefault.jpg',
    youtubeUrl: 'https://www.youtube.com/watch?v=DaIcy2Rulvw',
    source: 'curated',
  },
  {
    id: 'yt-5qap5aO4i9A',
    kind: 'video',
    youtubeId: '5qap5aO4i9A',
    title: 'Lofi Study Beats — Classic Relax & Focus Stream',
    channelTitle: 'Lofi Study',
    mood: 'Calm',
    language: 'Instrumental / No Lyrics',
    durationLabel: 'Stream',
    thumbnailUrl: 'https://i.ytimg.com/vi/5qap5aO4i9A/mqdefault.jpg',
    youtubeUrl: 'https://www.youtube.com/watch?v=5qap5aO4i9A',
    source: 'curated',
  },
  {
    id: 'yt-cyDUuEXK1KY',
    kind: 'video',
    youtubeId: 'cyDUuEXK1KY',
    title: '4 Hours of Mozart for Studying and Working',
    channelTitle: 'Classical Focus',
    mood: 'Instrumental',
    language: 'Instrumental / No Lyrics',
    durationLabel: '4 hrs',
    thumbnailUrl: 'https://i.ytimg.com/vi/cyDUuEXK1KY/mqdefault.jpg',
    youtubeUrl: 'https://www.youtube.com/watch?v=cyDUuEXK1KY',
    source: 'curated',
  },
];

export interface ParsedYouTubeTarget {
  kind: 'video' | 'playlist';
  id: string;
  canonicalUrl: string;
}

const VIDEO_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
const PLAYLIST_ID_RE = /^[a-zA-Z0-9_-]{10,64}$/;

export function parseYouTubeUrl(rawInput: string): ParsedYouTubeTarget | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  const allowedHosts = new Set([
    'youtube.com',
    'm.youtube.com',
    'music.youtube.com',
    'youtu.be',
    'youtube-nocookie.com',
  ]);
  if (!allowedHosts.has(host)) return null;

  // Short link: https://youtu.be/<id>
  if (host === 'youtu.be') {
    const seg = url.pathname.replace(/^\/+/, '').split('/')[0] || '';
    if (VIDEO_ID_RE.test(seg)) {
      return {
        kind: 'video',
        id: seg,
        canonicalUrl: `https://www.youtube.com/watch?v=${seg}`,
      };
    }
    return null;
  }

  // Direct watch?v=<id> takes priority if single video requested without playlist-only path
  const vParam = url.searchParams.get('v') || '';
  const listParam = url.searchParams.get('list') || '';

  if (url.pathname.startsWith('/playlist') && PLAYLIST_ID_RE.test(listParam)) {
    return {
      kind: 'playlist',
      id: listParam,
      canonicalUrl: `https://www.youtube.com/playlist?list=${listParam}`,
    };
  }

  if (VIDEO_ID_RE.test(vParam)) {
    return {
      kind: 'video',
      id: vParam,
      canonicalUrl: `https://www.youtube.com/watch?v=${vParam}`,
    };
  }

  // /embed/<id> or /shorts/<id> or /live/<id>
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length >= 2 && ['embed', 'shorts', 'live', 'v'].includes(parts[0]) && VIDEO_ID_RE.test(parts[1])) {
    return {
      kind: 'video',
      id: parts[1],
      canonicalUrl: `https://www.youtube.com/watch?v=${parts[1]}`,
    };
  }

  if (PLAYLIST_ID_RE.test(listParam)) {
    return {
      kind: 'playlist',
      id: listParam,
      canonicalUrl: `https://www.youtube.com/playlist?list=${listParam}`,
    };
  }

  return null;
}

export function buildYouTubeSearchQuery(
  mood: StudyMusicMood,
  language: StudyMusicLanguage,
  customQuery?: string
): string {
  const cleanCustom = (customQuery || '').trim();
  const langToken =
    language === 'Any Language'
      ? ''
      : language === 'Instrumental / No Lyrics'
        ? 'instrumental no lyrics'
        : language === 'Other languages'
          ? 'international'
          : language;

  if (cleanCustom) {
    return [cleanCustom, langToken, 'study music'].filter(Boolean).join(' ');
  }

  const moodTokens: Record<StudyMusicMood, string> = {
    'Deep Focus': 'deep focus study music',
    Concentration: 'concentration study music',
    Relaxation: 'relaxation study music',
    Calm: 'calm peaceful study music',
    Energetic: 'energetic uplifting study beats',
    Motivational: 'motivational study music',
    Happy: 'happy upbeat study lofi',
    'Stress Relief': 'stress relief calm music',
    'Lo-fi': 'lofi hip hop study beats',
    Instrumental: 'instrumental study music',
    Classical: 'classical music for studying',
    Piano: 'soft piano study music',
    'Rain Sounds': 'rain sounds for studying',
    'Nature Sounds': 'nature forest stream sounds study',
    'Ambient Music': 'ambient study music',
    'White Noise': 'white noise for studying',
    'Brown Noise': 'soft brown noise for studying',
    Meditation: 'calm meditation focus music',
  };

  return [langToken, moodTokens[mood] || `${mood} study music`].filter(Boolean).join(' ');
}

export function filterCuratedTracks(
  mood: StudyMusicMood | 'All',
  language: StudyMusicLanguage,
  query: string
): StudyMusicTrack[] {
  const q = query.trim().toLowerCase();
  const scored = CURATED_STUDY_TRACKS.map((track) => {
    let score = 0;
    if (mood !== 'All' && track.mood === mood) score += 4;
    if (language === 'Any Language' || track.language === language) score += 2;
    if (q) {
      const hay = `${track.title} ${track.mood} ${track.channelTitle} ${track.language}`.toLowerCase();
      if (hay.includes(q)) score += 6;
      else return { track, score: -1 };
    }
    return { track, score };
  }).filter((item) => item.score >= 0);

  scored.sort((a, b) => b.score - a.score);
  return scored.map((s) => s.track);
}

export function formatPlaybackTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

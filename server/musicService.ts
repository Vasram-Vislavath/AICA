import {
  CURATED_STUDY_TRACKS,
  buildYouTubeSearchQuery,
  filterCuratedTracks,
  parseYouTubeUrl,
} from '../src/utils/musicHelpers';
import { StudyMusicLanguage, StudyMusicMood, StudyMusicTrack } from '../src/types/aica';

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export interface MusicSearchResponse {
  tracks: StudyMusicTrack[];
  queryUsed: string;
  youtubeApiConfigured: boolean;
  sourceMode: 'youtube_api' | 'curated' | 'curated_fallback';
  notice?: string;
}

const searchCache = new Map<string, CacheEntry<MusicSearchResponse>>();
const MUSIC_CACHE_TTL_MS = 60 * 60 * 1000;
const MAX_MUSIC_CACHE_ENTRIES = 120;

export function parseIsoDurationToLabel(iso: string | undefined): string {
  if (!iso) return 'Study Track';
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return 'Study Track';
  const h = Number(match[1] || 0);
  const m = Number(match[2] || 0);
  const s = Number(match[3] || 0);
  if (h === 0 && m === 0 && s === 0) return 'Live / Stream';
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function getCachedSearch(key: string): MusicSearchResponse | null {
  const hit = searchCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    searchCache.delete(key);
    return null;
  }
  return hit.value;
}

function setCachedSearch(key: string, value: MusicSearchResponse): void {
  if (searchCache.size >= MAX_MUSIC_CACHE_ENTRIES) {
    const oldest = searchCache.keys().next().value;
    if (oldest) searchCache.delete(oldest);
  }
  searchCache.set(key, { value, expiresAt: Date.now() + MUSIC_CACHE_TTL_MS });
}

export async function searchStudyMusic(params: {
  mood: StudyMusicMood;
  language: StudyMusicLanguage;
  query?: string;
}): Promise<MusicSearchResponse> {
  const cleanQuery = (params.query || '').trim();
  const queryUsed = buildYouTubeSearchQuery(params.mood, params.language, cleanQuery);
  const cacheKey = `${params.mood}|${params.language}|${cleanQuery.toLowerCase()}`;
  const cached = getCachedSearch(cacheKey);
  if (cached) return cached;

  const apiKey = (process.env.YOUTUBE_API_KEY || '').trim();
  const curatedFallback = filterCuratedTracks(params.mood, params.language, cleanQuery);
  const safeCurated = curatedFallback.length > 0 ? curatedFallback : CURATED_STUDY_TRACKS;

  if (!apiKey) {
    const res: MusicSearchResponse = {
      tracks: safeCurated,
      queryUsed,
      youtubeApiConfigured: false,
      sourceMode: 'curated',
      notice:
        'Using curated AICA study playlists. Add YOUTUBE_API_KEY on the server for live YouTube search, or paste any YouTube video/playlist URL below.',
    };
    setCachedSearch(cacheKey, res);
    return res;
  }

  try {
    const searchUrl = new URL('https://www.googleapis.com/youtube/v3/search');
    searchUrl.searchParams.set('part', 'snippet');
    searchUrl.searchParams.set('type', 'video');
    searchUrl.searchParams.set('videoEmbeddable', 'true');
    searchUrl.searchParams.set('safeSearch', 'strict');
    searchUrl.searchParams.set('maxResults', '12');
    searchUrl.searchParams.set('q', queryUsed);
    searchUrl.searchParams.set('key', apiKey);

    const searchResp = await fetch(searchUrl.toString(), {
      signal: AbortSignal.timeout(8000),
    });

    if (!searchResp.ok) {
      throw new Error(`YouTube search HTTP ${searchResp.status}`);
    }

    const searchJson = (await searchResp.json()) as {
      items?: Array<{
        id?: { videoId?: string };
        snippet?: {
          title?: string;
          channelTitle?: string;
          thumbnails?: { medium?: { url?: string }; default?: { url?: string } };
        };
      }>;
    };

    const rawItems = (searchJson.items || []).filter((it) => it.id?.videoId);
    const ids = rawItems.map((it) => it.id!.videoId!).slice(0, 12);
    if (ids.length === 0) {
      throw new Error('No embeddable YouTube tracks returned');
    }

    // Verify embeddable flag and duration metadata
    const detailsMap = new Map<string, { embeddable: boolean; durationLabel: string }>();
    try {
      const videosUrl = new URL('https://www.googleapis.com/youtube/v3/videos');
      videosUrl.searchParams.set('part', 'contentDetails,status');
      videosUrl.searchParams.set('id', ids.join(','));
      videosUrl.searchParams.set('key', apiKey);
      const vidResp = await fetch(videosUrl.toString(), {
        signal: AbortSignal.timeout(6000),
      });
      if (vidResp.ok) {
        const vidJson = (await vidResp.json()) as {
          items?: Array<{
            id?: string;
            contentDetails?: { duration?: string };
            status?: { embeddable?: boolean };
          }>;
        };
        for (const v of vidJson.items || []) {
          if (!v.id) continue;
          detailsMap.set(v.id, {
            embeddable: v.status?.embeddable !== false,
            durationLabel: parseIsoDurationToLabel(v.contentDetails?.duration),
          });
        }
      }
    } catch {
      // Non-fatal: continue with search metadata
    }

    const tracks: StudyMusicTrack[] = [];
    for (const item of rawItems) {
      const videoId = item.id?.videoId;
      if (!videoId) continue;
      const details = detailsMap.get(videoId);
      if (details && !details.embeddable) continue;
      tracks.push({
        id: `yt-${videoId}`,
        kind: 'video',
        youtubeId: videoId,
        title: (item.snippet?.title || 'Study Music Track').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"'),
        channelTitle: item.snippet?.channelTitle || 'YouTube',
        mood: params.mood,
        language: params.language,
        durationLabel: details?.durationLabel || 'Study Audio',
        thumbnailUrl:
          item.snippet?.thumbnails?.medium?.url ||
          item.snippet?.thumbnails?.default?.url ||
          `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
        youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
        source: 'youtube_api',
      });
    }

    if (tracks.length === 0) {
      throw new Error('No embeddable tracks remained after filtering');
    }

    const res: MusicSearchResponse = {
      tracks,
      queryUsed,
      youtubeApiConfigured: true,
      sourceMode: 'youtube_api',
    };
    setCachedSearch(cacheKey, res);
    return res;
  } catch (err) {
    const notice =
      err instanceof Error && err.message.includes('403')
        ? 'YouTube API daily quota reached — showing verified curated AICA playlists. You can still paste any YouTube link.'
        : 'Live YouTube search unavailable right now — showing verified curated AICA playlists. You can still paste any YouTube link.';
    return {
      tracks: safeCurated,
      queryUsed,
      youtubeApiConfigured: true,
      sourceMode: 'curated_fallback',
      notice,
    };
  }
}

export async function resolveYouTubeUrlInfo(
  rawUrl: string,
  mood: StudyMusicMood = 'Deep Focus',
  language: StudyMusicLanguage = 'Any Language'
): Promise<StudyMusicTrack | null> {
  const parsed = parseYouTubeUrl(rawUrl);
  if (!parsed) return null;

  const fallbackTrack: StudyMusicTrack = {
    id: `custom-${parsed.kind}-${parsed.id}`,
    kind: parsed.kind,
    youtubeId: parsed.id,
    title: parsed.kind === 'playlist' ? 'Custom YouTube Study Playlist' : 'Custom YouTube Study Track',
    channelTitle: 'Custom YouTube Link',
    mood,
    language,
    durationLabel: parsed.kind === 'playlist' ? 'Playlist' : 'Custom',
    thumbnailUrl:
      parsed.kind === 'video' ? `https://i.ytimg.com/vi/${parsed.id}/mqdefault.jpg` : '',
    youtubeUrl: parsed.canonicalUrl,
    source: 'custom_url',
  };

  try {
    // Allowlisted YouTube oEmbed endpoint only (never fetches arbitrary hosts)
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(parsed.canonicalUrl)}&format=json`;
    const resp = await fetch(oembedUrl, { signal: AbortSignal.timeout(5000) });
    if (!resp.ok) return fallbackTrack;
    const data = (await resp.json()) as {
      title?: string;
      author_name?: string;
      thumbnail_url?: string;
    };
    return {
      ...fallbackTrack,
      title: data.title?.trim() || fallbackTrack.title,
      channelTitle: data.author_name?.trim() || fallbackTrack.channelTitle,
      thumbnailUrl: data.thumbnail_url || fallbackTrack.thumbnailUrl,
    };
  } catch {
    return fallbackTrack;
  }
}

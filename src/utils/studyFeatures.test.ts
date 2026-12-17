import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MOTIVATIONAL_QUOTES,
  QUOTE_ROTATION_INTERVAL_MS,
  formatCountdownMmSs,
  pickNextQuoteIndex,
} from '../data/motivationalQuotes';
import {
  STUDY_LANGUAGES,
  STUDY_MOODS,
  buildYouTubeSearchQuery,
  filterCuratedTracks,
  formatPlaybackTime,
  parseYouTubeUrl,
} from './musicHelpers';
import {
  normalizeArticlesList,
  shouldFetchArticlesForPrompt,
  sortArticlesByDifficulty,
} from './articleHelpers';

test('MOTIVATIONAL_QUOTES contains at least 200 unique non-empty quotes without fabricated authors', () => {
  assert.ok(MOTIVATIONAL_QUOTES.length >= 200, `Expected >= 200 quotes, got ${MOTIVATIONAL_QUOTES.length}`);
  const uniqueTexts = new Set(MOTIVATIONAL_QUOTES.map((q) => q.text.trim().toLowerCase()));
  assert.equal(uniqueTexts.size, MOTIVATIONAL_QUOTES.length);
  for (const q of MOTIVATIONAL_QUOTES) {
    assert.ok(q.text.length > 20);
    assert.ok(!q.text.includes('—'), 'Should not include fabricated author attribution dashes');
  }
});

test('pickNextQuoteIndex never repeats current quote consecutively and interval is 600s', () => {
  assert.equal(QUOTE_ROTATION_INTERVAL_MS, 600_000);
  for (let i = 0; i < 20; i++) {
    const nextMin = pickNextQuoteIndex(i, MOTIVATIONAL_QUOTES.length, () => 0);
    const nextMax = pickNextQuoteIndex(i, MOTIVATIONAL_QUOTES.length, () => 0.999999);
    assert.notEqual(nextMin, i);
    assert.notEqual(nextMax, i);
    assert.ok(nextMin >= 0 && nextMin < MOTIVATIONAL_QUOTES.length);
    assert.ok(nextMax >= 0 && nextMax < MOTIVATIONAL_QUOTES.length);
  }
  assert.equal(formatCountdownMmSs(600_000), '10:00');
  assert.equal(formatCountdownMmSs(65_000), '01:05');
  assert.equal(formatCountdownMmSs(0), '00:00');
});

test('Study Music exposes all 18 moods and 9 languages required', () => {
  assert.equal(STUDY_MOODS.length, 18);
  assert.equal(STUDY_LANGUAGES.length, 9);
  for (const requiredMood of ['Deep Focus', 'Brown Noise', 'Rain Sounds', 'Meditation', 'Lo-fi', 'Piano']) {
    assert.ok(STUDY_MOODS.includes(requiredMood as never), `Missing mood ${requiredMood}`);
  }
  for (const requiredLang of ['Telugu', 'English', 'Hindi', 'Tamil', 'Kannada', 'Malayalam', 'Instrumental / No Lyrics', 'Any Language']) {
    assert.ok(STUDY_LANGUAGES.includes(requiredLang as never), `Missing language ${requiredLang}`);
  }
});

test('parseYouTubeUrl handles watch, short youtu.be, embed, music.youtube, playlists and rejects unsafe URLs', () => {
  const watch = parseYouTubeUrl('https://www.youtube.com/watch?v=CFGLoQIhmow');
  assert.deepEqual(watch, {
    kind: 'video',
    id: 'CFGLoQIhmow',
    canonicalUrl: 'https://www.youtube.com/watch?v=CFGLoQIhmow',
  });

  const shortUrl = parseYouTubeUrl('https://youtu.be/nxytKmnByN8?t=30');
  assert.equal(shortUrl?.kind, 'video');
  assert.equal(shortUrl?.id, 'nxytKmnByN8');

  const musicUrl = parseYouTubeUrl('https://music.youtube.com/watch?v=FkyYn8BasUA');
  assert.equal(musicUrl?.kind, 'video');
  assert.equal(musicUrl?.id, 'FkyYn8BasUA');

  const playlistUrl = parseYouTubeUrl('https://www.youtube.com/playlist?list=PL8dPuuaLjXtNlUrzyH5r6jN9ulIgZBpdo');
  assert.equal(playlistUrl?.kind, 'playlist');
  assert.equal(playlistUrl?.id, 'PL8dPuuaLjXtNlUrzyH5r6jN9ulIgZBpdo');

  assert.equal(parseYouTubeUrl('javascript:alert(1)'), null);
  assert.equal(parseYouTubeUrl('https://evil.example.com/watch?v=CFGLoQIhmow'), null);
  assert.equal(parseYouTubeUrl('not a url'), null);
});

test('buildYouTubeSearchQuery and filterCuratedTracks return sensible study results', () => {
  const q1 = buildYouTubeSearchQuery('Deep Focus', 'Telugu');
  assert.match(q1, /Telugu/i);
  assert.match(q1, /deep focus/i);

  const q2 = buildYouTubeSearchQuery('Piano', 'Instrumental / No Lyrics', 'Mozart');
  assert.match(q2, /Mozart/);
  assert.match(q2, /instrumental/i);

  const rainTracks = filterCuratedTracks('Rain Sounds', 'Instrumental / No Lyrics', '');
  assert.ok(rainTracks.length > 0);
  assert.equal(rainTracks[0].mood, 'Rain Sounds');
  assert.equal(formatPlaybackTime(3665), '1:01:05');
});

test('articleHelpers validate URLs, sort beginner->advanced, and suppress casual/code-only prompts', () => {
  const normalized = normalizeArticlesList([
    {
      title: 'Advanced Attention Paper',
      url: 'https://arxiv.org/abs/1706.03762',
      difficulty: 'Advanced',
      verified: true,
    },
    {
      title: 'Bad JavaScript Link',
      url: 'javascript:alert(1)',
      difficulty: 'Beginner',
      verified: true,
    },
    {
      title: 'Intro to Transformers',
      url: 'https://jalammar.github.io/illustrated-transformer/',
      difficulty: 'Beginner',
      verified: true,
    },
  ]);

  assert.equal(normalized.length, 2);
  assert.equal(normalized[0].difficulty, 'Beginner');
  assert.equal(normalized[1].difficulty, 'Advanced');

  const sorted = sortArticlesByDifficulty(normalized);
  assert.equal(sorted[0].title, 'Intro to Transformers');

  assert.equal(shouldFetchArticlesForPrompt('Hello!'), false);
  assert.equal(shouldFetchArticlesForPrompt('Good morning'), false);
  assert.equal(shouldFetchArticlesForPrompt('Write binary search in Python', { intent: 'code_only' }), false);
  assert.equal(shouldFetchArticlesForPrompt('Write binary search in Python', { intent: 'explain' }), true);
  assert.equal(shouldFetchArticlesForPrompt('Explain Bayes theorem'), true);
});

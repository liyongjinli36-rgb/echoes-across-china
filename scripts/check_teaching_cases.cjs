'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { root, read, byId, eras, citations, bilingual, checkStaged } = require('./check_music_connections.cjs');
const cases = read('case-studies');
const figures = read('analysis/listening-figures');
const waveform = read('analysis/flowing-water');
const timelines = read('tradition-timelines');
assert.deepEqual(
  cases.map((c) => c.id),
  ['opera', 'regional-music', 'flowing-water']
);
for (const c of cases) {
  const id = c.id;
  assert.ok(byId.has(c.root) && timelines[c.root] && (eras.has(c.era) || Number.isInteger(c.year)), id);
  for (const key of ['title', 'question', 'context', 'culture', 'finding']) bilingual(c[key], id + ' ' + key);
  assert.ok(c.places.length && c.connections.length && c.analysis.length && c.clips.length >= 2, id);
  for (const node of [...c.connections, ...c.places]) assert.ok(byId.has(node), id + ' ' + node);
  for (const entry of c.analysis) {
    bilingual(entry.title, id);
    bilingual(entry.text, id);
  }
  citations(c.sources, id);
  citations(figures[c.figure]?.sources, c.figure);
  for (const clip of c.clips) {
    const media = byId.get(clip.recordId)?.media;
    assert.ok(media?.source && (media.file || media.embed || media.cctv || media.video), clip.recordId);
    bilingual(clip.label, id);
    bilingual(clip.guide, id);
    assert.ok(
      Number.isFinite(clip.start) && Number.isFinite(clip.end) && clip.start >= 0 && clip.end > clip.start,
      id + ' time'
    );
    if (media.originalRangeSeconds) {
      const [lo, hi] = media.originalRangeSeconds;
      assert.ok(clip.start >= lo && clip.end <= hi, clip.recordId + ' outside published selection');
    }
  }
}
const opera = cases.find((c) => c.id === 'opera');
for (const [i, row] of figures['opera-cues'].rows.entries()) {
  const clip = opera.clips[i];
  assert.equal(row.recordId, clip.recordId);
  let last = -1;
  for (const [t, label] of row.points) {
    assert.ok(t > last && clip.start <= t && t < clip.end, row.recordId);
    bilingual(label, row.recordId);
    last = t;
  }
}
const melody = figures['liuban-cell'];
citations(melody.versionComparison.sources, 'two-score comparison');
for (const [example, total] of [
  [melody, 8],
  [melody.versionComparison, 16]
]) {
  for (const notes of example.rows) {
    let next = 0;
    for (const [degree, at, duration, structural] of notes) {
      assert.ok(
        /^[1-7]/.test(degree) &&
          at === next &&
          Number.isInteger(duration) &&
          duration > 0 &&
          typeof structural === 'boolean',
        'notation row'
      );
      next += duration;
    }
    assert.equal(next, total, 'written bar length');
  }
}
assert.deepEqual(
  melody.versionComparison.rows.map((row) => row.filter((n) => n[3]).map(([degree, at]) => [degree, at])),
  [
    [
      ['3', 0],
      ['3', 8]
    ],
    [
      ['3', 0],
      ['3', 8]
    ]
  ]
);
assert.equal(waveform.file, byId.get(waveform.recordId).media.file);
assert.equal(byId.get(waveform.versionId)?.mediaRef, waveform.recordId);
const bytes = fs.readFileSync(path.join(root, waveform.file));
assert.equal(createHash('sha256').update(bytes).digest('hex'), waveform.sha256, 'audio source changed');
const [start, end] = waveform.rangeSeconds;
assert.equal(waveform.minMax.length, ((end - start) * waveform.sampleRate) / waveform.binSamples);
assert.ok(
  waveform.minMax.every(
    ([lo, hi]) => Number.isFinite(lo) && Number.isFinite(hi) && lo <= hi && lo >= -1.1 && hi <= 1.1
  ),
  'invalid envelope'
);
const windows = cases.find((c) => c.figure === 'waveform').clips.map((c) => [c.start, c.end]);
assert.deepEqual(windows, figures.waveform.windows);
assert.ok(windows.every(([lo, hi]) => lo >= start && hi <= end));
checkStaged([
  'js/music-teaching-cases.js',
  'data/music/case-studies.json',
  'data/music/analysis/flowing-water.json',
  'data/music/analysis/listening-figures.json',
  waveform.file
]);
console.log(
  'Teaching cases passed: 3 bilingual studies, 6 bounded excerpts, 8 opera cues, 2 source-based score readings, ' +
    waveform.minMax.length +
    ' verified audio bins.'
);

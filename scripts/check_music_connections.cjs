'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (name) => JSON.parse(fs.readFileSync(path.join(root, 'data/music', name + '.json'), 'utf8'));
const eras = new Map(
  JSON.parse(fs.readFileSync(path.join(root, 'data/era-map-config.json'))).map((x) => [x.id, x])
);
const sources = read('sources');
const records = read('records');
const historical = read('historical-records');
const events = read('events');
const registry = read('registry').registrations;
const nodes = read('connection-nodes');
const edges = read('connections');
const bindings = read('connection-register');
const timelines = read('tradition-timelines');
const all = [...records, ...historical, ...events, ...registry, ...nodes];
const byId = new Map(all.map((x) => [x.id, x]));
const types = new Set([
  'transmission',
  'development',
  'fusion',
  'influence',
  'shared_melody',
  'variation',
  'adaptation',
  'version',
  'instrument_relation',
  'documentation',
  'recording',
  'circulation',
  'comparison',
  'repertoire',
  'safeguarding'
]);
const symmetric = new Set(['shared_melody', 'instrument_relation', 'comparison']);
const kinds = new Set(['vocal', 'practice', 'tune', 'event', 'recording', 'score']);
function bilingual(value, where) {
  assert.ok(
    typeof value?.zh === 'string' && value.zh.trim() && typeof value.en === 'string' && /[a-z]/i.test(value.en),
    where
  );
}
function citations(refs, where) {
  assert.ok(Array.isArray(refs) && refs.length, where + ' needs a source');
  for (const r of refs) {
    assert.ok(sources[r.id], where + ' cites ' + r.id);
    bilingual(sources[r.id].title, r.id);
    if (/^course\d+$/.test(r.id)) assert.ok(r.pages, where + ' missing slide number for ' + r.id);
    if (r.pages) assert.ok(typeof r.pages === 'string' && !r.pages.endsWith(','), where + ' page locator');
  }
}
function coords(place) {
  return (
    Array.isArray(place?.coordinates) &&
    place.coordinates.length === 2 &&
    place.coordinates.every(Number.isFinite) &&
    Math.abs(place.coordinates[0]) <= 180 &&
    Math.abs(place.coordinates[1]) <= 90
  );
}
function checkStaged(files) {
  if (!process.argv.includes('--staged')) return;
  for (const file of files) {
    assert.deepEqual(
      fs.readFileSync(path.join(root, 'dist', file)),
      fs.readFileSync(path.join(root, file)),
      'Stale or missing staged file: ' + file
    );
  }
}
function coverage() {
  const direct = new Set(edges.flatMap((e) => [e.sourceId, e.targetId]));
  const covered = new Set([...direct, ...bindings.flatMap((b) => b.recordIds)]);
  const linked = (group) => group.filter((item) => covered.has(item.id)).length;
  return {
    core: linked(records),
    historical: linked(historical),
    events: linked(events),
    nodes: nodes.length,
    edges: edges.length,
    registryRows: new Set(bindings.flatMap((b) => b.registrationIds)).size,
    registerLinks: bindings.reduce((n, b) => n + b.recordIds.length * b.registrationIds.length, 0),
    timelines: Object.keys(timelines).length
  };
}
function check() {
  assert.equal(byId.size, all.length, 'IDs collide across original data, events, registry or new nodes');
  const used = new Set();
  for (const n of nodes) {
    for (const field of ['title', 'period', 'description', 'uncertainty']) bilingual(n[field], n.id + '.' + field);
    assert.ok(kinds.has(n.kind), n.id);
    citations(n.sources, n.id);
    if (n.location) {
      assert.ok(coords(n.location), n.id);
      bilingual(n.location.name, n.id);
    } else bilingual(n.geography, n.id + ' unplotted geography');
    const t = n.time;
    if (t.precision === 'undated') assert.ok(t.era === null && t.start === null && t.end === null, n.id);
    else {
      assert.ok(eras.has(t.era) && Number.isInteger(t.start) && Number.isInteger(t.end) && t.start <= t.end, n.id);
      assert.ok(
        (t.precision === 'year' && t.start === t.end) || (t.precision === 'period' && t.start < t.end),
        n.id
      );
    }
    if (n.mediaRef) assert.ok(byId.get(n.mediaRef)?.media, n.id + ' media');
  }
  for (const e of edges) {
    assert.ok(!used.has(e.id) && byId.has(e.sourceId) && byId.has(e.targetId) && e.sourceId !== e.targetId, e.id);
    assert.ok(types.has(e.type) && e.directed === !symmetric.has(e.type), e.id + ' direction');
    const ends = [e.sourceId, e.targetId];
    if (!e.directed) ends.sort();
    const signature = [e.type, ...ends].join('|');
    assert.ok(!used.has(signature), e.id + ' duplicate relationship');
    used.add(e.id);
    used.add(signature);
    bilingual(e.description, e.id);
    bilingual(e.musicalExplanation, e.id);
    citations(e.sources, e.id);
    assert.ok(['documented', 'interpretive'].includes(e.confidence), e.id);
    if (e.timeRef) assert.ok(byId.has(e.timeRef), e.id + ' temporal reference');
    if (e.map) {
      assert.ok(
        ['fusion', 'influence', 'circulation', 'transmission', 'development'].includes(e.type),
        e.id + ' route type'
      );
      const places = ends.map((id) => {
        const r = byId.get(id);
        return r.location || byId.get(r.work)?.location;
      });
      assert.ok(places.every(coords), e.id + ' route coordinates');
      assert.notDeepEqual(places[0].coordinates, places[1].coordinates, e.id);
    }
  }
  const codes = new Set(),
    registrants = new Map(registry.map((r) => [r.id, r]));
  for (const b of bindings) {
    assert.ok(!codes.has(b.code) && b.recordIds.length && b.registrationIds.length, b.code);
    codes.add(b.code);
    citations(b.sources, b.code);
    for (const id of b.recordIds) {
      assert.ok(byId.has(id) && !registrants.has(id), id);
      for (const row of b.registrationIds) {
        assert.equal(registrants.get(row)?.code, b.code, row);
        const key = [id, 'listing', row].join('|');
        assert.ok(!used.has(key), key);
        used.add(key);
      }
    }
  }
  for (const [rootId, steps] of Object.entries(timelines)) {
    assert.ok(byId.has(rootId) && steps.length >= 2, rootId);
    const seen = new Set();
    for (const s of steps) {
      const key = s.nodeId + '|' + (s.year ?? '');
      assert.ok(
        !seen.has(key) && byId.has(s.nodeId) && (kinds.has(s.kind) || types.has(s.kind)),
        rootId + ' ' + key
      );
      seen.add(key);
      bilingual(s.label, key);
      citations(s.sources, key);
      if (s.year != null)
        assert.ok(
          Number.isInteger(s.year) &&
            s.year !== 0 &&
            [...eras.values()].some((e) => e.start <= s.year && s.year <= e.end),
          key
        );
    }
  }
  checkStaged([
    'index.html',
    'css/music-research.css',
    'js/music-atlas.js',
    'js/music-connections.js',
    'js/music-research-ui.js',
    'js/music-i18n.js',
    ...[
      'records',
      'historical-records',
      'events',
      'registry',
      'sources',
      'connections',
      'connection-nodes',
      'connection-register',
      'tradition-timelines'
    ].map((k) => 'data/music/' + k + '.json')
  ]);
  console.log('Connection integrity passed.', JSON.stringify(coverage()));
}
module.exports = { root, read, byId, eras, sources, citations, bilingual, checkStaged, coverage };
if (require.main === module) check();

import { byId, tr, element, action, svg, activateSvg, reveal, kindLabel } from './music-research-ui.js';
import { registerSources } from './music-registry.js';

const pageSize = 5;
const developmentalTypes = new Set(['transmission', 'development', 'fusion', 'influence', 'adaptation', 'variation', 'circulation']);
const relationPriority = (edge) => edge.directed ? (developmentalTypes.has(edge.type) ? 0 : 1) : 2;

function curvePose(controlPoints, fraction) {
  let points = controlPoints;
  while (points.length > 2) {
    points = points.slice(0, -1).map((point, index) => [
      point[0] * (1 - fraction) + points[index + 1][0] * fraction,
      point[1] * (1 - fraction) + points[index + 1][1] * fraction
    ]);
  }
  const [start, end] = points;
  return {
    x: start[0] * (1 - fraction) + end[0] * fraction,
    y: start[1] * (1 - fraction) + end[1] * fraction,
    angle: Math.atan2(end[1] - start[1], end[0] - start[0]) * 180 / Math.PI
  };
}

const statusNames = {
  current: ['当前时期', 'In this period'],
  past: ['较早', 'Earlier'],
  future: ['后世', 'Later'],
  undated: ['年代待考', 'Date uncertain'],
  dated: ['有年代记录', 'Dated evidence']
};
const edgeGroup = (type) =>
  ({
    fusion: 'exchange',
    influence: 'exchange',
    circulation: 'travel',
    transmission: 'travel',
    comparison: 'compare',
    shared_melody: 'melody',
    variation: 'melody',
    adaptation: 'melody',
    development: 'change',
    version: 'change',
    repertoire: 'work',
    instrument_relation: 'work'
  })[type] || 'evidence';

export class ConnectionExplorer {
  constructor(atlas, nodes, edges, timelines, bindings) {
    this.atlas = atlas;
    this.timelines = timelines;
    this.nodes = nodes.map((node) => ({ ...node, light: true, category: 'historicalEvidence', aliases: [] }));
    for (const node of this.nodes) atlas.recordsById.set(node.id, node);
    this.byNode = new Map();
    const index = (edge) => {
      for (const id of [edge.sourceId, edge.targetId]) {
        if (!this.byNode.has(id)) this.byNode.set(id, []);
        this.byNode.get(id).push(edge);
      }
    };
    edges.forEach(index);
    for (const binding of bindings) {
      for (const sourceId of binding.recordIds) {
        for (const targetId of binding.registrationIds) {
          index({
            id: sourceId + '--listing--' + targetId,
            sourceId,
            targetId,
            type: 'safeguarding',
            directed: true,
            registration: true,
            code: binding.code,
            sources: binding.sources,
            timeRef: targetId
          });
        }
      }
    }
    this.reset(null);
  }
  reset(id) {
    this.center = id;
    this.filter = '';
    this.page = 0;
    this.second = false;
    this.showMap = true;
    this.open = true;
    this.selectedEdge = null;
    this.timelineOpen = Boolean(
      this.timelineContext && this.timelines[this.timelineContext].some((step) => step.nodeId === id)
    );
    if (!this.timelineOpen) this.timelineContext = null;
  }
  t(zh, en) {
    return tr(this.atlas, zh, en);
  }
  lookup(id) {
    return this.atlas.recordsById.get(id) || this.atlas.eventsById.get(id);
  }
  neighbours(id) {
    const family = this.atlas.catalogFamily(id);
    const root = family?.main.id || id;
    const members = family?.members.map(item => item.id) || [id];
    const edges = new Map();
    for (const member of members) {
      for (const edge of this.byNode.get(member) || []) {
        const sourceId = this.atlas.catalogItem(this.lookup(edge.sourceId))?.id || edge.sourceId;
        const targetId = this.atlas.catalogItem(this.lookup(edge.targetId))?.id || edge.targetId;
        if (sourceId === targetId || (sourceId !== root && targetId !== root)) continue;
        edges.set(edge.id, {...edge, sourceId, targetId});
      }
    }
    return [...edges.values()];
  }
  other(edge, id) {
    return edge.sourceId === id ? edge.targetId : edge.sourceId;
  }
  time(item) {
    if (item?.year != null && (item.work || item.registered))
      return { start: item.year, end: item.year, precision: 'year', era: this.atlas.eraAt(item.year).id };
    return item?.time || {};
  }
  timeStatus(item) {
    const t = this.time(item),
      state = this.atlas.state;
    if (t.start == null) return 'undated';
    if (state.mode === 'all') return 'dated';
    const era = this.atlas.eraById.get(state.eraId);
    const lo = state.year ?? era.start,
      hi = state.year ?? era.end;
    return t.start > hi ? 'future' : t.end < lo ? 'past' : 'current';
  }
  eraLabel(item) {
    const a = this.atlas,
      t = this.time(item);
    if (t.start == null) return this.t('未定', 'Undated');
    const first = a.eraAt(t.start),
      last = a.eraAt(t.end);
    return a.l(first.title) + (first.id === last.id ? '' : ' → ' + a.l(last.title));
  }
  date(item) {
    const t = this.time(item);
    if (t.start == null) return this.t(...statusNames.undated);
    if (t.start === t.end && t.precision !== 'approximate') return this.atlas.yearLabel(t.start);
    return this.eraLabel(item) + ' · ' + this.atlas.spanLabel(t.start, t.end);
  }
  place(item) {
    item = this.atlas.catalogItem(item);
    // Heritage coordinates describe historical origins, not an applicant or a listing venue.
    if (!item || item.registered || item.id === 'voyager' || item.type === 'heritage') return null;
    return item.location || (item.work ? this.lookup(item.work)?.location : null);
  }
  go(id, { year, era, scroll = true, focus = true } = {}) {
    const item = this.lookup(id);
    if (!item) return;
    if (year == null && era == null && this.atlas.catalogFamily(item)?.members.length > 1) {
      this.atlas.selectItem(item, {keepTime:true, reveal:scroll, focus});
      return;
    }
    const a = this.atlas,
      t = this.time(item);
    a.stopAutoplay();
    a.guideIndex = -1;
    if (!a.inRegion(item)) a.region = 'all';
    const category = item.work ? 'events' : item.category;
    if (!a.filters.has(category)) {
      a.filters.add(category);
      a.renderFilters();
    }
    const exact = year ?? (t.start != null && t.start === t.end && t.precision !== 'approximate' ? t.start : null);
    if (exact != null) a.state = { mode: 'year', eraId: a.eraAt(exact).id, year: exact };
    else if (era || t.era) a.state = { mode: 'overview', eraId: era || t.era, year: null };
    a.selection = item;
    const point = this.place(item)?.coordinates;
    if (focus && point) a._ensureCoordInView(point);
    a.setPanel(true);
    a.render();
    if (scroll) a.revealCard();
  }
  renderLightCard(item) {
    const a = this.atlas;
    byId('music-kicker').textContent = kindLabel(a, item.kind) + ' · ' + a.l(item.period);
    byId('music-card-title').textContent = a.l(item.title);
    const body = byId('music-card-text');
    body.replaceChildren(element('p', a.l(item.description)));
    const place = item.location?.name || item.geography;
    if (place) body.append(element('p', a.l(place), 'music-card-place'));
    body.append(element('p', a.l(item.uncertainty), 'catalog-note'), a.buildSourceList(item.sources));
  }
  filtered(id) {
    return this.neighbours(id).filter((edge) => !this.filter || edge.type === this.filter)
      .sort((left, right) => relationPriority(left) - relationPriority(right));
  }
  graphPage() {
    const list = this.filtered(this.center);
    const direct = list.slice(this.page * pageSize, (this.page + 1) * pageSize);
    const extras = [];
    if (this.second) {
      const seen = new Set([
        this.center,
        ...this.neighbours(this.center).map((edge) => this.other(edge, this.center))
      ]);
      const parents = new Set(direct.map((edge) => this.other(edge, this.center)));
      for (const parent of parents) {
        const available = this.filtered(parent).filter((edge) => !seen.has(this.other(edge, parent)));
        const edge = available.find((candidate) => candidate.map) || available[0];
        if (!edge) continue;
        seen.add(this.other(edge, parent));
        extras.push({ edge, parent });
      }
    }
    return { list, direct, extras };
  }
  render() {
    const a = this.atlas,
      id = a.catalogItem(a.selection)?.id;
    if (id !== this.center) this.reset(id);
    const panel = byId('musical-connections'),
      edges = this.neighbours(id);
    const page = this.graphPage();
    this.drawMap(page.list, page.extras);
    panel.replaceChildren();
    const timeline = this.timelineFor(id);
    panel.hidden = !id || (!edges.length && !timeline);
    if (panel.hidden) return;
    const details = element('details', '', 'network-disclosure');
    details.open = this.open;
    const heading = element('summary');
    heading.append(
      element('span', this.t('音乐关联', 'Musical Connections')),
      element('small', String(edges.length))
    );
    details.append(heading);
    details.addEventListener('toggle', () => {
      if (details.isConnected) this.open = details.open;
    });
    if (edges.length) this.renderNetwork(details, edges, page);
    if (timeline) this.renderTimeline(details, timeline);
    panel.append(details);
  }
  timelineFor(id) {
    if (!id) return null;
    return (
      this.timelines[this.timelineContext] ||
      this.timelines[id] ||
      ((this.lookup(id)?.work || this.lookup(id)?.kind === 'recording' || this.lookup(id)?.kind === 'score') &&
        Object.values(this.timelines).find((steps) => steps.some((s) => s.nodeId === id)))
    );
  }
  activeRelation(edges) {
    return edges.find((edge) => edge.id === this.selectedEdge) ||
      edges.find((edge) => relationPriority(edge) === 0) || edges.find((edge) => edge.directed) || edges[0];
  }
  endpointPlace(item) {
    const location = this.place(item);
    return location ? this.atlas.l(location.name) : this.t('地点未标定', 'Location unspecified');
  }
  chronology(edge) {
    const left = this.lookup(edge.sourceId), right = this.lookup(edge.targetId);
    const first = this.time(left), second = this.time(right), a = this.atlas;
    if (first.start == null || second.start == null)
      return this.t('时间先后待考，已有年代见两端标注。', 'Chronology uncertain. Available dates appear at each endpoint.');
    if ((first.end ?? first.start) < second.start)
      return this.t('时间先后', 'Chronology') + ' · ' + a.l(left.title) + ' → ' + a.l(right.title);
    if ((second.end ?? second.start) < first.start)
      return this.t('时间先后', 'Chronology') + ' · ' + a.l(right.title) + ' → ' + a.l(left.title);
    return this.t('两端年代范围重叠，具体先后依所列证据判断。', 'The date ranges overlap. Ordering depends on the cited evidence.');
  }
  relationSummary(edge) {
    const a = this.atlas, section = element('section', '', 'relation-summary');
    section.setAttribute('aria-label', this.t('当前所选关系', 'Selected relationship'));
    section.append(element('strong', kindLabel(a, edge.type), 'relation-summary-kind'));
    const endpoints = element('div', '', 'relation-endpoints');
    for (const [index, id] of [edge.sourceId, edge.targetId].entries()) {
      if (index) endpoints.append(element('span', edge.directed ? '→' : '↔', 'relation-direction-arrow'));
      const item = this.lookup(id);
      const label = edge.directed
        ? (index ? this.t('关系终点', 'Relation target') : this.t('关系起点', 'Relation source'))
        : (index ? this.t('对照 B', 'Comparison B') : this.t('对照 A', 'Comparison A'));
      const endpoint = action('', () => this.go(id), 'relation-endpoint ' + (index ? 'is-target' : 'is-source'));
      endpoint.append(element('small', label), element('strong', a.l(item.title)),
        element('span', this.endpointPlace(item)), element('time', this.date(item)));
      endpoints.append(endpoint);
    }
    section.append(endpoints);
    if (edge.directed && !edge.registration) {
      section.append(element('p', a.l(this.lookup(edge.sourceId).title) + ' → ' +
        a.l(this.lookup(edge.targetId).title) + ' · ' + kindLabel(a, edge.type), 'relation-direction-statement'));
      section.append(element('p', a.l(edge.description), 'relation-causal-description'));
    }
    section.append(element('p', this.chronology(edge), 'relation-chronology'));
    if (!edge.directed)
      section.append(element('p', this.t('此处比较音乐特征，时间排序与传承方向分别判断。',
        'This link compares musical features. Chronology and transmission are assessed separately.'), 'relation-semantics'));
    return section;
  }
  renderNetwork(details, edges, { list, direct, extras }) {
    const a = this.atlas,
      controls = element('div', '', 'network-controls');
    const select = element('select');
    select.setAttribute('aria-label', this.t('筛选关联类型', 'Filter relationship types'));
    select.append(new Option(this.t('全部关联类型', 'All relationship types'), ''));
    for (const k of new Set(edges.map((e) => e.type))) select.append(new Option(kindLabel(a, k), k));
    select.value = this.filter;
    select.onchange = () => {
      this.filter = select.value;
      this.page = 0;
      this.selectedEdge = null;
      this.render();
    };
    const hide = action(
      this.showMap ? this.t('隐藏地图关联', 'Hide map links') : this.t('显示地图关联', 'Show map links'),
      () => {
        this.showMap = !this.showMap;
        this.render();
      }
    );
    hide.setAttribute('aria-pressed', String(this.showMap));
    controls.append(select, hide);
    details.append(controls);
    const selected = this.activeRelation([...list, ...extras.map((item) => item.edge)]);
    if (selected) details.append(this.relationSummary(selected));
    this.graph(details, direct, extras);
    const pager = element('div', '', 'graph-pager');
    if (list.length > pageSize) {
      const back = action('‹', () => {
        this.page--;
        this.selectedEdge = null;
        this.render();
      });
      const next = action('›', () => {
        this.page++;
        this.selectedEdge = null;
        this.render();
      });
      back.disabled = !this.page;
      next.disabled = (this.page + 1) * pageSize >= list.length;
      back.setAttribute('aria-label', this.t('上一组关联', 'Previous relationships'));
      next.setAttribute('aria-label', this.t('下一组关联', 'Next relationships'));
      pager.append(
        back,
        element(
          'small',
          `${this.page * pageSize + 1}–${Math.min((this.page + 1) * pageSize, list.length)} / ${list.length}`
        ),
        next
      );
    }
    const expand = action(
      this.second ? this.t('仅看一阶', 'Direct only') : this.t('展开二阶', 'Explore second degree'),
      () => {
        this.second = !this.second;
        this.render();
      }
    );
    expand.setAttribute('aria-pressed', String(this.second));
    pager.append(expand);
    details.append(pager);
    if (this.second && !extras.length)
      details.append(
        element(
          'small',
          this.t('本组没有更多符合筛选的邻居。', 'This group has no additional matching neighbours.'),
          'graph-note'
        )
      );
    const all = [...direct, ...extras.map((e) => e.edge)];
    const edge =
      all.find((e) => e.id === this.selectedEdge) ||
      (this.selectedEdge && this.filtered(this.center).find((e) => e.id === this.selectedEdge)) ||
      direct[0];
    if (edge)
      this.edgeDetail(details, edge, extras.find((extra) => extra.edge.id === edge.id)?.parent || this.center);
  }
  graph(host, direct, extras) {
    const a = this.atlas,
      first = [...new Set(direct.map((e) => this.other(e, this.center)))];
    const row = 68,
      w = extras.length ? 580 : 352,
      h = Math.max(80, first.length * row + 12);
    const box = element('div', '', 'relationship-canvas');
    const drawing = svg(
      'svg',
      {
        viewBox: `0 0 ${w} ${h}`,
        class: 'relationship-graph',
        'aria-label': this.t('交互式有向关联图', 'Interactive relationship graph')
      },
      box
    );
    if (extras.length) drawing.classList.add('has-second');
    const defs = svg('defs', {}, drawing);
    const marker = svg(
      'marker',
      {
        id: 'network-arrow',
        viewBox: '0 0 8 8',
        refX: 7,
        refY: 4,
        markerWidth: 11,
        markerHeight: 11,
        orient: 'auto-start-reverse'
      },
      defs
    );
    svg('path', { d: 'M0 0 L8 4 L0 8 z', fill: 'context-stroke' }, marker);
    const pos = new Map([[this.center, { x: 2, y: h / 2, w: 103 }]]);
    first.forEach((id, i) => pos.set(id, { x: 175, y: row * i + 37, w: 173 }));
    extras.forEach(({ edge, parent }) =>
      pos.set(this.other(edge, parent), { x: 407, y: pos.get(parent).y, w: 170 })
    );
    const drawEdge = (edge, left, right, offset = 0) => {
      const p = pos.get(left),
        q = pos.get(right),
        x = p.x + p.w,
        y = p.y + offset,
        end = q.y + offset,
        mid = (x + q.x) / 2;
      const d = `M ${x} ${y} C ${mid} ${y} ${mid} ${end} ${q.x} ${end}`;
      const group = svg(
        'g',
        { class: 'graph-edge ' + edgeGroup(edge.type) + (edge.id === this.activeRelation(direct)?.id ? ' is-active' : ''), 'data-edge': edge.id, 'data-type': edge.type },
        drawing
      );
      const path = svg('path', { d, class: 'edge-stroke' }, group);
      if (edge.directed)
        path.setAttribute(edge.sourceId === left ? 'marker-end' : 'marker-start', 'url(#network-arrow)');
      svg('path', { d, class: 'edge-hit' }, group);
      activateSvg(
        group,
        kindLabel(a, edge.type) +
          ' · ' +
          a.l(this.lookup(edge.sourceId).title) +
          ' / ' +
          a.l(this.lookup(edge.targetId).title),
        () => this.showEdge(edge)
      );
    };
    direct.forEach((edge, i) => {
      const right = this.other(edge, this.center);
      const dup = direct.slice(0, i).filter((e) => this.other(e, this.center) === right).length;
      drawEdge(edge, this.center, right, dup * 9);
    });
    extras.forEach(({ edge, parent }) => drawEdge(edge, parent, this.other(edge, parent)));
    for (const [id, p] of pos) {
      const item = this.lookup(id),
        center = id === this.center,
        st = this.timeStatus(item);
      const group = svg('g', { class: `graph-node ${center ? 'is-center' : st}`, 'data-node': id }, drawing);
      const obj = svg('foreignObject', { x: p.x, y: p.y - 29, width: p.w, height: 58 }, group);
      const label = element('div', '', 'graph-node-label');
      label.append(
        element('strong', a.l(item.title)),
        element(
          'small',
          this.endpointPlace(item) + ' · ' + this.date(item)
        )
      );
      obj.append(label);
      activateSvg(group, a.l(item.title) + ' · ' + this.date(item), () => this.go(id));
    }
    host.append(
      box,
      element(
        'small',
        this.t(
          '点节点换中心，点线读证据。箭头标明关系方向。',
          'Select a node to explore, or a line to read its evidence. Arrows show direction.'
        ),
        'graph-note'
      )
    );
  }
  showEdge(edge, fromMap = false) {
    this.selectedEdge = edge.id;
    this.open = true;
    const idx = this.filtered(this.center).findIndex((e) => e.id === edge.id);
    if (idx >= 0) this.page = Math.floor(idx / pageSize);
    this.atlas.setPanel(true);
    this.render();
    this.atlas.fitMusicPlaces([edge.sourceId, edge.targetId]);
    const detail = byId('relationship-evidence');
    if (detail) {
      if (fromMap) reveal(detail);
      detail.focus({ preventScroll: true });
    }
  }
  edgeDetail(host, edge, parent) {
    const a = this.atlas,
      section = element('section', '', 'relationship-evidence');
    section.id = 'relationship-evidence';
    section.tabIndex = -1;
    const left = this.lookup(edge.sourceId),
      right = this.lookup(edge.targetId);
    section.append(
      element('span', kindLabel(a, edge.type), 'evidence-type ' + edgeGroup(edge.type)),
      element('h4', this.t('关系证据', 'Relationship evidence'))
    );
    if (edge.registration) {
      section.append(
        element(
          'p',
          this.t(
            `项目 ${edge.code} 的本批名录列有相关音乐传统或地方子项。年份对应公布批次，曲目、演员与录音另有各自年代。`,
            `This batch of project ${edge.code} names the musical tradition or its local subproject. The year dates recognition. Works, performers and recordings have their own dates.`
          )
        )
      );
      const link = element('a', this.t('国务院 · 本批名录', 'State Council · Published register'));
      link.href = registerSources[right.year];
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      section.append(link);
    } else {
      section.append(element('p', a.l(edge.description)), element('p', a.l(edge.musicalExplanation)));
      if (edge.uncertainty) section.append(element('p', a.l(edge.uncertainty), 'catalog-note'));
      else if (edge.type === 'comparison')
        section.append(
          element(
            'small',
            this.t(
              '比较依据限于所列音响或物证。传承关系需要独立史料。',
              'This comparison rests on the cited sounds or objects. Descent requires independent evidence.'
            ),
            'graph-note'
          )
        );
    }
    if (edge.timeRef) {
      const item = this.lookup(edge.timeRef);
      section.append(element('small', this.date(item) + ' · ' + a.l(item.title), 'graph-note'));
    } else
      section.append(
        element(
          'small',
          this.t('此联系未另定发生年份。', 'No separate year is established for this relationship.'),
          'graph-note'
        )
      );
    const sources = element('details', '', 'edge-sources');
    sources.append(
      element('summary', this.t('查看出处', 'View sources') + ` · ${edge.sources.length}`),
      a.buildSourceList(edge.sources)
    );
    const target = this.other(edge, parent);
    section.append(
      sources,
      action(
        this.t('打开条目', 'Open entry') + ' · ' + a.l(this.lookup(target).title),
        () => this.go(target),
        'research-link'
      )
    );
    host.append(section);
  }
  renderTimeline(host, steps) {
    const a = this.atlas,
      section = element('details', '', 'tradition-timeline');
    section.open = this.timelineOpen;
    section.addEventListener('toggle', () => {
      if (section.isConnected) this.timelineOpen = section.open;
    });
    section.append(element('summary', this.t('音乐发展时间线', 'Tradition timeline') + ' · ' + steps.length));
    const list = element('ol');
    for (const step of steps) {
      const li = element('li'),
        jump = action(
          a.l(step.label),
          () => {
            this.timelineContext = Object.keys(this.timelines).find((key) => this.timelines[key] === steps);
            this.go(step.nodeId, { year: step.year, scroll: false });
            const track = byId('musical-connections').querySelector('.tradition-timeline');
            if (track) reveal(track);
          },
          'timeline-jump'
        );
      jump.dataset.timelineNode = step.nodeId;
      li.append(element('small', kindLabel(a, step.kind)), jump);
      const cite = element('details', '', 'edge-sources');
      cite.append(element('summary', this.t('出处', 'Source')), a.buildSourceList(step.sources));
      li.append(cite);
      list.append(li);
    }
    section.append(list);
    host.append(section);
  }
  resizeMapRoutes(unit) {
    for (const route of byId('connection-lines').querySelectorAll('.map-relation')) {
      for (const marker of route.querySelectorAll('marker')) {
        marker.setAttribute('markerWidth', 15 * unit);
        marker.setAttribute('markerHeight', 15 * unit);
      }
      for (const symbol of route.querySelectorAll('.map-arrow-symbol'))
        symbol.setAttribute('transform', `scale(${unit})`);
      const x = Number(route.dataset.sourceX), y = Number(route.dataset.sourceY);
      let d, controlPoints;
      if (route.dataset.samePlace === 'true') {
        controlPoints = [[x + 9 * unit, y - 3 * unit], [x + 85 * unit, y - 85 * unit], [x - 65 * unit, y - 85 * unit], [x - 9 * unit, y - 4 * unit]];
        d = `M ${x + 9 * unit} ${y - 3 * unit} C ${x + 85 * unit} ${y - 85 * unit} ${x - 65 * unit} ${y - 85 * unit} ${x - 9 * unit} ${y - 4 * unit}`;
        const label = route.querySelector('.map-loop-label');
        label.setAttribute('x', x);
        label.setAttribute('y', y - 74 * unit);
        label.setAttribute('font-size', 12 * unit);
      } else {
        const tx = Number(route.dataset.targetX), ty = Number(route.dataset.targetY);
        const dx = tx - x, dy = ty - y, length = Math.hypot(dx, dy);
        const inset = Math.min(20 * unit, length / 4);
        const startX = x + dx / length * inset, startY = y + dy / length * inset;
        const endX = tx - dx / length * inset, endY = ty - dy / length * inset;
        controlPoints = [[startX, startY], [(x + tx) / 2 - dy * .16, (y + ty) / 2 + dx * .16], [endX, endY]];
        d = `M ${startX} ${startY} Q ${(x + tx) / 2 - dy * .16} ${(y + ty) / 2 + dx * .16} ${endX} ${endY}`;
      }
      for (const path of route.querySelectorAll(':scope > path')) path.setAttribute('d', d);
      for (const arrow of route.querySelectorAll('.map-fixed-arrow')) {
        const pose = curvePose(controlPoints, Number(arrow.dataset.fraction));
        arrow.setAttribute('transform', `translate(${pose.x},${pose.y}) rotate(${pose.angle})`);
      }
      for (const motion of route.querySelectorAll('animateMotion')) {
        if (motion.getAttribute('path') !== d) motion.setAttribute('path', d);
      }
    }
  }

  drawMap(edges, extras) {
    const a = this.atlas,
      lines = byId('connection-lines'),
      places = byId('connection-places'),
      key = byId('connection-map-key');
    const keyOpen = key.querySelector('details')?.open;
    lines.replaceChildren();
    places.replaceChildren();
    key.replaceChildren();
    key.hidden = true;
    const id = this.center;
    const visible = Boolean(id && this.showMap);
    byId('music-markers').classList.toggle('with-connections', visible && edges.length > 0);
    for (const pin of byId('music-markers').querySelectorAll('.music-pin')) pin.removeAttribute('data-connection-node');
    if (!visible) return;
    const points = new Map(),
      coords = new Map();
    const secondRoutes = extras.map((item) => item.edge).filter((edge) => edge.map);
    const secondIds = new Set(secondRoutes.map((edge) => edge.id));
    const activeEdge = this.activeRelation([...edges, ...extras.map((item) => item.edge)]);
    const routes = [...new Map(
      [...edges.filter((edge) => edge.map || relationPriority(edge) === 0), ...secondRoutes, ...(activeEdge ? [activeEdge] : [])]
        .map((edge) => [edge.id, edge])
    ).values()];
    const routePlaces = new Set(routes.flatMap((edge) => [edge.sourceId, edge.targetId]));
    const studyPlaces = id === a.studies.active?.root && !this.filter ? a.studies.active.places : [];
    const add = (itemId) => {
      const place = this.place(this.lookup(itemId));
      if (place) {
        points.set(itemId, place);
        coords.set(itemId, a.projector.toScreen(...place.coordinates));
      }
    };
    const nearest = edges.filter((e) => !e.registration).slice(0, 8);
    for (const e of nearest) add(this.other(e, id));
    for (const itemId of routePlaces) add(itemId);
    for (const itemId of studyPlaces) add(itemId);
    add(id);
    if (!points.size || (!edges.length && !a.studies.active)) return;
    const types = new Set();
    for (const e of routes) {
      const p = coords.get(e.sourceId),
        q = coords.get(e.targetId);
      if (!p || !q) continue;
      const dx = q[0] - p[0],
        dy = q[1] - p[1];
      const samePlace = Math.hypot(dx, dy) < 0.000001;
      const g = svg(
        'g',
        {
          class: 'map-relation ' + edgeGroup(e.type) + (e.id === activeEdge?.id ? ' is-active' : ''),
          'data-same-place': String(samePlace),
          'data-directed': String(Boolean(e.directed)),
          'data-source-x': p[0],
          'data-source-y': p[1],
          'data-target-x': q[0],
          'data-target-y': q[1],
          'data-edge': e.id,
          'data-type': e.type,
          'data-degree': secondIds.has(e.id) ? 2 : 1
        },
        lines
      );
      const d = `M ${p[0]} ${p[1]} Q ${(p[0] + q[0]) / 2 - dy * 0.16} ${(p[1] + q[1]) / 2 + dx * 0.16} ${q[0]} ${q[1]}`;
      const routeId = `map-route-${routes.indexOf(e)}`;
      svg('path', { d, class: 'map-route-halo' }, g);
      const stroke = svg('path', { d, class: 'edge-stroke', id: routeId }, g);
      svg('path', { d, class: 'map-route-flow' }, g);
      if (e.directed) {
        for (const fraction of [.4, .72]) {
          const arrow = svg('g', { class: 'map-fixed-arrow', 'data-fraction': fraction, 'aria-hidden': 'true' }, g);
          const symbol = svg('g', { class: 'map-arrow-symbol' }, arrow);
          svg('path', { d: 'M -11 -8 L 6 0 L -11 8 L -6 0 Z' }, symbol);
        }
        const marker = svg('marker', {
          id: `${routeId}-arrow`, viewBox: '0 0 12 12', refX: 10, refY: 6,
          markerWidth: 14, markerHeight: 14, markerUnits: 'userSpaceOnUse', orient: 'auto'
        }, g);
        svg('path', { d: 'M 1 1 L 11 6 L 1 11 L 4 6 Z', class: 'map-arrow-head' }, marker);
        stroke.setAttribute('marker-end', `url(#${routeId}-arrow)`);
        for (let i = 0; i < 3; i++) {
          const moving = svg('g', { class: 'map-moving-arrow', 'aria-hidden': 'true' }, g);
          const symbol = svg('g', { class: 'map-arrow-symbol' }, moving);
          svg('path', { d: 'M -7 -5 L 3 0 L -7 5 L -4 0 Z' }, symbol);
          svg('animateMotion', {
            path: d, dur: '3s', begin: `${-i}s`, repeatCount: 'indefinite', rotate: 'auto'
          }, moving);
        }
      }
      if (samePlace) {
        const label = svg('text', { class: 'map-loop-label' }, g);
        label.textContent = this.t('同地关联', 'Same-place link');
      }
      svg('path', { d, class: 'edge-hit' }, g);
      activateSvg(g, kindLabel(a, e.type) + ' · ' + a.l(e.description), () => this.showEdge(e, true));
      types.add(e.type);
    }
    // At city-scale resolution co-located witnesses share a pin. Every ID stays in the graph.
    const used = new Set(), represented = new Set();
    for (const itemId of [id, ...routePlaces, ...points.keys()]) {
      if (!points.has(itemId)) continue;
      const [x, y] = coords.get(itemId),
        item = this.lookup(itemId),
        point = points.get(itemId);
      const signature = point.coordinates.map((v) => v.toFixed(1)).join(',');
      if (used.has(signature)) continue;
      used.add(signature);
      represented.add(itemId);
      const root = itemId === id,
        st = this.timeStatus(item);
      const g = svg('g', { transform: `translate(${x},${y})`, 'data-map-node': itemId }, places);
      const icon = svg('g', { class: `connection-symbol ${st}${root ? ' is-center' : ''}` }, g);
      if (root || routePlaces.has(itemId)) {
        svg('circle', { r: root ? 20 : 15, class: 'connection-focus-halo' }, icon);
        svg('circle', { r: root ? 15 : 11, class: 'connection-focus-ring' }, icon);
      }
      svg('circle', { r: root ? 10 : 7, class: 'connection-dot' }, icon);
      const label = a.l(point.name) + ' · ' + a.l(item.title) + ' · ' + this.t(...statusNames[st]);
      if (root || routePlaces.has(itemId) || studyPlaces.includes(itemId)) {
        svg('text', { x: root ? 13 : 9, y: root ? -9 : 15 }, icon).textContent = a.l(point.name);
      }
      activateSvg(icon, label, () => a.toggleMapItem(item, {connected:true}));
      icon.setAttribute('aria-pressed', String(root));
    }
    if (activeEdge) {
      const colocated = coords.has(activeEdge.sourceId) && coords.has(activeEdge.targetId) &&
        Math.hypot(coords.get(activeEdge.sourceId)[0] - coords.get(activeEdge.targetId)[0],
          coords.get(activeEdge.sourceId)[1] - coords.get(activeEdge.targetId)[1]) < 0.000001;
      for (const [index, itemId] of [activeEdge.sourceId, activeEdge.targetId].entries()) {
        if (!coords.has(itemId)) continue;
        const item = this.lookup(itemId), [x, y] = coords.get(itemId);
        const other = coords.get(index ? activeEdge.sourceId : activeEdge.targetId);
        const side = colocated ? (index ? 1 : -1) : (other && x < other[0] ? -1 : 1);
        const anchor = svg('g', { transform: `translate(${x},${y})`, class: 'map-endpoint-anchor' }, places);
        const badge = svg('g', { class: 'map-endpoint-badge ' + (index ? 'is-target' : 'is-source'),
          'data-side': side, 'data-anchor-x': x, 'data-anchor-y': y }, anchor);
        const role = activeEdge.directed
          ? (index ? this.t('终点', 'Target') : this.t('起点', 'Source'))
          : (index ? this.t('对照 B', 'Comparison B') : this.t('对照 A', 'Comparison A'));
        const title = role + ' · ' + this.endpointPlace(item);
        const name = a.l(item.title), date = this.date(item);
        const width = Math.max(148, Math.min(310, Math.max(title.length, name.length, date.length) * 12 + 24));
        const offset = side < 0 ? -width - 22 : 22;
        badge.dataset.width = width;
        badge.dataset.offset = offset;
        svg('rect', { x: offset, y: 23, width, height: 70, rx: 6 }, badge);
        svg('text', { x: offset + 11, y: 42, class: 'map-endpoint-role' }, badge).textContent = title;
        svg('text', { x: offset + 11, y: 62, class: 'map-endpoint-title' }, badge).textContent = name;
        svg('text', { x: offset + 11, y: 81, class: 'map-endpoint-date' }, badge).textContent = date;
      }
    }
    for (const pin of byId('music-markers').querySelectorAll('.music-pin')) {
      if (represented.has(pin.dataset.music))
        pin.setAttribute('data-connection-node', 'true');
    }
    a.resizeMapSymbols();
    key.hidden = false;
    const details = element('details');
    details.open = Boolean(keyOpen);
    details.append(
      element(
        'summary',
        this.t('跨时期关联', 'Across periods') +
          ' · ' +
          (a.state.mode === 'all' ? this.t('全部时期', 'All periods') : a.l(a.eraById.get(a.state.eraId).title))
      )
    );
    details.append(
      element(
        'p',
        this.t(
          '底图表示当前历史背景。节点年代取自所列物证、谱本、演出或传统的年代记录，传统此后仍可延续。',
          'The basemap gives historical context. Pins date the cited object, publication, performance or evidence for a tradition. A tradition may continue into later periods.'
        )
      )
    );
    const legend = element('div', '', 'map-statuses');
    for (const st of ['current', 'past', 'future', 'undated'])
      legend.append(element('span', this.t(...statusNames[st]), st));
    details.append(legend);
    for (const k of types) {
      const sample = element('span', kindLabel(a, k), 'map-line-legend ' + edgeGroup(k));
      sample.dataset.type = k;
      details.append(sample);
    }
    if (secondRoutes.length)
      details.append(
        element(
          'small',
          this.t('含二阶地理关联', 'Includes second-degree geographic links') + ' · ' + secondRoutes.length,
          'graph-note'
        )
      );
    if (routes.length)
      details.append(
        action(
          this.t('定位关联地点', 'Fit linked places'),
          () => a.fitMusicPlaces([id, ...routePlaces]),
          'research-link'
        )
      );
    key.append(details);
    if (types.size)
      key.append(
        element(
          'small',
          this.t(
            '示意性文化关联，并非复原的真实历史行进路线。',
            'Schematic cultural connection — not a reconstructed historical route.'
          ),
          'route-note'
        )
      );
  }
}

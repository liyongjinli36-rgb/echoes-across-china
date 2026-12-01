import { strings, guide, cities } from './music-i18n.js';
import { buildRegistry, registerCategories, registerSources } from './music-registry.js';

import { ConnectionExplorer } from './music-connections.js';
import { TeachingCases } from './music-teaching-cases.js';

const el = id => document.getElementById(id);
const categories = [...new Set(['folk','solo','ensemble','narrative','opera',...registerCategories,'historicalEvidence','events'])];
const regionLabels = new Map([['all','areaAll'],['north','areaNorth'],['east-central','areaEast'],['south','areaSouth']]);
// These two recordings predate the region field in the source data.
const legacyListeningRegions = new Map([['guqin','north'],['dragon-drum','south']]);
const registryPageSize = 18;
const speeds = [0.5, 1, 2, 4];
const initialParams = new URLSearchParams(location.search);
const localePreference = params => params.get('lang') === 'en' ? 'en' : 'zh';
const text = (key, locale) => strings[key][locale === 'en' ? 1 : 0];

function separateMarkerCenters(markers, minimumDistance) {
  const placed = [];
  return markers.map(marker => {
    let position;
    for (let radius = 0; !position; radius += 2) {
      const count = radius ? Math.max(8, Math.ceil(2 * Math.PI * radius / 5)) : 1;
      for (let index = 0; index < count; index++) {
        const angle = index * 2 * Math.PI / count;
        const x = marker.x + radius * Math.cos(angle);
        const y = marker.y + radius * Math.sin(angle);
        if (placed.some(other => Math.hypot(x - other.x, y - other.y) < minimumDistance)) continue;
        position = { ...marker, x, y, dx: x - marker.x, dy: y - marker.y };
        break;
      }
    }
    placed.push(position);
    return position;
  });
}

function buildCatalogGroups(items, preferredIds, edges) {
  const unique = new Map(items.map(item => [item.id, item]));
  const parents = new Map([...unique.keys()].map(id => [id, id]));
  const root = id => {
    let current = id;
    while (parents.get(current) !== current) current = parents.get(current);
    return current;
  };
  const join = (left, right) => {
    if (parents.has(left) && parents.has(right)) parents.set(root(right), root(left));
  };
  const titles = new Map();
  for (const item of unique.values()) {
    const key = normalized(item.title.zh);
    if (titles.has(key)) join(titles.get(key), item.id);
    else titles.set(key, item.id);
    if (item.work) join(item.work, item.id);
  }
  for (const edge of edges) if (edge.type === 'safeguarding') join(edge.sourceId, edge.targetId);
  const grouped = new Map();
  for (const item of unique.values()) {
    const key = root(item.id);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(item);
  }
  const byId = new Map();
  const rank = item => preferredIds.has(item.id) ? (item.media ? 0 : 1) : item.location && !item.registered ? 2 : 3;
  for (const members of grouped.values()) {
    members.sort((a, b) => rank(a) - rank(b));
    const group = { main: members[0], members };
    for (const item of members) byId.set(item.id, group);
  }
  return byId;
}

function node(tag, value, className) {
  const element = document.createElement(tag);
  if (value) element.textContent = value;
  if (className) element.className = className;
  return element;
}

function button(label, action, className) {
  const element = node('button', label, className);
  element.type = 'button';
  element.addEventListener('click', action);
  return element;
}

function external(label, url) {
  const link = node('a', label);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function normalized(value) {
  return String(value).normalize('NFD').replace(/\p{Mark}/gu, '').toLowerCase()
    .replace(/[\s\p{Punctuation}\p{Symbol}]+/gu, '');
}

class MusicAtlas extends window.HistoricalAtlasController {
  constructor(eras, records, events, sources, registry, comparisons, historical, origins, narrative, nodes, edges, timelines, bindings, cases, waveform, figures) {
    super({ mapOnly: true });
    this.eras = eras;
    this.eraById = new Map(eras.map(era => [era.id, era]));
    this.records = [...records,...historical];
    this.events = events.filter(event => event.type !== 'heritage');
    this.sources = sources;
    this.narrative = narrative;
    this.phaseById = new Map(narrative.phases.map(phase => [phase.id, phase]));
    this.phaseByEra = new Map(narrative.phases.flatMap(phase => phase.eraIds.map(id => [id, phase])));
    this.registry = buildRegistry(registry,origins);
    this.comparisons = comparisons;
    this.registryPage = 0;
    this.registryRegion = '';
    this.registryCategory = '';
    this.recordsById = new Map([...this.records,...this.registry.entries].map(record => [record.id, record]));
    this.eventsById = new Map(events.map(event => [event.id, event]));
    this.connections = new ConnectionExplorer(this, nodes, edges, timelines, bindings);
    this.catalogGroups = buildCatalogGroups(
      [...this.recordsById.values(), ...events], new Set(this.records.map(item => item.id)), edges);
    this.catalogView = null;
    this.studies = new TeachingCases(this, cases, waveform, figures);
    this.filters = new Set(categories);
    this.guideIndex = -1;
    this.playSpeed = 1;
    this.audioState = 'idle';
    this.dynasties = [
      {key:'early', title:'先秦', badge:'先秦', tint:'#786658', fromYear:eras[0].start, toYear:eras[0].end, focusYear:eras[0].representativeYear},
      ...this.dynasties,
    ];
    this.dynasties.forEach(dynasty => {
      const era = this.eraById.get(dynasty.key);
      dynasty.fromYear = era.start;
      dynasty.toYear = era.end;
      dynasty.focusYear = era.representativeYear;
      dynasty.milestones = this.events.filter(event => this.eraAt(event.year).id === dynasty.key);
    });
    this.minYear = eras[0].start;
    this.maxYear = eras.at(-1).end;
    this._initTimelineBands();
    this.boot(initialParams);
  }

  t(key) { return text(key, this.locale); }
  l(value) { return value[this.locale]; }
  eraAt(year) { return this.eras.findLast(era => year >= era.start) || this.eras[0]; }
  yearLabel(year) {
    return this.locale === 'en' ? `${Math.abs(year)} ${year < 0 ? 'BCE' : 'CE'}`
      : `${year < 0 ? '公元前' : ''}${Math.abs(year)}年`;
  }
  spanLabel(from, to) {
    if (from === to) return this.yearLabel(from);
    if (this.locale === 'zh') return `${from < 0 ? '前' : ''}${Math.abs(from)}—${to < 0 ? '前' : ''}${Math.abs(to)}年`;
    if (from < 0 && to > 0) return `${this.yearLabel(from)}–${this.yearLabel(to)}`;
    return `${Math.abs(from)}–${this.yearLabel(to)}`;
  }

  eraSpan(era) {
    if (era.id === 'prc') return this.locale === 'en' ? '1949–present' : '1949年至今';
    return this.spanLabel(...(era.historicalRange || [era.start,era.end]));
  }

  boot(params) {
    this.locale = localePreference(params);
    this.setStateFromUrl(params);
    const image = el('terrain-relief-img');
    image.setAttribute('href', image.getAttribute(this._isMobileViewport() ? 'data-href-mobile' : 'data-href'));
    this.camera = this.regionCamera();
    this._applyCamera(true);
    this._buildScrubberBands({ skipRefreshLabels: true });
    this._bindScrubberDrag(el('scrubber-track'));
    this._bindScrubberNavigator();
    for (const [index, band] of [...el('dynasty-bands').children].entries()) {
      const id = this.dynasties[index].key;
      band.addEventListener('pointerdown', event => event.stopPropagation());
      band.addEventListener('click', () => this.selectEra(id));
      band.addEventListener('keydown', event => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        event.stopImmediatePropagation();
        this.selectEra(id);
      }, true);
    }
    this.bindControls();
    this.studies.bind();
    this.studies.readUrl(params);
    this.setLocale(this.locale);
    el('music-loading').hidden = true;
    if (this.studies.active) this.studies.reveal();
    else if (this.selection) this.revealCard();
  }

  setStateFromUrl(params) {
    this.region = regionLabels.has(params.get('region')) ? params.get('region') : 'all';
    const rawYear = Number(params.get('year'));
    const item = this.recordsById.get(params.get('music')) || null;
    let event = this.eventsById.get(params.get('event')) || null;
    if (!event && item && rawYear) event = this.events.find(e => e.work === item.id && e.year === rawYear) || null;
    const formerListingLink = (item?.registered && rawYear === item.year) || event?.type === 'heritage';
    const legacyWork = event?.type === 'heritage' ? this.recordsById.get(event.work) : null;
    if (legacyWork) event = null;
    const researchItem = this.connections.lookup(params.get('node'));
    const candidate = researchItem ? rawYear : event?.year ?? (formerListingLink ? null : rawYear);
    this.selection = event || item || legacyWork;
    if (researchItem) this.selection = researchItem;
    if (this.selection && !this.inRegion(this.selection)) this.selection = null;
    if (Number.isInteger(candidate) && candidate >= this.minYear && candidate <= this.maxYear && candidate !== 0) {
      this.state = { mode:'year', eraId:this.eraAt(candidate).id, year:candidate };
    } else if (!this.eraById.has(params.get('era')) && (!this.selection || this.selection.media || (this.selection.region && !this.selection.registered))) {
      this.state = {mode:'all',eraId:'prc',year:null};
    } else {
      const era = this.eraById.get(params.get('era')) || this.eraById.get(this.selection?.time?.era) || this.eraById.get('ming');
      this.state = {mode:'overview', eraId:era.id, year:null};
    }
    if (this.selection && this._isMobileViewport()) this.setPanel(true);
  }

  syncUrl() {
    const url = new URL(location.href);
    url.searchParams.set('lang', this.locale);
    for (const entry of ['region','era','year','music','event','node','study']) url.searchParams.delete(entry);
    if (this.region !== 'all') url.searchParams.set('region',this.region);
    if (this.state.mode === 'year') url.searchParams.set('year',this.state.year);
    if (this.state.mode === 'overview') url.searchParams.set('era',this.state.eraId);
    if (this.selection) url.searchParams.set('music', this.selection.work || this.selection.id);
    if (this.selection?.work) url.searchParams.set('event', this.selection.id);
    if (this.selection?.light || this.selection?.type === 'heritage' || (this.selection?.registered && this.state.year===this.selection.year)
      || (this.selection && !this.selection.work && this.events.some(e=>e.work===this.selection.id && e.year===this.state.year))) url.searchParams.set('node', this.selection.id);
    if (this.studies.active) url.searchParams.set('study', this.studies.active.id);
    if (url.href !== location.href) history.replaceState(history.state, '', url);
    el('act-home').href = `?lang=${this.locale}`;
  }

  setLocale(locale) {
    if (locale !== 'zh' && locale !== 'en') return;
    const network = el('musical-connections');
    if (this.connections.center===this.selection?.id && network.querySelector('.network-disclosure')) {
      this.connections.open = network.querySelector('.network-disclosure').open;
      this.connections.timelineOpen = network.querySelector('.tradition-timeline')?.open ?? false;
    }
    this.locale = locale;
    document.documentElement.lang = locale === 'en' ? 'en' : 'zh-CN';
    document.title = this.t('title');
    el('txt-seal').textContent = this.t('brand');
    el('site-heading').setAttribute('aria-label',this.t('title'));
    for (const element of document.querySelectorAll('[data-text]')) element.textContent = this.t(element.dataset.text);
    for (const element of document.querySelectorAll('[data-label]')) element.setAttribute('aria-label', this.t(element.dataset.label));
    for (const element of document.querySelectorAll('[data-placeholder]')) element.placeholder = this.t(element.dataset.placeholder);
    el('locale-zh').setAttribute('aria-pressed', String(locale === 'zh'));
    el('locale-en').setAttribute('aria-pressed', String(locale === 'en'));
    this.svg.setAttribute('aria-label', this.t('map'));
    el('scrubber-dock').setAttribute('aria-label', this.t('timeline'));
    for (const [id,key] of [['scrubber-track','slider'],['inp-year','yearInput'],['act-step-prev','previous'],['act-step-next','next'],['timeline-start','timelineStart'],['timeline-end','timelineEnd']]) {
      el(id).setAttribute('aria-label', this.t(key));
      el(id).title = this.t(key);
    }
    el('txt-year-suffix').textContent = this.t('yearSuffix');
    this.renderFilters();
    this.renderEraOptions();
    this.renderRegistryOptions();
    this.renderComparisons();
    this._refreshBandLabels();
    this.renderPlayback();
    this.render();
  }

  inRegion(item) {
    const record = this.catalogItem(item.work ? this.recordsById.get(item.work) : item);
    return this.region === 'all' || (record?.region || legacyListeningRegions.get(record?.id)) === this.region;
  }

  catalogFamily(item) {
    return item ? this.catalogGroups?.get(typeof item === 'string' ? item : item.id) : null;
  }
  catalogItem(item) {
    return this.catalogFamily(item)?.main || item;
  }
  memberInPeriod(item, eraId = this.state.eraId) {
    const time = this.connections.time(item), era = this.eraById.get(eraId);
    if (time.start == null) return false;
    const end = time.end ?? time.start;
    const until = eraId === this.state.eraId && this.state.mode === 'year' ? this.state.year : era.end;
    return time.start <= until && end >= era.start;
  }
  catalogChildLabel(item, main) {
    if (item.registered) return `${this.locale === 'zh' ? '非遗列录' : 'Heritage listing'} · ${item.year} · ${item.code}`;
    if (item.id === main.id) return this.locale === 'zh' ? '乐种与作品概览' : 'Tradition and work overview';
    const title = this.l(item.title);
    return normalized(item.title.zh) === normalized(main.title.zh)
      ? `${title} · ${this.connections.date(item)}` : title;
  }
  renderCatalogPeriods() {
    const family = this.catalogFamily(this.selection);
    if (!family || family.members.length < 2) return;
    const body = el('music-card-text');
    const section = node('section', '', 'catalog-periods');
    section.append(node('h4', this.locale === 'zh' ? '各时期与子项目' : 'Periods and subentries'));
    if (this.catalogView?.id !== family.main.id)
      this.catalogView = {id:family.main.id, era:this.state.mode === 'all' ? 'all' : this.state.eraId};
    const available = this.eras.filter(era => family.members.some(item => this.memberInPeriod(item, era.id)));
    const tabs = node('div', '', 'catalog-period-tabs');
    const options = [{id:'all', title:{zh:'全部时期',en:'All periods'}}, ...available];
    for (const era of options) {
      const tab = button(this.l(era.title), () => {
        this.catalogView = {id:family.main.id,era:era.id};
        this.render();
      }, 'research-button');
      tab.setAttribute('aria-pressed', String(this.catalogView.era === era.id));
      tabs.append(tab);
    }
    section.append(tabs);
    const members = family.members.filter(item => this.catalogView.era === 'all' || this.memberInPeriod(item, this.catalogView.era))
      .sort((left,right) => (this.connections.time(left).start ?? Infinity) - (this.connections.time(right).start ?? Infinity));
    const list = node('div', '', 'catalog-subentries');
    for (const item of members) {
      const entry = button(this.catalogChildLabel(item, family.main), () => {
        this.selectItem(item, {keepTime:true, reveal:false});
      }, 'music-row');
      entry.dataset.subitem = item.id;
      entry.setAttribute('aria-pressed', String(item.id === this.selection.id));
      entry.append(node('small', this.connections.date(item)));
      list.append(entry);
    }
    section.append(list);
    body.prepend(section);
    el('music-card-title').textContent = this.l(family.main.title);
  }

  visibleRecords() {
    const pool = [...this.records,...this.registry.datedProjects];
    const eligible = pool.filter(record => this.inRegion(record) && this.filters.has(record.category) && this.hasRecord(record));
    const visible = [...new Map(eligible.map(record => { const main = this.catalogItem(record); return [main.id,main]; })).values()];
    if (this.state.mode !== 'all') visible.sort((a,b) => (a.time?.start ?? Infinity) - (b.time?.start ?? Infinity));
    return visible;
  }

  regionCamera() {
    const home = this._getDefaultCamera();
    let coordinates;
    if (this.region === 'all') {
      if (this.state.mode !== 'all') return home;
      coordinates = [[73,53],[135,18]];
    } else {
      coordinates = this.records.filter(r => this.inRegion(r)).map(r => r.location.coordinates);
    }
    if (!coordinates.length) return home;
    const points = coordinates.map(point => this.projector.toScreen(...point));
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    const left = Math.min(...xs), top = Math.min(...ys);
    const width = Math.max(...xs) - left, height = Math.max(...ys) - top;
    const rect = this.svg.getBoundingClientRect();
    const aspect = rect.width && rect.height ? rect.height / rect.width : home.h / home.w;
    const padTop = Math.min(.32,105 / (rect.height || 500));
    const padBottom = .13;
    const w = Math.max(170,width * 1.35,height / (aspect * (1 - padTop - padBottom)) * 1.12);
    const h = w * aspect;
    return {x:left + width/2 - w/2,y:top + height/2 - h * (1+padTop-padBottom)/2,w,h,zoom:1000/w};
  }

  showAllPeriods() {
    this.catalogView = null;
    this.connections.reset(null);
    this.selectRegion('all');
  }

  selectRegion(region) {
    if (!regionLabels.has(region)) return;
    this.stopAutoplay();
    this.studies.leaveContext();
    this.region = region;
    this.selection = null;
    this.guideIndex = -1;
    this.searchActive = false;
    el('music-search').value = '';
    for (const section of ['registry','regions']) this.toggleBrowse(section,false);
    this.state = {mode:'all',eraId:'prc',year:null};
    this.setPanel(region !== 'all');
    this.render();
    el('chronicle-pane').scrollTop = 0;
    this._animateCameraTo(this.regionCamera());
  }

  selectEra(id) {
    if (id !== 'all' && !this.eraById.has(id)) return;
    this.stopAutoplay();
    this.state = id === 'all' ? {mode:'all',eraId:'prc',year:null} : {mode:'overview',eraId:id,year:null};
    this.catalogView = null;
    this.selection = null;
    this.render();
  }

  jumpToYear(value) {
    if (!Number.isFinite(value)) return;
    let year = Math.max(this.minYear, Math.min(this.maxYear, Math.round(value)));
    if (!year) year = this.year < 0 ? 1 : -1;
    this.state = {mode:'year',eraId:this.eraAt(year).id,year};
    this.catalogView = null;
    this.selection = this.events.find(event => event.year === year && this.inRegion(event)) || null;
    this.render();
  }

  toggleMapItem(item, { connected = false } = {}) {
    if (this.catalogItem(this.selection)?.id === this.catalogItem(item)?.id) {
      this.stopAutoplay();
      this.guideIndex = -1;
      this.selection = null;
      this.catalogView = null;
      this.connections.reset(null);
      this.render();
      return;
    }
    if (connected) this.connections.go(item.id);
    else this.selectItem(item, {keepTime:true});
  }

  selectItem(item, { focus = false, reveal = true, keepTime = false } = {}) {
    const record = item.work ? this.recordsById.get(item.work) : item;
    if (!this.inRegion(item)) this.selectRegion('all');
    this.selection = item;
    if (this.catalogFamily(item)?.members.length > 1) keepTime = true;
    if (!keepTime && item.work) {
      this.state = {mode:'year',eraId:this.eraAt(item.year).id,year:item.year};
    } else if (!keepTime && record.time?.era && !this.hasRecord(record) && this.connections.timeStatus(record)!=='current') {
      const {era,start,end} = record.time;
      this.state = start === end
        ? {mode:'year',eraId:this.eraAt(start).id,year:start}
        : {mode:'overview',eraId:era,year:null};
    }
    const coordinates = (item.location || record.location)?.coordinates;
    if (focus && coordinates) this._ensureCoordInView(coordinates);
    this.setPanel(true);
    this.render();
    if (reveal) this.revealCard();
  }

  fitMusicPlaces(ids) {
    const points=ids.map(id=>this.connections.place(this.connections.lookup(id))?.coordinates).filter(Boolean).map(p=>this.projector.toScreen(...p));
    if(!points.length)return;
    const rect=this.svg.getBoundingClientRect(), aspect=rect.height/Math.max(rect.width,1);
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    const lo=Math.min(...xs),hi=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
    const w=Math.min(1000,Math.max(220,(hi-lo)*1.75,(bottom-top)*1.8/aspect)),h=w*aspect;
    this._cancelCameraAnimation();this.camera={x:(lo+hi-w)/2,y:(top+bottom-h)/2-h*.055,w,h,zoom:1000/w};this._applyCamera(true);
  }

  revealCard() {
    const container = el('chronicle-pane');
    const card = el('music-card');
    const heading = container.querySelector('.dynasty-banner');
    const offset = card.getBoundingClientRect().top - container.getBoundingClientRect().top - heading.offsetHeight;
    container.scrollTop += offset - 16;
  }

  setPanel(open) {
    el('workspace-body').classList.toggle('music-panel-open', open);
    el('music-panel-toggle').setAttribute('aria-expanded', String(open));
    el('music-panel-toggle').textContent = this.t(open ? 'panelHide' : 'panelShow');
  }

  hasRecord(record) {
    const family = this.catalogFamily(record);
    if (family?.members.length > 1) return this.state.mode === 'all' || family.members.some(item => this.memberInPeriod(item));
    if (this.state.mode === 'all') return !record.registered || record.time?.start != null;
    return this.hasReached(record.time?.era,record.time?.start);
  }

  hasReached(eraId, year) {
    return year != null && eraId === this.state.eraId
      && (this.state.mode === 'overview' || this.state.year >= year);
  }

  render() {
    const era = this.eraById.get(this.state.eraId);
    this.year = this.state.year ?? era.representativeYear;
    this.dynastyIdx = this._findDynastyIndex(this.year);
    const dynasty = this.dynasties[this.dynastyIdx];
    const key = this.state.mode !== 'year' ? era.snapshot : era.snapshot && this._resolveSnapKey(dynasty, this.year);
    const snapshot = this.snapshots[key] || {polities:[]};
    this.phasePeriod = this.snapshotPeriod(era, dynasty, key);
    const allPeriods = this.state.mode === 'all';
    const regional = this.region !== 'all';
    this.setPanel(el('workspace-body').classList.contains('music-panel-open'));
    for (const control of el('region-nav').querySelectorAll('button')) {
      const active = control.dataset.region === this.region &&
        (control.dataset.region !== 'all' || (allPeriods && !this.selection && this.guideIndex < 0));
      control.setAttribute('aria-pressed',String(active));
    }
    for (const id of ['registry-open','regions-open']) el(id).hidden = regional;
    el('era-select').value = allPeriods ? 'all' : era.id;
    el('dynasty-title').textContent = allPeriods || regional ? this.t(regionLabels.get(this.region)) : this.l(era.title);
    el('dynasty-span').textContent = allPeriods ? this.t('allPeriods')
      : this.state.year === null ? `${this.l(era.title)} · ${this.eraSpan(era)}` : this.yearLabel(this.year);
    if (!allPeriods) el('dynasty-summary').textContent = `${this.l(era.note)} ${this.l(era.uncertainty)}`;
    const mapSignature = `${key}:${this.locale}:${this._hydroMask(this.year)}`;
    if (this.mapSignature !== mapSignature) {
      this.mapSignature = mapSignature;
      this._runWithDeferredTypography(() => {
        this._buildTerrainRivers();
        this._renderPolitiesAndPrefectures(dynasty, snapshot);
        this.renderCities();
      });
    } else {
      this._renderLegendBox(snapshot);
    }
    this.svg.dataset.snapshot = key || 'terrain';
    document.documentElement.style.setProperty('--dynasty-accent',dynasty.tint);
    this._revealScrubberYear();
    this._syncScrubberUi();
    this.renderHistoryNarrative(era);
    this.renderLists();
    this.renderRegistry();
    this.renderMarkers();
    this.renderCard();
    this.renderCatalogPeriods();
    this.connections.render();
    this.studies.render();
    this.renderSearch();
    this.renderGuide();
    this.syncUrl();
  }

  openCatalogItem(target) {
    if (!target) return;
    const filterKey = target.work ? 'events' : target.category;
    if (filterKey && !this.filters.has(filterKey)) {
      this.filters.add(filterKey);
      this.renderFilters();
    }
    this.stopAutoplay();
    this.selectGuide(-1);
    this.selectItem(target, { focus: true });
  }

  buildSourceList(entries) {
    const list = node('ul');
    const seen = new Set();
    for (const { id, pages } of entries || []) {
      const display = this.sources[id];
      if (!display || seen.has(id)) continue;
      seen.add(id);
      const label = this.l(display.title) + (pages ? ' · ' + this.t('page').replace('{pages}', pages) : '');
      const li = node('li');
      li.append(display.url ? external(label, display.url) : document.createTextNode(label));
      list.append(li);
    }
    return list;
  }

  renderHistoryNarrative(era) {
    const nav = el('history-phase-nav');
    const module = el('music-history-module');
    if (!nav || !module || !this.narrative) return;
    const allPeriods = this.state.mode === 'all';
    const activePhase = this.phaseByEra.get(era.id);
    const renderKey = allPeriods ? 'all' : era.id;
    const wasOpen = module.dataset.renderedEra === renderKey && (module.querySelector('.history-narrative-details')?.open ?? false);
    module.dataset.renderedEra = renderKey;
    nav.replaceChildren(...this.narrative.phases.map(phase => {
      const btn = button(this.t(`phase-${phase.id}`), () => {
        const targetEra = !allPeriods && phase.eraIds.includes(this.state.eraId) ? this.state.eraId : phase.eraIds[0];
        this.selectEra(targetEra);
      }, 'history-phase-pill');
      btn.dataset.phase = phase.id;
      btn.title = `${this.l(phase.title)} (${this.l(phase.periodLabel)})`;
      btn.setAttribute('aria-pressed', String(!allPeriods && activePhase?.id === phase.id));
      return btn;
    }));
    module.replaceChildren();
    if (allPeriods) {
      const heading = node('h3', this.t('historyAllPhasesTitle'));
      heading.id = 'history-module-heading';
      const note = node('p', this.l(this.narrative.pedagogicalNote), 'history-pedagogy-note');
      const list = node('ul', '', 'history-phase-list');
      for (const phase of this.narrative.phases) {
        const li = node('li');
        const row = button(this.l(phase.title), () => this.selectEra(phase.eraIds[0]), 'music-row');
        row.dataset.phase = phase.id;
        row.append(node('small', `${this.l(phase.periodLabel)} · ${this.l(phase.coreTheme)}`));
        li.append(row);
        list.append(li);
      }
      module.append(heading, note, list);
      return;
    }
    const period = this.narrative.periods[era.id];
    if (!period || !activePhase) return;
    const header = node('div', '', 'history-module-header');
    const heading = node('h3', `${this.t('historyModuleTitle')} · ${this.l(era.title)}`);
    heading.id = 'history-module-heading';
    header.append(heading, node('span', this.l(activePhase.title), 'history-phase-tag'));
    const subnav = node('div', '', 'history-era-subnav');
    subnav.setAttribute('aria-label', this.t('historyPhaseEraNav'));
    for (const eraId of activePhase.eraIds) {
      const targetEra = this.eraById.get(eraId);
      if (!targetEra) continue;
      const chip = button(this.l(targetEra.title), () => this.selectEra(eraId), 'history-era-chip');
      chip.dataset.era = eraId;
      if (eraId === era.id) chip.setAttribute('aria-current', 'true');
      subnav.append(chip);
    }
    const themeLine = node('p', '', 'history-theme-line');
    const themeLabel = node('strong', `${this.t('historyPeriodTheme')}${this.locale === 'en' ? ': ' : '：'}`);
    themeLine.append(themeLabel, document.createTextNode(this.l(period.theme)));
    const summaryCopy = node('p', this.l(period.summary), 'history-summary-copy');
    const evidenceBlock = node('div', '', 'history-evidence-block');
    evidenceBlock.append(node('h4', this.t('historyEvidence')));
    const evidenceList = node('div', '', 'history-evidence-list');
    let hasPlayable = false;
    for (const item of period.musicalEvidence) {
      const target = item.kind === 'event' ? this.eventsById.get(item.id) : this.recordsById.get(item.id);
      const targetRec = target?.work ? this.recordsById.get(target.work) : target;
      const playable = Boolean(targetRec?.media || targetRec?.relatedWorks?.length || targetRec?.watch || targetRec?.listen);
      if (playable) hasPlayable = true;
      const btn = button('', () => this.openCatalogItem(target), 'history-evidence-btn');
      btn.dataset.evidence = item.id;
      const top = node('div', '', 'history-evidence-top');
      top.append(
        node('span', this.t(playable ? 'historyPlayableBadge' : 'historyEvidenceBadge'), `history-evidence-badge${playable ? ' is-playable' : ''}`),
        node('span', this.l(item.label))
      );
      btn.append(top, node('small', this.l(item.note)));
      evidenceList.append(btn);
    }
    evidenceBlock.append(evidenceList);
    if (hasPlayable) evidenceBlock.append(node('p', this.t('historyPlayGuide'), 'catalog-note history-play-guide'));

    const details = node('details', '', 'history-narrative-details');
    details.open = wasOpen;
    details.append(node('summary', this.t('historyCausalDetails')));
    for (const [labelKey, copy] of [
      ['historyContext', period.historicalContext],
      ['historyDrivers', period.historicalDrivers],
      ['historyTransformations', period.musicalTransformations],
      ['historyInterpretation', period.interpretation],
    ]) {
      const sec = node('div', '', 'history-causal-section');
      sec.append(node('h4', this.t(labelKey)), node('p', this.l(copy)));
      details.append(sec);
    }
    const refl = node('div', '', 'history-reflection-box');
    refl.append(node('strong', this.t('historyReflection')), node('p', this.l(period.reflectionQuestion)));
    details.append(refl);
    const continuity = node('div', '', 'history-causal-section');
    continuity.append(
      node('h4', this.t('historyContinuity')),
      node('p', this.l(activePhase.continuityNote)),
      node('p', this.l(this.narrative.pedagogicalNote), 'catalog-note')
    );
    details.append(continuity);
    const refsSec = node('div', '', 'history-causal-section');
    refsSec.append(node('h4', this.t('historySources')), this.buildSourceList(period.sources));
    details.append(refsSec);

    module.append(header, subnav, themeLine, summaryCopy, evidenceBlock, details);
  }

  snapshotPeriod(era, dynasty, key) {
    if (this.state.mode === 'all' || !key || key === 's_prc') return null;
    if (this.state.mode === 'overview') return era.period;
    const selected = this._resolvePhase(dynasty, this.year);
    const index = dynasty.phases?.indexOf(selected) ?? -1;
    if (index < 0) return [era.start, era.end];
    return [
      index === 0 ? era.start : dynasty.phases[index - 1].until,
      index + 1 === dynasty.phases.length ? era.end : Math.min(selected.until - 1,era.end),
    ];
  }

  _renderLegendBox(snapshot) {
    const legendOpen = el('map-key').querySelector('details')?.open;
    const title = this.phasePeriod ? `${this.t('phase')} · ${this.spanLabel(...this.phasePeriod)}` : this.t('context');
    const mapKey = el('map-key');
    mapKey.replaceChildren(node('div', title, 'music-map-caption'));
    if (!el('borders-toggle').checked) {
      mapKey.append(node('small', this.t('hiddenBorders')));
      return;
    }
    const realms = snapshot.polities.filter(polity => polity.role !== 'neighbor');
    if (!realms.length) return;
    const details = node('details', '', 'music-legend');
    details.open = Boolean(legendOpen);
    details.append(node('summary', this.t('territories')));
    const list = node('ul');
    for (const realm of realms) {
      const row = node('li');
      const swatch = node('span');
      swatch.style.backgroundColor = realm.tint;
      row.append(swatch, document.createTextNode(this.trTerm(realm.title)));
      list.append(row);
    }
    details.append(list);
    mapKey.append(details);
  }

  renderCities() {
    this.grpSettlements.replaceChildren();
    const regionalCities = cities.map(city => [...city]);
    if (['tang','sui','xihan'].includes(this.state.eraId)) {
      regionalCities[0].splice(0,2,'长安','Chang’an');
    }
    for (const [zh,en,lng,lat] of regionalCities) {
      const [x,y] = this.projector.toScreen(lng,lat);
      const group = this._svgNode('g', {transform:`translate(${x},${y})`}, this.grpSettlements);
      const content = this._svgNode('g',{class:'music-city'},group);
      this._svgNode('circle',{r:2.2},content);
      this._svgNode('text',{x:5,y:3},content).textContent = this.locale === 'en' ? en : zh;
    }
    this.resizeMapSymbols();
  }

  renderEraOptions() {
    const select = el('era-select');
    select.replaceChildren(new Option(this.t('allPeriods'),'all'),...this.eras.map(era => {
      const option = node('option', `${this.l(era.title)} · ${this.eraSpan(era)}`);
      option.value = era.id;
      return option;
    }));
  }

  renderFilters() {
    el('category-filters').replaceChildren(...categories.map(category => {
      const label = node('label', '', 'layer-chip');
      const input = node('input');
      input.type = 'checkbox';
      input.checked = this.filters.has(category);
      input.value = category;
      input.addEventListener('change', () => {
        if (input.checked) this.filters.add(category);
        else this.filters.delete(category);
        const selected = this.selection;
        if (selected && !this.filters.has(selected.work ? 'events' : selected.category)) this.selection = null;
        this.registryPage = 0;
        this.render();
      });
      label.append(input,node('span', this.t(category)));
      return label;
    }));
  }

  renderLists() {
    const list = el('tradition-list');
    list.replaceChildren();
    const visible = this.visibleRecords();
    const allPeriods = this.state.mode === 'all';
    const featured = allPeriods || this.region !== 'all';
    const headingKey = allPeriods ? (this.region === 'all' ? 'featuredWorks' : 'areaWorks') : 'traditions';
    el('tradition-heading').textContent = `${this.t(headingKey)} · ${visible.length}`;
    if (allPeriods) {
      const undated = visible.filter(record => record.time?.start == null).length;
      const breakdown = this.t('periodBreakdown').replace('{dated}',visible.length - undated).replace('{undated}',undated);
      el('dynasty-summary').textContent = `${this.t('allPeriodHelp')} ${breakdown}`;
    }
    const listening = el('listening-select');
    const heading = new Option(this.t('classListening'),'');
    heading.disabled = true;
    const playable = this.region === 'all' ? this.records.filter(r => r.media) : visible.filter(r => r.media);
    listening.replaceChildren(heading,...playable.map(r => new Option(`${this.l(r.location.name)} · ${this.l(r.title)}`,r.id)));
    listening.value = '';
    for (const record of visible) {
      const item = node('li');
      const control = button(this.l(record.title), () => this.selectItem(record, { focus:true }), 'music-row');
      control.dataset.music = record.id;
      if (this.selection === record) control.setAttribute('aria-current','true');
      const meta = this.state.mode === 'all' && record.media
        ? [this.l(record.location.name), record.genre ? this.l(record.genre) : this.t(record.category), this.l(record.media.performer)]
        : [this.t(record.category), this.l(record.location.name), record.origin ? this.l(record.origin.label) : this.l(record.period)];
      control.append(node('small',meta.join(' · ')));
      item.append(control);
      list.append(item);
    }
    if (!visible.length) {
      const empty = node('li',this.t(featured ? 'noAreaWorks' : 'emptyEra'),'music-empty');
      if (this.state.mode !== 'all') {
        const reset = button(this.t('returnAllPeriods'),() => this.selectEra('all'),'music-inline');
        reset.id = 'region-reset-period';
        empty.append(reset);
      }
      list.append(empty);
    }
    const events = el('music-events');
    events.replaceChildren();
    events.parentElement.hidden = this.region !== 'all';
    if (this.region !== 'all') return;
    if (!this.filters.has('events')) {
      events.append(node('li',this.t('emptyEvents'),'music-empty'));
      return;
    }
    for (const event of this.events) {
      const item = node('li');
      const control = button(this.l(event.title), () => this.selectItem(event), 'music-row');
      control.dataset.event = event.id;
      if (this.selection === event) control.setAttribute('aria-current','true');
      control.prepend(node('small', `${this.yearLabel(event.year)} · ${this.t(event.type === 'recording' ? 'recordingEvent' : event.type)}`));
      item.append(control);
      events.append(item);
    }
  }

  renderRegistryOptions() {
    const make = (select, options, value) => {
      select.replaceChildren(...options.map(([key,label]) => {
        const option = node('option',label);
        option.value = key;
        return option;
      }));
      select.value = value;
    };
    const regions = Object.entries(this.registry.regions).map(([key,region]) => [key,this.l(region.name)]);
    regions.sort((a,b) => a[1].localeCompare(b[1],this.locale));
    make(el('registry-region'),[['',this.t('allRegions')],...regions],this.registryRegion);
    make(el('registry-category'),[['',this.t('allCategories')],...registerCategories.map(key=>[key,this.t(key)])],this.registryCategory);
    el('registry-open').textContent = this.t('registryButton').replace('{count}',this.registry.entries.length);
  }

  renderRegistry() {
    if (el('music-registry').hidden) return;
    const query = normalized(el('registry-query').value);
    const matches = this.registry.entries.filter(item => this.filters.has(item.category)
      && (!this.registryCategory || this.registryCategory === item.category)
      && (!this.registryRegion || item.regions.includes(this.registryRegion))
      && (!query || this.matchesQuery(item,query)))
      .sort((a,b) => Number(Boolean(b.origin)) - Number(Boolean(a.origin)));
    const pages = Math.max(1, Math.ceil(matches.length / registryPageSize));
    this.registryPage = Math.min(this.registryPage,pages-1);
    const offset = this.registryPage * registryPageSize;
    el('registry-results').replaceChildren(...matches.slice(offset,offset+registryPageSize).map(item => {
      const row = node('li');
      const open = button(this.l(item.title),()=>this.selectItem(item,{focus:true}),'music-row');
      open.dataset.music = item.id;
      open.append(node('small',`${this.t(item.category)} · ${item.code} · ${this.registryDate(item)}`));
      row.append(open);
      return row;
    }));
    el('registry-count').textContent = this.t('registryCount').replace('{count}',matches.length)
      .replace('{page}',this.registryPage+1).replace('{pages}',pages);
    el('registry-prev').disabled = this.registryPage === 0;
    el('registry-next').disabled = this.registryPage + 1 >= pages;
  }

  toggleBrowse(section, open) {
    const other = section === 'registry' ? 'regions' : 'registry';
    el(`music-${other}`).hidden = true;
    el(`${other}-open`).setAttribute('aria-expanded','false');
    const panel = el(`music-${section}`);
    panel.hidden = !open;
    el(`${section}-open`).setAttribute('aria-expanded',String(open));
    if (!open) return;
    this.setPanel(true);
    if (section === 'registry') this.renderRegistry();
    panel.scrollIntoView({block:'nearest'});
  }

  renderComparisons() {
    el('regional-comparisons').replaceChildren(...this.comparisons.map(comparison => {
      const section = node('section','','music-comparison');
      section.append(node('h4',this.l(comparison.title)),node('p',this.l(comparison.text)));
      const examples = node('div','','comparison-items');
      for (const id of comparison.records) {
        const record = this.recordsById.get(id);
        const open = button(`${this.l(record.location.name)} · ${this.l(record.title)}`,
          () => this.selectItem(record,{focus:true}),'music-row');
        examples.append(open);
      }
      section.append(examples);
      return section;
    }));
  }

  renderMarkers() {
    const container = el('music-markers');
    container.replaceChildren();
    const visible = this.visibleRecords();
    const eraEvents = this.region === 'all' && this.state.mode !== 'all' && this.filters.has('events')
      ? this.events.filter(event => this.hasReached(this.eraAt(event.year).id,event.year)) : [];
    const query = this.searchActive ? normalized(el('music-search').value) : '';
    if (this.selection?.registered && this.filters.has(this.selection.category) && this.hasRecord(this.selection)) {
      const index = visible.findIndex(record => record.code === this.selection.code);
      if (index >= 0) visible[index] = this.selection;
    }
    const all = [...new Map([...eraEvents,...visible].map(item => [item.id, item])).values()];
    if (this.selection && all.includes(this.selection)) {
      all.splice(all.indexOf(this.selection),1);
      all.push(this.selection);
    } else if (this.selection && !this.selection.registered) {
      all.push(this.selection);
    }
    const points = [...new Map(all.map(item => { const main = this.catalogItem(item); return [main.id,main]; })).values()];
    for (const item of points) {
      const record = item.work ? this.recordsById.get(item.work) : item;
      const point = item.location || record.location;
      if (!point?.coordinates) continue;
      const [x,y] = this.projector.toScreen(...point.coordinates);
      const group = this._svgNode('g',{
        transform:`translate(${x},${y})`, 'data-anchor-x':x, 'data-anchor-y':y,
      },container);
      const pin = this._svgNode('g',{
        role:'button', tabindex:'0', class:`music-pin music-pin-${item.work ? 'events' : record.category}`,
        'data-search-match':String(!query || this.matchesQuery(item,query)),
        'data-music':item.id, 'aria-label':`${this.l(item.title)} · ${this.l(point.name)}`,
        'aria-pressed':String(this.catalogItem(this.selection) === item),
      },group);
      const activate = () => this.toggleMapItem(item);
      pin.addEventListener('click', activate);
      pin.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          event.stopPropagation();
          activate();
        }
      });
      this._svgNode('title',{},pin).textContent = this.l(item.title);
      this._svgNode('circle',{r:this.catalogItem(this.selection) === item ? 8 : 6},pin);
      this._svgNode('circle',{r:2.2,class:'music-pin-centre'},pin);
      const label = this._svgNode('text',{x:10,y:4},pin);
      label.textContent = this.l(item.title);
    }
    this.resizeMapSymbols();
  }

  resizeMapSymbols() {
    const box = this.svg.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const unit = Math.max(this.camera.w / box.width, this.camera.h / box.height);
    this.svg.style.setProperty('--music-unit', unit.toFixed(4));
    this.connections?.resizeMapRoutes(unit);
    for (const badge of el('connection-places').querySelectorAll('.map-endpoint-badge')) {
      const x = Number(badge.dataset.anchorX), y = Number(badge.dataset.anchorY);
      const width = Number(badge.dataset.width), offset = Number(badge.dataset.offset);
      const left = (this.camera.x - x) / unit + 8;
      const right = (this.camera.x + this.camera.w - x) / unit - width - 8;
      const top = (this.camera.y - y) / unit + 8;
      const bottom = (this.camera.y + this.camera.h - y) / unit - 78;
      const labelX = Math.max(left, Math.min(right, offset));
      const labelY = Math.max(top, Math.min(bottom, 23));
      badge.setAttribute('transform', `scale(${unit}) translate(${labelX - offset},${labelY - 23})`);
    }
    for (const icon of el('connection-places').querySelectorAll('.connection-symbol')) icon.setAttribute('transform', `scale(${unit})`);
    this.layoutMapMarkers(unit);
  }

  layoutMapMarkers(unit) {
    const markers = [];
    for (const group of el('music-markers').children) {
      const pin = group.querySelector('.music-pin');
      pin.setAttribute('transform', `scale(${unit})`);
      if (this.camera.w > 50.001) continue;
      const x = (Number(group.dataset.anchorX) - this.camera.x) / unit;
      const y = (Number(group.dataset.anchorY) - this.camera.y) / unit;
      const width = this.camera.w / unit, height = this.camera.h / unit;
      if (x < -40 || x > width + 40 || y < -40 || y > height + 40) continue;
      markers.push({pin, x, y, id:pin.dataset.music});
    }
    markers.sort((left, right) => left.id.localeCompare(right.id));
    // 18 CSS pixels includes the largest selected marker's diameter and outline.
    for (const {pin, dx, dy} of separateMarkerCenters(markers, 18)) {
      pin.setAttribute('transform', `translate(${dx * unit},${dy * unit}) scale(${unit})`);
    }
  }

  /** Keep the viewport center within the SVG map bounds so borders stay reachable without losing the map. */
  _clampCamera(cam) {
    if (!cam) return cam;
    const cx = Math.max(0, Math.min(1000, cam.x + cam.w * 0.5));
    const cy = Math.max(0, Math.min(700, cam.y + cam.h * 0.5));
    return { ...cam, x: cx - cam.w * 0.5, y: cy - cam.h * 0.5 };
  }

  _svgScale(cam = this.camera) {
    const rect = this._cameraViewportRect || this._getUnscaledSvgRect();
    if (!rect || !rect.width || !rect.height) return 1;
    this._cameraViewportRect = rect;
    return Math.min(rect.width / cam.w, rect.height / cam.h);
  }

  /** Shift camera by CSS pixel deltas (positive dx/dy moves the viewport east/south). */
  _panByCssDelta(dx, dy) {
    const scale = this._svgScale();
    this.camera = this._clampCamera({
      ...this.camera,
      x: this.camera.x + dx / scale,
      y: this.camera.y + dy / scale,
    });
    this._scheduleCameraUpdate();
  }

  _zoomedCamera(factor, clientX, clientY, cam = this.camera) {
    if (!Number.isFinite(factor) || factor <= 0) return cam;
    const [mx, my] = this._clientToSvgPoint(clientX, clientY, cam);
    const nextW = Math.max(50, Math.min(1300, cam.w / factor));
    const k = nextW / cam.w;
    return this._clampCamera({
      x: mx - (mx - cam.x) * k,
      y: my - (my - cam.y) * k,
      w: nextW,
      h: cam.h * k,
      zoom: 1000 / nextW,
    });
  }

  _applyCamera(force) {
    this.camera = this._clampCamera(this.camera);
    super._applyCamera(force);
    this.resizeMapSymbols();
  }

  _recordGestureMove() {}
  _recordGestureClick() {}
  _clearQuickSearchInput() {}
  _syncAutoMilestoneBalloon() {}
  formatEraLabel() { return this.l(this.eraById.get(this.state.eraId).title); }
  dynastyName(dynasty) { return this.l(this.eraById.get(dynasty.key).title); }
  dynastyBadge(dynasty) {
    return dynasty.key === 'early' ? (this.locale === 'en' ? 'Early' : '先秦') : super.dynastyBadge(dynasty);
  }

  _syncScrubberUi() {
    super._syncScrubberUi();
    const era = this.eraById.get(this.state.eraId);
    const caption = this.state.mode === 'all' ? this.t('allPeriods') : this.state.mode === 'overview'
      ? `${this.l(era.title)} · ${this.t('overview')}`
      : `${this.yearLabel(this.year)} · ${this.l(era.title)}`;
    el('bubble-text').textContent = caption;
    el('scrubber-Bubble').title = caption;
    el('scrubber-track').setAttribute('aria-valuetext',caption);
    if (this.state.mode !== 'year') el('inp-year').value = '';
  }

  renderCard() {
    const item = this.selection;
    const card = el('music-card');
    card.hidden = !item;
    const record = item?.work ? this.recordsById.get(item.work) : item;
    const panelVisible = getComputedStyle(el('music-panel-body')).display !== 'none';
    // A manuscript or Voyager event must not present the modern Huang audio as its own.
    const media = item?.type === 'heritage' ? null : item?.light ? this.recordsById.get(item.mediaRef)?.media
      : item?.work === 'guqin' ? null : record?.media;
    this.renderAudio(panelVisible ? media : null);
    if (!item) {
      el('music-card-title').textContent = '';
      el('music-card-text').replaceChildren();
      return;
    }
    if (item.light) {
      this.connections.renderLightCard(item);
      return;
    }
    if (item.registered) {
      this.renderRegistryCard(item);
      return;
    }
    const location = item.location || record.location;
    el('music-kicker').textContent = `${this.t(record.category)} · ${item.work ? this.yearLabel(item.year) : this.l(record.period)}`;
    el('music-card-title').textContent = this.l(item.title);
    const body = el('music-card-text');
    const existing = body.dataset.item === item.id
      ? new Map([...body.querySelectorAll('details')].map(section => [section.dataset.section, section.open])) : new Map();
    body.dataset.item = item.id;
    body.replaceChildren(node('p',this.l(item.description)));
    if (item !== record) body.append(node('p',this.l(record.description)));
    const place = node('p', `${this.l(location.name)} · ${this.l(location.role)}`, 'music-card-place');
    place.append(button(this.t('focus'), () => this._panToward(...location.coordinates), 'music-inline'));
    body.append(place);
    const relatedIds = new Set(record.relatedWorks || []);
    if (relatedIds.size) {
      const linked = node('div','','same-place-works');
      linked.append(node('strong',this.t('relatedWorks')));
      for (const id of relatedIds) {
        const target = this.recordsById.get(id);
        if (!target) continue;
        linked.append(button(`${this.l(target.title)} · ${this.l(target.location.name)}`, () => this.openCatalogItem(target), 'music-inline'));
      }
      body.append(linked);
    }
    const siblings = this.visibleRecords().filter(r => r !== record && r.media && !relatedIds.has(r.id) && r.location.coordinates.join() === location.coordinates.join());
    if ((record.media || !relatedIds.size) && siblings.length) {
      const related = node('div','','same-place-works');
      related.append(node('strong',this.t('samePlace')));
      for (const r of siblings) related.append(button(this.l(r.title),() => this.selectItem(r),'music-inline'));
      body.append(related);
    }
    for (const [key,value] of [
      ['instruments',record.instruments],['analysis',record.analysis],['people',record.people],['uncertainty',record.uncertainty],['courseLink',record.course],
    ]) {
      if (!value) continue;
      const section = node('details', '', 'music-card-section');
      section.dataset.section = key;
      section.open = existing.get(key) ?? key === 'analysis';
      section.append(node('summary',this.t(key)),node('p',this.l(value)));
      body.append(section);
    }
    if (record.watch && record.watch !== record.media?.source) body.append(external(this.t('historicalMedia'),record.watch));
    if (record.listen) body.append(external(this.t('externalAudio'),record.listen));
    const refs = node('details', '', 'music-card-section');
    refs.dataset.section = 'references';
    refs.open = existing.get('references') ?? Boolean(record.isEvidence);
    refs.append(node('summary',this.t('references')));
    const allSources = [...item.sources, ...(item === record ? [] : record.sources)];
    refs.append(this.buildSourceList(allSources));
    body.append(refs);
  }

  registryDate(item) {
    return item.origin ? `${this.t(item.origin.kind)} · ${this.l(item.origin.label)}` : this.t('originUnknown');
  }

  renderRegistryCard(item) {
    const type = this.t(item.extension ? 'registryExtension' : 'registryAward');
    el('music-kicker').textContent = `${this.t(item.category)} · ${this.registryDate(item)}`;
    el('music-card-title').textContent = this.l(item.title);
    const body = el('music-card-text');
    body.dataset.item = item.id;
    body.replaceChildren();
    if (item.origin) {
      body.append(node('p',this.l(item.origin.description)));
      body.append(button(`${this.l(item.location.name)} · ${this.t('originPlace')}`,
        () => this._panToward(...item.location.coordinates),'music-inline'));
      body.append(external(this.t('originSource'),item.origin.url));
    } else {
      body.append(node('p',this.t('originUnknownNote')));
    }
    const details = node('details','','music-card-section');
    details.append(
      node('summary',this.t('registryMetadata')),
      node('p',`${type} · ${this.yearLabel(item.year)} · ${item.code}`),
      node('h4',this.t('registryApplicants')),
      node('p',this.l(item.applicant)),
    );
    if (this.locale === 'en') details.append(node('p',item.applicant.zh,'catalog-note'));
    details.append(external(this.t('source'),registerSources[item.year]));
    body.append(details);
  }

  renderAudio(media) {
    const audio = el('audio-player');
    el('music-audio').hidden = !media;
    if (audio.hasAttribute('src') && audio.dataset.file !== media?.file) {
      audio.pause();
      audio.removeAttribute('src');
      delete audio.dataset.file;
      if (this.localAudioUrl) URL.revokeObjectURL(this.localAudioUrl);
      this.localAudioUrl = null;
      audio.load();
    }
    this.renderOnlineMedia(media);
    if (!media) return;

    el('audio-local-controls').hidden = !media.file;
    el('audio-status').hidden = !media.file;
    const license = el('audio-license');
    license.hidden = !media.license;
    if (media.file) {
      if (!audio.hasAttribute('src')) {
        this.audioState = 'idle';
        audio.dataset.file = media.file;
        audio.src = media.file;
      }
      audio.setAttribute('aria-label', this.l(media.title));
      license.href = media.license;
      license.textContent = media.licenseLabel || this.t('license');
      this.renderAudioStatus();
      this.renderAudioProgress();
    }
    el('audio-title').textContent = `${this.l(media.title)} · ${this.l(media.performer)}`;
    el('audio-prompt').hidden = !media.prompt;
    el('audio-prompt').textContent = media.prompt ? this.l(media.prompt) : '';
    el('audio-excerpt').hidden = !media.excerpt;
    el('audio-excerpt').textContent = media.excerpt ? this.l(media.excerpt) : '';
    el('audio-note').textContent = this.l(media.credit);
    el('audio-source').href = media.source;
    el('audio-source').textContent = this.t(media.watch ? 'openPerformance' : 'recordingSource');
  }

  renderOnlineMedia(media) {
    const container = el('audio-embed');
    const online = media && (media.embed || media.cctv || media.video) ? media : null;
    if ((this.onlinePlayback?.media ?? null) !== online) {
      this.onlinePlayback?.stop();
      container.replaceChildren();
      this.onlinePlayback = null;
      if (online?.embed) {
        const frame = node('iframe',null,online.embed.startsWith('https://embed.music.apple.com/') ? 'audio-frame' : 'video-frame');
        frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
        frame.allowFullscreen = true;
        frame.src = online.embed;
        container.append(frame);
        this.onlinePlayback = {media:online,element:frame,stop() {}};
      } else if (online) {
        this.mountRecordingVideo(container,online);
      }
    }
    if (this.onlinePlayback) {
      const {element,status} = this.onlinePlayback;
      element.title = this.l(online.title);
      if (status && !status.hidden) status.textContent = this.t('streamError');
    }
  }

  mountRecordingVideo(container, media) {
    const video = node('video',null,'video-frame');
    video.controls = true;
    video.playsInline = true;
    video.preload = 'metadata';
    const status = node('p',null,'audio-note');
    status.setAttribute('role','status');
    status.hidden = true;
    const request = new AbortController();
    let hls;
    const playback = {
      media,element:video,status,
      stop() {
        request.abort();
        hls?.destroy();
        video.pause();
        video.removeAttribute('src');
        video.load();
      },
    };
    this.onlinePlayback = playback;
    container.append(video,status);
    const active = () => this.onlinePlayback === playback && !request.signal.aborted;
    const showError = () => {
      if (!active()) return;
      status.textContent = this.t('streamError');
      status.hidden = false;
      video.dispatchEvent(new Event('atlas-stream-error'));
    };
    video.addEventListener('error',showError);
    const [start,end] = media.originalRangeSeconds || [];
    if (start > 0) {
      video.addEventListener('loadedmetadata',() => { video.currentTime = start; },{once:true});
    }
    if (Number.isFinite(start) && Number.isFinite(end)) {
      video.addEventListener('play',() => {
        if (video.currentTime < start || video.currentTime >= end) video.currentTime = start;
      });
      video.addEventListener('timeupdate',() => {
        if (video.currentTime >= end) video.pause();
      });
    }
    if (media.video) {
      video.src = media.video;
      return;
    }
    const endpoint = new URL('https://vdn.apps.cntv.cn/api/getHttpVideoInfo.do');
    endpoint.searchParams.set('pid',media.cctv);
    fetch(endpoint,{signal:request.signal})
      .then(response => {
        if (!response.ok) throw new Error('CCTV stream lookup failed');
        return response.json();
      })
      .then(async ({hls_url:manifest}) => {
        if (!active()) return;
        const stream = new URL(manifest);
        if (stream.protocol !== 'https:' || !stream.pathname.endsWith('.m3u8')) throw new Error('Invalid CCTV stream');
        const native = video.canPlayType('application/vnd.apple.mpegurl');
        if (native && (window.ManagedMediaSource || !window.MediaSource)) {
          video.src = stream.href;
          return;
        }
        const {default:Hls} = await import('https://cdn.jsdelivr.net/npm/hls.js@1.6.15/dist/hls.light.min.mjs');
        if (!active()) return;
        if (!Hls.isSupported()) {
          if (!native) throw new Error('HLS is unsupported');
          video.src = stream.href;
          return;
        }
        hls = new Hls({startPosition:start ?? -1});
        hls.on(Hls.Events.ERROR,(_event,data) => {
          if (data.fatal) {
            hls.destroy();
            hls = undefined;
            showError();
          }
        });
        hls.loadSource(stream.href);
        hls.attachMedia(video);
      })
      .catch(showError);
  }

  renderAudioProgress() {
    const audio = el('audio-player');
    const progress = el('audio-progress');
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
    const clock = time => `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2,'0')}`;
    progress.disabled = !duration;
    progress.max = duration;
    progress.value = audio.currentTime;
    progress.setAttribute('aria-valuetext', clock(audio.currentTime));
    el('audio-clock').textContent = `${clock(audio.currentTime)} / ${clock(duration)}`;
  }

  renderAudioStatus() {
    const audio = el('audio-player');
    const label = this.t(audio.paused ? 'audioPlay' : 'audioPause');
    el('audio-toggle').textContent = label;
    el('audio-status').textContent = this.audioState === 'error' ? this.t('audioError')
      : this.audioState === 'loading' ? this.t('audioLoading') : '';
  }

  matchesQuery(item, query) {
    const match = value => normalized(value).includes(query);
    if (Object.values(item.title).some(match)) return true;
    if (item.work) {
      if (/^\d+$/.test(query)) return String(item.year) === query;
      return this.matchesQuery(this.recordsById.get(item.work),query);
    }
    const terms = [...item.aliases,...Object.values(item.location?.name || {}),...Object.values(item.people || {}),
      ...Object.values(item.province || {}),...Object.values(item.genre || {}),...Object.values(item.media?.performer || {})];
    return terms.some(match);
  }

  renderSearch() {
    const input = el('music-search');
    const list = el('music-results');
    const query = normalized(input.value);
    list.replaceChildren();
    const open = Boolean(query) && this.searchActive;
    list.hidden = !open;
    input.setAttribute('aria-expanded',String(open));
    if (!open) return;
    const eventMatches = this.region === 'all' && this.filters.has('events') ? this.events.filter(event => this.matchesQuery(event,query)) : [];
    const searchable = this.region === 'all' ? [...this.records,...this.connections.nodes] : this.visibleRecords();
    const recordMatchesList = searchable.filter(record => this.filters.has(record.category) && this.matchesQuery(record,query));
    const registryMatches = this.region === 'all' ? this.registry.entries.filter(record=>this.filters.has(record.category) && this.matchesQuery(record,query)) : [];
    for (const item of [...recordMatchesList,...eventMatches,...registryMatches].slice(0,16)) {
      const li = node('li');
      const details = item.registered ? `${this.t(item.category)} · ${this.registryDate(item)}`
        : item.work ? this.yearLabel(item.year) : `${this.t(item.category)} · ${this.l(item.period)}`;
      const label = [this.l(item.title),details];
      const row = button(label[0], () => {
        this.searchActive = false;
        this.selectItem(item,{focus:true});
      }, 'music-row');
      row.append(node('small',label[1]));
      li.append(row);
      list.append(li);
    }
    if (!list.children.length) list.append(node('li',this.t('noResults'),'music-empty'));
  }

  renderGuide() {
    const view = el('music-guide');
    const active = this.guideIndex >= 0;
    el('guide-toggle').setAttribute('aria-pressed',String(active));
    view.hidden = !active;
    if (!active) return;
    const [id,message] = guide[this.guideIndex];
    const entry = this.eventsById.get(id) || this.recordsById.get(id);
    const heading = node('h3',`${this.l(entry.title)} · ${this.guideIndex + 1}/${guide.length}`);
    const controls = node('div', '', 'music-guide-controls');
    const prev = button(this.t('prevGuide'),()=>this.selectGuide(this.guideIndex-1),'action-btn subtle');
    prev.disabled = this.guideIndex === 0;
    const next = this.guideIndex + 1 === guide.length
      ? button(this.t('endGuide'),()=>this.showAllPeriods(),'action-btn subtle')
      : button(this.t('nextGuide'),()=>this.selectGuide(this.guideIndex+1),'action-btn subtle');
    controls.append(prev,next);
    view.replaceChildren(heading,node('p',this.l(message)),controls);
  }

  selectGuide(index) {
    if (index >= 0) this.studies.leaveContext();
    if (index >= 0 && this.region !== 'all') this.selectRegion('all');
    this.guideIndex = index;
    if (index < 0) {
      this.renderGuide();
      return;
    }
    this.stopAutoplay();
    const [id] = guide[index];
    this.selectItem(this.eventsById.get(id) || this.recordsById.get(id),{focus:true});
  }

  step(direction) {
    const cutoff = this.state.year ?? this.year;
    const available = this.filters.has('events') ? this.events.filter(e => this.inRegion(e)) : [];
    const event = direction > 0 ? available.find(event => event.year > cutoff)
      : available.findLast(event => event.year < cutoff);
    if (event) this.selectItem(event);
    return Boolean(event);
  }

  renderPlayback() {
    const play = el('act-autoplay');
    play.setAttribute('aria-pressed',String(this.playing));
    play.setAttribute('aria-label',this.t(this.playing ? 'pause' : 'play'));
    play.title = play.getAttribute('aria-label');
    el('scrubber-dock').classList.toggle('is-autoplaying',this.playing);
    play.textContent = this.playing ? 'Ⅱ' : '▶';
    el('lbl-play-speed').textContent = `${this.playSpeed}×`;
    el('act-play-speed').title = `${this.t('speed')} ${this.playSpeed}×`;
    el('act-play-speed').setAttribute('aria-label',el('act-play-speed').title);
  }

  stopAutoplay() {
    clearTimeout(this.playInterval);
    this.playing = false;
    this.renderPlayback();
  }

  queueNext() {
    clearTimeout(this.playInterval);
    this.playInterval = setTimeout(() => {
      if (!this.step(1)) this.stopAutoplay();
      else this.queueNext();
    },3000 / this.playSpeed);
  }

  toggleAutoplay() {
    if (this.playing) return this.stopAutoplay();
    const first = this.events.find(e => this.inRegion(e));
    if (!this.filters.has('events') || !first) return;
    this.playing = true;
    if (!this.step(1)) this.selectItem(first);
    this.renderPlayback();
    this.queueNext();
  }

  bindControls() {
    for (const control of el('region-nav').querySelectorAll('button')) {
      control.onclick = () => control.dataset.region === 'all'
        ? this.showAllPeriods() : this.selectRegion(control.dataset.region);
    }
    el('locale-zh').onclick = () => this.setLocale('zh');
    el('locale-en').onclick = () => this.setLocale('en');
    el('era-select').onchange = event => this.selectEra(event.target.value);
    el('listening-select').onchange = event => {
      const record = this.recordsById.get(event.target.value);
      event.target.value = '';
      this.stopAutoplay();
      this.selectGuide(-1);
      if (!this.filters.has(record.category)) {
        this.filters.add(record.category);
        this.renderFilters();
      }
      this.selectItem(record, {focus:true});
    };
    el('act-step-prev').onclick = () => { this.stopAutoplay(); this.step(-1); };
    el('act-step-next').onclick = () => { this.stopAutoplay(); this.step(1); };
    el('act-autoplay').onclick = () => this.toggleAutoplay();
    el('act-play-speed').onclick = () => {
      this.playSpeed = speeds[(speeds.indexOf(this.playSpeed) + 1) % speeds.length];
      this.renderPlayback();
      if (this.playing) this.queueNext();
    };
    const yearInput = el('inp-year');
    yearInput.min = this.minYear;
    yearInput.max = this.maxYear;
    const commitYear = () => {
      if (yearInput.value === '') return;
      this.stopAutoplay();
      this.jumpToYear(yearInput.valueAsNumber);
    };
    yearInput.addEventListener('change',commitYear);
    yearInput.addEventListener('keydown',event => { if (event.key === 'Enter') commitYear(); });
    el('scrubber-track').setAttribute('aria-valuemin',this.minYear);
    el('scrubber-track').setAttribute('aria-valuemax',this.maxYear);
    el('scrubber-track').addEventListener('keydown',event => {
      if (event.target !== event.currentTarget || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      this.stopAutoplay();
      const values = {ArrowLeft:this.year-1,ArrowRight:this.year+1,Home:this.minYear,End:this.maxYear};
      this.jumpToYear(values[event.key] || (event.key === 'ArrowLeft' ? -1 : 1));
    });
    el('music-panel-toggle').onclick = () => {
      this.setPanel(el('music-panel-toggle').getAttribute('aria-expanded') !== 'true');
      this.renderCard();
    };
    window.matchMedia('(max-width: 900px)').addEventListener('change', () => this.renderCard());
    el('music-close').onclick = () => { this.selection = null; this.render(); };
    el('guide-toggle').onclick = () => this.guideIndex < 0 ? this.selectGuide(0) : this.showAllPeriods();
    el('registry-open').onclick = () => this.toggleBrowse('registry',el('music-registry').hidden);
    el('regions-open').onclick = () => this.toggleBrowse('regions',el('music-regions').hidden);
    const filterRegistry = () => {
      this.registryRegion = el('registry-region').value;
      this.registryCategory = el('registry-category').value;
      this.registryPage = 0;
      this.renderRegistry();
    };
    el('registry-query').addEventListener('input',filterRegistry);
    el('registry-region').addEventListener('change',filterRegistry);
    el('registry-category').addEventListener('change',filterRegistry);
    for (const [id,step] of [['registry-prev',-1],['registry-next',1]]) {
      el(id).onclick = () => {
        this.registryPage += step;
        this.renderRegistry();
        el('registry-count').scrollIntoView({block:'nearest'});
      };
    }
    const layers = el('layers-popover');
    const layersToggle = el('layers-toggle');
    const setLayers = open => {
      layers.hidden = !open;
      layersToggle.setAttribute('aria-expanded',String(open));
    };
    layersToggle.onclick = () => setLayers(layers.hidden);
    el('terrain-toggle').onchange = event => this.toggleTerrainMode(event.target.checked);
    el('borders-toggle').onchange = event => {
      for (const group of [this.grpPolities,this.grpPolityLabels]) group.classList.toggle('is-hidden',!event.target.checked);
      if (this.lastRenderedSnap) this._renderLegendBox(this.lastRenderedSnap);
    };
    el('cities-toggle').onchange = event => this.grpSettlements.classList.toggle('is-hidden',!event.target.checked);
    const input = el('music-search');
    const activateSearch = () => {
      this.searchActive = true;
      this.renderSearch();
      this.renderMarkers();
    };
    input.addEventListener('input',activateSearch);
    input.addEventListener('focus',activateSearch);
    input.addEventListener('keydown',event => {
      if (event.key === 'ArrowDown' && !el('music-results').hidden) {
        event.preventDefault();
        el('music-results').querySelector('button')?.focus();
      }
      if (event.key === 'Enter') el('music-results').querySelector('button')?.click();
    });
    el('music-results').addEventListener('keydown',event => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault();
      const rows = [...el('music-results').querySelectorAll('button')];
      const index = rows.indexOf(document.activeElement) + (event.key === 'ArrowDown' ? 1 : -1);
      (rows[index] || input).focus();
    });
    document.addEventListener('pointerdown',event => {
      if (this.searchActive && !event.target.closest('#map-search-box,.music-lang,.music-pin')) {
        this.searchActive = false;
        this.renderSearch();
        this.renderMarkers();
      }
      if (!event.target.closest('#layers-popover,#layers-toggle')) setLayers(false);
    });
    window.addEventListener('keydown',event => {
      if (event.key === 'Escape') {
        this.searchActive = false;
        this.renderSearch();
        this.renderMarkers();
        setLayers(false);
      }
      if (event.target.closest?.('input,select,button,a,textarea,summary,audio,video,[role=button]') || event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key === ' ') {
        event.preventDefault();
        this.toggleAutoplay();
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        this.stopAutoplay();
        this.step(event.key === 'ArrowLeft' ? -1 : 1);
      }
    });
    const audio = el('audio-player');
    el('audio-toggle').onclick = async () => {
      if (!audio.paused) {
        audio.pause();
        return;
      }
      try {
        await audio.play();
      } catch (error) {
        if (error.name === 'AbortError') return;
        this.audioState = 'error';
        this.renderAudioStatus();
      }
    };
    el('audio-progress').oninput = event => {audio.currentTime = event.target.valueAsNumber;};
    for (const name of ['durationchange','timeupdate','loadedmetadata','emptied']) {
      audio.addEventListener(name,() => this.renderAudioProgress());
    }
    for (const [name,status] of [['play','loading'],['waiting','loading'],['playing','idle'],['canplay','idle'],['pause','idle'],['ended','idle'],['error','error']]) {
      audio.addEventListener(name,() => {this.audioState = status; this.renderAudioStatus();});
    }
    window.addEventListener('popstate',() => {
      const params = new URLSearchParams(location.search);
      this.setStateFromUrl(params);
      this.studies.readUrl(params);
      this.setLocale(localePreference(params));
      if (!this.studies.active) this._animateCameraTo(this.regionCamera());
    });
    this.bindMapControls();
  }

  bindMapControls() {
    const frame = el('viewport-frame') || this.svg;
    el('zoom-in').onclick = () => this.zoomBy(1.28);
    el('zoom-out').onclick = () => this.zoomBy(1 / 1.28);
    el('act-reset-camera').onclick = () => this._animateCameraTo(this.regionCamera());

    let gestureScale = 1;
    let isGesturing = false;
    frame.addEventListener('gesturestart', event => {
      event.preventDefault();
      isGesturing = true;
      gestureScale = event.scale || 1;
      this._cancelCameraAnimation();
    });
    frame.addEventListener('gesturechange', event => {
      event.preventDefault();
      const nextScale = event.scale || 1;
      if (gestureScale > 0 && nextScale > 0) {
        this.zoomBy(nextScale / gestureScale, event.clientX, event.clientY, false);
      }
      gestureScale = nextScale;
    });
    const endGesture = event => {
      if (!isGesturing) return;
      event.preventDefault();
      isGesturing = false;
      gestureScale = 1;
    };
    frame.addEventListener('gestureend', endGesture);
    frame.addEventListener('gesturecancel', endGesture);

    frame.addEventListener('wheel', event => {
      const scrollable = event.target.closest?.('#music-results, .music-legend ul, #connection-map-key');
      if (scrollable && scrollable.scrollHeight > scrollable.clientHeight + 1) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 30 : event.deltaMode === 2 ? 240 : 1;
      let dx = event.deltaX * unit;
      let dy = event.deltaY * unit;
      if (event.ctrlKey || event.metaKey) {
        if (!Number.isFinite(dy) || dy === 0) return;
        this._cancelCameraAnimation();
        // Trackpad pinch emits ctrl+wheel with small pixel deltas; Ctrl/Cmd + mouse wheel emits larger steps.
        const isPinch = event.ctrlKey && event.deltaMode === 0 && Math.abs(dy) < 40;
        const amount = Math.max(-220, Math.min(220, dy));
        this.zoomBy(Math.exp(-amount * (isPinch ? 0.01 : 0.0025)), event.clientX, event.clientY, false);
        return;
      }
      if (isGesturing) return;
      if (event.shiftKey && dx === 0) {
        dx = dy;
        dy = 0;
      }
      if ((!Number.isFinite(dx) || dx === 0) && (!Number.isFinite(dy) || dy === 0)) return;
      this._cancelCameraAnimation();
      this._panByCssDelta(dx, dy);
    }, { passive: false });

    const pointers = new Map();
    const point = event => [event.clientX, event.clientY];
    const metrics = () => {
      const [a, b] = pointers.values();
      if (!b) return { centre: a, distance: 0 };
      return { centre: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], distance: Math.max(10, Math.hypot(a[0] - b[0], a[1] - b[1])) };
    };
    let dragOrigin = null;
    let didPan = false;
    let suppressClick = false;
    const capturePointer = pointerId => {
      try {
        if (!this.svg.hasPointerCapture?.(pointerId)) this.svg.setPointerCapture(pointerId);
      } catch (_) {}
    };

    this.svg.addEventListener('click', event => {
      if (!suppressClick) return;
      suppressClick = false;
      event.stopPropagation();
      event.preventDefault();
    }, true);

    this.svg.addEventListener('pointerdown', event => {
      if ((event.pointerType === 'mouse' && event.button !== 0) || pointers.size >= 2) return;
      pointers.set(event.pointerId, point(event));
      if (pointers.size === 1) {
        dragOrigin = point(event);
        didPan = false;
      } else if (pointers.size === 2) {
        didPan = true;
        this._cancelCameraAnimation();
        this.svg.classList.add('is-panning');
        for (const id of pointers.keys()) capturePointer(id);
      }
    });

    window.addEventListener('pointermove', event => {
      if (!pointers.has(event.pointerId)) return;
      if (pointers.size === 1) {
        const current = point(event);
        const previous = pointers.get(event.pointerId);
        if (!didPan) {
          if (Math.hypot(current[0] - dragOrigin[0], current[1] - dragOrigin[1]) <= 4) return;
          didPan = true;
          this._cancelCameraAnimation();
          this.svg.classList.add('is-panning');
          capturePointer(event.pointerId);
          pointers.set(event.pointerId, current);
          this._panByCssDelta(dragOrigin[0] - current[0], dragOrigin[1] - current[1]);
          return;
        }
        pointers.set(event.pointerId, current);
        this._panByCssDelta(previous[0] - current[0], previous[1] - current[1]);
        return;
      }
      const before = metrics();
      const anchor = this._clientToSvgPoint(...before.centre);
      pointers.set(event.pointerId, point(event));
      const after = metrics();
      let nextCam = after.distance
        ? this._zoomedCamera(after.distance / before.distance, ...before.centre, this.camera)
        : this.camera;
      const target = this._clientToSvgPoint(...after.centre, nextCam);
      nextCam = this._clampCamera({
        ...nextCam,
        x: nextCam.x + anchor[0] - target[0],
        y: nextCam.y + anchor[1] - target[1],
      });
      this.camera = nextCam;
      this._scheduleCameraUpdate();
    });

    const endPointer = event => {
      if (!pointers.has(event.pointerId)) return;
      if (this._camRaf !== null) this._applyCamera();
      pointers.delete(event.pointerId);
      try {
        if (this.svg.hasPointerCapture?.(event.pointerId)) this.svg.releasePointerCapture(event.pointerId);
      } catch (_) {}
      if (pointers.size === 1) {
        dragOrigin = [...pointers.values()][0];
        didPan = true;
        return;
      }
      if (didPan) {
        suppressClick = true;
        setTimeout(() => { suppressClick = false; }, 0);
      }
      dragOrigin = null;
      didPan = false;
      this.svg.classList.remove('is-panning');
    };
    window.addEventListener('pointerup', endPointer);
    window.addEventListener('pointercancel', endPointer);
    this.svg.addEventListener('lostpointercapture', endPointer);
    new ResizeObserver(() => this._applyCamera(true)).observe(this.svg);
  }
}

const loading = el('music-loading');
const locale = localePreference(initialParams);
document.documentElement.lang = locale === 'en' ? 'en' : 'zh-CN';
document.title = text('title',locale);
loading.textContent = text('loading',locale);

async function loadAtlas() {
  const names = ['records','events','sources','registry','regional-comparisons','historical-records','origins','history-narrative',
    'connection-nodes','connections','tradition-timelines','connection-register','case-studies','analysis/flowing-water','analysis/listening-figures'];
  const urls = ['data/era-map-config.json', ...names.map(name => 'data/music/' + name + '.json')];
  const data = [];
  // Small static servers may reset bursts of short-lived HTTP connections.
  for (let i = 0; i < urls.length; i += 3) {
    const batch = await Promise.all(urls.slice(i,i+3).map(async url => {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to load ' + url);
      return response.json();
    }));
    data.push(...batch);
  }
  window.musicAtlas = new MusicAtlas(...data);
}
loadAtlas().catch(error => {
  loading.textContent = text('loadError',locale);
  console.error(error);
});

import { byId, tr, element, action, svg, reveal, clock } from './music-research-ui.js';

export class TeachingCases {
  constructor(atlas, cases, waveform, figures) {
    this.atlas = atlas;
    this.cases = cases;
    this.waveform = waveform;
    this.figures = figures;
    this.active = null;
    this.tab = 'listen';
    this.beat = 0;
    this.status = '';
  }
  t(zh, en) {
    return tr(this.atlas, zh, en);
  }
  bind() {
    byId('studies-open').onclick = () => {
      this.menu();
      byId('study-menu').showModal();
    };
    const dialog = byId('study-menu');
    dialog.addEventListener('click', (event) => {
      const box = dialog.getBoundingClientRect();
      if (
        event.target === dialog &&
        (event.clientX < box.left ||
          event.clientX > box.right ||
          event.clientY < box.top ||
          event.clientY > box.bottom)
      )
        dialog.close();
    });
  }
  menu() {
    const a = this.atlas,
      dialog = byId('study-menu');
    const heading = element('div', '', 'study-menu-top'),
      title = element('h2', a.t('teachingCases'));
    title.id = 'study-menu-heading';
    const close = action('×', () => dialog.close(), 'study-close');
    close.setAttribute('aria-label', a.t('close'));
    heading.append(title, close);
    dialog.replaceChildren(heading);
    this.cases.forEach((c, i) => {
      const card = action(
        '',
        () => {
          dialog.close();
          this.enter(c);
        },
        'study-choice'
      );
      card.dataset.study = c.id;
      const inner = element('div');
      inner.append(element('strong', a.l(c.title)), element('p', a.l(c.question)));
      card.append(
        element('span', '0' + (i + 1), 'study-number'),
        inner,
        element('span', '↗', 'study-choice-arrow')
      );
      dialog.append(card);
    });
  }
  readUrl(params) {
    const target = this.cases.find((c) => c.id === params.get('study'));
    if (!target) {
      this.leaveContext();
      return;
    }
    // Restore explicit exploration on reload. A bare case link opens its historical entry point.
    const selected = this.atlas.connections.lookup(
      params.get('node') || params.get('event') || params.get('music')
    );
    const state = { ...this.atlas.state };
    this.enter(target, { initial: true });
    if (selected) {
      this.atlas.selection = selected;
      if (params.has('year') || params.has('era')) this.atlas.state = state;
    }
  }
  enter(c, { initial = false } = {}) {
    const a = this.atlas;
    if (!this.active && !initial)
      this.saved = {
        state: { ...a.state },
        selection: a.selection,
        region: a.region,
        camera: { ...a.camera },
        network: Object.fromEntries(
          [
            'center',
            'filter',
            'page',
            'second',
            'showMap',
            'open',
            'selectedEdge',
            'timelineOpen',
            'timelineContext'
          ].map((k) => [k, a.connections[k]])
        ),
        filters: new Set(a.filters),
        panel: byId('workspace-body').classList.contains('music-panel-open'),
        scroll: byId('chronicle-pane').scrollTop,
        guide: a.guideIndex
      };
    a.stopAutoplay();
    this.stopClip();
    a.renderAudio(null);
    this.active = c;
    this.tab = 'listen';
    this.melodyMode = 'versions';
    this.beat = 0;
    this.status = '';
    this.clipIndex = null;
    a.region = 'all';
    a.guideIndex = -1;
    a.searchActive = false;
    a.connections.reset(c.root);
    a.state =
      c.year != null
        ? { mode: 'year', eraId: a.eraAt(c.year).id, year: c.year }
        : { mode: 'overview', eraId: c.era, year: null };
    a.selection = a.connections.lookup(c.root);
    a.setPanel(true);
    byId('workspace-body').classList.add('study-active');
    a.fitMusicPlaces(c.places);
    if (!initial) {
      a.render();
      this.reveal();
      byId('study-heading').focus({ preventScroll: true });
    }
  }
  stopClip() {
    this.clipController?.abort();
    this.clipController = null;
    this.clipPlayer?.pause();
    this.clipPlayer = null;
    this.clipRecord = null;
    this.status = '';
  }
  leaveContext() {
    if (!this.active) return;
    this.stopClip();
    this.atlas.renderAudio(null);
    this.active = null;
    this.saved = null;
    byId('workspace-body').classList.remove('study-active');
  }
  exit() {
    const a = this.atlas,
      saved = this.saved;
    this.leaveContext();
    if (saved) {
      Object.assign(a.connections, saved.network);
      a.state = saved.state;
      a.region = saved.region;
      a.selection = saved.selection;
      a.filters = saved.filters;
      a.guideIndex = saved.guide;
      a._cancelCameraAnimation();
      a.camera = saved.camera;
      a._applyCamera(true);
      a.setPanel(saved.panel);
      a.renderFilters();
    } else {
      a.selection = null;
      a.state = { mode: 'all', eraId: 'prc', year: null };
      a.region = 'all';
      a.setPanel(false);
      a._cancelCameraAnimation();
      a.camera = a.regionCamera();
      a._applyCamera(true);
    }
    a.render();
    byId('chronicle-pane').scrollTop = saved?.scroll ?? 0;
    byId('studies-open').focus({ preventScroll: true });
  }
  reveal() {
    reveal(byId('study-panel'));
  }
  statusText() {
    return (
      {
        loading: this.t('正在载入片段…', 'Loading excerpt…'),
        playing: this.t('片段播放中', 'Playing excerpt'),
        ready: this.t('可使用原播放器播放', 'Use the original player to play'),
        ended: this.t('片段结束', 'Excerpt ended'),
        frame: this.t('在发布方播放器中播放', 'Play in the publisher’s player'),
        error: this.t('未能播放。可打开原节目。', 'Playback unavailable. Open the source programme.')
      }[this.status] || ''
    );
  }
  setStatus(s) {
    this.status = s;
    const el = byId('study-play-status');
    if (el) el.textContent = this.statusText();
  }
  async listen(index, startOverride) {
    const a = this.atlas,
      c = this.active,
      clip = c.clips[index],
      start = startOverride ?? clip.start;
    this.stopClip();
    this.clipIndex = index;
    this.clipRecord = clip.recordId;
    const record = a.connections.lookup(clip.recordId);
    // A listening excerpt does not redetermine the age of a work or of the historical basemap.
    a.selectItem(record, { reveal: false, keepTime: true });
    const media = record.media,
      frame = a.onlinePlayback?.element;
    const controller = new AbortController();
    this.clipController = controller;
    const opts = { signal: controller.signal };
    if (frame?.tagName === 'IFRAME') {
      const url = new URL(media.embed);
      url.searchParams.set('start', start);
      url.searchParams.set('end', clip.end);
      url.searchParams.set('autoplay', '1');
      frame.src = url.href;
      this.setStatus('frame');
      reveal(byId('music-audio'));
      return;
    }
    const player = media.file ? byId('audio-player') : frame;
    if (!player) {
      this.setStatus('error');
      return;
    }
    this.clipPlayer = player;
    this.setStatus(a.onlinePlayback?.status?.hidden === false ? 'error' : 'loading');
    const begin = () => {
      if (controller.signal.aborted) return;
      player.currentTime = start;
      player.play().catch((err) => {
        if (!controller.signal.aborted && err.name !== 'AbortError')
          this.setStatus(err.name === 'NotAllowedError' ? 'ready' : 'error');
      });
    };
    player.addEventListener('playing', () => this.setStatus('playing'), opts);
    player.addEventListener('error', () => this.setStatus('error'), opts);
    player.addEventListener('atlas-stream-error', () => this.setStatus('error'), opts);
    player.addEventListener(
      'timeupdate',
      () => {
        if (player.currentTime >= clip.end) {
          player.pause();
          this.setStatus('ended');
          controller.abort();
        }
      },
      opts
    );
    if (media.file && !a.localAudioUrl) {
      // A Blob supports accurate seeking even on the course's simple HTTP server without byte ranges.
      try {
        const response = await fetch(media.file, { signal: controller.signal });
        if (!response.ok) throw new Error('Recording unavailable');
        const data = await response.blob();
        if (controller.signal.aborted) return;
        a.localAudioUrl = URL.createObjectURL(data);
        player.addEventListener('loadedmetadata', begin, { ...opts, once: true });
        player.src = a.localAudioUrl;
        player.load();
      } catch {
        if (!controller.signal.aborted) this.setStatus('error');
      }
    } else if (player.readyState >= 1) begin();
    else player.addEventListener('loadedmetadata', begin, { ...opts, once: true });
    if (!media.file) reveal(byId('music-audio'));
  }
  render() {
    const a = this.atlas,
      c = this.active,
      panel = byId('study-panel');
    if (byId('study-menu').open) this.menu();
    byId('studies-open').setAttribute('aria-pressed', String(Boolean(c)));
    panel.hidden = !c;
    panel.replaceChildren();
    if (!c) return;
    if (this.clipRecord && this.clipRecord !== a.selection?.id) {
      this.stopClip();
      this.clipIndex = null;
    }
    const index = this.cases.indexOf(c),
      top = element('div', '', 'study-top');
    top.append(
      element('small', a.t('teachingCases') + ' · 0' + (index + 1) + ' / 03'),
      action(this.t('退出案例', 'Exit study'), () => this.exit(), 'research-link')
    );
    const title = element('h3', a.l(c.title));
    title.id = 'study-heading';
    title.tabIndex = -1;
    const question = element('p', a.l(c.question), 'research-question');
    question.setAttribute('aria-label', this.t('研究问题', 'Research question'));
    panel.append(top, title, question);
    const tabs = element('div', '', 'study-tabs');
    const names = {
      listen: this.t('聆听与分析', 'Listen & analyse'),
      context: this.t('历史与关联', 'History & connections'),
      findings: this.t('结论与出处', 'Findings & sources')
    };
    for (const [id, label] of Object.entries(names)) {
      const b = action(label, () => {
        this.tab = id;
        this.render();
        this.reveal();
        byId('study-panel')
          .querySelector('[data-step="' + id + '"]')
          .focus({ preventScroll: true });
      });
      b.dataset.step = id;
      b.setAttribute('aria-pressed', String(id === this.tab));
      tabs.append(b);
    }
    panel.append(tabs);
    if (this.tab === 'listen') this.renderListening(panel, c);
    if (this.tab === 'context') {
      panel.append(
        element('h4', this.t('历史与地理背景', 'Historical and geographic context')),
        element('p', a.l(c.context))
      );
      const links = element('div', '', 'study-related');
      for (const id of c.connections) {
        const item = a.connections.lookup(id);
        const b = action(a.l(item.title), () => a.connections.go(id));
        b.dataset.studyNode = id;
        links.append(b);
      }
      panel.append(element('h4', this.t('音乐关联', 'Musical connections')), links);
      const target = action(
        this.t('查看当前关系图', 'Open current graph'),
        () => {
          if (!a.selection) a.connections.go(c.root, { scroll: false });
          a.connections.open = true;
          a.connections.render();
          reveal(byId('musical-connections'));
        },
        'research-link'
      );
      panel.append(target);
    }
    if (this.tab === 'findings') {
      panel.append(
        element('h4', this.t('文化解释', 'Cultural interpretation')),
        element('p', a.l(c.culture)),
        element('h4', this.t('研究结论', 'Key findings')),
        element('p', a.l(c.finding)),
        element('h4', this.t('历史证据及参考文献', 'Evidence and references')),
        a.buildSourceList(c.sources)
      );
    }
    const nav = element('div', '', 'study-nav');
    const prev = action(this.t('‹ 上一案例', '‹ Previous study'), () => this.enter(this.cases[index - 1]));
    const next = action(this.t('下一案例 ›', 'Next study ›'), () => this.enter(this.cases[index + 1]));
    prev.disabled = index === 0;
    next.disabled = index === this.cases.length - 1;
    nav.append(prev, next);
    panel.append(nav);
  }
  renderListening(panel, c) {
    const a = this.atlas,
      clips = element('div', '', 'study-clips');
    panel.append(element('h4', this.t('引导式聆听', 'Guided listening')));
    c.clips.forEach((clip, i) => {
      const row = action('', () => this.listen(i), 'study-clip');
      row.append(
        element('b', '▷'),
        element('strong', a.l(clip.label)),
        element('time', clock(clip.start) + '–' + clock(clip.end))
      );
      row.dataset.clip = i;
      row.setAttribute('aria-pressed', String(i === this.clipIndex));
      clips.append(row);
    });
    const selected = this.clipIndex ?? 0;
    const status = element('small', this.statusText(), 'graph-note');
    status.id = 'study-play-status';
    status.setAttribute('role', 'status');
    panel.append(clips, status, element('p', a.l(c.clips[selected].guide), 'clip-guide'));
    const record = a.connections.lookup(c.clips[selected].recordId),
      src = element('a', this.t('原始录音或节目', 'Original recording or programme'), 'research-link');
    src.href = record.media.source;
    src.target = '_blank';
    src.rel = 'noopener noreferrer';
    panel.append(src);
    const fig = element('figure', '', 'study-figure');
    fig.dataset.figure = c.figure;
    if (c.figure === 'waveform') this.wave(fig);
    if (c.figure === 'liuban-cell') this.melody(fig);
    if (c.figure === 'opera-cues') this.opera(fig);
    panel.append(fig);
    for (const part of c.analysis) {
      panel.append(element('h4', a.l(part.title)), element('p', a.l(part.text)));
    }
  }
  opera(fig) {
    const a = this.atlas;
    fig.append(element('figcaption', this.t('从字幕与身段读乐句', 'Reading a phrase through text and gesture')));
    for (const [i, row] of this.figures['opera-cues'].rows.entries()) {
      fig.append(element('strong', a.l(this.active.clips[i].label)));
      const rail = element('div', '', 'cue-rail');
      for (const [time, label] of row.points) {
        const b = action('', () => this.listen(i, time), 'cue-point');
        b.append(element('time', clock(time)), element('span', a.l(label)));
        rail.append(b);
      }
      fig.append(rail);
    }
    fig.append(
      element(
        'small',
        this.t(
          '原片抽帧核对。点时间从该处试听。字幕出现时间只用于定位乐句。',
          'Checked against sampled video frames. Select a time to listen. Captions locate phrases to a window, with no syllable-level alignment.'
        ),
        'graph-note'
      )
    );
  }
  melody(fig) {
    const data = this.figures['liuban-cell'];
    const versions = this.melodyMode === 'versions';
    fig.dataset.reading = this.melodyMode;
    fig.append(element('figcaption', this.t('六板曲调的骨干音与加花', 'Structural tones and ornament in Liuban')));
    const readings = element('div', '', 'beat-switch');
    for (const [id, label] of [
      ['versions', this.t('两首曲目的扩展', 'Across two pieces')],
      ['ensemble', this.t('同一拍里的加花', 'Within the same beat')]
    ]) {
      const b = action(label, () => {
        this.melodyMode = id;
        this.render();
      });
      b.dataset.reading = id;
      b.setAttribute('aria-pressed', String(id === this.melodyMode));
      readings.append(b);
    }
    fig.append(readings);
    if (versions) {
      const example = data.versionComparison;
      const labels = [
        this.t('《老六板》· 1/4，一拍', 'Lao Liuban · 1/4, one beat'),
        this.t('《中花六板》· 4/4，四拍', 'Zhonghua Liuban · 4/4, four beats')
      ];
      example.rows.forEach((notes, i) => {
        fig.append(element('strong', labels[i]));
        this.pitchRow(fig, notes, 16);
      });
      fig.append(
        element(
          'p',
          this.t(
            '开头两个骨干音都是3。《老六板》的一拍平分给两个3。《中花六板》第一个3延长到两拍，第二个3在第三拍落下，随后出现3、2及收向7的音群。',
            'Both openings articulate 3 twice. Lao Liuban divides one beat evenly between them. In Zhonghua Liuban the first 3 lasts two beats. The second arrives on beat three, followed by 3–2 and a figure ending on 7.'
          )
        ),
        element(
          'small',
          this.t(
            '红色标出两个骨干音，金色标出扩展音。两行按各自小节宽度对齐，实际拍数分别为一拍和四拍。读谱依据：人民音乐出版社《音乐鉴赏》上册，第48页开头一小节。',
            'Red marks the two structural attacks and gold the added tones. Rows span one written bar each, with different beat counts. Source: Music Appreciation, vol. 1, People’s Music Publishing House, p. 48, opening bar.'
          ),
          'graph-note'
        )
      );
      return;
    }
    fig.append(
      element('small', this.t('《老六板》· 第2小节 · 1=D · 2/4', 'Lao Liuban · bar 2 · 1=D · 2/4'), 'graph-note')
    );
    const toggle = element('div', '', 'beat-switch');
    [0, 1].forEach((i) => {
      const b = action(this.t('第' + (i + 1) + '拍', 'Beat ' + (i + 1)), () => {
        this.beat = i;
        this.render();
      });
      b.setAttribute('aria-pressed', String(i === this.beat));
      toggle.append(b);
    });
    fig.append(toggle);
    data.rows.forEach((notes, i) => {
      fig.append(
        element('strong', i ? this.t('加花写法', 'Ornamented reading') : this.t('骨干旋律', 'Skeletal line'))
      );
      this.pitchRow(fig, notes, 8, this.beat);
    });
    fig.append(
      element(
        'p',
        this.beat === 0
          ? this.t(
              '第一拍上方的点表示高八度。骨干的高音1在加花行缩短，拍末提前出现6。',
              'Beat one begins on the upper 1 (dot above). The ornamented reading shortens that tone and inserts 6 before the next beat.'
            )
          : this.t(
              '第二拍骨干为5、6。加花行为5、3、5、6，落到6的时刻推迟一个十六分音符。',
              'On beat two, 5–6 becomes 5–3–5–6. The arrival on 6 shifts one sixteenth note later.'
            )
      )
    );
    fig.append(
      element(
        'small',
        this.t(
          '红色为骨干音，浅金为补充音，格宽表示时值。校读杨伟杰图3.1第a、b行；此为谱例细读，不是2025年现场分谱。',
          'Red marks structural tones, gold the added notes. Width gives duration. Reading of Yeung, fig. 3.1, lines a and b. The source is a printed example, independent of the 2025 concert.'
        ),
        'graph-note'
      )
    );
  }
  pitchRow(fig, notes, columns, beat = null) {
    const line = element('div', '', 'pitch-line');
    line.style.gridTemplateColumns = 'repeat(' + columns + ',minmax(0,1fr))';
    for (const [degree, onset, duration, anchor] of notes) {
      const highlight = beat !== null && Math.floor(onset / 4) === beat;
      const note = element('span', degree, (anchor ? 'anchor' : 'flower') + (highlight ? ' emphasized' : ''));
      note.style.gridColumn = onset + 1 + ' / span ' + duration;
      line.append(note);
    }
    fig.append(line);
  }
  wave(fig) {
    const data = this.waveform,
      w = 640,
      h = 105,
      mid = 48,
      scale = 57;
    fig.append(element('figcaption', this.t('《流水》开头32秒的振幅', 'Amplitude across the first 32 seconds')));
    const svgPlot = svg(
      'svg',
      {
        viewBox: `0 0 ${w} ${h}`,
        role: 'img',
        'aria-label': this.t(
          '录音振幅包络，横轴时间，纵轴相对满量程',
          'Recorded amplitude envelope, time horizontally and full-scale amplitude vertically'
        )
      },
      fig
    );
    for (const [lo, hi] of this.figures.waveform.windows)
      svg('rect', { x: (lo * w) / 32, y: 0, width: ((hi - lo) * w) / 32, height: 94, fill: '#ebdec6' }, svgPlot);
    svg('path', { d: `M0 ${mid} H${w}`, stroke: '#ad9b82' }, svgPlot);
    let d = '';
    data.minMax.forEach(([lo, hi], i) => {
      const x = ((i + 0.5) * w) / data.minMax.length;
      d += `M${x} ${mid - hi * scale}V${mid - lo * scale}`;
    });
    svg('path', { d, stroke: '#873d32', 'stroke-width': 1.7 }, svgPlot);
    for (const value of [0.5, 0, -0.5]) {
      const y = mid - scale * value;
      svg('path', { d: 'M0 ' + y + ' h6', stroke: '#685c4e' }, svgPlot);
      svg('text', { x: 8, y: y - 2, 'font-size': 10, fill: '#514737' }, svgPlot).textContent =
        (value > 0 ? '+' : '') + value + ' FS';
    }
    const axis = element('div', '', 'wave-axis');
    for (const v of [0, 8, 16, 24, 32]) axis.append(element('span', v + ' s'));
    fig.append(axis);
    fig.append(
      element(
        'small',
        this.t(
          'Charlie Huang · 伯明翰，2006。每100毫秒取实测最小、最大振幅；去除整段直流偏移。色带对应上方两个试听区间。',
          'Charlie Huang · Birmingham, 2006. Measured minimum and maximum amplitude in 100 ms bins after removing the excerpt’s DC offset. Shaded windows match the two listening controls.'
        ),
        'graph-note'
      )
    );
  }
}

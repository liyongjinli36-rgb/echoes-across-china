"""Exercise the staged atlas in a real browser. Optional screenshots are unmodified viewport captures."""
import argparse
import json
import re
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--url', default='http://127.0.0.1:8765/')
parser.add_argument('--screenshots', type=Path)
parser.add_argument('--channel', default='chrome', help='Use chromium for Playwright’s bundled Chromium.')
args = parser.parse_args()
if args.screenshots:
    args.screenshots.mkdir(parents=True, exist_ok=True)


def main(browser):
    page = browser.new_page(viewport={'width': 1440, 'height': 900}, reduced_motion='reduce')
    page.set_default_timeout(10000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))

    def visit(search):
        page.goto(args.url.rstrip('/') + '/?' + search, wait_until='domcontentloaded')
        page.wait_for_function('Boolean(window.musicAtlas)', polling=100, timeout=20000)

    def wait(condition, timeout=10000):
        page.wait_for_function(condition, polling=100, timeout=timeout)

    def value(expression):
        return page.evaluate(expression)

    def click(selector):
        page.locator(selector).click()

    def find_music(query, title):
        page.locator('#music-search').fill(query)
        page.locator('#music-results button').filter(has_text=re.compile('^' + re.escape(title))).first.click()

    def position(selector):
        page.locator(selector).evaluate("""el => {
          const pane=document.querySelector('#chronicle-pane'), header=pane.querySelector('.dynasty-banner');
          const offset=getComputedStyle(header).position==='sticky'?header.offsetHeight:0;
          pane.scrollTop+=el.getBoundingClientRect().top-pane.getBoundingClientRect().top-offset-10;
        }""")

    def photo(name, show=None):
        if not args.screenshots:
            return
        if show:
            position(show)
        page.screenshot(path=str(args.screenshots / (name + '.png')), animations='disabled', timeout=15000)

    def ok(n, message):
        assert not errors, errors
        print(f'{n:02} PASS  {message}', flush=True)

    visit('lang=en')
    assert value("document.querySelectorAll('.music-pin').length") > 100
    assert page.locator('#era-select option').count() == 20
    assert page.locator('.map-relation,.connection-symbol').count() == 0 and not page.locator('#study-panel').is_visible()
    photo('01-home-en')
    ok(1, 'Default map, original pins and 19 eras. No research overlay.')

    find_music('Peking Opera', 'Peking Opera')
    assert value("musicAtlas.selection.id") == 'peking-opera'
    assert page.locator('.map-relation').count() == 3 and 'Schematic' in page.locator('#connection-map-key').inner_text()
    assert page.locator('.map-relation[data-type=influence]').count() == 1
    click('#connection-map-key summary')
    page.get_by_role('button',name='Fit linked places').click()
    click('#connection-map-key summary')
    photo('02-peking-map', '#music-card')
    # Use an exposed point on the rendered curve, away from map pins and floating controls.
    point=page.locator('.map-relation[data-type=influence]').evaluate("""g => {
      const path=g.querySelector('.edge-hit');
      for(const fraction of [.5,.35,.65,.25,.75]){
        const pt=path.getPointAtLength(path.getTotalLength()*fraction).matrixTransform(path.getScreenCTM());
        if(document.elementFromPoint(pt.x,pt.y)?.closest('.map-relation')===g)return [pt.x,pt.y];
      }
      return null;
    }""")
    assert point, 'No clickable part of the map curve'
    page.mouse.click(*point)
    assert 'qin-voice' in value('musicAtlas.connections.selectedEdge')
    click('.network-disclosure > summary')
    assert not page.locator('.graph-pager').is_visible()
    click('.network-disclosure > summary')
    page.locator(".graph-edge[data-type=fusion]").first.focus()
    page.keyboard.press('Enter')
    click('#relationship-evidence .edge-sources > summary')
    assert page.locator('#relationship-evidence .edge-sources a[href*="dpm.org.cn"]').is_visible()
    photo('03-peking-graph-en', '#musical-connections')
    page.get_by_role('button', name='Explore second degree').click()
    assert page.locator('.relationship-graph.has-second').count() == 1
    assert 1 <= page.locator('.map-relation[data-degree="2"]').count() <= 5
    page.get_by_role('button', name='Direct only').click()
    assert page.locator('.map-relation[data-degree="2"]').count()==0
    page.locator('.network-controls select').select_option('fusion')
    assert page.locator('.map-relation').count() == 2
    page.get_by_role('button', name='Hide map links').click()
    assert not page.locator('.map-relation,.connection-symbol').count()
    page.get_by_role('button', name='Show map links').click()
    page.locator('.network-controls select').select_option('')
    ok(2, 'Peking Opera, three geographic links, evidence, filters, directional graph and optional second degree.')

    click('.graph-node[data-node=kunqu]')
    assert value('musicAtlas.selection.id') == 'kunqu'
    assert value('musicAtlas.state.eraId') == 'yuan'
    assert page.locator('.map-relation').count() == 1 and not page.locator('.map-relation[data-type=fusion]').count()
    photo('04-kunqu-recenter', '#music-card')
    ok(3, 'Peking Opera → Kunqu replaces the center, overlay and historical context.')

    page.locator('#era-select').select_option('ming')
    find_music('Kunqu Opera', 'Kunqu Opera')
    assert value('musicAtlas.state.eraId') == 'ming'
    assert 'Later' in page.locator('.graph-node.future[data-node=peking-opera] small').inner_text()
    click('#connection-map-key summary')
    photo('05-ming-later-neighbour', '#musical-connections')
    click('.graph-node[data-node=peking-opera]')
    assert value('musicAtlas.state.eraId') == 'qing' and value('musicAtlas.state.year') is None
    click('.tradition-timeline > summary')
    photo('06-tradition-timeline', '.tradition-timeline')
    click('[data-timeline-node=anhui-troupe]')
    assert value('musicAtlas.state.year') == 1790 and value('musicAtlas.selection.id') == 'anhui-troupe'
    ok(4, 'Later nodes carry distinct date labels. Period and exactly dated steps update the basemap.')

    click('#music-close')
    assert value('musicAtlas.selection') is None and page.locator('.map-relation,.connection-symbol').count()==0
    assert not page.locator('#music-markers.with-connections').count()
    ok(5, 'Closing the card removes all temporary lines, pins and marker styling.')

    click('#studies-open')
    assert page.locator('#study-menu:modal .study-choice').count()==3
    photo('07-teaching-case-menu')
    click('[data-study=opera]')
    assert value('musicAtlas.studies.active.id')=='opera' and value('musicAtlas.selection.id')=='peking-opera'
    assert value('musicAtlas.state.eraId')=='qing'
    photo('08-opera-listening-en', '#study-panel')
    page.get_by_role('button', name='Next study').click()
    assert value('musicAtlas.selection.id')=='jiangnan-sizhu'
    assert page.locator('[data-map-node=panyu-yu-da-bajiao]').count()==1 and not page.locator('.map-relation[data-edge*=bajiao]').count()
    page.get_by_role('button', name='Previous study').click()
    page.get_by_role('button', name='Exit study').click()
    assert value('musicAtlas.state.year')==1790 and value('musicAtlas.studies.active') is None
    ok(6, 'Three choices, previous/next, study geography and restoration of free exploration.')

    for study, figure in [('opera','opera-cues'),('regional-music','liuban-cell'),('flowing-water','waveform')]:
        visit('lang=en&study='+study)
        assert value('musicAtlas.studies.active.id')==study
        assert page.locator('[data-figure="'+figure+'"]').is_visible()
        assert page.locator('#study-panel [data-clip]').count()==2 and page.locator('#study-panel a[href^=https]').count()>=1
        if study=='opera':
            assert page.locator('.cue-point').count()==8
        if study=='regional-music':
            assert page.locator('.pitch-line .anchor').count()==4
            photo('09-regional-score-expansion', '.study-figure')
            click('button[data-reading=ensemble]')
            page.get_by_role('button', name='Beat 2', exact=True).click()
            assert page.locator('.pitch-line .emphasized').count()==6
            photo('10-regional-score-ornament', '.study-figure')
        if study=='flowing-water':
            assert '32 seconds' in page.locator('figcaption').inner_text()
            photo('11-flowing-water-waveform-en', '#study-panel')
            page.reload(wait_until='domcontentloaded');wait('!!window.musicAtlas')
            assert value('musicAtlas.selection.id')=='guqin' and value('musicAtlas.state.year')==1425
            click('.tradition-timeline > summary');click('[data-timeline-node=voyager]')
            assert value('musicAtlas.state.year')==1977 and not page.locator('#music-audio').is_visible()
            click('[data-timeline-node=guan-performance]')
            assert value('musicAtlas.state.year')==1977 and not page.locator('#music-audio').is_visible()
            click('[data-timeline-node=huang-performance]')
            assert value('musicAtlas.state.year')==2006 and page.locator('#audio-player').get_attribute('src')
            visit('lang=en&study=flowing-water')
    ok(7, 'All direct links, eight checked cues, both labeled score readings and the measured waveform.')

    click('[data-step=context]')
    page.locator('.network-controls select').select_option('recording')
    click('.tradition-timeline > summary')
    wait('musicAtlas.connections.timelineOpen')
    before=value("JSON.stringify([musicAtlas.camera,musicAtlas.state,musicAtlas.selection.id,musicAtlas.studies.tab,musicAtlas.connections.filter,musicAtlas.connections.timelineOpen])")
    click('#locale-zh')
    assert before==value("JSON.stringify([musicAtlas.camera,musicAtlas.state,musicAtlas.selection.id,musicAtlas.studies.tab,musicAtlas.connections.filter,musicAtlas.connections.timelineOpen])")
    assert '历史与地理背景' in page.locator('#study-panel').inner_text() and '查看出处' in page.locator('#relationship-evidence').inner_text()
    click('[data-step=listen]')
    photo('12-flowing-water-zh', '#study-panel')
    click('#locale-en')
    ok(8, 'Language changes preserve camera, year, selection, case, active step, graph filter and timeline.')

    click('[data-clip="0"]')
    wait("musicAtlas.studies.status==='playing' && document.querySelector('audio').currentTime>4.1 && document.querySelector('audio').currentTime<8.5")
    click('#locale-zh')
    assert value("!document.querySelector('audio').paused && document.querySelector('audio').currentTime>=4")
    wait("musicAtlas.studies.status==='ended' && document.querySelector('audio').paused",11000)
    click('#locale-en');click('[data-clip="1"]')
    wait("document.querySelector('audio').currentTime>=24.05 && !document.querySelector('audio').paused")
    page.get_by_role('button', name='Previous study').click()
    assert value("document.querySelector('audio').paused && !document.querySelector('audio').hasAttribute('src')")
    click('[data-clip="0"]')
    assert 'start=365' in page.locator('#audio-embed iframe').get_attribute('src')
    assert 'end=390' in page.locator('#audio-embed iframe').get_attribute('src')
    click('[data-step=listen]');click('[data-clip="1"]')
    assert page.locator('#audio-embed iframe').count()==0 and page.locator('#audio-embed video').count()==1
    wait("['playing','error','ready'].includes(musicAtlas.studies.status)",35000)
    print('   Guangdong publisher player:',value("({status:musicAtlas.studies.status,seconds:document.querySelector('video').currentTime})"),flush=True)
    # Exercise the documented failure path without relying on a publisher outage.
    page.route('**/api/getHttpVideoInfo.do*',lambda route:route.abort())
    page.get_by_role('button',name='Previous study').click()
    click('[data-clip="0"]');wait("musicAtlas.studies.status==='error'")
    assert page.locator('#audio-source').get_attribute('href').startswith('https://tv.cctv.com/')
    page.unroute('**/api/getHttpVideoInfo.do*')
    page.get_by_role('button',name='Exit study').click()
    assert page.locator('#audio-embed video,#audio-embed iframe').count()==0
    ok(9, 'Local playback starts at 4/24 s, stops at its bound, survives translation, and tears down on navigation. Publisher failure retains the original link.')

    visit('lang=en')
    click('#layers-toggle')
    category=page.locator('#category-filters label').first
    checkbox=category.locator('input')
    category.click();assert not checkbox.is_checked()
    category.click();assert checkbox.is_checked()
    click('#layers-toggle')
    assert page.locator('.history-phase-pill').count()==5
    page.locator('.history-phase-pill').nth(3).click()
    page.locator('#era-select').select_option('tang')
    assert 'tang' in page.locator('#atlas-svg').get_attribute('data-snapshot')
    page.locator('#inp-year').fill('1598');page.locator('#inp-year').press('Enter')
    assert value('musicAtlas.state.year')==1598
    initial=value('musicAtlas.camera.w');click('#zoom-in')
    wait('musicAtlas.camera.w<'+str(initial-.5));page.wait_for_timeout(500)
    camera=value('musicAtlas.camera.x')
    box=page.locator('#atlas-svg').bounding_box()
    x,y=box['x']+box['width']*.5,box['y']+box['height']*.5
    page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+75,y+30,steps=10);page.mouse.up()
    assert abs(camera-value('musicAtlas.camera.x'))>1
    click('#regions-open');assert page.locator('#regional-comparisons .music-comparison').count()==5
    click('#registry-open');assert '920' in page.locator('#registry-count').inner_text()
    page.locator('#registry-query').fill('IV-1');assert page.locator('#registry-results button').count()>=1
    if page.locator('#registry-next').is_enabled():
        click('#registry-next')
    click('#registry-open');click('[data-region=north]')
    assert value('musicAtlas.region')=='north'
    click('#guide-toggle')
    for i in range(5):
        assert value('musicAtlas.guideIndex')==i
        page.locator('#music-guide button').last.click()
    assert value('musicAtlas.guideIndex')==-1
    find_music('Flowing Water','Guqin');click('#audio-toggle');wait("document.querySelector('audio').currentTime>0.1")
    click('#audio-toggle');assert value("document.querySelector('audio').paused")
    for width in [390,320]:
        page.set_viewport_size({'width':width,'height':844})
        visit('lang=en&study=regional-music')
        assert value('document.documentElement.scrollWidth')<=width
        rect=page.locator('#study-panel').bounding_box()
        assert rect['width']<=width and page.locator('#studies-open').is_visible()
        if width==390:
            key=page.locator('#connection-map-key').bounding_box()
            controls=page.locator('#canvas-br-dock').bounding_box()
            assert key['y']+key['height']<=controls['y']
            photo('13-mobile-regional-en', '#study-panel')
            click('#locale-zh');photo('14-mobile-zh-score','.study-figure')
    ok(10, 'Original timeline, phases, layers, zoom/pan, search, register, comparisons, tour, player, 390 and 320 px.')
    for script in ['check_music_connections.cjs','check_teaching_cases.cjs']:
        subprocess.run(['node',str(ROOT/'scripts'/script),'--staged'],check=True)
    ok(11, 'Cross-file IDs, references, chronology, figures, audio hash and staged copies passed.')
    page.set_viewport_size({'width':1440,'height':900})
    visit('lang=en&music=laoting-dagu')
    assert page.locator('.graph-node').count()>=2
    click('.tradition-timeline > summary')
    assert page.locator('[data-timeline-node=laoting-dagu]').count()==2
    photo('15-laoting-drum-outside-cases','.tradition-timeline')
    scope=value("""() => {
      const a=musicAtlas, selected=r=>a.connections.neighbours(r.id).length>0;
      return {music:a.records.filter(r=>!r.isEvidence&&selected(r)).length,
        historical:a.records.filter(r=>r.isEvidence&&selected(r)).length,
        register:a.registry.entries.filter(selected).length,timelines:Object.keys(a.connections.timelines).length};
    }""")
    assert scope['music']>70 and scope['historical']>50 and scope['register']>50 and scope['timelines']>3,scope
    print('   Runtime coverage:',json.dumps(scope),flush=True)
    page.locator('.network-controls select').select_option('safeguarding')
    click('.graph-node[data-node="ich-2006-v-8"]')
    assert value('musicAtlas.state.year')==2006 and 'node=ich-2006-v-8' in page.url
    page.reload(wait_until='domcontentloaded');wait('!!window.musicAtlas')
    assert value('musicAtlas.state.year')==2006 and value('musicAtlas.selection.id')=='ich-2006-v-8'
    ok(12, 'Coverage extends across the atlas. Laoting drum song has a clickable independent timeline.')
    page.close()


if __name__ == '__main__':
    with sync_playwright() as playwright:
        selection={} if args.channel=='chromium' else {'channel':args.channel}
        browser=playwright.chromium.launch(**selection)
        print('Browser:',browser.version,flush=True)
        try:
            main(browser)
        finally:
            browser.close()

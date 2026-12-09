const verification = require('node:module').createRequire(require('node:path').resolve(__dirname, '../.verification/package.json'));
const { chromium } = verification('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({channel:'chrome',args:['--no-sandbox']});
  try {
    const context = await browser.newContext({viewport:{width:320,height:700},isMobile:true,hasTouch:true});
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      window.launchTiming = {};
      new MutationObserver(() => {
        const timing = window.launchTiming;
        const launch = document.querySelector('[data-testid="launch-screen"]');
        if (launch) {timing.start ??= performance.now(); timing.copy = launch.textContent;}
        else if (timing.start) timing.end ??= performance.now();
      }).observe(document,{childList:true,subtree:true});
    });
    await page.goto(process.env.EODIGAJI_WEB_URL || 'http://127.0.0.1:8093/',{timeout:90000});
    const button = name => page.getByRole('button',{name,exact:true});
    const visible = locator => locator.waitFor({state:'visible',timeout:30000});
    const heading = name => page.getByRole('heading',{name,exact:true});
    const tab = name => page.getByRole('tab',{name,exact:true});
    await visible(button('비회원으로 둘러보기'));
    const duration = await page.evaluate(() => window.launchTiming.end - window.launchTiming.start);
    assert.ok(duration >= 1300 && duration < 4000, 'startup duration: ' + duration);
    assert.equal(await page.evaluate(() => window.launchTiming.copy),'');
    await button('비회원으로 둘러보기').click();
    await visible(heading('이번엔 어디로 떠날까요?'));
    await page.reload();
    await visible(button('로그인'));
    await button('로그인').click();
    await button('데모 계정으로 시작').click();
    await visible(button('내 계정'));
    await page.reload();
    await button('내 계정').click();
    await button('로그아웃').click();
    await button('비회원으로 둘러보기').click();
    await button('자연').click();
    await page.getByRole('button',{name:/대전 서구/}).click();
    await visible(heading('이응노미술관 주변'));
    await tab('Home').click();
    await button('강원 강릉 코스 보기').click();
    await visible(heading('강릉'));
    await tab('Home').click();
    await button('랜덤 여행지 뽑기').click();
    await visible(button('이 지역 둘러보기'));
    await visible(button('주사위 던지기'));
    await visible(heading('주사위를 굴려 여행지를 뽑으세요'));
    const seen = new Set();
    for (let i = 0; i < 5; i++) {
      await button('주사위 던지기').click();
      await visible(button('이 지역 둘러보기'));
      const titles = await page.getByRole('heading').allTextContents();
      seen.add(titles.find(title => ['원주','강릉','전주','군산','경주'].includes(title)));
    }
    assert.equal(seen.size,5);
    assert.ok(!seen.has(undefined));
    await tab('List').click();
    await visible(page.getByText('후기 100개',{exact:true}));
    const firstSample = page.getByRole('button',{name:/샘플 후기/}).first();
    await visible(firstSample);
    await firstSample.click();
    assert.equal(await tab('List').getAttribute('aria-selected'),'true');
    await tab('Map').click();
    const atlas = page.locator('.travel-atlas');
    await visible(button('지도 확대'));
    await page.waitForFunction(() => Number(document.querySelector('.travel-atlas')?.dataset.zoom)>0);
    const overview = Number(await atlas.getAttribute('data-zoom'));
    await button('지도 확대').click();
    await page.waitForFunction(z => Number(document.querySelector('.travel-atlas').dataset.zoom)>z,overview);
    await button('전국 보기').click();
    await page.waitForFunction(z => Number(document.querySelector('.travel-atlas').dataset.zoom)===z,overview);
    async function tapArea(selector) {
      const shape = page.locator(selector);
      const point = await shape.evaluate(path => {
        const box = path.getBoundingClientRect();
        for (let y = Math.max(0,box.top + 1); y < Math.min(innerHeight,box.bottom); y += 2)
          for (let x = Math.max(0,box.left + 1); x < Math.min(innerWidth,box.right); x += 2)
            if (document.elementFromPoint(x,y) === path) return {x,y};
      });
      assert.ok(point, selector + ' has a tappable area');
      await page.touchscreen.tap(point.x,point.y);
    }
    await tapArea('[data-province="제주"]');
    await visible(heading('제주 시군구'));
    await tapArea('[data-district="제주-제주시"]');
    await visible(page.getByAltText('1. 김만덕기념관').or(page.getByTitle('1. 김만덕기념관')).first());
    await button('동네 코스 보기').click();
    await visible(heading('김만덕기념관 주변'));
    await visible(button('김만덕기념관 지도에서 보기'));
    await page.goBack();
    await button('전국 보기').click();
    await button('지역 목록에서 선택').click();
    await button('서울').click();
    await button('종로구').click();
    await visible(heading('박노수미술관 주변'));
    await button('전국 보기').click();
    await button('강릉 지도 핀').click();
    await button('동네 코스 보기').click();
    await visible(heading('지역 방문 후기'));
    await button('카페').click();
    await visible(button('강릉커피거리'));
    await button('1 · 안목해변').click();
    await visible(heading('장소 방문 후기'));
    await context.route('https://map.naver.com/**',route => route.fulfill({body:'map destination'}));
    const mapOpened = context.waitForEvent('page');
    await button('지도에서 보기').click();
    const map = await mapOpened;
    await map.waitForLoadState();
    assert.match(decodeURIComponent(map.url()),/https:\/\/map\.naver\.com\/p\/search\/안목해변 강원특별자치도 강릉시/);
    await map.close();
    await visible(page.getByText('아직 방문 후기가 없어요',{exact:true}).filter({visible:true}));
    await button('데모 후기 작성').click();
    await button('5점').click();
    await page.getByLabel('후기 본문').fill('테스트 방문 후기');
    await button('후기 저장').click();
    await visible(page.getByText('테스트 방문 후기',{exact:true}));
    await page.reload();
    await visible(page.getByText('테스트 방문 후기',{exact:true}));
    await visible(page.getByText('이 기기의 데모 후기',{exact:true}));
    await tab('List').click();
    await visible(page.getByText('후기 101개',{exact:true}));
    await page.getByRole('button',{name:/이 기기의 데모 후기.*테스트 방문 후기/}).click();
    await button('수정').click();
    await page.getByLabel('후기 본문').fill('수정된 후기');
    await button('후기 저장').click();
    await visible(page.getByText('수정된 후기',{exact:true}));
    await button('삭제').click();
    await button('삭제 확인').click();
    await visible(page.getByText('아직 방문 후기가 없어요',{exact:true}).filter({visible:true}));
    assert.deepEqual(errors,[]);
    console.log('320px web E2E passed: first login, guest, demo session, logout, home themes, featured and random trips, district courses and reviews');
  } finally { await browser.close(); }
})().catch(error => {console.error(error);process.exitCode=1;});









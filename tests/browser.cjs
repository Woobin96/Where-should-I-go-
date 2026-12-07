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
    await page.goto(process.env.EODIGAJI_WEB_URL || 'http://127.0.0.1:8093/',{timeout:90000});
    const button = name => page.getByRole('button',{name,exact:true});
    const visible = locator => locator.waitFor({state:'visible',timeout:30000});
    const heading = name => page.getByRole('heading',{name,exact:true});
    const tab = name => page.getByRole('tab',{name,exact:true});
    await tab('Map').click();
    await button('전주 지도 핀').click();
    await visible(heading('한옥마을 교동'));
    await button('동네 코스 보기').click();
    await visible(heading('지역 방문 후기'));
    assert.equal(await tab('Map').getAttribute('aria-selected'),'true');
    await tab('R').click();
    await button('주사위 던지기').click();
    await visible(button('이 지역 둘러보기'));
    assert.equal(await tab('R').getAttribute('aria-selected'),'true');
    await tab('Home').click();
    await page.reload();
    await visible(button('여행지 뽑기 🎲'));
    assert.equal(await button('여행지 뽑기 🎲').evaluate(el => getComputedStyle(el).backgroundColor),'rgb(45, 35, 46)');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await button('여행지 뽑기 🎲').click();
    const seen = new Set();
    for (let i = 0; i < 5; i++) {
      await visible(button('이 지역 둘러보기'));
      const titles = await page.getByRole('heading').allTextContents();
      seen.add(titles.find(title => ['원주','강릉','전주','군산','경주'].includes(title)));
      await button('다시 뽑기').click();
    }
    assert.equal(seen.size,5);
    assert.ok(!seen.has(undefined));
    await visible(heading('후보를 모두 봤어요'));
    await button('뽑기 목록 초기화').click();
    await visible(button('이 지역 둘러보기'));
    await button('여행 조건 바꾸기').click();
    await button('1박 2일').click();
    await button('바다').click();
    await button('여행지 뽑기 🎲').click();
    await visible(heading('조건에 맞는 지역이 없어요'));
    await visible(page.getByText('여행 기간 또는 여행 분위기 선택을 해제하면 후보가 생겨요.',{exact:true}));
    await button('여행 조건 바꾸기').click();
    await button('1박 2일').click();
    await button('대중교통').click();
    await button('여행지 뽑기 🎲').click();
    await visible(page.getByText('이 조건에 맞는 지역은 한 곳이에요.',{exact:true}));
    await visible(heading('강릉'));
    await button('이 지역 둘러보기').click();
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
    await button('수정').click();
    await page.getByLabel('후기 본문').fill('수정된 후기');
    await button('후기 저장').click();
    await visible(page.getByText('수정된 후기',{exact:true}));
    await button('삭제').click();
    await button('삭제 확인').click();
    await visible(page.getByText('아직 방문 후기가 없어요',{exact:true}).filter({visible:true}));
    assert.deepEqual(errors,[]);
    console.log('320px web E2E passed: brand, random, exhausted/reset, zero/single, region/place/map, demo create/reload/edit/delete');
  } finally { await browser.close(); }
})().catch(error => {console.error(error);process.exitCode=1;});






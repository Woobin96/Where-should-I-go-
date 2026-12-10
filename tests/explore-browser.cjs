const assert=require('node:assert/strict');
const verification=require('node:module').createRequire(require('node:path').resolve(__dirname,'../.verification/package.json'));
const {chromium}=verification('playwright-core');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const context=await browser.newContext({viewport:{width:390,height:820},isMobile:true,hasTouch:true});
  await context.route('https://upload.wikimedia.org/**',r=>r.abort());
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.EODIGAJI_WEB_URL||'http://127.0.0.1:8162/');
  const button=name=>page.getByRole('button',{name,exact:true});
  const tab=name=>page.getByRole('tab',{name,exact:true});
  const list=page.getByTestId('discovery-list');
  const cards=page.getByRole('button',{name:/ 상세 보기$/});
  await button('비회원으로 둘러보기').click({timeout:90000});await button('캠핑').click();await button('여행지 보기').click();
  await cards.first().waitFor();
  const initial=await list.evaluate(el=>el.scrollHeight);
  await context.setOffline(true);
  const beforeAppend=await list.evaluate(el=>{el.scrollTop=el.scrollHeight-el.clientHeight;return el.scrollTop;});
  await page.waitForFunction(h=>document.querySelector('[data-testid="discovery-list"]').scrollHeight>h+2000,initial);
  const offset=await list.evaluate(el=>el.scrollTop);
  assert.ok(Math.abs(offset-beforeAppend)<8,'Append must preserve scroll offset');
  assert.ok(offset>2000);
  await context.setOffline(false);
  const position=()=>list.evaluate(el=>el.scrollTop);
  // Pick a currently visible row rather than scrolling to an overscan cell.
  const visibleCard=await cards.evaluateAll(els=>els.find(el=>{const box=el.getBoundingClientRect();return box.top>190&&box.bottom<720})?.getAttribute('aria-label'));
  assert.ok(visibleCard);
  await button(visibleCard).click();await page.getByRole('heading',{name:'장소 방문 후기',exact:true}).waitFor();
  await page.goBack();await list.waitFor();
  await page.waitForFunction(y=>Math.abs(document.querySelector('[data-testid="discovery-list"]')?.scrollTop-y)<8,offset);
  await tab('List').click();await tab('Home').click();
  await page.waitForFunction(y=>Math.abs(document.querySelector('[data-testid="discovery-list"]')?.scrollTop-y)<8,offset);
  assert.ok(await cards.count()<35);
  const search=page.getByLabel('여행지명 검색');
  await search.fill('없는여행지___');await page.getByText('조건에 맞는 여행지가 없어요.').waitFor();
  await button('다른 지역 탐색').click();await button('자연').click();await button('강원').click();await button('강릉시').click();await button('평점순').click();await button('여행지 보기').click();
  await search.fill('안목해변');await button('안목해변 상세 보기').waitFor();
  await button('안목해변 찜하기').click();await button('안목해변 찜 취소').waitFor();
  await button('새로고침').click();await button('안목해변 상세 보기').waitFor();assert.equal(await search.inputValue(),'안목해변');
  await tab('Map').click();await tab('찜한 장소').click();await page.getByRole('button',{name:/안목해변$/}).waitFor();
  assert.deepEqual(errors,[]);console.log('Explore browser passed: append, bounded DOM, detail/GNB scroll restoration, empty, filters, search, refresh and shared favorites.',offset);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});


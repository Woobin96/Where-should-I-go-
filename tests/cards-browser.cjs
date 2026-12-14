const verify=require('node:module').createRequire(require('node:path').resolve(__dirname,'../.verification/package.json'));
const {chromium}=verify('playwright-core');
const assert=require('node:assert/strict');
const regions=require('../assets/discovery/regions.json');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 const page=await browser.newPage({viewport:{width:390,height:840}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const button=name=>page.getByRole('button',{name,exact:true});
 const card=i=>button('여행 카드 '+i+'번');
 const tab=name=>page.getByRole('tab',{name,exact:true}).click();
 const snap=name=>page.screenshot({path:'.verification/cards-'+name+'.png'});
 const result=page.getByTestId('random-region');
 try{
  await page.goto(process.env.EODIGAJI_WEB_URL||'http://localhost:8173');
  await button('비회원으로 둘러보기').click();
  await tab('R');
  const remaining=regions.slice();
  for(let i=1;i<=5;i++){
    const width=[390,320,430,768,360][i-1];
    await page.setViewportSize({width,height:840});
    await page.evaluate(()=>{window.originalRandom=Math.random;Math.random=()=>0.000001;});
    await button(i===1?'여행 카드 섞기':'다른 카드 뽑기').click();
    await page.evaluate(()=>{Math.random=window.originalRandom;});
    if(i===1){
      await page.getByText('여행 카드를 섞고 있어요').waitFor();
      assert.equal(await card(1).count(),0);
    }
    await card(5).waitFor();
    await snap(width);
    const deck=page.getByTestId('travel-deck');
    assert.equal(await deck.getByRole('button').count(),5);
    for(let n=1;n<=5;n++){
      const b=await card(n).boundingBox();
      assert.ok(b.width>=48&&b.x>=-2&&b.x+b.width<=width+2);
    }
    if(i===1){
      await page.waitForTimeout(10000);
      await tab('List');await tab('R');
      await card(1).waitFor();
      await page.setViewportSize({width:420,height:840});
      await card(1).hover();await snap('hover');
    }
    assert.equal(await result.count(),0);
    assert.ok(!(await deck.innerText()).includes(remaining[i-1].id.split('-')[1]));
    if(i===4)await page.evaluate(()=>{
      const save=Storage.prototype.setItem;
      Storage.prototype.setItem=function(key,value){
        if(key.startsWith('eodigaji:random:')){
          Storage.prototype.setItem=save;
          throw new Error('Simulated storage failure');
        }
        save.call(this,key,value);
      };
    });
    if(i===1){
      await deck.getByRole('button').evaluateAll(nodes=>{nodes[0].click();nodes[4].click();});
      await page.waitForTimeout(450);await snap('selected');
      await page.waitForTimeout(405);await snap('flip');
    }else if(i===2){
      await card(1).focus();await page.keyboard.press('Tab');await page.keyboard.press('Enter');
    }else{
      await card(i).click();
      if(i===3){await tab('Home');await tab('R');}
    }
    if(i===4){
      await button('다시 시도').waitFor();
      const count=await page.evaluate(()=>JSON.parse(localStorage.getItem('eodigaji:random:v2:guest')).history.length);
      assert.equal(count,3);
      await button('다시 시도').click();
    }
    await result.waitFor();
    assert.equal(await result.textContent(),remaining.splice(i-1,1)[0].id.split('-')[1]);
    if(i===1){
      await button('이 지역 둘러보기').click();
      await page.getByTestId('region-list').waitFor();
      await page.goBack();
      await button('다른 카드 뽑기').waitFor();
      assert.equal(await result.textContent(),regions[0].id.split('-')[1]);
    }
    if(i===3)await page.emulateMedia({reducedMotion:'reduce'});
  }
  await button('추천 이력').click();
  assert.equal(await button('이력 삭제').count(),5);
  assert.deepEqual(errors,[]);
  console.log('5 fixed assignments, idle wait, resize, GNB, rapid taps, Tab/Enter, back, history passed');
 }catch(e){await snap('fail');console.error(errors);throw e;}
 finally{await browser.close();}
})();

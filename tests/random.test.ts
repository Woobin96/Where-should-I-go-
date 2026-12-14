import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {deal,advance,reveal,defaults,matches,categoryQuery,kinds,type Kind,type Options,type Archive,type Candidate} from '../src/random-model.ts';

const pool:Candidate[]=JSON.parse(readFileSync('assets/discovery/regions.json','utf8'));
const fresh:Archive={seen:{},history:[]};
function choose(data:Candidate[],options:Options,archive:Archive){
  const hand=deal(data,options,archive,1);
  if(!hand)return null;
  const ready=advance(hand,1,'spread');
  const picked=advance(ready,1,'pick',ready.cards[0].cardId);
  return reveal(advance(picked,1,'flip'),archive);
}
test('카드 1~5장과 고정 배정, 셔플 대기, 재입력 및 오래된 콜백 차단',()=>{
  assert.equal(deal([],defaults,fresh,1),null);
  for(let count=1;count<=6;count++){
    const data=pool.slice(0,count);
    const hand=deal([...data,data[0]],defaults,fresh,42,()=>0)!;
    assert.deepEqual(hand.cards.map(c=>c.regionId),data.slice(0,5).map(c=>c.id));
    assert.equal(new Set(hand.cards.map(c=>c.cardId)).size,hand.cards.length);
    assert.equal(advance(hand,42,'pick',hand.cards[0].cardId),hand);
    const ready=advance(hand,42,'spread');
    assert.equal(ready.phase,'AWAITING_SELECTION');
    assert.throws(()=>reveal(ready,fresh));
    for(const c of ready.cards){
      assert.equal(advance(ready,41,'pick',c.cardId),ready);
      const chosen=advance(ready,42,'pick',c.cardId);
      assert.equal(advance(chosen,42,'pick',ready.cards[0].cardId),chosen);
      const flipped=advance(chosen,42,'flip');
      const saved=reveal(advance(advance(flipped,42,'fail'),42,'retry'),fresh);
      assert.equal(saved.entry.id,c.regionId);
      assert.deepEqual(saved.archive.history,[saved.entry]);
      const next=deal(data,defaults,saved.archive,43,()=>0)!;
      assert.equal(next.reset,count===1);
      if(count>1)assert.ok(next.cards.every(x=>x.regionId!==c.regionId));
      assert.equal(next.cards.length,Math.min(5,Math.max(1,count-1)));
    }
  }
});
test('228개 지역의 영문명과 태그, 전국 추천, 마지막 후보 소진',()=>{
  const names=JSON.parse(readFileSync('assets/map/english.json','utf8'));
  assert.equal(pool.length,228);
  assert.equal(names['서울-중구'],'Jung-gu');
  assert.equal(names['강원-원주시'],'Wonju');
  let state=fresh;
  for(const c of pool){
    assert.ok(names[c.id]&&c.tags.every(tag=>c.examples[tag]));
    const pick=choose(pool,defaults,state)!;
    assert.ok(!pick.reset);
    state=pick.archive;
  }
  assert.equal(new Set(state.history.map(e=>e.id)).size,228);
  const next=choose(pool,defaults,state)!;
  assert.ok(next.reset);
});
test('권역과 기간, 스타일 OR, 조건별 이력, 단일·빈 결과',()=>{
  const q:Options={area:'제주',duration:'2박 3일',styles:['바다','캠핑']};
  const a=choose(pool,q,fresh)!;
  assert.equal(a.total,2);
  const other=choose(pool,defaults,a.archive)!;
  const b=choose(pool,{...q,styles:['캠핑','바다']},other.archive)!;
  assert.notEqual(a.entry.id,b.entry.id);
  assert.ok([a,b].every(p=>p.entry.id.startsWith('제주-')));
  const single=choose(pool,{...q,styles:['바다']},fresh)!;
  assert.equal(single.total,1);
  assert.equal(single.entry.id,'제주-서귀포시');
  assert.equal(choose(pool.filter(x=>!x.id.startsWith('제주-')),q,fresh),null);
  assert.equal(matches({...pool.find(x=>x.id===single.entry.id)!,count:8},q),false);
});
test('제주시 실제 장소를 카테고리별로 20개씩 끝까지 조회하고 ID와 건수를 검증',()=>{
  const db=new DatabaseSync('assets/discovery/places.db',{readOnly:true});
  db.exec('CREATE TEMP TABLE stats(id TEXT PRIMARY KEY,n INTEGER,points INTEGER)');
  const ids=new Set();
  let pages=0;
  for(const kind of Object.keys(kinds) as Kind[]){
    let cursor='';
    for(;;){
      const {sql,args}=categoryQuery('제주-제주시',kind,cursor);
      const rows=db.prepare(sql).all(...args);
      pages++;
      for(const r of rows.slice(0,20)){
        assert.equal(r.district,'제주시');
        assert.ok(kinds[kind].includes(String(r.kind))&&!ids.has(r.id));
        ids.add(r.id);
      }
      if(rows.length<=20)break;
      cursor=String(rows[19].sortId);
    }
  }
  assert.ok(pages>5);
  assert.equal(ids.size,db.prepare("SELECT count(*) n FROM place WHERE province='제주' AND district='제주시'").get()!.n);
  db.close();
});

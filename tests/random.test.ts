import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {choose,defaults,matches,categoryQuery,kinds,type Kind,type Options,type Archive,type Candidate} from '../src/random-model.ts';

const pool:Candidate[]=JSON.parse(readFileSync('assets/discovery/regions.json','utf8'));
const fresh:Archive={seen:{},history:[]};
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
  assert.ok(next.reset&&next.entry.id!==state.history[0].id);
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

import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {defaults,pageQuery,themes,sorts,type PlaceCard,type Cursor,type Criteria} from '../src/discovery-query.ts';
import {DiscoveryPages} from '../src/discovery-pages.ts';

const db=new DatabaseSync('assets/discovery/places.db',{readOnly:true});
db.exec('CREATE TEMP TABLE stats(id TEXT PRIMARY KEY,n INTEGER,points INTEGER)');
async function read(q:Criteria,c:Cursor|null){
  const {sql,args}=pageQuery(q,c),rows=db.prepare(sql).all(...args) as unknown as PlaceCard[];
  const items=rows.slice(0,20),last=items.at(-1);
  return {items,next:rows.length>20&&last?{rank:last.rank,id:last.sortId}:null};
}
test('실제 DB 17개 권역과 모든 테마는 20곳을 넘고 첫 페이지에 20곳만 반환',async()=>{
  assert.equal(db.prepare('select count(distinct province) n from place').get()!.n,17);
  for(const theme of themes){const page=await read(defaults(theme),null);assert.equal(page.items.length,20);assert.ok(page.next);}
});
test('조건 교집합과 동점 커서가 4개 정렬에서 중복·누락 없이 소진된다',async()=>{
 const q={...defaults('자연'),extra:'힐링',province:'강원'};
 const total=db.prepare("SELECT count(*) n FROM place p WHERE province=? AND EXISTS(SELECT 1 FROM theme WHERE id=p.id AND tag='자연') AND EXISTS(SELECT 1 FROM theme WHERE id=p.id AND tag='힐링')").get('강원')!.n;
 for(const order of sorts){
  let next:Cursor|null=null;const ids=new Set();
  do{
   const page=await read({...q,order},next);next=page.next;
   for(const row of page.items){assert.equal(row.province,'강원');assert.ok(!ids.has(row.id));ids.add(row.id);}
  }while(next);
  assert.equal(ids.size,total);
 }
 const empty=await read({...q,district:'존재하지 않는 구',search:'%'},null);
 assert.equal(empty.items.length,0);assert.equal(empty.next,null);
});
test('평점·후기수·인기순은 실제 합계로 정렬한다',async()=>{
 const [a,b]=(await read(defaults('캠핑'),null)).items;
 const put=db.prepare('INSERT INTO stats VALUES(?,?,?)');put.run(a.id,1,5);put.run(b.id,4,16);
 try{for(const [order,first] of [['평점순',a.id],['인기순',b.id],['후기 많은 순',b.id]] as const){
  assert.equal((await read({...defaults('캠핑'),order},null)).items[0].id,first);
 }}finally{db.exec('DELETE FROM stats');}
});
test('빠른 스크롤 중 중복 요청 차단, 5개 전 사전 조회, 오류 재시도와 오래된 페이지 복원',async()=>{
 const q=defaults('자연');let attempts=0,fail=false;
 const pages=new DiscoveryPages(q,async(...args)=>{attempts++;if(fail)throw Error();return read(...args);},async()=>{});
 await pages.reset(q);const first=pages.item(0)?.id;
 pages.visible(4,13);assert.equal(attempts,1);
 fail=true;pages.visible(9,14);pages.visible(9,14);await new Promise(r=>setTimeout(r,0));
 assert.equal(attempts,2);assert.equal(pages.error,1);assert.equal(pages.count,20);assert.equal(pages.item(0)?.id,first);
 fail=false;await pages.retry();assert.equal(pages.count,40);
 for(let i=2;i<11;i++)await pages.load(i);
 assert.equal(pages.cachedPages,7);assert.equal(pages.item(0),undefined);
 await pages.load(0);assert.equal(pages.item(0)?.id,first);assert.equal(pages.count,220);
 fail=true;await pages.reset(q,true);assert.equal(pages.count,220);assert.equal(pages.item(0)?.id,first);
});
test('조건 변경 전 요청이 늦게 도착해도 현재 목록을 덮어쓰지 않는다',async()=>{
 let release!:()=>void;
 const pages=new DiscoveryPages(defaults('바다'),async(q,c)=>{
  if(q.theme==='바다')await new Promise<void>(r=>{release=r;});return read(q,c);
 },async()=>{});
 const old=pages.reset(defaults('바다'));await new Promise(r=>setTimeout(r,0));
 await pages.reset(defaults('캠핑'));const first=pages.item(0)?.id;
 release();await old;assert.equal(pages.item(0)?.id,first);assert.ok(pages.item(0)?.themes.includes('캠핑'));
});
test('마지막 페이지와 빈 결과는 스크롤해도 다시 요청하지 않는다',async()=>{
 let calls=0;const q={...defaults('자연'),search:'안목해변'};
 const page=new DiscoveryPages(q,async(...args)=>{calls++;return read(...args);},async()=>{});
 await page.reset(q);assert.ok(page.end);page.visible(0,0);assert.equal(calls,1);
 await page.reset({...q,search:'___일치하지않음___'});assert.equal(page.count,0);assert.ok(page.end);page.visible(0,0);assert.equal(calls,2);
});
test('최초 집계 오류는 재시도 가능하고 실패한 새로고침은 기존 목록과 위치를 유지한다',async()=>{
 let offline=true;
 const q=defaults('바다'),pages=new DiscoveryPages(q,read,async()=>{if(offline)throw Error('offline');});
 await pages.reset(q);assert.equal(pages.error,0);assert.equal(pages.count,0);
 offline=false;await pages.retry();assert.equal(pages.count,20);
 pages.offset=555;const first=pages.item(0)?.id;
 offline=true;await pages.reset(q,true);assert.equal(pages.offset,555);assert.equal(pages.item(0)?.id,first);assert.equal(pages.count,20);
});


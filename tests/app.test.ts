import test from 'node:test';
import assert from 'node:assert/strict';
import { places, regions } from '../src/catalog.ts';
import { candidates, draw, filterKey, mapUrl, relaxation } from '../src/recommend.ts';
import { checkDraft, localReviews } from '../src/review-model.ts';

test('조건 없이 5개 후보에서 정확히 한 곳을 뽑는다', () => {
  const pool = candidates(regions,{moods:[]});
  assert.equal(pool.length,5);
  assert.deepEqual(draw(pool,[],() => 0),{kind:'result',region:pool[0]});
});
test('기간과 이동 방법은 각각 일치하고 분위기는 하나 이상 일치한다', () => {
  const sample = [{...regions[0],transports:['자차'] as const},...regions.slice(1)];
  const filters = {duration:'당일치기',transport:'대중교통',moods:['바다','체험']} as const;
  const pool = candidates(sample,{...filters,moods:[...filters.moods]});
  assert.deepEqual(pool.map(region => region.id),['gangneung','jeonju','gunsan','gyeongju']);
});
test('같은 조건으로 중복 없이 소진되며 초기화하면 다시 뽑힌다', () => {
  const seen: string[] = [];
  for (const region of regions) {
    const result = draw(regions,seen,() => 0);
    assert.deepEqual(result,{kind:'result',region});
    seen.push(region.id);
  }
  assert.equal(new Set(seen).size,regions.length);
  assert.deepEqual(draw(regions,seen),{kind:'exhausted'});
  assert.equal(draw(regions,[],() => 0).kind,'result');
  assert.equal(filterKey({moods:['바다','먹거리']}),filterKey({moods:['먹거리','바다']}));
  assert.notEqual(filterKey({moods:['바다']}),filterKey({moods:['먹거리']}));
});
test('후보 0개 안내와 1개 소진을 계산한다', () => {
  const filters = {duration:'1박 2일',moods:['바다']} as const;
  const empty = {...filters,moods:[...filters.moods]};
  assert.deepEqual(draw(candidates(regions,empty),[]),{kind:'empty'});
  assert.deepEqual(relaxation(regions,empty),['여행 기간','여행 분위기']);
  const one = candidates(regions,{moods:['바다']});
  assert.deepEqual(one.map(region => region.id),['gangneung']);
  assert.deepEqual(draw(one,['gangneung']),{kind:'exhausted'});
});
test('지역별 장소 5곳, 유효한 코스 연결, 주소 유무별 지도 검색', () => {
  assert.equal(new Set(places.map(place => place.id)).size,25);
  for (const region of regions) {
    const local = places.filter(place => place.region === region.id);
    assert.equal(local.length,5);
    assert.equal(new Set(local.map(place => place.category)).size,4);
    assert.ok(region.course.every(id => local.some(place => place.id === id)));
    assert.ok(local.every(place => new URL(place.source).protocol === 'https:'));
  }
  assert.equal(decodeURIComponent(mapUrl('원주','강원감영','원일로 85')), 'https://map.naver.com/p/search/강원감영 원일로 85');
  assert.equal(decodeURIComponent(mapUrl('경주','대릉원')), 'https://map.naver.com/p/search/경주 대릉원');
});
test('작성 전 빈 상태, 저장 후 재생성, 수정·삭제 및 대상 분리', async () => {
  const records = new Map<string,string>();
  const storage = {getItem:async (key:string) => records.get(key) ?? null,setItem:async (key:string,value:string) => { records.set(key,value); }};
  const region = {type:'region',id:'example'} as const;
  const place = {type:'place',id:'example'} as const;
  const first = localReviews(storage);
  assert.deepEqual(await first.list(region),[]);
  await Promise.all([first.save(region,{rating:5,body:' 좋아요 '}),first.save(region,{rating:4,body:'또 갈래요'})]);
  const restarted = localReviews(storage);
  const reviews = await restarted.list(region);
  assert.equal(reviews.length,2);
  assert.equal(reviews[1].body,'좋아요');
  assert.deepEqual(await restarted.list(place),[]);
  const {id,created_at} = reviews[1];
  await restarted.save(region,{rating:3,body:'수정'},id);
  assert.deepEqual((await restarted.list(region))[1],{...reviews[1],created_at,rating:3,body:'수정'});
  await restarted.remove(region,id);
  assert.equal((await restarted.list(region)).length,1);
});
test('별점과 본문 범위를 검증한다', () => {
  for (const rating of [0,6,2.5]) assert.throws(() => checkDraft({rating,body:'후기'}));
  for (const body of ['   ','가'.repeat(1001)]) assert.throws(() => checkDraft({rating:5,body}));
});

test('목록용 샘플 100개는 고유 ID와 유효한 지역·장소 대상을 갖는다', async () => {
  const { sampleReviews, destinations } = await import('../src/feed.ts');
  assert.equal(sampleReviews.length,100);
  assert.equal(new Set(sampleReviews.map(row => row.id)).size,100);
  for (const row of sampleReviews) {
    assert.equal(row.sample,true);
    assert.ok(destinations.some(item => item.target.type === row.target.type && item.target.id === row.target.id));
    checkDraft(row);
  }
});

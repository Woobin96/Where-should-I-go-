import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

function read(name: string) {
  return JSON.parse(readFileSync(new URL('../assets/map/' + name + '.json',import.meta.url),'utf8'));
}
test('전국 지도 구역마다 같은 ID의 근거리 코스가 있고 동명 지역을 구분한다', () => {
  const courses = read('courses');
  const ids = courses.map((course: {id:string}) => course.id);
  const boundaryIds = read('districts').features.map((f: {properties:{id:string}}) => f.properties.id);
  assert.equal(courses.length,228);
  assert.equal(new Set(ids).size,228);
  assert.deepEqual(new Set(ids),new Set(boundaryIds));
  assert.deepEqual(new Set(courses.map((d: {province:string}) => d.province)),
    new Set(read('provinces').features.map((f: {properties:{name:string}}) => f.properties.name)));
  assert.ok(ids.includes('부산-중구') && ids.includes('서울-중구'));
  for (const course of courses) {
    assert.ok(course.stops.length >= 2 && course.stops.length <= 3);
    assert.equal(new Set(course.stops.map((s: {name:string}) => s.name)).size,course.stops.length);
    for (const a of course.stops) {
      assert.ok(a.name && a.address && a.kind);
      for (const b of course.stops)
        assert.ok(Math.hypot((a.lat-b.lat)*111,(a.lng-b.lng)*89) < 3.01,course.id);
    }
  }
});


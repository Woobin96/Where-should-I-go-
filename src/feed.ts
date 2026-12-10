import { places, regions } from './catalog.ts';
import type { Review, Target } from './review-model.ts';

export type FeedReview = Review & {target:Target; sample?:boolean;placeName?:string};
export const destinations = [
  ...regions.map(region => ({target:{type:'region',id:region.id} as Target, name:region.name, area:region.area})),
  ...places.map(place => ({target:{type:'place',id:place.id} as Target, name:place.name, area:regions.find(region => region.id === place.region)!.name})),
];
export function destinationName(target: Target) {
  return destinations.find(item => item.target.type === target.type && item.target.id === target.id)?.name ?? target.id;
}
const notes = [
  '일정의 첫 목적지로 골랐어요. 다음엔 조금 더 여유롭게 둘러보고 싶어요.',
  '여행 노트에 기억하고 싶은 장면을 적어 뒀어요.',
  '친구와 다음에 다시 와 보고 싶은 곳을 하나씩 골라 봤어요.',
  '한 곳에 시간을 넉넉히 잡으니 천천히 구경하기 좋았어요.',
];
export const sampleReviews: FeedReview[] = Array.from({length:100},(_,index) => {
  const {target,name} = destinations[index % destinations.length];
  return {
    id:'sample-' + (index + 1),author_id:'sample',target,sample:true,rating:3 + (index % 3),
    created_at:new Date(Date.UTC(2026,10,30,12) - index * 86400000).toISOString(),
    body:name + ' 여행 메모. ' + notes[Math.floor(index / destinations.length)],
  };
});

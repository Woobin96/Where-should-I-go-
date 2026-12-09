import { places } from './catalog';
import { courses, courseSources, featuredCourse } from './courses';

export const filters = ['전체','관광지','맛집','카페','숙소','체험'] as const;
export type Filter = typeof filters[number];
export type Spot = {
  id:string; name:string; district:string; category:Exclude<Filter,'전체'>;
  lat:number; lng:number; address?:string; intro:string; source:string;
};
export type Bounds = {north:number;south:number;west:number;east:number};
export type Camera = Bounds & {lat:number;lng:number;zoom:number};
export type Focus = {seq:number;kind:'country'|'province'|'district'|'place'|'location';id?:string;lat?:number;lng?:number};
export const districtById = new Map(courses.map(c=>[c.id,c]));
// Keep review IDs stable if a course changes its order.
function stopId(district:string,name:string) {
  let hash=2166136261;
  for (const ch of district+'|'+name) hash=Math.imul(hash^ch.charCodeAt(0),16777619);
  return 'atlas-'+(hash>>>0).toString(36);
}
const coordinates:Record<string,[number,number]>={
  'anmok':[37.7722618,128.9482754], 'coffee-street':[37.7725952,128.9473214],
  'songjeong-walk':[37.7798287,128.9377962], 'gangmun':[37.7948207,128.9191753],
  'gamyeong':[37.3479725,127.9504152], 'wonju-market':[37.3500121,127.9491922],
  'miro-cafe':[37.3500121,127.9491922], 'miro-craft':[37.3500121,127.9491922],
  'cheomseongdae':[35.8347148,129.2190002], 'daereungwon':[35.8381911,129.213334],
  'gyeonggijeon':[35.8153794,127.1497233], 'omokdae':[35.8143819,127.1545834],
  'modern-museum':[35.9908255,126.7120575], 'chowon':[35.9877398,126.7083716], 'jinpo':[35.9897279,126.7166303],
  'binhaewon':[35.988848,126.7139422],
};
const editorial:Spot[] = places.filter(p=>coordinates[p.id]).map(p=>{
  const [lat,lng]=coordinates[p.id];
  const district = courses.find(c=>featuredCourse(c.id)?.id===p.region)!;
  return {...p,district:district.id,lat,lng,category:p.category==='랜드마크'?'관광지':p.category};
});
export const spots:Spot[] = [...editorial,{
  id:'atlas-seamarq',name:'씨마크호텔',district:'강원-강릉시',category:'숙소',lat:37.79719995,lng:128.91507379,
  address:'강원특별자치도 강릉시 해안로406번길 2',intro:'강릉 경포 해안에 자리한 호텔이에요.',
  source:'https://access.visitkorea.or.kr/acm/detail.do?cotId=9731148d-0b30-49c2-b840-e8c09803c446',
},{
  id:'atlas-wolji',name:'동궁과 월지',district:'경북-경주시',category:'관광지',lat:35.8347763,lng:129.2269755,
  address:'경상북도 경주시 원화로 102',intro:'연못을 따라 신라 궁궐 터를 둘러보는 경주 코스예요.',
  source:'https://www.gyeongju.go.kr/tour/',
}];
for(const c of courses) for(const p of c.stops) {
  if(spots.some(s=>s.district===c.id && s.name===p.name)) continue;
  spots.push({...p,id:stopId(c.id,p.name),district:c.id,category:p.kind==='산책로'?'체험':'관광지',
    intro:c.name+' 동네 코스에 포함된 '+p.kind+'입니다.',source:courseSources[p.kind]});
}
export const spotById = new Map(spots.map(p=>[p.id,p]));
export function inBounds(p:Spot,b:Bounds) {
  return p.lat>=b.south && p.lat<=b.north && p.lng>=b.west && p.lng<=b.east;
}
export const provinceLabels:Record<string,string>={서울:'서울특별시',부산:'부산광역시',대구:'대구광역시',인천:'인천광역시',광주:'광주광역시',대전:'대전광역시',울산:'울산광역시',세종:'세종특별자치시',경기:'경기도',강원:'강원특별자치도',충북:'충청북도',충남:'충청남도',전북:'전북특별자치도',전남:'전라남도',경북:'경상북도',경남:'경상남도',제주:'제주특별자치도'};


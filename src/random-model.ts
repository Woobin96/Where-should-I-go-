import type {Theme} from './discovery-query.ts';

export const areas = {
  전국:[], 수도권:['서울','경기','인천'], 강원권:['강원'], 충청권:['대전','세종','충북','충남'],
  경상권:['부산','울산','대구','경북','경남'], 전라권:['광주','전남','전북'], 제주:['제주'],
} satisfies Record<string,string[]>;
export const durations=['상관없음','당일치기','1박 2일','2박 3일','3박 이상'] as const;
export type Options={area:keyof typeof areas;duration:typeof durations[number];styles:Theme[]};
export const defaults:Options={area:'전국',duration:'상관없음',styles:[]};
export type Candidate={id:string;tags:string[];count:number;photo:string|null;examples:Record<string,string>};
export type Entry={id:string;at:number;options:Options;photo:string|null};
export type Archive={seen:Record<string,string[]>;history:Entry[]};
export function matches(item:Candidate,q:Options){
  const provinces:readonly string[]=areas[q.area];
  const days=durations.indexOf(q.duration);
  return (!provinces.length || provinces.includes(item.id.split('-')[0])) &&
    (days!==1 || item.tags.includes('당일치기')) && item.count>=days*3 &&
    (!q.styles.length || q.styles.some(t=>item.tags.includes(t)));
}
export function choose(pool:Candidate[],options:Options,archive:Archive,random=Math.random){
  const candidates=pool.filter(item=>matches(item,options));
  if(!candidates.length)return null;
  const key=JSON.stringify([options.area,options.duration,[...options.styles].sort()]);
  let seen=archive.seen[key]??[];
  let remaining=candidates.filter(c=>!seen.includes(c.id));
  const reset=!remaining.length;
  if(reset){
    remaining=candidates.length>1?candidates.filter(c=>c.id!==seen.at(-1)):candidates;
    seen=[];
  }
  const weights=remaining.map(item=>1+options.styles.filter(t=>item.tags.includes(t)).length);
  let n=random()*weights.reduce((sum,w)=>sum+w,0);
  const item=remaining.find((_,i)=>(n-=weights[i])<0)??remaining[0];
  const entry={id:item.id,photo:item.photo,at:Date.now(),options};
  return {entry,reset,total:candidates.length,archive:{
    seen:{...archive.seen,[key]:[...seen,item.id]},history:[entry,...archive.history],
  }};
}

export const kinds={
  랜드마크:['관광지','전통시장','공원'], 맛집:['맛집','음식점'], 카페:['카페'],
  체험:['체험','박물관·미술관'], 숙소:['숙소'],
};
export type Kind=keyof typeof kinds;
export function categoryQuery(id:string,kind:Kind,after:string){
  const [province,district]=id.split('-');
  const list=kinds[kind];
  return {sql:`SELECT p.*, coalesce(s.n,0) n, coalesce(s.points,0) points,
    (CASE WHEN p.photo IS NULL THEN '1' ELSE '0' END || p.id) sortId
    FROM place p LEFT JOIN stats s ON p.id=s.id
    WHERE province=? AND district=? AND kind IN (${list.map(()=>'?').join(',')})
    AND sortId>? ORDER BY sortId LIMIT 21`,args:[province,district,...list,after]};
}

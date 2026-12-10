export const themes=['바다','자연','맛집','캠핑','데이트','액티비티','힐링','당일치기'] as const;
export type Theme=typeof themes[number];
export const sorts=['인기순','평점순','후기 많은 순','최신 등록순'] as const;
export type Order=typeof sorts[number];
export type Criteria={theme:Theme;province:string;district:string;extra:string;search:string;order:Order};
export type PlaceCard={id:string;name:string;province:string;district:string;address:string;kind:string;themes:string;intro:string;source:string;photo:string|null;registered:number;n:number;points:number;rank:number;sortId:string};
export type Cursor={id:string;rank:number};
export const pageSize=20;
export const defaults=(theme:Theme):Criteria=>({theme,province:'',district:'',extra:'',search:'',order:'인기순'});
export function pageQuery(q:Criteria,after:Cursor|null){
  const score={'인기순':'COALESCE(s.points,0)','평점순':'COALESCE(1.0*s.points/s.n,0)','후기 많은 순':'COALESCE(s.n,0)','최신 등록순':'p.registered'}[q.order];
  const args:(number|string)[]=[q.theme];
  const filters=['t.tag=?'];
  if(q.province){filters.push('p.province=?');args.push(q.province);}
  if(q.district){filters.push('p.district=?');args.push(q.district);}
  if(q.extra){filters.push('EXISTS(SELECT 1 FROM theme x WHERE x.id=p.id AND x.tag=?)');args.push(q.extra);}
  if(q.search.trim()){filters.push("instr(lower(replace(p.name,' ','')),lower(?))>0");args.push(q.search.trim().replace(/\s+/g,''));}
  const tie="(CASE WHEN p.photo IS NULL THEN '1' ELSE '0' END || p.id)";
  if(after){filters.push('('+score+' < ? OR ('+score+' = ? AND '+tie+' > ?))');args.push(after.rank,after.rank,after.id);}
  const sql='SELECT p.*, COALESCE(s.n,0) n, COALESCE(s.points,0) points,'+score+' rank,'+tie+' sortId FROM theme t JOIN place p ON p.id=t.id LEFT JOIN stats s ON s.id=p.id WHERE '+filters.join(' AND ')+' ORDER BY rank DESC,sortId ASC LIMIT 21';
  return {sql,args};
}


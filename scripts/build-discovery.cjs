/* Run with Node 24+ and the source snapshots listed in assets/discovery/README.md. */
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const {DatabaseSync}=require('node:sqlite'),ts=require('typescript');
const dir=process.argv[2];
if(!dir)throw Error('Pass the directory containing the source snapshots');
require.extensions['.ts']=(mod,file)=>mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,file);
const {spots,provinceLabels}=require('../src/atlas-data.ts');
const {places,regions}=require('../src/catalog.ts');
const {courseSources,courses}=require('../src/courses.ts');
const names=['바다','자연','맛집','캠핑','데이트','액티비티','힐링','당일치기'];
const compact=s=>s.normalize('NFKC').toLowerCase().replace(/[\s()·\[\]-]/g,'');
const foodSource='https://github.com/fud21/visitkorea/tree/main/data/processed/restaurant';
const groups=new Map(),byId=new Map();
const short={충청남도:'충남',충청북도:'충북',전라남도:'전남',전라북도:'전북',경상남도:'경남',경상북도:'경북'};
function region(address){
  const [a,b]=address.trim().split(/\s+/);
  const province=a==='전남광주통합특별시'&&['광산구','동구','서구','남구','북구'].includes(b)?'광주':short[a]??Object.keys(provinceLabels).find(k=>a.startsWith(k));
  const district=province==='세종'?'세종시':b;
  return province&&district&&/[시군구]$/.test(district)?[province,district]:null;
}
function add(row){
  let {name,address,kind,intro='',evidence='',source,id,lat,lng}=row;
  if(!name||!address||/폐장|폐관|미조성|조성예정/.test(name))return;
  const area=row.area??region(address);if(!area)return;
  const [province,district]=area;
  const key=province+'|'+district+'|'+compact(name);
  const group=groups.get(key)??[];
  const found=group.find(p=>compact(p.address)===compact(address)||(Math.abs(p.lat-lat)<0.0014&&Math.abs(p.lng-lng)<0.0016));
  const words=[name,evidence,intro].join(' ');
  const themes=new Set();
  if(kind!=='숙소'&&!/캠핑장|야영장|글램핑장/.test(name))themes.add('당일치기');
  if(/해변|해수욕장|해안|바닷가|바다전망|백사장|갯벌/.test(words))themes.add('바다');
  if(/공원|수목원|휴양림|해변|해수욕장|계곡|폭포|생태|숲길|식물원/.test(words+' '+kind))themes.add('자연');
  if(['맛집','음식점','카페'].includes(kind)||/음식점업|먹거리장터/.test(evidence))themes.add('맛집');
  if(/캠핑|야영장|글램핑|카라반|캐러밴/.test(words))themes.add('캠핑');
  if(/미술관|박물관|전시관|전망대|정원|카페|수목원/.test(words+' '+kind))themes.add('데이트');
  if(/체험|레포츠|자전거|짚라인|수상레저|등산|서핑|카약|트레킹|암벽|승마/.test(words+' '+kind))themes.add('액티비티');
  if(/휴양림|수목원|산책|온천|치유|숲길|수변공원|정원/.test(words))themes.add('힐링');
  if(!themes.size)return;
  if(found){for(const t of themes)found.themes.add(t);if(intro&&/동네 코스에 포함된/.test(found.intro))found.intro=intro;return;}
  id??='exp-'+createHash('sha256').update(key+'|'+compact(address)).digest('hex').slice(0,20);
  if(byId.has(id))return;
  const place={id,name,province,district,address,kind,intro:intro||district+'에 있는 '+kind+'입니다.',source,lat,lng,themes,photo:id==='anmok'?'anmok':null};
  group.push(place);groups.set(key,group);byId.set(id,place);
}
for(const s of spots){const area=s.district.split('-');add({...s,kind:s.category,area,address:s.address??''});}
for(const p of places){const r=regions.find(r=>r.id===p.region);if(r)add({...p,kind:p.category,area:courses.find(c=>c.name===r.name+'시')?.id.split('-')});}
const sources=[['attractions1','TRRSRT_NM','관광지'],['museums1','FCLTY_NM','박물관·미술관'],['markets1','MRKT_NM','전통시장'],['parks1','PARK_NM','공원'],['parks2','PARK_NM','공원']];
for(const [file,field,kind] of sources){
  for(const r of JSON.parse(fs.readFileSync(path.join(dir,file+'.json'),'utf8'))){
    if(kind==='공원'&&!/근린|문화|수변|역사|체육|생태/.test(r.PARK_SE))continue;
    const address=(r.RDNMADR||r.LNMADR||'').trim();
    add({name:r[field]?.trim(),address,kind,source:courseSources[kind],intro:r.TRRSRT_INTRCN||r.FCLTY_INTRCN||'',lat:+r.LATITUDE,lng:+r.LONGITUDE,
      evidence:[r.STAYNG_INFO,r.SPORT_FCLTY,r.CNVNNC_FCLTY,r.TRTMNT_PRDLST,r.PARK_SE].filter(Boolean).join(' ')});
  }
}
// Source CSV quotes addresses containing commas.
for(const line of fs.readFileSync(path.join(dir,'atlas-food.csv'),'utf8').split(/\r?\n/).slice(1)){
  if(!line)continue;
  const fields=Array.from((line+',').matchAll(/(?:"((?:""|[^"])*)"|([^,]*)),/g),m=>(m[1]??m[2]).replace(/""/g,'"'));
  const [raw,,name,lat,lng,road,land]=fields;
  if(!/^[0-9a-f]{32}$/.test(raw))continue;
  const cuisine=name.match(/\[(한식|중식|일식|양식|분식)\]$/);
  add({name:cuisine?name.slice(0,-cuisine[0].length):name,address:road||land,kind:'음식점',intro:cuisine?cuisine[1]+' 음식점으로 등록된 곳이에요.':'',source:foodSource,id:'exp-'+raw,lat:+lat,lng:+lng});
}
const dest='assets/discovery';fs.mkdirSync(dest,{recursive:true});
if(process.env.DISCOVERY_PHOTO_CANDIDATES)fs.writeFileSync(process.env.DISCOVERY_PHOTO_CANDIDATES,JSON.stringify([...byId.values()].filter(p=>['박물관·미술관','관광지'].includes(p.kind)&&p.lat&&p.lng).map(({id,name,lat,lng})=>({id,name,lat,lng}))));
const credits=JSON.parse(fs.existsSync(path.join(dest,'photos.json'))?fs.readFileSync(path.join(dest,'photos.json'),'utf8'):'{}');
const db=new DatabaseSync(':memory:');
db.exec("CREATE TABLE place(id TEXT PRIMARY KEY,name TEXT,province TEXT,district TEXT,address TEXT,kind TEXT,intro TEXT,source TEXT,themes TEXT,registered INTEGER,photo TEXT); CREATE TABLE theme(tag TEXT,id TEXT,PRIMARY KEY(tag,id)) WITHOUT ROWID; CREATE INDEX area ON place(province,district,id);");
const ins=db.prepare('INSERT INTO place VALUES(?,?,?,?,?,?,?,?,?,?,?)'),tag=db.prepare('INSERT INTO theme VALUES(?,?)');
for(const p of byId.values()){
  const themes=names.filter(n=>p.themes.has(n));
  ins.run(p.id,p.name,p.province,p.district,p.address,p.kind,p.intro,p.source,themes.join(' · '),p.id.startsWith('exp-')?20261210:20261209,credits[p.id]?.image??p.photo);
  for(const t of themes)tag.run(t,p.id);
}
const out=path.join(dest,'places.db');
if(fs.existsSync(out))fs.unlinkSync(out);
db.prepare('VACUUM INTO ?').run(out);
const ids=[...byId.keys()].filter(id=>id.startsWith('exp-')).sort();
fs.writeFileSync('supabase/migrations/202612100001_discovery_targets.sql',"-- Catalogue snapshot: allow reviews only for registered destinations.\nINSERT INTO public.review_targets(type,id) SELECT 'place',unnest(ARRAY[\n"+ids.map(i=>"'"+i+"'").join(',\n')+"\n]) ON CONFLICT DO NOTHING;\nCREATE VIEW public.discovery_review_stats WITH (security_invoker=true) AS SELECT target_id AS id, count(*)::integer AS n, sum(rating)::integer AS points FROM public.reviews WHERE target_type='place' GROUP BY target_id;\nGRANT SELECT ON public.discovery_review_stats TO anon, authenticated;\n");
console.log(byId.size, db.prepare('SELECT tag,count(*) n FROM theme GROUP BY tag').all());


const {DatabaseSync}=require('node:sqlite');
const {writeFileSync}=require('node:fs');
const db=new DatabaseSync('assets/discovery/places.db',{readOnly:true});
const districts=require('../assets/map/courses.json');
const query=db.prepare(`SELECT p.name,p.id,p.kind,p.photo,t.tag FROM place p
  JOIN theme t ON p.id=t.id WHERE p.province=? AND p.district=?
  ORDER BY p.photo IS NULL,p.kind='음식점',length(p.name),p.id`);
const index=districts.map(({province,name,id})=>{
  const rows=query.all(province,name);
  if(!rows.length) throw Error(id);
  const examples={};
  for(const row of rows) examples[row.tag]??=row.name;
  return {id,tags:Object.keys(examples),count:new Set(rows.map(r=>r.id)).size,
    photo:rows.find(r=>r.photo)?.id??null,examples};
});
writeFileSync('assets/discovery/regions.json',JSON.stringify(index,null,2)+'\n');
db.close();

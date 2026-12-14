import {categoryQuery,type Kind} from './random-model';
import type {SQLiteDatabase} from 'expo-sqlite';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {pageQuery,pageSize,type Criteria,type Cursor,type PlaceCard} from './discovery-query';
import {localReviews} from './review-model';
import {supabase,watchPlaceReviews} from './review-store';

let opening:Promise<SQLiteDatabase>|undefined;
async function open(){
  const sql=await import('expo-sqlite');
  const file='explore-20261210-v1.db';
  await sql.importDatabaseFromAssetAsync(file,{assetId:require('../assets/discovery/places.db')});
  const db=await sql.openDatabaseAsync(file);
  await db.execAsync('CREATE TEMP TABLE IF NOT EXISTS stats(id TEXT PRIMARY KEY,n INTEGER,points INTEGER)');
  return db;
}
function database(){return opening??=open().catch(e=>{opening=undefined;throw e;});}
export async function findDiscoveryPlace(id:string){
  return (await database()).getFirstAsync<PlaceCard>('SELECT * FROM place WHERE id=?',id);
}
export async function discoveryNames(ids:string[]){
  const names=new Map<string,string>(),db=await database();
  for(let i=0;i<ids.length;i+=100){
    const batch=ids.slice(i,i+100);
    const rows=await db.getAllAsync<{id:string;name:string}>('SELECT id,name FROM place WHERE id IN ('+batch.map(()=>'?').join(',')+')',batch);
    for(const row of rows)names.set(row.id,row.name);
  }
  return names;
}
export async function discoveryDistricts(province:string){
  return (await database()).getAllAsync<{district:string}>('SELECT DISTINCT district FROM place WHERE province=? ORDER BY district',province);
}
// Only aggregate reviewed IDs. Place rows stay in SQLite. Swap stats atomically on success.
let syncing:Promise<void>|undefined,statsReady=false;
watchPlaceReviews(()=>{statsReady=false;});
async function syncStats(){
  const db=await database();
  await db.execAsync('DROP TABLE IF EXISTS temp.next_stats;CREATE TEMP TABLE next_stats(id TEXT PRIMARY KEY,n INTEGER,points INTEGER)');
  const put=await db.prepareAsync('INSERT OR REPLACE INTO next_stats VALUES(?,?,?)');
  try{
    if(supabase){
      let cursor='';
      for(;;){
        const {data,error}=await supabase.from('discovery_review_stats').select('id,n,points').gt('id',cursor).order('id').limit(200);
        if(error)throw error;
        for(const r of data)await put.executeAsync(r.id,r.n,r.points);
        if(data.length<200)break;
        cursor=data[data.length-1].id;
      }
    }else{
      const prefix='eodigaji:reviews:v1:place:',local=localReviews(AsyncStorage);
      for(const key of await AsyncStorage.getAllKeys()){
        if(!key.startsWith(prefix))continue;
        const id=key.slice(prefix.length),rows=await local.list({type:'place',id});
        if(rows.length)await put.executeAsync(id,rows.length,rows.reduce((sum,r)=>sum+r.rating,0));
      }
    }
  }finally{await put.finalizeAsync();}
  await db.execAsync('BEGIN;DELETE FROM stats;INSERT INTO stats SELECT * FROM next_stats;COMMIT;');
  statsReady=true;
}
export function prepareStats(refresh=false){
  if(syncing)return syncing;
  if(statsReady&&!refresh)return Promise.resolve();
  return syncing=syncStats().finally(()=>{syncing=undefined;});
}
export async function readDiscoveryPage(query:Criteria,after:Cursor|null){
  const {sql,args}=pageQuery(query,after);
  const rows=await (await database()).getAllAsync<PlaceCard>(sql,args);
  const items=rows.slice(0,pageSize),last=items.at(-1);
  return {items,next:rows.length>pageSize&&last?{id:last.sortId,rank:last.rank}:null};
}
export async function districtPage(id:string,kind:Kind,cursor:Cursor|null){
  const {sql,args}=categoryQuery(id,kind,cursor?.id??'');
  const rows=await (await database()).getAllAsync<PlaceCard>(sql,args);
  const items=rows.slice(0,pageSize);
  return {items,next:rows.length>pageSize?{id:items[pageSize-1].sortId,rank:0}:null};
}


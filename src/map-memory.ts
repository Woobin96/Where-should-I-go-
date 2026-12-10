import AsyncStorage from '@react-native-async-storage/async-storage';
import {useEffect,useRef,useState} from 'react';

type Journal = {saved:string[];visited:string[]};
const empty:Journal={saved:[],visited:[]};
let writes=Promise.resolve();
const listeners=new Set<(key:string,journal:Journal)=>void>();
export function useMapJournal(owner:string){
  const key='eodigaji:atlas:v1:'+owner;
  const [loaded,setLoaded]=useState('');
  const [state,setState]=useState<Journal>(empty);
  const current=useRef(empty);
  const activeKey=useRef(key);
  activeKey.current=key;
  useEffect(()=>{
    let active=true;
    const changed=(changedKey:string,value:Journal)=>{if(active&&changedKey===key){current.current=value;setState(value);setLoaded(key);}};
    listeners.add(changed);
    writes.then(()=>AsyncStorage.getItem(key)).then(raw=>{
      if(!active)return;
      const value=raw?JSON.parse(raw):empty;
      const clean={saved:Array.isArray(value.saved)?value.saved.filter((v:unknown)=>typeof v==='string'):[],
        visited:Array.isArray(value.visited)?value.visited.filter((v:unknown)=>typeof v==='string'):[]};
      current.current=clean;setState(clean);setLoaded(key);
    }).catch(()=>{if(active){current.current=empty;setState(empty);setLoaded('');}});
    return ()=>{active=false;listeners.delete(changed);};
  },[key]);
  async function toggle(field:keyof Journal,id:string){
    if(loaded!==key)throw new Error('기록을 불러오지 못했어요.');
    const job=writes.then(async()=>{
      if(activeKey.current!==key)return;
      const old=current.current,items=old[field];
      const next={...old,[field]:items.includes(id)?items.filter(x=>x!==id):[...items,id]};
      await AsyncStorage.setItem(key,JSON.stringify(next));
      for(const changed of listeners)changed(key,next);
    });
    writes=job.catch(()=>{});
    return job;
  }
  return {journal:loaded===key?state:empty,toggle};
}


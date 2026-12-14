import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useAccount} from './account';
import {defaults,type Archive,type Entry} from './random-model';

function useStateForOwner(owner:string){
  const key='eodigaji:random:v2:'+owner;
  const [attempt,retry]=useState(0);
  const [loaded,setLoaded]=useState<{key:string;archive:Archive|null}>();
  const [current,setCurrent]=useState<{key:string;result:Entry|null;options:typeof defaults}>();
  const writing=useRef(false);
  const [saving,setSaving]=useState(false);
  useEffect(()=>{
    let active=true;
    setCurrent(undefined);
    setLoaded(undefined);
    AsyncStorage.getItem(key).then(raw=>{
      const archive:Archive=raw?JSON.parse(raw):{seen:{},history:[]};
      if(!archive.seen||!Array.isArray(archive.history))throw Error();
      if(active)setLoaded({key,archive});
    }).catch(()=>{if(active)setLoaded({key,archive:null});});
    return ()=>{active=false;};
  },[key,attempt]);
  const state=current?.key===key?current:{options:defaults,result:null};
  function select(result:Entry|null,options=result?.options??state.options){
    setCurrent({key,result,options});
  }
  async function commit(archive:Archive,result?:Entry){
    if(writing.current)return;
    writing.current=true;setSaving(true);
    try{
      await AsyncStorage.setItem(key,JSON.stringify(archive));
      setLoaded(old=>old?.key===key?{key,archive}:old);
      if(result)select(result);
    }finally{writing.current=false;setSaving(false);}
  }
  return {...state,owner,archive:loaded?.key===key?loaded.archive:undefined,reload:()=>retry(v=>v+1),saving,select,commit};
}
const Context=createContext<ReturnType<typeof useStateForOwner>|null>(null);
export function TripProvider({children}:{children:ReactNode}){
  const {user,entry}=useAccount();
  const state=useStateForOwner(user?.id??(entry==='demo'?'demo':'guest'));
  return <Context.Provider value={state}>{children}</Context.Provider>;
}
export function useTrip(){return useContext(Context)!;}

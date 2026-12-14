import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useAccount} from './account';
import {advance,deal,reveal,type Hand,type Action,type Candidate,defaults,type Archive,type Entry} from './random-model';

function useStateForOwner(owner:string){
  const key='eodigaji:random:v2:'+owner;
  const [attempt,retry]=useState(0);
  const [loaded,setLoaded]=useState<{key:string;archive:Archive|null}>();
  const [current,setCurrent]=useState<{key:string;result:Entry|null;options:typeof defaults}>();
  const sequence=useRef(0);
  const active=useRef<Hand|null>(null);
  const [round,renderRound]=useState<{key:string;hand:Hand|null}>();
  function replace(hand:Hand|null){
    active.current=hand;
    renderRound({key,hand});
  }
  const hand=round?.key===key?round.hand:null;
  const writing=useRef(false);
  const [saving,setSaving]=useState(false);
  useEffect(()=>{
    let active=true;
    replace(null);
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
    replace(null);
    setCurrent({key,result,options});
  }
  function start(pool:Candidate[]){
    if(!loaded?.archive||loaded.key!==key||writing.current||active.current)return;
    const next=deal(pool,state.options,loaded.archive,++sequence.current);
    select(null);
    replace(next);
    return next;
  }
  function send(expected:Hand,action:Action,cardId?:string){
    if(active.current!==expected||writing.current)return false;
    const next=advance(expected,expected.sessionId,action,cardId);
    if(next===expected)return false;
    replace(next);
    return true;
  }
  async function finish(expected:Hand){
    if(active.current!==expected||writing.current||!loaded?.archive)return;
    try{
      const {archive,entry}=reveal(expected,loaded.archive);
      await commit(archive);
      if(active.current===expected)select(entry);
    }catch{send(expected,'fail');}
  }
  async function commit(archive:Archive){
    if(writing.current)throw Error('이미 저장 중입니다.');
    writing.current=true;setSaving(true);
    try{
      await AsyncStorage.setItem(key,JSON.stringify(archive));
      setLoaded(old=>old?.key===key?{key,archive}:old);
    }finally{writing.current=false;setSaving(false);}
  }
  return {...state,owner,hand,start,send,finish,archive:loaded?.key===key?loaded.archive:undefined,reload:()=>retry(v=>v+1),saving,select,commit};
}
const Context=createContext<ReturnType<typeof useStateForOwner>|null>(null);
export function TripProvider({children}:{children:ReactNode}){
  const {user,entry}=useAccount();
  const state=useStateForOwner(user?.id??(entry==='demo'?'demo':'guest'));
  return <Context.Provider value={state}>{children}</Context.Provider>;
}
export function useTrip(){return useContext(Context)!;}

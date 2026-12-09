import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { isDemo, supabase } from './review-store';

type Entry = 'guest' | 'demo';
const entryKey = 'eodigaji:entry:v1';
type Account = {
  ready:boolean; user:User|null; entry:Entry|null;
  enter:(mode:Entry)=>Promise<void>; leave:()=>Promise<void>;
};
const Context = createContext<Account|null>(null);

export function AccountProvider({children}:{children:ReactNode}) {
  const [entry,setEntry] = useState<Entry|null>(null);
  const [user,setUser] = useState<User|null>(null);
  const [stored,setStored] = useState(false);
  const [sessionReady,setSessionReady] = useState(isDemo);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(entryKey).then(value => {
      if (active && (value === 'guest' || (value === 'demo' && isDemo))) setEntry(value);
    }).catch(() => {}).finally(() => {if (active) setStored(true);});
    const sub = supabase?.auth.onAuthStateChange((event,session) => {
      setUser(session?.user ?? null);
      setSessionReady(true);
      if (session || event === 'SIGNED_OUT') {
        setEntry(null);
        void AsyncStorage.removeItem(entryKey).catch(() => {});
      }
    });
    return () => {active=false; sub?.data.subscription.unsubscribe();};
  },[]);
  async function enter(mode:Entry) {
    await AsyncStorage.setItem(entryKey,mode);
    setEntry(mode);
  }
  async function leave() {
    await AsyncStorage.removeItem(entryKey);
    if (supabase && user) {
      const {error} = await supabase.auth.signOut({scope:'local'});
      if (error) throw error;
    }
    setEntry(null);
  }
  return <Context.Provider value={{ready:stored && sessionReady,user,entry,enter,leave}}>{children}</Context.Provider>;
}
export function useAccount() {
  const account = useContext(Context);
  if (!account) throw new Error('AccountProvider is required');
  return account;
}


import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, processLock } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import { checkDraft, localReviews, type Draft, type Review, type Target } from './review-model';

import { destinationName as catalogName, type FeedReview } from './feed';
import { districtById,spotById } from './atlas-data';

export function destinationName(target:Target) {
  if(target.type==='region'&&districtById.has(target.id))return target.id.replace('-',' ');
  return (target.type==='place' && spotById.get(target.id)?.name) || catalogName(target);
}

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
export const supabase = url && key ? createClient(url,key,{
  auth:{storage:AsyncStorage,autoRefreshToken:true,persistSession:true,detectSessionInUrl:false,lock:processLock},
}) : null;
export const isDemo = !supabase;
const local = localReviews(AsyncStorage);


if (supabase && Platform.OS !== 'web') {
  const client = supabase;
  if (AppState.currentState === 'active') void client.auth.startAutoRefresh();
  else void client.auth.stopAutoRefresh();
  AppState.addEventListener('change', state => {
    if (state === 'active') void client.auth.startAutoRefresh();
    else void client.auth.stopAutoRefresh();
  });
}

async function publicReviews(target?: Target, limit = Infinity): Promise<FeedReview[]> {
  if (!supabase) throw new Error('공유 후기 연결이 필요합니다.');
  const reviews: FeedReview[] = [];
  const pageSize = 100;
  for (let offset = 0; ; offset += pageSize) {
    let query = supabase.from('reviews').select('id,author_id,rating,body,created_at,target_type,target_id');
    if (target) query = query.eq('target_type',target.type).eq('target_id',target.id);
    const {data,error} = await query.order('created_at',{ascending:false}).order('id',{ascending:false})
      .range(offset,Math.min(offset + pageSize,limit) - 1);
    if (error) throw error;
    for (const {target_type,target_id,...review} of data) {
      reviews.push({...review,target:{type:target_type,id:target_id}});
    }
    if (data.length < pageSize || reviews.length >= limit) return reviews;
  }
}

export async function listReviews(target: Target): Promise<Review[]> {
  return supabase ? publicReviews(target) : local.list(target);
}

async function readAllReviews(limit?: number): Promise<FeedReview[]> {
  if (supabase) return publicReviews(undefined,limit);
  const prefix='eodigaji:reviews:v1:';
  const keys=(await AsyncStorage.getAllKeys()).filter(k=>k.startsWith(prefix));
  const groups = await Promise.all(keys.map(async key=>{
    const [type,...parts]=key.slice(prefix.length).split(':');
    if(type!=='region'&&type!=='place')return [];
    const target:Target={type,id:parts.join(':')};
    return (await local.list(target)).map(review=>({...review,target}));
  }));
  return groups.flat().sort((a,b) => b.created_at.localeCompare(a.created_at)).slice(0,limit);
}
export async function listAllReviews(limit?:number){
  const rows=await readAllReviews(limit);
  const ids=[...new Set(rows.map(r=>r.target.id).filter(id=>id.startsWith('exp-')))];
  if(!ids.length)return rows;
  const {discoveryNames}=await import('./discovery-db');
  const names=await discoveryNames(ids);
  return rows.map(r=>({...r,placeName:names.get(r.target.id)}));
}
const changed=new Set<(id:string)=>void>();
export function watchPlaceReviews(fn:(id:string)=>void){changed.add(fn);return ()=>{changed.delete(fn);};}
function notifyReview(target:Target){if(target.type==='place')for(const fn of changed)fn(target.id);}
export async function saveReview(target: Target, author: string, draft: Draft, id?: string) {
  if (!supabase) {await local.save(target,draft,id);notifyReview(target);return;}
  const clean = checkDraft(draft);
  const {error} = id
    ? await supabase.from('reviews').update(clean).eq('id',id)
      .eq('target_type',target.type).eq('target_id',target.id).select('id').single()
    : await supabase.from('reviews').insert({...clean,target_type:target.type,target_id:target.id,author_id:author});
  if (error) throw error;
  notifyReview(target);
}

export async function removeReview(target: Target, id: string) {
  if (!supabase) {await local.remove(target,id);notifyReview(target);return;}
  const {error} = await supabase.from('reviews').delete().eq('id',id)
    .eq('target_type',target.type).eq('target_id',target.id).select('id').single();
  if (error) throw error;
  notifyReview(target);
}

export async function reportReview(id: string, author: string) {
  if (!supabase) return;
  const {error} = await supabase.from('review_reports').insert({review_id:id,reporter_id:author});
  if (error && error.code !== '23505') throw error;
}


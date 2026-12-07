import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, processLock } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import { checkDraft, localReviews, type Draft, type Review, type Target } from './review-model';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
export const supabase = url && key ? createClient(url,key,{
  auth:{storage:AsyncStorage,autoRefreshToken:true,persistSession:true,detectSessionInUrl:false,lock:processLock},
}) : null;
export const isDemo = !supabase;
const local = localReviews(AsyncStorage);
const columns = 'id,author_id,rating,body,created_at';

if (supabase && Platform.OS !== 'web') {
  const client = supabase;
  if (AppState.currentState === 'active') void client.auth.startAutoRefresh();
  else void client.auth.stopAutoRefresh();
  AppState.addEventListener('change', state => {
    if (state === 'active') void client.auth.startAutoRefresh();
    else void client.auth.stopAutoRefresh();
  });
}

export async function listReviews(target: Target): Promise<Review[]> {
  if (!supabase) return local.list(target);
  const reviews: Review[] = [];
  const pageSize = 100;
  for (let offset = 0; ; offset += pageSize) {
    const {data,error} = await supabase.from('reviews').select(columns)
      .eq('target_type',target.type).eq('target_id',target.id)
      .order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset + pageSize - 1);
    if (error) throw error;
    reviews.push(...data);
    if (data.length < pageSize) return reviews;
  }
}

export async function saveReview(target: Target, author: string, draft: Draft, id?: string) {
  if (!supabase) return local.save(target,draft,id);
  const clean = checkDraft(draft);
  const {error} = id
    ? await supabase.from('reviews').update(clean).eq('id',id)
      .eq('target_type',target.type).eq('target_id',target.id).select('id').single()
    : await supabase.from('reviews').insert({...clean,target_type:target.type,target_id:target.id,author_id:author});
  if (error) throw error;
}

export async function removeReview(target: Target, id: string) {
  if (!supabase) return local.remove(target,id);
  const {error} = await supabase.from('reviews').delete().eq('id',id)
    .eq('target_type',target.type).eq('target_id',target.id).select('id').single();
  if (error) throw error;
}

export async function reportReview(id: string, author: string) {
  if (!supabase) return;
  const {error} = await supabase.from('review_reports').insert({review_id:id,reporter_id:author});
  if (error && error.code !== '23505') throw error;
}

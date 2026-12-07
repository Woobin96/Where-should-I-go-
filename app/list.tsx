import { useCallback, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { destinationName, sampleReviews, type FeedReview } from '../src/feed';
import { isDemo, listAllReviews } from '../src/review-store';
import { Button, colors, Copy, s } from '../src/ui';

export default function Feed() {
  const router = useRouter();
  const [rows,setRows] = useState<FeedReview[]>([]);
  const [status,setStatus] = useState<'loading'|'ready'|'error'>('loading');
  const [attempt,setAttempt] = useState(0);
  useFocusEffect(useCallback(() => {
    let current = true;
    setStatus('loading');
    listAllReviews().then(items => {
      if (!current) return;
      setRows(isDemo ? [...items,...sampleReviews] : items);
      setStatus('ready');
    }).catch(() => {if (current) setStatus('error');});
    return () => {current = false;};
  },[attempt]));

  return <View style={styles.page}><View style={styles.column}>
    <FlashList data={rows} keyExtractor={item => item.id}
      ListHeaderComponent={<View style={styles.header}>
        <Text style={s.eyebrow}>{isDemo ? '데모 모드 · 샘플 후기 100개 포함' : '공개 방문 후기'}</Text>
        {status === 'ready' && <Text style={s.label}>후기 {rows.length}개</Text>}
        {status === 'loading' && <Copy>후기를 불러오는 중이에요.</Copy>}
        {status === 'error' && <Button quiet label="후기 다시 불러오기" onPress={() => setAttempt(value => value + 1)}/>}
      </View>}
      ListEmptyComponent={status === 'ready' ? <Copy>아직 방문 후기가 없어요</Copy> : null}
      contentContainerStyle={{paddingHorizontal:16,paddingBottom:20}}
      renderItem={({item}) => {
        const name = destinationName(item.target);
        return <Pressable accessibilityRole="button" onPress={() => router.push({
          pathname:item.target.type === 'region' ? '/region/[id]' : '/place/[id]',params:{id:item.target.id,from:'list'},
        })} style={({pressed}) => [s.card,styles.card,pressed && s.dim]}>
          <Text style={s.eyebrow}>{item.sample ? '샘플 후기' : isDemo ? '이 기기의 데모 후기' : '공개 후기'} · {item.target.type === 'region' ? '지역' : '장소'}</Text>
          <Text style={s.label}>{name}</Text>
          <Copy>{item.body}</Copy>
          <Text style={styles.meta}>★ {item.rating}/5　·　{new Date(item.created_at).toLocaleDateString('ko-KR')}</Text>
        </Pressable>;
      }}/>
  </View></View>;
}
const styles = StyleSheet.create({
  page:{flex:1,backgroundColor:colors.paper,alignItems:'center'},
  column:{flex:1,width:'100%',maxWidth:680},
  header:{gap:6,paddingVertical:16},
  card:{marginBottom:10},meta:{fontSize:14,color:colors.muted},
});

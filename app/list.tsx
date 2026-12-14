import { useCallback, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { sampleReviews, type FeedReview } from '../src/feed';
import { destinationName, isDemo, listAllReviews } from '../src/review-store';
import { Button, colors, Copy, Heading, s } from '../src/ui';
import { Circle, Path, Svg } from 'react-native-svg';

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

  return <SafeAreaView style={styles.page} edges={['top','left','right']}><View style={styles.column}>
    <FlashList data={rows} keyExtractor={item => item.id}
      ListHeaderComponent={<View style={styles.header}>
        <Heading>여행 후기</Heading>
        <Text style={s.eyebrow}>{isDemo ? '데모 모드 · 샘플 후기 100개 포함' : '공개 방문 후기'}</Text>
        {status === 'ready' && <Text style={s.label}>후기 {rows.length}개</Text>}
        {status === 'loading' && <Copy>후기를 불러오는 중이에요.</Copy>}
        {status === 'error' && <Button quiet label="후기 다시 불러오기" onPress={() => setAttempt(value => value + 1)}/>}
      </View>}
      ListEmptyComponent={status === 'ready' ? <Copy>아직 방문 후기가 없어요</Copy> : null}
      contentContainerStyle={{paddingHorizontal:16,paddingBottom:20}}
      renderItem={({item}) => {
        const name = item.placeName??destinationName(item.target);
        return <Pressable accessibilityRole="button" onPress={() => router.push({
          pathname:item.target.type === 'region' ? '/region/[id]' : '/place/[id]',params:{id:item.target.id,from:'list'},
        })} style={({pressed}) => [s.card,styles.card,pressed && s.dim]}>
          <View style={styles.row}><View style={styles.author}>
            <Svg width={32} height={32} viewBox="0 0 32 32" aria-hidden>
              <Circle cx={16} cy={16} r={16} fill={colors.tint}/>
              <Circle cx={16} cy={12} r={4} fill={colors.primary}/>
              <Path d="M8 24a8 6 0 0 1 16 0Z" fill={colors.primary}/>
            </Svg>
            <Text style={styles.tag}>{item.sample ? '샘플 후기' : isDemo ? '이 기기의 데모 후기' : '공개 후기'} · {item.target.type === 'region' ? '지역' : '장소'}</Text></View>
          <Text style={s.eyebrow}><Text style={{color:colors.gold}}>★</Text> {item.rating}/5</Text></View>
          <Text style={s.label}>{name}</Text>
          <Copy>{item.body}</Copy>
          <Text style={styles.meta}>{new Date(item.created_at).toLocaleDateString('ko-KR')}</Text>
        </Pressable>;
      }}/>
  </View></SafeAreaView>;
}
const styles = StyleSheet.create({
  page:{flex:1,backgroundColor:colors.paper,alignItems:'center'},
  column:{flex:1,width:'100%',maxWidth:680},
  header:{gap:8,paddingTop:4,paddingBottom:20,marginTop:20},
  row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,flexWrap:'wrap'},
  author:{flexDirection:'row',alignItems:'center',gap:8,flexShrink:1},
  tag:{fontSize:12,fontWeight:'600',color:colors.muted,flexShrink:1},
  card:{marginBottom:14},meta:{fontSize:13,color:colors.muted},
});

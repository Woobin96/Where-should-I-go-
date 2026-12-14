import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { type Region } from '../src/catalog';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDraw } from '../src/trip';
import { Button, colors, Landscape, Heading, s } from '../src/ui';
import {type} from '../src/theme';

export default function RandomScreen() {
  const router = useRouter();
  const pick = useDraw();
  const [region,setRegion] = useState<Region>();
  const {roll} = useLocalSearchParams<{roll?:string}>();
  const [rolling,setRolling] = useState(roll === '1');
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!rolling) return;
    let current = true;
    progress.setValue(0);
    const animation = Animated.timing(progress,{toValue:1,duration:480,easing:Easing.out(Easing.cubic),useNativeDriver:Platform.OS !== 'web'});
    function finish() {
      if (!current) return;
      setRegion(pick());
      setRolling(false);
    }
    AccessibilityInfo.isReduceMotionEnabled().catch(() => true).then(reduced => {
      if (!current) return;
      if (reduced) finish();
      else animation.start(({finished}) => {if (finished) finish();});
    });
    return () => {current = false; animation.stop();};
  },[rolling,pick,progress]);

  const rotate = progress.interpolate({inputRange:[0,1],outputRange:['-12deg','348deg']});
  const translateY = progress.interpolate({inputRange:[0,0.45,1],outputRange:[0,-19,0]});
  return <SafeAreaView style={styles.page} edges={['top','left','right']}><ScrollView contentContainerStyle={styles.center}>
    <View style={region ? styles.outcome : styles.prompt}>
    <Text accessibilityRole="header" accessibilityLabel="주사위를 굴려 여행지를 뽑으세요" style={region ? styles.outcomeTitle : styles.title}>{'주사위를 굴려\n여행지를 뽑으세요'}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="주사위 던지기" accessibilityHint="무작위 여행지를 뽑습니다"
      disabled={rolling} accessibilityState={{disabled:rolling}} onPress={() => setRolling(true)} style={[styles.die,region && styles.compact]}>
      <View style={region && styles.miniature}>
      <View style={styles.orbit} accessible={false}/>
      <Animated.View style={[styles.cube,{transform:[{translateY},{rotate}]}]}>
        <View style={styles.face}>
          {[0,1,2,3,4,5,6,7,8].map(i => <View key={i} style={[styles.cell,i%2===0 && styles.pip]}/>)}
        </View>
      </Animated.View>
      </View>
    </Pressable>
    </View>
    {region && !rolling && <View style={[s.card,styles.result]} accessibilityLiveRegion="polite">
      <Landscape palette={region.palette} coast={region.moods.includes('바다')} reveal/>
      <Text style={s.eyebrow}>{region.area}</Text><Heading>{region.name}</Heading>
      <Text style={s.copy}>{region.intro}</Text>
      <Button label="이 지역 둘러보기" onPress={() => router.push({pathname:'/region/[id]',params:{id:region.id,from:'random'}})}/>
      <Button quiet label="다시 뽑기" onPress={()=>setRolling(true)}/>
    </View>}
  </ScrollView></SafeAreaView>;
}
const styles = StyleSheet.create({
  page:{flex:1,backgroundColor:colors.primary},
  center:{flexGrow:1,alignItems:'center',justifyContent:'center',padding:16,gap:16},
  prompt:{alignItems:'center',gap:24},
  outcome:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12,width:'100%',maxWidth:390},
  outcomeTitle:{...type.h3,flex:1,color:colors.paper},
  title:{maxWidth:350,textAlign:'center',fontSize:32,letterSpacing:-1.4,fontWeight:'700',color:colors.paper},
  die:{width:190,height:190,justifyContent:'center',alignItems:'center'},
  compact:{height:72,width:72},
  miniature:{transform:[{scale:0.36}]},
  orbit:{position:'absolute',left:-36,top:-32,width:188,height:188,borderRadius:94,borderWidth:1,borderColor:colors.gold},
  cube:{width:116,height:123,borderRadius:26,backgroundColor:colors.gold},
  face:{width:116,height:113,backgroundColor:colors.paper,borderRadius:24,padding:17,flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',alignContent:'space-between',columnGap:4},
  cell:{width:19,height:19,borderRadius:10},
  pip:{backgroundColor:colors.primary},result:{width:'100%',maxWidth:390,gap:8},
});


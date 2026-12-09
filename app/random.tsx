import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { type Region } from '../src/catalog';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDraw } from '../src/trip';
import { Button, colors, Heading, Label, s } from '../src/ui';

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
    <Text accessibilityRole="header" accessibilityLabel="주사위를 굴려 여행지를 뽑으세요" style={styles.title}>{'주사위를 굴려\n여행지를 뽑으세요'}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="주사위 던지기" accessibilityHint="무작위 여행지를 뽑습니다"
      disabled={rolling} accessibilityState={{disabled:rolling}} onPress={() => setRolling(true)} style={styles.die}>
      <View style={styles.orbit} accessible={false}/>
      <Animated.View style={[styles.cube,{transform:[{translateY},{rotate}]}]}>
        <View style={styles.face}>
          {[0,1,2,3,4,5,6,7,8].map(i => <View key={i} style={[styles.cell,i%2===0 && styles.pip]}/>)}
        </View>
      </Animated.View>
    </Pressable>
    {region && !rolling && <View style={[s.card,styles.result]} accessibilityLiveRegion="polite">
      <Heading>{region.name}</Heading><Label>{region.area}</Label>
      <Button label="이 지역 둘러보기" onPress={() => router.push({pathname:'/region/[id]',params:{id:region.id,from:'random'}})}/>
    </View>}
  </ScrollView></SafeAreaView>;
}
const styles = StyleSheet.create({
  page:{flex:1,backgroundColor:colors.ink},
  center:{flexGrow:1,alignItems:'center',justifyContent:'center',padding:24,gap:26},
  title:{maxWidth:350,textAlign:'center',fontSize:32,letterSpacing:-1.4,fontWeight:'900',color:colors.paper},
  die:{width:190,height:190,justifyContent:'center',alignItems:'center'},
  orbit:{position:'absolute',width:188,height:188,borderRadius:94,borderWidth:1,borderColor:'#6E626D'},
  cube:{width:116,height:123,borderRadius:26,backgroundColor:'#A99FA7'},
  face:{width:116,height:113,backgroundColor:colors.paper,borderRadius:24,padding:17,flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',alignContent:'space-between',columnGap:4},
  cell:{width:19,height:19,borderRadius:10},
  pip:{backgroundColor:colors.ink},result:{width:'100%',maxWidth:390},
});


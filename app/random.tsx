import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { places, regions } from '../src/catalog';
import { Icon } from '../src/icons';
import { candidates, relaxation } from '../src/recommend';
import { useTrip } from '../src/trip';
import { Button, colors, Copy, Heading, Label, Page, s } from '../src/ui';

function Dice({rolling,finish}: {rolling:boolean;finish:(value:boolean)=>void}) {
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!rolling) return;
    let mounted = true;
    progress.setValue(0);
    const animation = Animated.timing(progress,{toValue:1,duration:480,easing:Easing.out(Easing.cubic),useNativeDriver:Platform.OS !== 'web'});
    AccessibilityInfo.isReduceMotionEnabled().catch(() => true).then(reduced => {
      if (!mounted) return;
      if (reduced) finish(false);
      else animation.start(({finished}) => {if (mounted && finished) finish(false);});
    });
    return () => {mounted = false; animation.stop();};
  },[rolling,finish,progress]);
  const rotate = progress.interpolate({inputRange:[0,1],outputRange:['-12deg','348deg']});
  const translateY = progress.interpolate({inputRange:[0,0.45,1],outputRange:[0,-19,0]});
  return <View style={{height:130,alignItems:'center',justifyContent:'center',backgroundColor:colors.pale,borderRadius:24}}>
    <Animated.View style={{transform:[{translateY},{rotate}]}}><Icon name="dice" active size={68}/></Animated.View>
  </View>;
}
export default function RandomScreen() {
  const router = useRouter();
  const {filters,roll,result,rolling,setRolling} = useTrip();
  const region = !rolling && result?.kind === 'result' ? result.region : undefined;
  const pool = candidates(regions,filters);
  const relax = relaxation(regions,filters);
  const course = region?.course.map(id => places.find(place => place.id === id)?.name).join(' → ');
  return <Page>
    <Dice rolling={rolling} finish={setRolling}/>
    {rolling ? <Text accessibilityLiveRegion="polite" style={s.label}>주사위를 굴리는 중…</Text> : region ? <>
      <View style={s.group} accessibilityLiveRegion="polite">
        <Heading>{region.name}</Heading><Label>{region.area}</Label><Copy>{course}</Copy>
      </View>
      {pool.length === 1 && <Copy>이 조건에 맞는 지역은 한 곳이에요.</Copy>}
      <Button label="이 지역 둘러보기" onPress={() => router.push({pathname:'/region/[id]',params:{id:region.id,from:'random'}})}/>
      <Button quiet label="다시 뽑기" onPress={() => roll()}/>
    </> : result?.kind === 'empty' ? <>
      <Heading>조건에 맞는 지역이 없어요</Heading>
      <Copy>{relax.length ? relax.join(' 또는 ') + ' 선택을 해제하면 후보가 생겨요.' : '여행 기간과 분위기를 함께 풀어 보세요.'}</Copy>
    </> : result?.kind === 'exhausted' ? <>
      <Heading>후보를 모두 봤어요</Heading><Button label="뽑기 목록 초기화" onPress={() => roll(true)}/>
    </> : <>
      <Heading>어느 동네로 갈까?</Heading><Button label="주사위 던지기" onPress={() => roll()}/>
    </>}
    {!rolling && <Button quiet label="여행 조건 바꾸기" onPress={() => router.dismissTo('/')}/>}
  </Page>;
}

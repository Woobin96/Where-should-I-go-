import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { type Region } from '../src/catalog';
import { Icon } from '../src/icons';
import { useDraw } from '../src/trip';
import { Button, colors, Heading, Label, s } from '../src/ui';

export default function RandomScreen() {
  const router = useRouter();
  const pick = useDraw();
  const [region,setRegion] = useState<Region>();
  const [rolling,setRolling] = useState(false);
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
  return <ScrollView style={styles.page} contentContainerStyle={styles.center}>
    <Text accessibilityRole="header" style={[s.label,{textAlign:"center"}]}>주사위를 굴려 여행지를 뽑으세요</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="주사위 던지기" accessibilityHint="무작위 여행지를 뽑습니다"
      disabled={rolling} accessibilityState={{disabled:rolling}} onPress={() => setRolling(true)} style={styles.die}>
      <Animated.View style={{transform:[{translateY},{rotate}]}}><Icon name="dice" active size={98}/></Animated.View>
    </Pressable>
    {region && !rolling && <View style={[s.group,styles.result]} accessibilityLiveRegion="polite">
      <Heading>{region.name}</Heading><Label>{region.area}</Label>
      <Button label="이 지역 둘러보기" onPress={() => router.push({pathname:'/region/[id]',params:{id:region.id,from:'random'}})}/>
    </View>}
  </ScrollView>;
}
const styles = StyleSheet.create({
  page:{flex:1,backgroundColor:colors.paper},
  center:{flexGrow:1,alignItems:'center',justifyContent:'center',padding:24,gap:20},
  die:{padding:12},result:{alignItems:'center'},
});


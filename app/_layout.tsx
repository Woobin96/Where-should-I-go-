import { useEffect, useRef, useState } from 'react';
import { Stack, useGlobalSearchParams, usePathname, useRouter } from 'expo-router';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '../src/icons';
import { TripProvider } from '../src/trip';
import { AccountProvider } from '../src/account';
import { colors } from '../src/ui';

const tabs = [
  {title:'Home',hint:'홈',path:'/',icon:'home'},
  {title:'Map',hint:'지역 지도 둘러보기',path:'/map',icon:'map'},
  {title:'R',hint:'주사위로 동네 뽑기',path:'/random',icon:'dice'},
  {title:'List',hint:'전체 후기 목록',path:'/list',icon:'list'},
] as const;
function Navigation() {
  const path = usePathname();
  const router = useRouter();
  const {from} = useGlobalSearchParams<{from?:string}>();
  const active = tabs.find(tab => tab.path === path)?.path ?? (from === 'home' ? '/' : from === 'list' ? '/list' : from === 'random' ? '/random' : '/map');
  return <SafeAreaView edges={['bottom','left','right']} style={style.dock}>
    <View accessibilityRole="tablist" style={style.bar}>
      {tabs.map(tab => {
        const selected = active === tab.path;
        return <Pressable key={tab.path} accessibilityRole="tab" accessibilityLabel={tab.title}
          accessibilityHint={tab.hint} aria-selected={selected} accessibilityState={{selected}}
          onPress={() => {if (path !== tab.path) router.dismissTo(tab.path);}} style={style.tab}>
          <View style={[style.pill,selected && style.active]}><Icon name={tab.icon} active={selected} inverse={!selected} size={21}/></View>
          <Text style={[style.label,selected && style.bold]}>{tab.title}</Text>
        </Pressable>;
      })}
    </View>
  </SafeAreaView>;
}
export default function Layout() {
  const path = usePathname();
  const [starting,setStarting] = useState(true);
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let active = true;
    const pulse = Animated.sequence([
      Animated.timing(scale,{toValue:1.12,duration:450,easing:Easing.out(Easing.cubic),useNativeDriver:Platform.OS !== 'web'}),
      Animated.timing(scale,{toValue:1,duration:500,easing:Easing.inOut(Easing.ease),useNativeDriver:Platform.OS !== 'web'}),
    ]);
    AccessibilityInfo.isReduceMotionEnabled().then(reduce => {
      if (active && !reduce) pulse.start();
    }).catch(() => {});
    const timer = setTimeout(() => setStarting(false),1500);
    return () => {active = false; pulse.stop(); clearTimeout(timer);};
  },[scale]);
  return <AccountProvider><TripProvider><View style={style.root}>
    <StatusBar barStyle={starting || path === '/random' ? 'light-content' : 'dark-content'}/>
    <View style={style.root} aria-hidden={starting} importantForAccessibility={starting ? 'no-hide-descendants' : 'auto'}>
    <Stack screenOptions={{headerTintColor:colors.primary,headerStyle:{backgroundColor:colors.paper},headerBackButtonDisplayMode:'minimal'}}>
      <Stack.Screen name="index" options={{title:'Home',headerShown:false}}/>
      <Stack.Screen name="login" options={{title:'로그인',headerShown:false}}/>
      <Stack.Screen name="map" options={{title:'여행 지도',headerShown:false}}/>
      <Stack.Screen name="random" options={{title:'R',headerShown:false}}/>
      <Stack.Screen name="list" options={{title:"전체 후기",headerShown:false}}/>
      <Stack.Screen name="region/[id]" options={{title:'지역 둘러보기'}}/>
      <Stack.Screen name="course/[id]" options={{title:'동네 코스'}}/>
      <Stack.Screen name="place/[id]" options={{title:'장소 상세'}}/>
    </Stack>
    {path !== '/login' && <Navigation/>}
    </View>
    {starting && <View style={style.splash} testID="launch-screen" accessibilityViewIsModal>
      <Animated.Image accessibilityLabel="어디가지 로딩 중" source={require('../assets/mark.png')}
        style={{width:128,height:128,transform:[{scale}]}}/>
    </View>}
  </View></TripProvider></AccountProvider>;
}
const style = StyleSheet.create({
  root:{flex:1,backgroundColor:colors.paper},
  splash:{position:'absolute',left:0,right:0,top:0,bottom:0,backgroundColor:colors.ink,alignItems:'center',justifyContent:'center',gap:4},
  dock:{backgroundColor:colors.paper,paddingHorizontal:14,paddingTop:4,paddingBottom:6},
  bar:{alignSelf:'center',width:'100%',maxWidth:560,flexDirection:'row',borderRadius:32,backgroundColor:colors.ink,padding:5},
  tab:{flex:1,minHeight:55,alignItems:'center',justifyContent:'center',gap:3},
  pill:{minWidth:58,alignItems:'center',justifyContent:'center',paddingVertical:3,borderRadius:20},
  active:{backgroundColor:colors.paper},
  label:{color:colors.pale,fontSize:12,fontWeight:'500'},
  bold:{color:colors.paper,fontWeight:'800'},
});





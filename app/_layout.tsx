import { useEffect, useRef, useState } from 'react';
import { Stack, useGlobalSearchParams, usePathname, useRouter } from 'expo-router';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '../src/icons';
import { TripProvider } from '../src/trip';
import {type,controls} from '../src/theme';
import { AccountProvider,useAccount } from '../src/account';
import { colors } from '../src/ui';

const launchDuration = 1500;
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
          <View style={[style.pill,selected && style.active]}>
            <Icon name={tab.icon} active={selected} size={controls.icon}/>
            {tab.icon==='dice' && <View style={style.accent}/>}
          </View>
          <Text style={[style.label,selected && style.bold]}>{tab.title}</Text>
        </Pressable>;
      })}
    </View>
  </SafeAreaView>;
}
export default function Layout() {
  return <AccountProvider><TripProvider><AppShell/></TripProvider></AccountProvider>;
}
function AppShell() {
  const {ready}=useAccount();
  const [elapsed,setElapsed]=useState(false);
  const starting=!ready || !elapsed;
  const path = usePathname();
  const scale = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let active = true;
    const pulse = Animated.timing(scale,{
      toValue:1,duration:launchDuration,easing:Easing.inOut(Easing.ease),useNativeDriver:Platform.OS!=='web',
    });
    AccessibilityInfo.isReduceMotionEnabled().then(reduce => {
      if (active && !reduce) pulse.start();
    }).catch(() => {});
    const timer = setTimeout(() => setElapsed(true),launchDuration);
    return () => {active = false; pulse.stop(); clearTimeout(timer);};
  },[scale]);
  return <View style={style.root}>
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
        style={{width:128,height:128,transform:[{scale:scale.interpolate({
          inputRange:[0,0.45,1],outputRange:[1,1.08,1],
        })}]}}/>
      <Text style={style.wordmark}>어디가지?</Text>
      <Text style={style.subtitle}>이번엔 어디로 떠날까요?</Text>
    </View>}
  </View>;
}
const style = StyleSheet.create({
  root:{flex:1,backgroundColor:colors.paper},
  splash:{position:'absolute',left:0,right:0,top:0,bottom:0,backgroundColor:colors.primary,alignItems:'center',justifyContent:'center',gap:4},
  wordmark:{...type.display,letterSpacing:-1,color:colors.paper,textAlign:'center'},
  subtitle:{...type.large,color:colors.paper,marginTop:8,textAlign:'center'},
  dock:{backgroundColor:colors.surface,borderTopWidth:StyleSheet.hairlineWidth,borderColor:colors.line},
  bar:{width:'100%',maxWidth:560,alignSelf:'center',flexDirection:'row',padding:4},
  tab:{flex:1,minHeight:controls.tab,alignItems:'center',justifyContent:'center',gap:4},
  pill:{width:'78%',maxWidth:64,height:32,borderRadius:20,alignItems:'center',justifyContent:'center'},
  active:{backgroundColor:colors.tint},
  accent:{position:'absolute',top:3,right:'17%',height:6,width:6,borderRadius:3,backgroundColor:colors.gold},
  label:{...type.caption,color:colors.muted},bold:{color:colors.primary,fontWeight:'700'},
});





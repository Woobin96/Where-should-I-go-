import { useEffect, useState } from 'react';
import { Stack, useGlobalSearchParams, usePathname, useRouter } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '../src/icons';
import { TripProvider } from '../src/trip';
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
  const active = tabs.find(tab => tab.path === path)?.path ?? (from === 'list' ? '/list' : from === 'random' ? '/random' : '/map');
  return <SafeAreaView edges={['bottom','left','right']} style={style.dock}>
    <View accessibilityRole="tablist" style={style.bar}>
      {tabs.map(tab => {
        const selected = active === tab.path;
        return <Pressable key={tab.path} accessibilityRole="tab" accessibilityLabel={tab.title}
          accessibilityHint={tab.hint} aria-selected={selected} accessibilityState={{selected}}
          onPress={() => {if (path !== tab.path) router.dismissTo(tab.path);}} style={style.tab}>
          <View style={[style.pill,selected && style.active]}><Icon name={tab.icon} active={selected}/></View>
          <Text style={[style.label,selected && style.bold]}>{tab.title}</Text>
        </Pressable>;
      })}
    </View>
  </SafeAreaView>;
}
export default function Layout() {
  const [starting,setStarting] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setStarting(false),1500);
    return () => clearTimeout(timer);
  },[]);
  return <TripProvider><View style={style.root}>
    <View style={style.root} aria-hidden={starting} importantForAccessibility={starting ? 'no-hide-descendants' : 'auto'}>
    <Stack screenOptions={{headerTintColor:colors.primary,headerStyle:{backgroundColor:colors.paper},headerBackButtonDisplayMode:'minimal'}}>
      <Stack.Screen name="index" options={{title:'Home',headerShown:false}}/>
      <Stack.Screen name="map" options={{title:'여행 지도'}}/>
      <Stack.Screen name="random" options={{title:'R',headerShown:false}}/>
      <Stack.Screen name="list" options={{title:"전체 후기"}}/>
      <Stack.Screen name="region/[id]" options={{title:'지역 둘러보기'}}/>
      <Stack.Screen name="place/[id]" options={{title:'장소 상세'}}/>
    </Stack>
    <Navigation/>
    </View>
    {starting && <View style={style.splash} testID="launch-screen" accessibilityViewIsModal>
      <Image source={require('../assets/mark.png')} style={{width:128,height:128}} accessible={false}/>
      <Text style={style.brand}>어디가지?</Text>
    </View>}
  </View></TripProvider>;
}
const style = StyleSheet.create({
  root:{flex:1,backgroundColor:colors.paper},
  splash:{position:'absolute',left:0,right:0,top:0,bottom:0,backgroundColor:colors.ink,alignItems:'center',justifyContent:'center',gap:4},
  brand:{fontSize:26,fontWeight:'800',color:colors.paper},
  dock:{backgroundColor:colors.paper,paddingHorizontal:14,paddingTop:4,paddingBottom:6},
  bar:{alignSelf:'center',width:'100%',maxWidth:560,flexDirection:'row',borderRadius:32,backgroundColor:'#E9E6DE',padding:5},
  tab:{flex:1,minHeight:55,alignItems:'center',justifyContent:'center',gap:3},
  pill:{minWidth:58,alignItems:'center',justifyContent:'center',paddingVertical:3,borderRadius:20},
  active:{backgroundColor:'#D3CDCC'},
  label:{color:colors.muted,fontSize:13,fontWeight:'500'},
  bold:{color:colors.ink,fontWeight:'800'},
});





import {colors} from './theme';
import {useEffect,useMemo,useRef,type ComponentRef,type ReactNode} from 'react';
import {Animated,PanResponder,Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';

type Props={peek:number;full:number;open:boolean;setOpen:(open:boolean)=>void;children:ReactNode};
export function MapDrawer({peek,full,open,setOpen,children}:Props){
  const height=useRef(new Animated.Value(peek)).current;
  const startHeight=useRef(peek);
  const scroll=useRef<ComponentRef<typeof ScrollView>>(null);
  const snap=(value:number)=>Animated.timing(height,{toValue:value,duration:170,useNativeDriver:false}).start();
  useEffect(()=>{
    snap(open?full:peek);
    if(!open)scroll.current?.scrollTo({y:0,animated:false});
    return ()=>height.stopAnimation();
  },[height,open,peek,full]);
  const pan=useMemo(()=>PanResponder.create({
    onMoveShouldSetPanResponderCapture:(_,g)=>Math.abs(g.dy)>4&&Math.abs(g.dy)>Math.abs(g.dx),
    onPanResponderGrant:()=>height.stopAnimation(value=>{startHeight.current=value;}),
    onPanResponderMove:(_,g)=>height.setValue(Math.max(peek,Math.min(full,startHeight.current-g.dy))),
    onPanResponderRelease:(_,g)=>{
      const next=Math.abs(g.dy)>25?g.dy<0:startHeight.current-g.dy>(peek+full)/2;
      snap(next?full:peek);setOpen(next);
    },
    onPanResponderTerminate:()=>snap(open?full:peek),
  }),[height,peek,full,open,setOpen]);
  return <Animated.View testID="map-drawer" style={[styles.sheet,{height}]}>
    <View {...pan.panHandlers} testID="map-grip">
      <Pressable accessibilityRole="button" accessibilityState={{expanded:open}} accessibilityLabel={'장소 정보 '+(open?'접기':'펼치기')}
        onPress={()=>setOpen(!open)} style={styles.toggle}>
        <View style={styles.bar}/><Text style={styles.label}>{open?'접기 ⌄':'펼치기 ⌃'}</Text>
      </Pressable>
    </View>
    <ScrollView ref={scroll} style={{flex:1}} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">{children}</ScrollView>
  </Animated.View>;
}
const styles=StyleSheet.create({
  sheet:{position:'absolute',left:0,right:0,bottom:0,overflow:'hidden',backgroundColor:colors.surface,
    borderTopLeftRadius:20,borderTopRightRadius:20,borderWidth:1,borderColor:colors.line,elevation:5},
  toggle:{height:48,alignItems:'center',justifyContent:'center'},
  bar:{width:44,height:5,borderRadius:4,backgroundColor:colors.muted},
  label:{position:'absolute',right:16,color:colors.muted,fontSize:12,fontWeight:'700'},
  content:{paddingHorizontal:16,paddingBottom:18,gap:8},
});

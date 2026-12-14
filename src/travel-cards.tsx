import {useCallback,useRef,useState} from 'react';
import {AccessibilityInfo,Animated,Easing,Image,Platform,Pressable,StyleSheet,Text,useWindowDimensions,View} from 'react-native';
import {useFocusEffect} from 'expo-router';
import * as Haptics from 'expo-haptics';
import {colors,type} from './theme';
import {Summary} from './random-summary';
import {useTrip} from './trip';
import type {Hand} from './random-model';

const native=Platform.OS!=='web';
const offsets={SHUFFLING:0,AWAITING_SELECTION:1,SELECTING:1,REVEALING:2,ERROR:3};
export function TravelCards({hand}:{hand:Hand}){
  const {send,finish}=useTrip();
  const {cards,phase,selected}=hand;
  const {width,fontScale}=useWindowDimensions();
  const [hover,setHover]=useState('');
  const motion=useRef(new Animated.Value(offsets[phase])).current;
  const callbacks=useRef({send,finish});
  callbacks.current={send,finish};
  const waiting=phase==='AWAITING_SELECTION';
  useFocusEffect(useCallback(()=>{
    let live=true;
    const start=offsets[hand.phase];
    motion.setValue(start);
    if(hand.phase==='AWAITING_SELECTION'||hand.phase==='ERROR')return;
    const animation=Animated.timing(motion,{toValue:start+1,duration:[1240,410,590][start],
      easing:Easing.inOut(Easing.quad),useNativeDriver:native});
    function complete(){
      if(!live)return;
      if(hand.phase==='SHUFFLING')callbacks.current.send(hand,'spread');
      if(hand.phase==='SELECTING')callbacks.current.send(hand,'flip');
      if(hand.phase==='REVEALING')void callbacks.current.finish(hand);
    }
    AccessibilityInfo.isReduceMotionEnabled().catch(()=>true).then(reduce=>{
      if(!live)return;
      if(reduce){motion.setValue(start+1);complete();}
      else animation.start(({finished})=>{if(finished)complete();});
    });
    return ()=>{live=false;animation.stop();};
  },[motion,hand]));
  const count=cards.length;
  const available=Math.min(width-32,640);
  const flat=available<300||fontScale>1.35;
  const step=Math.max(48,Math.min(92,(available-(flat?0:54))/count));
  const size=flat?Math.max(48,step-4):Math.min(138,step*1.38);
  const spacing=flat?0:12;
  const mid=(count-1)/2;
  const stage=Math.max(292,size*1.5+158);
  const tween=(outputRange:number[])=>motion.interpolate({inputRange:[0,.16,.39,.63,.76,1,1.35,2,3],outputRange});
  function pick(id:string){
    if(!waiting||!send(hand,'pick',id))return;
    setHover('');
    if(native)void Haptics.selectionAsync().catch(()=>{});
  }
  return <View style={{gap:12,alignItems:'center',paddingTop:24}} testID="travel-deck">
    <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[type.h2,styles.center]}>
      {waiting?'당신의 다음 여행을 선택하세요.':selected?'이번 여행은 여기로!':'여행 카드를 섞고 있어요'}
    </Text>
    <Text style={[type.body,styles.center,{color:colors.muted}]}>{waiting?'마음이 가는 카드 한 장을 골라보세요.':selected?'선택한 카드를 열고 있어요.':'어디로 떠나게 될까요?'}</Text>
    <View style={{height:stage,width:'100%',alignItems:'center',justifyContent:'center'}}>
      {cards.map(({cardId},i)=>{
        const n=i-mid,side=i%2?1:-1;
        const chosen=selected?.cardId===cardId;
        const raised=waiting&&hover===cardId;
        const x=n*step,y=flat?0:9*n*n-12;
        const angle=spacing*n;
        const shift=Math.min(available*.23,90);
        const back=motion.interpolate({inputRange:[2.499,2.5],outputRange:[1,0],extrapolate:'clamp'});
        const flip=motion.interpolate({inputRange:[2,3],outputRange:['0deg','180deg'],extrapolate:'clamp'});
        return <Animated.View key={cardId} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
          style={{position:'absolute',width:size,height:size*1.5,zIndex:chosen?10:5-Math.round(Math.abs(n)),
            opacity:chosen?1:motion.interpolate({inputRange:[1,1.75],outputRange:[1,0],extrapolate:'clamp'}),
            transform:[
              {translateX:tween([-n*14,0,side*shift+n*5,-side*shift*.45,0,x,x,0,0])},
              {translateY:tween([8,0,-side*14,side*10,0,y,y-24,0,0])},
              {rotate:tween([-n*6,0,side*17,-side*8,0,angle,angle,0,0]).interpolate({inputRange:[-30,30],outputRange:['-30deg','30deg']})},
              {scale:chosen?motion.interpolate({inputRange:[1,1.4,2],outputRange:[1,1.04,164/size],extrapolate:'clamp'}):1},
              {translateY:raised?-10:0},
            ]}}>
          <Animated.View style={[styles.face,styles.back,(chosen||raised)&&styles.highlight,chosen&&{
            opacity:back,transform:[{perspective:950},{rotateY:flip}]}]}>
            <View style={styles.frame}>
              <Text style={styles.star}>✦</Text>
              <Image source={require('../assets/mark.png')} style={{height:size*.52,width:size*.52,tintColor:colors.paper}}/>
              <Text style={styles.star}>✦</Text>
            </View>
          </Animated.View>
          {chosen&&phase==='REVEALING'&&<Animated.View style={[styles.face,styles.front,{
            left:(size-164)/2,top:(size-164)*.75,opacity:Animated.subtract(1,back),
            transform:[{scale:size/164},{perspective:950},{rotateY:motion.interpolate({inputRange:[2,3],outputRange:['-180deg','0deg'],extrapolate:'clamp'})}]
          }]}><Summary compact id={selected.regionId} options={hand.options}/></Animated.View>}
        </Animated.View>;
      })}
      {waiting&&cards.map(({cardId},i)=>{
        const n=i-mid;
        return <Pressable key={cardId} accessibilityRole="button" accessibilityLabel={'여행 카드 '+(i+1)+'번'}
          onPress={()=>pick(cardId)} onFocus={()=>setHover(cardId)} onBlur={()=>setHover('')}
          onHoverIn={()=>setHover(cardId)} onHoverOut={()=>setHover('')}
          style={{position:'absolute',width:size,height:size*1.5,borderRadius:16,zIndex:20-Math.round(Math.abs(n)),
            transform:[{translateX:n*step},{translateY:flat?0:9*n*n-12},{rotate:spacing*n+'deg'}]}}/>;
      })}
      {waiting&&<View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        style={{position:'absolute',top:stage/2+size*.75+(flat?15:52),flexDirection:'row'}}>
        {cards.map(({cardId},i)=><Text key={cardId} style={[type.body,styles.center,{width:step,fontWeight:'600',
          textDecorationLine:hover===cardId?'underline':'none'}]}>{'0'+(i+1)}</Text>)}
      </View>}
    </View>
    <Text style={[styles.center,type.large]}>{waiting?'어떤 여행지가 기다리고 있을까요?':' '}</Text>
    {waiting&&hand.total===1&&<Text style={styles.center}>후보가 한 곳이라 다시 뽑아도 같은 지역이 나와요.</Text>}
    {waiting&&hand.reset&&hand.total>1&&<Text style={styles.center}>모든 후보를 둘러봐서 새로 시작했어요.</Text>}
  </View>;
}
const styles=StyleSheet.create({
  center:{textAlign:'center',color:colors.primary},
  face:{position:'absolute',width:'100%',height:'100%',borderRadius:16,borderWidth:1.5,borderColor:colors.gold,backfaceVisibility:'hidden'},
  back:{backgroundColor:colors.primary,padding:5},
  frame:{flex:1,borderWidth:StyleSheet.hairlineWidth,borderColor:colors.gold,borderRadius:11,alignItems:'center',justifyContent:'space-evenly'},
  star:{color:colors.gold,fontSize:12},
  highlight:{borderWidth:3},
  front:{width:164,height:246,backgroundColor:colors.surface,padding:10,overflow:'hidden',justifyContent:'center'},
});

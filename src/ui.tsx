import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Region } from './catalog';

export const colors = {paper:'#F1F0EA', ink:'#2D232E', primary:'#2D232E', muted:'#534B52', line:'#AAA39E', pale:'#E0DDCF', charcoal:'#474448'};
export function Page({children,top = false,bottom = false}: {children: ReactNode; top?:boolean; bottom?:boolean}) {
  return <SafeAreaView edges={{top:top?'additive':'off',left:'additive',right:'additive',bottom:bottom?'additive':'off'}} style={s.safe}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.scroll}>
      <View style={s.page}>{children}</View>
    </ScrollView>
  </SafeAreaView>;
}
export function Heading({children}: {children: ReactNode}) {
  return <Text accessibilityRole="header" style={s.heading}>{children}</Text>;
}
export function Copy({children}: {children: ReactNode}) {
  return <Text style={s.copy}>{children}</Text>;
}
export function Label({children}: {children: ReactNode}) {
  return <Text accessibilityRole="header" style={s.label}>{children}</Text>;
}
export function Button({label, onPress, quiet, disabled}: {label: string; onPress: () => void; quiet?: boolean; disabled?: boolean}) {
  return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled}
    onPress={onPress} style={({pressed}) => [s.button,quiet && s.quiet,(pressed || disabled) && s.dim]}>
    <Text style={[s.buttonText,quiet && s.quietText]}>{label}</Text>
  </Pressable>;
}
export function Chip({label, selected, onPress}: {label: string; selected: boolean; onPress: () => void}) {
  return <Pressable accessibilityRole="button" accessibilityState={{selected}} onPress={onPress}
    style={({pressed}) => [s.chip,selected && s.selected,pressed && s.dim]}>
    <Text style={[s.chipText, selected && s.selectedText]}>{label}</Text>
  </Pressable>;
}
export function External({label, url, quiet}: {label: string; url: string; quiet?: boolean}) {
  const [failed,setFailed] = useState(false);
  return <View style={s.group}>
    <Button label={label} quiet={quiet} onPress={() => {
      setFailed(false);
      Linking.openURL(url).catch(() => setFailed(true));
    }}/>
    {failed && <Text accessibilityRole="alert" style={s.copy}>링크를 열 수 없어요. 다시 시도해 주세요.</Text>}
  </View>;
}
export function Landscape({palette, coast = false, reveal = false}: {palette: Region['palette']; coast?: boolean; reveal?: boolean}) {
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!reveal) return;
    let current = true;
    const animation = Animated.timing(opacity,{toValue:1,duration:140,useNativeDriver:Platform.OS !== 'web'});
    AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (!current || reduced) return;
      opacity.setValue(0.72);
      animation.start();
    }).catch(() => {});
    return () => {current = false; animation.stop();};
  },[opacity,reveal]);
  return <Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={[s.landscape,{backgroundColor: palette[0],opacity}]}>
    <View style={s.sun}/>
    <View style={[s.ridge,{backgroundColor:palette[1], transform:[{rotate: coast ? '-6deg' : '-24deg'}]}]}/>
    <View style={[s.foreground,{backgroundColor:palette[2], transform:[{rotate: coast ? '8deg' : '18deg'}]}]}/>
    {coast && <View style={s.wave}/>}
  </Animated.View>;
}
export const s = StyleSheet.create({
  safe:{flex:1,backgroundColor:colors.paper},
  scroll:{paddingHorizontal:20,paddingTop:22,paddingBottom:34},
  page:{width:'100%',maxWidth:640,alignSelf:'center',gap:20},
  group:{gap:9},
  row:{flexDirection:'row',flexWrap:'wrap',gap:8},
  heading:{fontSize:38,fontWeight:'900',letterSpacing:-1.8,color:colors.ink},
  label:{fontSize:20,fontWeight:'800',color:colors.ink},
  copy:{fontSize:16,lineHeight:25,color:colors.muted},
  eyebrow:{color:colors.primary,fontWeight:'800',fontSize:14},
  card:{gap:12,padding:19,borderTopLeftRadius:4,borderTopRightRadius:25,borderBottomLeftRadius:18,borderBottomRightRadius:18,backgroundColor:'#FCFBF6',borderTopWidth:2,borderColor:colors.ink},
  button:{minHeight:50,paddingVertical:12,paddingHorizontal:15,borderRadius:25,backgroundColor:colors.primary,alignItems:'center',justifyContent:'center'},
  quiet:{backgroundColor:colors.pale},
  buttonText:{fontSize:17,fontWeight:'800',color:'#fff',textAlign:'center'},
  quietText:{color:colors.primary},
  chip:{minHeight:46,justifyContent:'center',borderWidth:1,borderColor:colors.line,borderRadius:24,paddingHorizontal:15,paddingVertical:9,backgroundColor:'#FAF9F5'},
  selected:{backgroundColor:colors.primary,borderColor:colors.primary},
  chipText:{color:colors.ink,fontSize:15,fontWeight:'700'},
  selectedText:{color:'#fff'},
  dim:{opacity:0.66},
  landscape:{height:156,overflow:'hidden',borderRadius:23},
  sun:{position:'absolute',top:18,right:'19%',width:54,height:54,borderRadius:30,backgroundColor:colors.paper},
  ridge:{position:'absolute',width:'95%',height:160,top:79,left:'-10%',borderRadius:65},
  foreground:{position:'absolute',width:'90%',height:160,top:106,right:'-18%',borderRadius:70},
  wave:{position:'absolute',height:3,width:'35%',right:'14%',bottom:25,backgroundColor:colors.pale,borderRadius:6},
  input:{borderWidth:1,borderColor:colors.line,borderRadius:12,padding:12,fontSize:16,color:colors.ink,backgroundColor:'#FAF9F5',minHeight:48},
});




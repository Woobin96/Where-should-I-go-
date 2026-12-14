import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Region } from './catalog';

import { colors, controls, shape, space, type } from './theme';
import { TextInput as NativeInput, type TextInputProps } from 'react-native';
export { colors } from './theme';

export function Field({style,invalid,onFocus,onBlur,...props}:TextInputProps & {invalid?:boolean}) {
  const [focused,setFocused]=useState(false);
  return <NativeInput placeholderTextColor={colors.muted} {...props}
    onFocus={event=>{setFocused(true);onFocus?.(event);}}
    onBlur={event=>{setFocused(false);onBlur?.(event);}}
    style={[style,{borderWidth:1,borderRadius:shape.field,borderColor:invalid?colors.error:focused?colors.primary:colors.line}]}/>;
}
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
    onPress={onPress} style={({pressed}) => [s.button,quiet && s.quiet,pressed && s.dim,disabled && {backgroundColor:colors.disabled,borderColor:colors.disabled}]}>
    <Text style={[s.buttonText,quiet && s.quietText,disabled && {color:colors.disabledText}]}>{label}</Text>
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
  group:{gap:space.sm},
  row:{flexDirection:'row',flexWrap:'wrap',gap:8},
  heading:{...type.display,letterSpacing:-1.2,color:colors.ink},
  label:{...type.h3,color:colors.ink},
  copy:{...type.large,lineHeight:25,color:colors.muted},
  eyebrow:{...type.body,color:colors.primary,fontWeight:'600'},
  card:{gap:space.md,padding:space.normal,borderRadius:shape.card,backgroundColor:colors.surface},
  button:{minHeight:controls.button,paddingVertical:space.md,paddingHorizontal:space.normal,borderRadius:shape.button,backgroundColor:colors.primary,alignItems:'center',justifyContent:'center'},
  quiet:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.primary},
  buttonText:{...type.button,color:colors.paper,textAlign:'center'},
  quietText:{color:colors.primary},
  chip:{minHeight:controls.touch,justifyContent:'center',borderWidth:1,borderColor:colors.line,borderRadius:shape.pill,paddingHorizontal:space.normal,paddingVertical:space.sm,backgroundColor:colors.surface},
  selected:{backgroundColor:colors.primary,borderColor:colors.primary},
  chipText:{...type.body,color:colors.ink,fontWeight:'600'},
  selectedText:{color:colors.paper},
  dim:{opacity:0.66},
  landscape:{height:132,overflow:'hidden',borderRadius:shape.field},
  sun:{position:'absolute',top:16,right:'19%',width:48,height:48,borderRadius:24,backgroundColor:colors.gold},
  ridge:{position:'absolute',width:'95%',height:160,top:79,left:'-10%',borderRadius:65},
  foreground:{position:'absolute',width:'90%',height:160,top:106,right:'-18%',borderRadius:70},
  wave:{position:'absolute',height:3,width:'35%',right:'14%',bottom:25,backgroundColor:colors.pale,borderRadius:6},
  input:{borderWidth:1,borderColor:colors.line,borderRadius:12,padding:12,fontSize:16,color:colors.ink,backgroundColor:colors.surface,minHeight:48},
});




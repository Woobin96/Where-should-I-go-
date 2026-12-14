import { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, {Path} from 'react-native-svg';
import { Button, Copy, Label, colors, s } from '../ui';
import { InstallUpdate } from './install-update';
import { installation } from './device';
import { describeVersion, lookupAndroidUpdate } from './model';
import { LicenseList, Policy } from './documents';
import { ReportForm } from './report';

const rows = {
  version:['앱 버전','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 11v6 M12 7v1'],
  update:['업데이트 확인','M20 4v6h-6 M20 10A8 8 0 1 0 20 15'],
  terms:['서비스 이용약관','M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h6'],
  privacy:['개인정보 처리방침','M12 2l8 4v6c0 5-5 8-8 10-3-2-8-5-8-10V6z M8.5 12l2.5 2.5 5-5'],
  report:['문의 및 오류 제보','M3 5h18v13H8l-5 4z M7 9h10 M7 13h7'],
  licenses:['오픈소스 라이선스','M8 7l-5 5 5 5 M16 7l5 5-5 5 M14 4l-4 16'],
} as const;
type Row = keyof typeof rows;
function UpdatePanel() {
  const [round,setRound] = useState(0);
  const [result,setResult] = useState<Awaited<ReturnType<typeof lookupAndroidUpdate>>>();
  const [failed,setFailed] = useState(false);
  const supported = Platform.OS==='android' && installation.kind==='installed';
  useEffect(()=>{
    if(!supported) return;
    let current=true;
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),10000);
    setResult(undefined);setFailed(false);
    lookupAndroidUpdate(installation.build,controller.signal).then(value=>{if(current)setResult(value);})
      .catch(()=>{if(current)setFailed(true);}).finally(()=>clearTimeout(timeout));
    return ()=>{current=false;controller.abort();clearTimeout(timeout);};
  },[round,supported]);
  if(!supported) return <Copy>{installation.kind==='preview'?'Expo Go에서는 설치된 어디가지? APK의 버전을 비교할 수 없어요.':Platform.OS==='web'?'웹에서는 설치된 APK의 업데이트를 확인할 수 없어요.':'이 플랫폼의 배포 채널은 아직 설정되지 않았어요.'}</Copy>;
  return <View style={s.group}><Text accessibilityLiveRegion="polite" style={s.copy}>{failed?'업데이트를 확인하지 못했어요. 네트워크 연결을 확인하고 다시 시도해 주세요.':result?.message ?? 'Android 배포 버전을 확인하고 있어요.'}</Text>
    {result?.apk ? <InstallUpdate apk={result.apk}/> : (failed || result) && <Button quiet label="다시 확인" onPress={()=>setRound(value=>value+1)}/>}</View>;
}

export function AppInformation() {
  const [active,setActive]=useState<Exclude<Row,'version'>|null>(null);
  return <View style={styles.section}>
    <Label>앱 정보</Label>
    <View style={styles.card}>{(Object.keys(rows) as Row[]).map((key,index)=>{
      const [label,path]=rows[key];
      const contents=<><Svg width={22} height={22} viewBox="0 0 24 24" aria-hidden><Path d={path} fill="none" stroke={colors.primary} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"/></Svg>
        <Text style={styles.label}>{label}</Text>{key==='version'?<Text style={styles.value}>{installation.version ?? '확인 불가'}</Text>:<Text accessible={false} style={styles.arrow}>›</Text>}</>;
      const style=[styles.row,index>0 && styles.border];
      return key==='version'?<View key={key} style={style}>{contents}</View>:<Pressable key={key} accessibilityRole="button" accessibilityLabel={label} onPress={()=>setActive(key)} style={({pressed})=>[...style,pressed && s.dim]}>{contents}</Pressable>;
    })}</View>
    <Text selectable style={styles.footer}>{describeVersion(installation)}</Text>
    <Text style={styles.copyright}>Copyright © {new Date().getFullYear()} 어디가지?</Text>
    {active && <Modal visible animationType="slide" onRequestClose={()=>setActive(null)}>
      <SafeAreaView style={s.safe}><View style={styles.sheet}>
        <View style={styles.bar}><Text accessibilityRole="header" style={[s.label,{flex:1}]}>{rows[active][0]}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="닫기" style={styles.close} onPress={()=>setActive(null)}><Text style={s.eyebrow}>닫기</Text></Pressable></View>
        {active==='licenses'?<LicenseList/>:<ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          {active==='update'?<UpdatePanel/>:active==='report'?<ReportForm/>:<Policy type={active}/>}
        </ScrollView>}
      </View></SafeAreaView></Modal>}
  </View>;
}
const styles=StyleSheet.create({
  section:{gap:10,marginTop:19},card:{borderRadius:20,backgroundColor:colors.surface,paddingHorizontal:15},row:{alignItems:'center',flexDirection:'row',gap:12,minHeight:53,paddingVertical:12},
  border:{borderTopWidth:StyleSheet.hairlineWidth,borderColor:colors.pale},label:{flex:1,color:colors.ink,fontSize:16,fontWeight:'600'},value:{flexShrink:1,maxWidth:'46%',textAlign:'right',fontSize:15,color:colors.muted},
  arrow:{fontSize:23,color:colors.muted},footer:{textAlign:'center',marginTop:14,color:colors.muted,fontSize:14},copyright:{textAlign:'center',color:colors.muted,fontSize:12},
  sheet:{flex:1,maxWidth:680,width:'100%',alignSelf:'center'},bar:{flexDirection:'row',alignItems:'center',paddingHorizontal:20,borderBottomWidth:StyleSheet.hairlineWidth,borderColor:colors.line,minHeight:60},
  close:{padding:12,minHeight:48,justifyContent:'center'},content:{padding:20,gap:16,paddingBottom:32},
});

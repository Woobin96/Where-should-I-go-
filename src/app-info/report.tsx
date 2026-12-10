import { useEffect, useRef, useState } from 'react';
import { Image, Platform, Pressable, Text, TextInput, View } from 'react-native';
import * as Picker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Button, Copy, External, Label, s } from '../ui';
import { diagnostics } from './device';
import { exportReport } from './export-report';
import { projectUrl, reportText } from './model';

export function ReportForm() {
  const [body,setBody] = useState('');
  const [image,setImage] = useState<string>();
  const [consent,setConsent] = useState(false);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  const lock = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {mounted.current=true; return () => {mounted.current=false;};},[]);
  const [info] = useState(diagnostics);
  useEffect(()=>()=>{
    if (Platform.OS==='web' && image?.startsWith('blob:')) URL.revokeObjectURL(image);
  },[image]);
  function resetConsent() {setConsent(false); setMessage('');}
  async function perform(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current=true; setBusy(true); setMessage('');
    try {await action();}
    catch {if (mounted.current) setMessage('완료하지 못했어요. 사진 접근 권한 또는 공유 설정을 확인한 뒤 다시 시도해 주세요.');}
    finally {lock.current=false; if (mounted.current) setBusy(false);}
  }
  async function pick() {
    const result = await Picker.launchImageLibraryAsync({mediaTypes:['images'],exif:false,base64:false});
    if (result.canceled || !mounted.current) return;
    const asset = result.assets[0];
    const context = ImageManipulator.manipulate(asset.uri);
    try {
      if (Math.max(asset.width,asset.height)>1600) context.resize(asset.width>=asset.height ? {width:1600} : {height:1600});
      const pixels = await context.renderAsync();
      try {
        const clean = await pixels.saveAsync({format:SaveFormat.JPEG,compress:0.82});
        if (mounted.current) {setImage(clean.uri);resetConsent();}
      } finally {pixels.release();}
    } finally {context.release();}
  }
  return <View style={s.group}>
    <Copy>어느 화면에서 어떤 문제가 생겼나요? 이름이나 연락처는 적지 않아도 돼요.</Copy>
    <TextInput accessibilityLabel="오류 발생 내용" value={body} editable={!busy} onChangeText={v=>{setBody(v);resetConsent();}} multiline maxLength={4000}
      placeholder="예) 지도에서 지역을 누르면 화면이 닫혀요." style={[s.input,{minHeight:110,textAlignVertical:'top'}]}/>
    <Label>함께 첨부할 정보</Label>
    <Copy>{['앱 버전  '+info.version,'빌드 번호  '+info.build,'OS 버전  '+info.os,'단말 모델  '+info.model].join('\n')}</Copy>
    {image && <><Image accessibilityLabel="선택한 스크린샷" source={{uri:image}} style={{height:160,width:'100%',resizeMode:'contain'}}/>
      <Button quiet label="스크린샷 제거" disabled={busy} onPress={()=>{setImage(undefined);resetConsent();}}/></>}
    <Button quiet label={image?'스크린샷 변경':'스크린샷 추가 (선택)'} disabled={busy} onPress={()=>void perform(pick)}/>
    <Copy>사진에 개인정보가 보이는지 확인해 주세요. 파일에는 위 내용만 담기며 GitHub에 직접 등록한 문의는 공개돼요.</Copy>
    <Pressable accessibilityRole="checkbox" accessibilityLabel="첨부 내용 확인 및 동의" accessibilityState={{checked:consent,disabled:busy}} disabled={busy}
      style={{minHeight:48,justifyContent:'center'}} onPress={()=>{setConsent(!consent);setMessage('');}}>
      <Text style={s.eyebrow}>{consent?'☑':'☐'}  위 내용을 제보 파일에 첨부하는 데 동의해요.</Text>
    </Pressable>
    <Button label={Platform.OS==='web'?'제보 파일 내려받기':'제보 파일 공유하기'} disabled={busy || !consent || !body.trim()}
      onPress={()=>void perform(async()=>{
        if (!consent || !body.trim()) return;
        await exportReport(reportText(info,body),image);
        if (mounted.current) setMessage('파일을 문의에 첨부하려면 아래에서 GitHub 문의를 열어 주세요.');
      })}/>
    {!!message && <Text style={s.copy} accessibilityLiveRegion="polite">{message}</Text>}
    <External quiet label="GitHub 공개 문의 열기" url={projectUrl+'/issues/new'}/>
  </View>;
}

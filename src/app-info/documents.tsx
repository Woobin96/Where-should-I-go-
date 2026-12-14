import { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import terms from '../../docs/service-terms.json';
import privacy from '../../docs/privacy.json';
import licenses from './licenses.json';
import { Button, colors, Copy, External, Label, s } from '../ui';
import { repository } from './model';

export function Policy({type}:{type:'terms'|'privacy'}) {
  const local = type === 'terms' ? terms : privacy;
  const [document,setDocument] = useState(local);
  const [status,setStatus] = useState<'local'|'loading'|'online'|'error'>('local');
  const pending = useRef<AbortController|null>(null);
  useEffect(()=>()=>{pending.current?.abort();pending.current=null;},[]);
  async function refresh() {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setStatus('loading');
    const timer = setTimeout(()=>controller.abort(),8000);
    try {
      const path = type === 'terms' ? 'service-terms.json' : 'privacy.json';
      const response = await fetch('https://raw.githubusercontent.com/'+repository+'/main/docs/'+path,{signal:controller.signal});
      if (!response.ok) throw new Error('document');
      const data = await response.json();
      if (data.title !== local.title || !Array.isArray(data.sections) || !data.sections.length ||
        !data.sections.every((row:unknown)=>Array.isArray(row) && row.length===2 && row.every(t=>typeof t==='string' && t.trim()))) throw new Error('format');
      if (pending.current===controller) {setDocument(data);setStatus('online');}
    } catch {if(pending.current===controller) setStatus('error');}
    finally {clearTimeout(timer);if(pending.current===controller) pending.current=null;}
  }
  return <View style={{gap:16}}>
    {document.sections.map(([heading,body])=><View key={heading} style={s.group}><Label>{heading}</Label><Copy>{body}</Copy></View>)}
    <Text accessibilityLiveRegion="polite" style={s.copy}>{status==='error'?'문서를 불러올 수 없어요. 위에 표시된 내용을 오프라인으로 읽을 수 있어요.':status==='online'?'공개 문서를 불러왔어요.':status==='loading'?'문서를 확인하고 있어요.':'앱에 포함된 문서예요.'}</Text>
    <Button quiet label={status==='error'?'문서 조회 다시 시도':'최신 문서 조회'} disabled={status==='loading'} onPress={()=>void refresh()}/>
  </View>;
}

export function LicenseList() {
  const [selected,setSelected] = useState<(typeof licenses.entries)[number]|null>(null);
  if(selected) return <FlatList data={[selected]} keyExtractor={item=>item.name} contentContainerStyle={{padding:20,gap:12}}
    ListHeaderComponent={<Button quiet label="목록으로 돌아가기" onPress={()=>setSelected(null)}/>}
    renderItem={()=> <View style={s.group}><Label>{selected.name}</Label><Copy>{selected.version} · {selected.license}</Copy>
      <Text selectable style={s.copy}>{licenses.notices[selected.notice] || '패키지에서 별도 고지문을 제공하지 않습니다.'}</Text>
      <External quiet label="패키지 원문 보기" url={'https://www.npmjs.com/package/'+selected.name+'/v/'+selected.version}/></View>}/>;
  return <FlatList data={licenses.entries} keyExtractor={item=>item.name+'@'+item.version} contentContainerStyle={{padding:20}}
    renderItem={({item})=><Pressable accessibilityRole="button" onPress={()=>setSelected(item)} style={{paddingVertical:12,borderBottomWidth:0.5,borderColor:colors.line}}>
      <Text style={s.eyebrow}>{item.name}</Text><Text style={s.copy}>{item.version} · {item.license}</Text></Pressable>}/>;
}

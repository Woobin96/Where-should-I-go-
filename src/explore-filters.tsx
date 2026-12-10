import {useEffect,useState} from 'react';
import {Modal,Pressable,ScrollView,Text,View,StyleSheet} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {courses,provinceNames} from './courses';
import {discoveryDistricts} from './discovery-db';
import {sorts,themes,type Criteria} from './discovery-query';
import {Button,colors,Label,s} from './ui';

export function Chip({label,chosen=false,press,a11y}:{label:string;chosen?:boolean;press:()=>void;a11y?:string}){
  return <Pressable accessibilityRole="button" accessibilityLabel={a11y??label} accessibilityState={{selected:chosen}} onPress={press} style={[st.chip,chosen&&st.chosen]}>
    <Text style={[st.text,chosen&&{color:'white'}]}>{label}</Text></Pressable>;
}
export function ExploreFilters({initial,apply,cancel}:{initial:Criteria;apply:(q:Criteria)=>void;cancel:()=>void}){
  const [q,set]=useState(initial),[more,setMore]=useState<string[]>([]);
  useEffect(()=>{
    let active=true;setMore([]);
    if(q.province)discoveryDistricts(q.province).then(rows=>{if(active)setMore(rows.map(r=>r.district));}).catch(()=>{});
    return ()=>{active=false};
  },[q.province]);
  const districts=[...new Set([...courses.filter(r=>r.province===q.province).map(r=>r.name),...more])].sort((a,b)=>a.localeCompare(b,'ko'));
  return <Modal visible animationType="slide" onRequestClose={cancel}>
    <SafeAreaView style={st.screen}><View style={st.top}><Text accessibilityRole="header" style={s.label}>여행 지역 선택</Text><Chip label="닫기" press={cancel}/></View>
      <ScrollView contentContainerStyle={st.body}><Label>어디로 떠날까요?</Label><View style={s.row}>
        {['',...provinceNames].map(p=><Chip key={p} label={p||'전국'} chosen={p===q.province} press={()=>set({...q,province:p,district:''})}/>)}</View>
        {!!q.province&&<><Label>시·군·구</Label><View style={s.row}>{['',...districts].map(d=><Chip key={d} label={d||q.province+' 전체'} chosen={q.district===d} press={()=>set({...q,district:d})}/>)}</View></>}
        <Label>여행 카테고리</Label><View style={s.row}>{themes.map(t=><Chip key={t} label={t} chosen={t===q.theme} press={()=>set({...q,theme:t,extra:q.extra===t?'':q.extra})}/>)}</View>
        <Label>함께 볼 테마</Label><View style={s.row}>{['',...themes.filter(t=>t!==q.theme)].map(t=><Chip key={t} label={t||'제한 없음'} a11y={'추가 테마 '+(t||'제한 없음')} chosen={t===q.extra} press={()=>set({...q,extra:t})}/>)}</View>
        <Label>정렬</Label><View style={s.row}>{sorts.map(t=><Chip key={t} label={t} chosen={t===q.order} press={()=>set({...q,order:t})}/>)}</View>
        <Text style={st.text}>인기순은 실제 후기의 별점 합계, 최신 등록순은 앱에 수록한 날짜를 기준으로 해요.</Text>
      </ScrollView><View style={st.bottom}><Button label="여행지 보기" onPress={()=>apply(q)}/></View>
    </SafeAreaView></Modal>;
}
const st=StyleSheet.create({
  screen:{flex:1,backgroundColor:colors.paper},top:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',padding:14},
  body:{gap:13,padding:18,maxWidth:720,width:'100%',alignSelf:'center'},bottom:{padding:12},chip:{minHeight:40,paddingVertical:7,paddingHorizontal:12,justifyContent:'center',borderWidth:1,borderColor:colors.pale,borderRadius:16,backgroundColor:'#FAF9F5'},
  chosen:{backgroundColor:colors.ink},text:{fontSize:14,color:colors.muted},
});


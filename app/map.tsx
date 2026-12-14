import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocalSearchParams,useFocusEffect, useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { FlatList, Image, Keyboard, Linking, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NationalMap from '../src/national-map';
import {MapDrawer} from '../src/map-drawer';
import { courses, featuredCourse, provinceNames } from '../src/courses';
import { filters, districtById, inBounds, provinceLabels, spots, spotById, type Bounds, type Camera, type Filter, type Focus } from '../src/atlas-data';
import { useAccount } from '../src/account';
import { useMapJournal } from '../src/map-memory';
import { isDemo, listReviews } from '../src/review-store';
import { colors, s } from '../src/ui';

type Mode='여행 지도'|'찜한 장소'|'방문한 지역';
type PickKind='province'|'district'|'place';
type Row={kind:PickKind;id:string;name:string;sub:string};
let lastCamera:Camera|null=null;
const modes:Mode[]=['여행 지도','찜한 장소','방문한 지역'];
const trim=(value:string)=>value.toLowerCase().replace(/\s+/g,'');
const spotRows:Row[]=spots.map(p=>({kind:'place',id:p.id,name:p.name,sub:p.district.replace('-',' ')+' · '+p.category}));
const districtRows:Row[]=courses.map(c=>({kind:'district',id:c.id,name:c.name,sub:provinceLabels[c.province]}));

function Action({label,onPress,primary=false,selected,small=false}:{label:string;onPress:()=>void;primary?:boolean;selected?:boolean;small?:boolean}){
  return <Pressable accessibilityRole="button" accessibilityState={{selected}} onPress={onPress}
    style={({pressed})=>[st.action,small&&st.smallAction,(primary||selected)&&st.green,pressed&&s.dim]}>
    <Text style={[st.actionText,(primary||selected)&&st.white]}>{label}</Text></Pressable>;
}

export default function MapScreen(){
  const router=useRouter();
  const {height,fontScale}=useWindowDimensions();
  const {user,entry}=useAccount();
  const {journal,toggle}=useMapJournal(user?.id??(entry==='demo'?'demo':'guest'));
  const [savedExtras,setSavedExtras]=useState<Row[]>([]);
  const [mode,setMode]=useState<Mode>('여행 지도');
  const [category,setCategory]=useState<Filter>('전체');
  const [selection,setSelection]=useState<{kind:PickKind;id:string}|null>(null);
  const [command,setCommand]=useState<Focus|null>(null);
  const sequence=useRef(0);
  const initial=useRef(lastCamera);
  const camera=useRef(lastCamera);
  const [lookup,setLookup]=useState<'query'|'area'|null>(null);
  const [drawerOpen,setDrawerOpen]=useState(false);
  const [stageHeight,setStageHeight]=useState(0);
  const [area,setArea]=useState<Bounds|null>(null);
  const [query,setQuery]=useState('');
  const [notice,setNotice]=useState('');
  const [locating,setLocating]=useState(false);
  const [expanded,setExpanded]=useState(false);
  const [stats,setStats]=useState<{count:number;average:string}|null>(null);
  const [failed,setFailed]=useState(false);
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    let active=true;
    const ids=journal.saved.filter(id=>!spotById.has(id)&&!districtById.has(id));
    if(mode==='찜한 장소'&&ids.length){
      import('../src/discovery-db').then(db=>db.discoveryNames(ids)).then(names=>{
        if(active)setSavedExtras([...names].map(([id,name])=>({id,name,sub:'여행지 탐색',kind:'place'})));
      }).catch(()=>{if(active)setNotice('저장한 여행지 이름을 불러오지 못했어요.');});
    }else setSavedExtras([]);
    return ()=>{active=false;};
  },[mode,journal.saved]);
  const selectedPlace=selection?.kind==='place'?spotById.get(selection.id):undefined;
  const district=districtById.get(selectedPlace?.district??(selection?.kind==='district'?selection.id:''));
  const region=district?featuredCourse(district.id):undefined;
  const province=district?.province??(selection?.kind==='province'?selection.id:'');
  const reviewId=selectedPlace?.id??region?.id??district?.id;
  const reviewType=selectedPlace?'place':'region';
  const available=useMemo(()=>spots.filter(p=>category==='전체'||p.category===category),[category]);
  const visibleDistricts=useMemo(()=>new Set(available.map(p=>p.district)),[available]);
  useFocusEffect(useCallback(()=>{
    let active=true;setStats(null);setFailed(false);
    if(reviewId)listReviews({type:reviewType,id:reviewId}).then(rows=>{
      if(active)setStats({count:rows.length,average:rows.length?(rows.reduce((v,r)=>v+r.rating,0)/rows.length).toFixed(1):''});
    }).catch(()=>{if(active)setFailed(true);});
    return ()=>{active=false;};
  },[reviewId,reviewType,retry]));
  function focus(kind:Focus['kind'],id?:string,lat?:number,lng?:number){setCommand({kind,id,lat,lng,seq:++sequence.current});}
  function pick(kind:PickKind,id:string){
    Keyboard.dismiss();setMode('여행 지도');setQuery('');setNotice('');setSelection({kind,id});setExpanded(false);
    setLookup(null);setDrawerOpen(kind==='province');focus(kind,id);
  }
  const {districtId}=useLocalSearchParams<{districtId?:string}>();
  useEffect(()=>{
    if(districtId&&districtById.has(districtId)){setCategory('전체');pick('district',districtId);}
  },[districtId]);
  function reset(){
    setSelection(null);setExpanded(false);setDrawerOpen(false);setLookup(null);setQuery('');setNotice('');focus('country');
  }
  function changeMode(value:Mode){setMode(value);setLookup(null);setQuery('');setNotice('');Keyboard.dismiss();}
  function changeCategory(value:Filter){
    setCategory(value);setSelection(null);setLookup(null);setQuery('');setNotice('');setExpanded(false);setDrawerOpen(false);
  }
  function openDetail(reviews=false){
    if(selectedPlace)router.push({pathname:'/place/[id]',params:{id:selectedPlace.id,from:'map',reviews:reviews?'1':''}});
    else if(region)router.push({pathname:'/region/[id]',params:{id:region.id,from:'map'}});
    else if(district)router.push({pathname:'/course/[id]',params:{id:district.id}});
  }
  async function record(field:'saved'|'visited',id:string){
    if(!isDemo&&!user){router.push('/login');return;}
    try{await toggle(field,id);setNotice('');}catch{setNotice('기록을 저장하지 못했어요. 다시 시도해 주세요.');}
  }
  async function locate(){
    if(locating)return;
    setLocating(true);setNotice('');
    try{
      const p=await Location.requestForegroundPermissionsAsync();
      if(!p.granted){setNotice('위치 권한이 꺼져 있어요. 지역명으로 검색할 수 있어요.');return;}
      const {coords}=await Location.getCurrentPositionAsync({accuracy:Location.Accuracy.Balanced});
      if(coords.latitude<32.8||coords.latitude>38.8||coords.longitude<124.4||coords.longitude>132.1){setNotice('현재 위치가 국내 여행 지도 범위 밖이에요.');return;}
      setSelection(null);setLookup(null);focus('location',undefined,coords.latitude,coords.longitude);
    }catch{setNotice('현재 위치를 확인하지 못했어요. 다시 시도해 주세요.');}finally{setLocating(false);}
  }
  function areaSearch(){setArea(camera.current);setLookup('area');setQuery('');setNotice('');}
  const results=useMemo(()=>{
    if(mode==='찜한 장소')return [...districtRows.filter(row=>journal.saved.includes(row.id)),...spotRows.filter(row=>journal.saved.includes(row.id)),...savedExtras];
    if(!lookup)return [];
    const q=trim(query);
    if(lookup==='area')return spotRows.filter(r=>{const p=spotById.get(r.id)!;return area&&inBounds(p,area)&&(category==='전체'||p.category===category);});
    const provinces=provinceNames.filter(name=>available.some(p=>districtById.get(p.district)?.province===name)).map(id=>({kind:'province' as const,id,name:id,sub:provinceLabels[id]}));
    if(!q)return provinces;
    return [...provinces,...districtRows.filter(r=>visibleDistricts.has(r.id)),...spotRows.filter(r=>category==='전체'||spotById.get(r.id)?.category===category)]
      .filter(r=>trim(r.name+' '+r.sub+' '+(r.kind==='place'?spotById.get(r.id)?.address??'':'')).includes(q)||trim(r.sub+' '+r.name).includes(q));
  },[mode,lookup,query,province,category,area,journal.saved,available,visibleDistricts,savedExtras]);
  const listOpen=mode==='찜한 장소'||lookup!==null;
  const showDrawer=mode==='여행 지도'&&!listOpen;
  const peek=Math.min(148,Math.max(112,Math.round(stageHeight*0.37)));
  const full=Math.max(peek,Math.round(stageHeight*0.78));
  const drawerCourse=district??districtById.get('경북-경주시');
  const title=selectedPlace?.name??(district?provinceLabels[district.province]+' '+district.name:'경상북도 경주');
  const sheetImage=(district?.id==='경북-경주시'||!district)?require('../assets/gyeongju.jpg'):district.id==='강원-강릉시'?require('../assets/anmok.jpg'):null;
  const direction=selectedPlace?'https://map.kakao.com/link/to/'+encodeURIComponent(selectedPlace.name)+','+selectedPlace.lat+','+selectedPlace.lng:'';
  const openRecommended=()=>router.push({pathname:'/region/[id]',params:{id:'gyeongju',from:'map'}});
  const share=async()=>{
    try{if(Platform.OS==='web' && !navigator.share){await navigator.clipboard.writeText(direction);setNotice('지도 링크를 복사했어요.');}
      else await Share.share({message:title+' '+direction});}
    catch{setNotice('지도 링크를 공유하지 못했어요.');}
  };
  return <SafeAreaView edges={['top','left','right']} style={st.page}>
    <View style={st.header}>{height>=640 && <Text accessibilityRole="header" style={st.title}>여행 지도</Text>}
      <View style={st.tabs}>{modes.map(m=><Pressable key={m} accessibilityRole="tab" accessibilityState={{selected:mode===m}}
        onPress={()=>changeMode(m)} style={[st.tab,mode===m&&st.green]}><Text style={[st.tabText,mode===m&&st.white]}>{m}</Text></Pressable>)}</View>
      {mode==='여행 지도'&&<>
        <View style={[st.search,lookup==='query' && {borderColor:colors.primary}]}><Text style={st.glass}>⌕</Text><TextInput accessibilityLabel="지역명 또는 장소명 검색" placeholder="어느 지역으로 떠나볼까요?" placeholderTextColor={colors.muted}
          value={query} onFocus={()=>{setLookup('query');setNotice('');}} onChangeText={v=>{setQuery(v);setLookup('query');}} style={st.input}/>
          {lookup&&<Pressable accessibilityRole="button" accessibilityLabel="검색 닫기" style={st.clear} onPress={()=>{Keyboard.dismiss();setLookup(null);setQuery('');}}><Text>✕</Text></Pressable>}</View>
        <ScrollView horizontal style={{flexGrow:0}} showsHorizontalScrollIndicator={false} contentContainerStyle={st.filters}>{filters.map(f=><Action small key={f} label={f} selected={f===category} onPress={()=>changeCategory(f)}/>)}</ScrollView>
      </>}
    </View>
    <View style={st.body} onLayout={e=>setStageHeight(Math.round(e.nativeEvent.layout.height))}>
      <View style={[StyleSheet.absoluteFill,{bottom:peek}]}>
      <NationalMap category={category} focus={command} selected={selection?.id??''} visited={journal.visited} initial={initial.current}
        onPick={async(k,id)=>pick(k,id)} onMove={async c=>{camera.current=c;lastCamera=c;}} onReset={async()=>reset()}/>
      </View>
      {mode==='여행 지도'&&!listOpen&&<View style={st.tools} pointerEvents="box-none">
        <Action small label="현 지도에서 검색" onPress={areaSearch}/><Action small label={locating?'확인 중…':'◎ 내 위치'} onPress={()=>void locate()}/>
      </View>}
      {listOpen&&<View style={st.overlay}><View style={st.row}>
        <Text accessibilityRole="header" style={st.h2}>{mode==='찜한 장소'?'찜한 장소':lookup==='area'?'현 지도 검색 결과':query?'검색 결과':'지역 선택'}</Text>
        <Text style={st.meta}>{results.length}개</Text></View>
        <FlatList data={results} keyboardShouldPersistTaps="handled" keyExtractor={r=>r.kind+r.id} ListEmptyComponent={<Text style={st.info}>{mode==='찜한 장소'?'아직 저장한 장소가 없어요.':'해당 조건에 등록된 장소가 없어요.'}</Text>}
          renderItem={({item})=><Pressable accessibilityRole="button" accessibilityLabel={item.sub+' '+item.name} style={st.result} onPress={()=>{if(item.kind==='place'&&!spotById.has(item.id)){router.push({pathname:'/place/[id]',params:{id:item.id,from:'map'}});return;}if(mode==='찜한 장소')setCategory('전체');pick(item.kind,item.id);}}>
            <View style={st.flex}><Text style={st.meta}>{item.sub}</Text><Text style={st.name}>{item.name}</Text></View><Text style={st.glass}>›</Text></Pressable>}/>
        {mode==='여행 지도'&&<Action label="지도로 돌아가기" onPress={()=>{Keyboard.dismiss();setLookup(null);setQuery('');}}/>}
      </View>}
      {mode==='방문한 지역'&&<ScrollView style={st.overlay} contentContainerStyle={{gap:14}}>
        <Text style={st.h2}>나의 대한민국 여행 기록</Text><Text style={st.stat}>{journal.visited.length} / {provinceNames.length}</Text>
        <Text style={st.meta}>전국 여행 달성률 {(journal.visited.length/provinceNames.length*100).toFixed(1)}% · 이 기기에 저장</Text>
        <View style={st.track}><View style={[st.fill,{width:(journal.visited.length/provinceNames.length*100)+'%' as `${number}%`}]}/></View>
        <Text style={st.info}>다녀온 시도를 눌러 기록하세요.</Text>
        <View style={st.wrap}>{provinceNames.map(p=><Action key={p} label={p} selected={journal.visited.includes(p)} onPress={()=>void record('visited',p)}/>)}</View>
      </ScrollView>}
    {showDrawer&&stageHeight>0&&<MapDrawer peek={peek} full={full} open={drawerOpen} setOpen={setDrawerOpen}>
      {!drawerOpen && !selectedPlace && selection?.kind!=='province' && category==='전체'?
        <Pressable style={[st.row,{minHeight:48}]} accessibilityRole="button" accessibilityLabel={district?'동네 코스 보기':'경주 상세보기'}
          onPress={()=>district?openDetail():openRecommended()}>
          {sheetImage&&<Image source={sheetImage} style={[st.thumb,peek<136 && {width:48,height:48}]} accessible={false}/>}
          <View style={st.flex}>
            <Text style={st.meta}>{district?'동네 코스 보기':'추천 여행지'}</Text>
            <Text style={st.h2}>{title}</Text>
            {peek>=136 && fontScale<=1.1 && <Text style={st.info} numberOfLines={1}>{district?district.stops.map(p=>p.name).join(' → '):'대릉원과 황리단길을 걷는 역사 산책'}</Text>}
          </View>
          <Text style={st.glass}>›</Text>
        </Pressable>:
      !selection&&category!=='전체'?<View style={st.row}><Text style={st.h2}>{category} {available.length}곳</Text><Action label="장소 목록 보기" onPress={()=>{setArea({south:32,north:40,west:124,east:133});setLookup('area');}}/></View>:
      selection?.kind==='province'?<><Text accessibilityRole="header" style={st.h2}>{province} 시군구</Text>
        {districtRows.filter(r=>districtById.get(r.id)?.province===province&&visibleDistricts.has(r.id)).map(r=>
          <Pressable key={r.id} accessibilityRole="button" accessibilityLabel={r.sub+' '+r.name} style={st.result} onPress={()=>pick('district',r.id)}>
            <Text style={st.name}>{r.name}</Text><Text style={st.glass}>›</Text></Pressable>)}</>:
      <><View style={st.row}>
        {sheetImage&&!selectedPlace&&<Image source={sheetImage} style={st.thumb} accessibilityLabel="지역 풍경"/>}
        <View style={st.flex}><Text style={st.meta}>{selectedPlace?selectedPlace.district.replace('-',' ')+' · '+selectedPlace.category:district?'선택한 여행지':'추천 여행지'}</Text>
          <Text style={st.h2}>{title}</Text><Text style={st.info} numberOfLines={expanded?undefined:2}>{selectedPlace?.intro??region?.area??(district?district.stops.map(p=>p.name).join(' → '):'대릉원과 황리단길을 걷는 역사 산책')}</Text>
        </View>
        {selectedPlace&&<Action small label={journal.saved.includes(selectedPlace.id)?'♥ 저장됨':'♡ 저장'} selected={journal.saved.includes(selectedPlace.id)} onPress={()=>void record('saved',selectedPlace.id)}/>}
      </View>
      {!!reviewId&&<Text style={st.meta}>{stats?(stats.average?'★ '+stats.average+' · ':'')+(isDemo?'기기 후기 ':'여행 후기 ')+stats.count+'개':failed?'후기를 불러오지 못했어요.':'후기 확인 중…'}</Text>}
      {failed&&<Action small label="후기 다시 확인" onPress={()=>setRetry(n=>n+1)}/>}
      {selectedPlace&&<View style={st.wrap}><Action small label="길찾기" onPress={()=>void Linking.openURL(direction).catch(()=>setNotice('지도를 열지 못했어요.'))}/>
        <Action small label="후기" onPress={()=>openDetail(true)}/><Action small label="공유" onPress={()=>void share()}/>
        <Action small label={expanded?'접기':'더 보기'} onPress={()=>setExpanded(!expanded)}/></View>}
      {expanded&&selectedPlace&&<Text style={st.info}>{selectedPlace.address??'주소는 방문 전 확인해 주세요.'}</Text>}
      {district&&!selectedPlace&&category==='전체'&&region&&<Action label="공공데이터 동네 코스" small onPress={()=>router.push({pathname:'/course/[id]',params:{id:district.id,from:'map'}})}/>}
      <Action primary label={selectedPlace?'장소 상세보기':district?'동네 코스 보기':'경주 상세보기'} onPress={()=>district?openDetail():openRecommended()}/>
      {selectedPlace&&district&&<Action small label="동네 코스 보기" onPress={()=>router.push({pathname:'/course/[id]',params:{id:district.id,from:'map'}})}/>}
      {drawerOpen&&drawerCourse&&<><Text style={st.meta}>{drawerCourse.name} 동네 코스</Text>
        {drawerCourse.stops.map((stop,i)=><Text key={stop.name} style={st.info}>{i+1}. {stop.name}</Text>)}</>}
      </>}
    </MapDrawer>}
    </View>
    {!!notice&&<Text accessibilityLiveRegion="polite" style={st.notice}>{notice}</Text>}
  </SafeAreaView>;
}
const st=StyleSheet.create({
  page:{flex:1,backgroundColor:colors.paper},header:{paddingHorizontal:16,paddingTop:8,paddingBottom:8,gap:7,backgroundColor:colors.paper},
  title:{fontSize:26,fontWeight:'700',letterSpacing:-1.2,color:colors.ink},tabs:{flexDirection:'row',padding:3,borderRadius:14,backgroundColor:colors.tint},
  tab:{flex:1,minHeight:48,alignItems:'center',justifyContent:'center',borderRadius:11,paddingHorizontal:2},tabText:{fontSize:14,fontWeight:'700',color:colors.primary},
  green:{backgroundColor:colors.primary,borderColor:colors.primary},white:{color:colors.paper},search:{flexDirection:'row',alignItems:'center',paddingHorizontal:12,borderWidth:1,borderColor:colors.line,borderRadius:14,backgroundColor:colors.surface},
  input:{minHeight:48,flex:1,fontSize:15,color:colors.ink,paddingHorizontal:8},glass:{fontSize:24,color:colors.primary},clear:{minHeight:48,minWidth:48,alignItems:'center',justifyContent:'center'},
  filters:{gap:6},action:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.line,borderRadius:13,paddingHorizontal:12,minHeight:48,paddingVertical:7,justifyContent:'center',alignItems:'center'},
  smallAction:{minHeight:48,paddingHorizontal:11,borderRadius:20},actionText:{fontSize:14,fontWeight:'700',color:colors.primary},body:{flex:1,minHeight:110,overflow:'hidden'},
  tools:{position:'absolute',left:8,right:8,top:8,flexDirection:'row',justifyContent:'center',gap:6},overlay:{...StyleSheet.absoluteFill,backgroundColor:colors.paper,padding:14},
  row:{flexDirection:'row',gap:9,alignItems:'center',justifyContent:'space-between'},wrap:{flexDirection:'row',flexWrap:'wrap',gap:6},flex:{flex:1,gap:3},
  h2:{color:colors.ink,fontWeight:'700',fontSize:20},meta:{color:colors.muted,fontSize:12,fontWeight:'600'},info:{color:colors.muted,fontSize:14,lineHeight:20},
  result:{minHeight:60,flexDirection:'row',alignItems:'center',paddingVertical:8,borderBottomWidth:1,borderColor:colors.line},name:{fontSize:16,fontWeight:'700',color:colors.ink},
  thumb:{width:65,height:65,borderRadius:12,backgroundColor:colors.pale},
  notice:{paddingHorizontal:14,paddingVertical:5,color:colors.ink,backgroundColor:colors.sand},stat:{fontSize:32,fontWeight:'700',color:colors.primary},
  track:{height:7,borderRadius:5,backgroundColor:colors.line},fill:{height:7,borderRadius:5,backgroundColor:colors.success},
});


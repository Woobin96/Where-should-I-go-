import {useCallback,useEffect,useRef,useState} from 'react';
import {AccessibilityInfo,ActivityIndicator,Animated,FlatList,Image,Modal,Platform,Pressable,ScrollView,Share,Text,View} from 'react-native';
import {useFocusEffect,useLocalSearchParams,useRouter} from 'expo-router';
import {SafeAreaView} from 'react-native-safe-area-context';
import {TravelCards} from '../src/travel-cards';
import Svg from 'react-native-svg';
import {Shuffle} from '../src/icons';
import {useTrip} from '../src/trip';
import {areas,durations,type Options} from '../src/random-model';
import {pool,Summary} from '../src/random-summary';
import {themes} from '../src/discovery-query';
import {useMapJournal} from '../src/map-memory';
import {isDemo} from '../src/review-store';
import {Button,Chip,colors,Copy,Heading,Label,s} from '../src/ui';
import {type} from '../src/theme';

function Deck({progress}:{progress:Animated.Value}){
  return <View accessible={false} style={{height:134,alignItems:'center',justifyContent:'center'}}>
    {[-1,1,0].map(i=><Animated.View key={i} style={{position:'absolute',width:80,height:104,borderRadius:13,
      backgroundColor:i===1?colors.gold:i?colors.visited:colors.paper,alignItems:'center',justifyContent:'center',
      transform:[{translateX:progress.interpolate({inputRange:[0,.28,.6,.86,1],outputRange:[32,-54,54,-25,32].map(x=>i*x)})},
        {translateY:progress.interpolate({inputRange:[0,.3,.65,1],outputRange:[6,15,-6,6].map(x=>i?x:-x)})},
        {rotate:progress.interpolate({inputRange:[0,.5,1],outputRange:[16*i+'deg',-22*i+'deg',16*i+'deg']})}]}}>
      {!i&&<Image source={require('../assets/mark.png')} style={{width:62,height:62,tintColor:colors.primary}}/>}
    </Animated.View>)}
  </View>;
}
export default function RandomScreen(){
  const {owner}=useTrip();
  return <Draw key={owner}/>;
}
function Draw(){
  const router=useRouter();
  const {roll}=useLocalSearchParams<{roll?:string}>();
  const {owner,archive,result,options:q,hand,start,send,commit,saving,select,reload}=useTrip();
  const {journal,toggle}=useMapJournal(owner);
  const scroll=useRef<React.ElementRef<typeof ScrollView>>(null);
  const [history,show]=useState(false);
  const [notice,say]=useState('');
  const [problem,setProblem]=useState<'EMPTY'|'ERROR'|null>(null);
  const progress=useRef(new Animated.Value(0)).current;
  const fade=useRef(new Animated.Value(1)).current;
  const auto=useRef(false);
  const phase=archive===undefined?'LOADING':archive===null?'ERROR':hand?.phase??problem??(result?'RESULT':'IDLE');
  const top=()=>scroll.current?.scrollTo({y:0,animated:false});
  function draw(){
    if(!archive||hand||saving)return;
    say('');top();
    try{
      const next=start(pool);
      setProblem(next===null?'EMPTY':null);
    }catch{setProblem('ERROR');}
  }
  useEffect(()=>{
    if(roll==='1'&&archive&&!auto.current&&!saving){
      auto.current=true;router.setParams({roll:undefined});
      if(!hand)draw();
    }
  },[archive,roll,saving,hand]);
  useFocusEffect(useCallback(()=>{
    if(!result)return;
    let live=true;
    fade.setValue(1);
    AccessibilityInfo.isReduceMotionEnabled().then(reduce=>{
      if(!live||reduce)return;
      fade.setValue(.5);
      Animated.timing(fade,{toValue:1,duration:170,useNativeDriver:Platform.OS!=='web'}).start();
    }).catch(()=>{});
    return ()=>{live=false;fade.stopAnimation();};
  },[result,fade]));
  function change(patch:Partial<Options>={}){
    if(saving)return;
    if(hand||result)top();
    select(null,{...q,...patch});setProblem(null);say('');
  }
  function group<T extends string>(title:string,values:readonly T[],selected:T[],pick:(t:T)=>void){
    return <View style={s.group}><Label>{title}</Label><View style={s.row}>
      {values.map(t=><Chip key={t} label={t} selected={selected.includes(t)} onPress={()=>pick(t)}/>)}
    </View></View>;
  }
  async function share(id:string){
    const message='어디가지? '+id.replace('-',' ')+' 여행 어때요? https://map.kakao.com/link/search/'+encodeURIComponent(id.replace('-',' '));
    try{
      if(Platform.OS!=='web')await Share.share({message});
      else if(navigator.share)await navigator.share({text:message});
      else{await navigator.clipboard.writeText(message);say('여행지 링크를 복사했어요.');}
    }catch(e){if((e as Error).name!=='AbortError')say('공유하지 못했어요. 다시 시도해 주세요.');}
  }
  const saved=result&&journal.saved.includes(result.id);
  const rolling=!!hand&&phase!=='AWAITING_SELECTION';
  return <SafeAreaView style={s.safe} edges={['top','left','right']}>
    <ScrollView ref={scroll} contentContainerStyle={{padding:16,paddingBottom:36}}>
      <View style={s.page}>
        <View style={[s.row,{justifyContent:'space-between',alignItems:'center'}]}><Heading>Random</Heading>
          {!rolling&&archive?<Chip label="추천 이력" selected={false} onPress={()=>{say('');show(true);}}/>:<View style={{height:48}}/>}</View>
        {!history&&!!notice&&<Text accessibilityLiveRegion="polite" style={s.eyebrow}>{notice}</Text>}
        {archive===undefined?<ActivityIndicator accessibilityLabel="추천 이력 불러오는 중"/>:
        archive===null?<><Copy>이력을 읽지 못했어요.</Copy><Button label="다시 시도" onPress={reload}/></>:
        phase==='ERROR'?<><Copy>{hand?'선택한 카드를 저장하지 못했어요. 기기 저장 공간을 확인해 주세요.':'카드를 준비하지 못했어요.'}</Copy>
          <Button label="다시 시도" onPress={()=>hand?send(hand,'retry'):draw()}/>
          {!hand&&<Button quiet label="여행 조건 변경" onPress={()=>change()}/>}</>:
        hand?<><TravelCards key={hand.sessionId} hand={hand}/>
          {!rolling&&<Button quiet label="여행 조건 변경" onPress={()=>change()}/>}</>:
        result?<Animated.View key={result.at} style={[s.card,{opacity:fade,transform:[{scale:fade.interpolate({inputRange:[.5,1],outputRange:[.94,1]})}]}]} accessibilityLiveRegion="polite">
          <Label>이번 여행은 여기로!</Label>
          <Summary id={result.id} options={q}/>
          <Button label="이 지역 둘러보기" onPress={()=>router.push({pathname:'/region/[id]',params:{id:result.id,from:'random',duration:q.duration,styles:q.styles.join(',')}})}/>
          <Button quiet label="다른 카드 뽑기" onPress={draw}/>
          <View style={s.row}><Chip label={saved?'♥ 찜 취소':'♡ 찜하기'} selected={!!saved} onPress={()=>{
            if(!isDemo&&owner==='guest')return router.push('/login');
            void toggle('saved',result.id).catch(()=>say('찜을 저장하지 못했어요. 다시 눌러 주세요.'));
          }}/><Chip label="공유하기" selected={false} onPress={()=>share(result.id)}/>
          <Chip label="여행 조건 변경" selected={false} onPress={()=>change()}/></View>
        </Animated.View>:<>
          <View style={[s.card,{backgroundColor:colors.primary,alignItems:'center',gap:6,paddingBottom:24}]}>
            <Deck progress={progress}/>
            <Text style={[type.h2,{color:colors.paper,textAlign:'center'}]}>어디든 좋아, 떠나볼까?</Text>
            <Text style={[type.body,{color:colors.pale,textAlign:'center',lineHeight:21}]}>오늘 당신의 여행지는 어떤 카드에 숨어 있을까요?</Text>
          </View>
          {phase==='EMPTY'&&<Copy>맞는 여행지가 없어요. 지역을 전국으로 넓히거나 기간과 스타일을 해제해 보세요.</Copy>}
          {group('여행 지역',Object.keys(areas) as Options['area'][],[q.area],area=>change({area}))}
          {group('여행 기간',durations,[q.duration],duration=>change({duration}))}
          {group('여행 스타일 · 복수 선택',['상관없음',...themes] as const,q.styles.length?q.styles:['상관없음'],t=>change({styles:t==='상관없음'?[]:q.styles.includes(t)?q.styles.filter(x=>x!==t):[...q.styles,t]}))}
          <Text style={s.eyebrow}>기간은 하루 3곳 기준으로 추천해요. 숙박 일정은 직접 계획해 주세요.</Text>
        </>}
      </View>
    </ScrollView>
    {archive&&!hand&&phase!=='ERROR'&&!result&&<View style={{padding:16,paddingTop:8}}>
      <Pressable accessibilityRole="button" accessibilityLabel="여행 카드 섞기" onPress={draw} style={({pressed})=>[s.button,s.row,pressed&&s.dim]}>
        <Svg width={22} height={22} viewBox="0 0 24 24"><Shuffle color={colors.paper}/></Svg><Text style={s.buttonText}>여행 카드 섞기</Text>
      </Pressable></View>}
    {history&&archive&&<Modal visible onRequestClose={()=>show(false)}><SafeAreaView style={[s.safe,{padding:16,gap:16}]}>
      <View style={[s.row,{justifyContent:'space-between'}]}><Heading>추천 이력</Heading><Button quiet label="닫기" onPress={()=>show(false)}/></View>
      {!!notice&&<Copy>{notice}</Copy>}
      <FlatList data={archive.history} keyExtractor={v=>String(v.at)} ListEmptyComponent={<Copy>아직 추천 이력이 없어요.</Copy>}
        renderItem={({item:v})=><View style={[s.card,{marginBottom:12}]}>
          <Pressable accessibilityRole="button" disabled={saving} onPress={()=>{select(v);say('');show(false);setProblem(null);top();}}>
            <Label>{v.id.replace('-',' ')} ›</Label><Copy>{new Date(v.at).toLocaleString('ko-KR')}</Copy>
            <Text style={s.eyebrow}>{[v.options.area,v.options.duration,...v.options.styles].join(' · ')}</Text>
          </Pressable>
          <Button quiet label="이력 삭제" disabled={saving} onPress={()=>commit({...archive,history:archive.history.filter(x=>x!==v)}).catch(()=>say('삭제에 실패했어요. 다시 시도해 주세요.'))}/>
        </View>}/>
    </SafeAreaView></Modal>}
  </SafeAreaView>;
}


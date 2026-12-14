import {useCallback,useEffect,useRef,useState} from 'react';
import {AccessibilityInfo,ActivityIndicator,Animated,FlatList,Image,Modal,Platform,Pressable,ScrollView,Share,Text,View} from 'react-native';
import {useFocusEffect,useLocalSearchParams,useRouter} from 'expo-router';
import {SafeAreaView} from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Svg from 'react-native-svg';
import {Shuffle} from '../src/icons';
import {useTrip} from '../src/trip';
import {areas,choose,durations,type Options} from '../src/random-model';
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
  const {owner,archive,result,options:q,commit,saving,select,reload}=useTrip();
  const {journal,toggle}=useMapJournal(owner);
  const scroll=useRef<React.ElementRef<typeof ScrollView>>(null);
  const [history,show]=useState(false);
  const [notice,say]=useState('');
  const [phase,set]=useState<'idle'|'animating'|'empty'|'error'>('idle');
  const progress=useRef(new Animated.Value(0)).current;
  const fade=useRef(new Animated.Value(1)).current;
  const busy=useRef(false),epoch=useRef(0),auto=useRef(false);
  useFocusEffect(useCallback(()=>{
    set('idle');
    return ()=>{epoch.current++;busy.current=false;progress.stopAnimation();fade.stopAnimation();fade.setValue(1);};
  },[progress,fade]));
  const top=()=>scroll.current?.scrollTo({y:0,animated:false});
  async function draw(){
    if(!archive||busy.current||saving)return;
    busy.current=true;
    const ticket=++epoch.current;
    say('');top();progress.setValue(0);set('animating');
    if(Platform.OS!=='web')void Haptics.selectionAsync().catch(()=>{});
    try{
      const pick=choose(pool,q,archive);
      if(!pick){set('empty');return;}
      const reduced=await AccessibilityInfo.isReduceMotionEnabled().catch(()=>true);
      if(ticket!==epoch.current)return;
      const native=Platform.OS!=='web';
      if(!reduced){
        await new Promise<void>(done=>Animated.timing(progress,{toValue:1,duration:1060,useNativeDriver:native}).start(()=>done()));
        if(ticket!==epoch.current)return;
      }
      await commit(pick.archive,pick.entry);
      if(ticket!==epoch.current)return;
      say(pick.total===1?'이 조건에서 추천할 수 있는 지역은 한 곳이에요.':pick.reset?'모든 후보를 둘러봐서 새로 시작했어요.':'');
      set('idle');
      if(!reduced){fade.setValue(0);Animated.timing(fade,{toValue:1,duration:180,useNativeDriver:native}).start();}
    }catch{if(ticket===epoch.current)set('error');}
    finally{if(ticket===epoch.current)busy.current=false;}
  }
  useEffect(()=>{
    if(roll==='1'&&archive&&!auto.current&&!saving){auto.current=true;router.setParams({roll:undefined});void draw();}
  },[archive,roll,saving]);
  function change(patch:Partial<Options>={}){
    select(null,{...q,...patch});set('idle');say('');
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
  const rolling=phase==='animating';
  return <SafeAreaView style={s.safe} edges={['top','left','right']}>
    <ScrollView ref={scroll} contentContainerStyle={{padding:16,paddingBottom:36}}>
      <View style={s.page}>
        <View style={[s.row,{justifyContent:'space-between',alignItems:'center'}]}><Heading>Random</Heading>
          {!rolling&&archive&&<Chip label="추천 이력" selected={false} onPress={()=>{say('');show(true);}}/>}</View>
        {!history&&!!notice&&<Text accessibilityLiveRegion="polite" style={s.eyebrow}>{notice}</Text>}
        {archive===undefined?<ActivityIndicator accessibilityLabel="추천 이력 불러오는 중"/>:
        archive===null?<><Copy>이력을 읽지 못했어요.</Copy><Button label="다시 시도" onPress={reload}/></>:
        rolling?<View style={[s.card,{backgroundColor:colors.primary,paddingVertical:64}]}>
          <Deck progress={progress}/><Text accessibilityLiveRegion="polite" style={s.buttonText}>{saving?'추천을 저장하고 있어요':'여행 카드를 섞고 있어요'}</Text></View>:
        phase==='error'?<><Copy>추천을 저장하지 못했어요. 기기 저장 공간을 확인해 주세요.</Copy><Button label="다시 시도" onPress={draw}/><Button quiet label="조건 변경" onPress={()=>change()}/></>:
        result&&phase!=='empty'?<Animated.View key={result.at} style={[s.card,{opacity:fade}]} accessibilityLiveRegion="polite">
          <Summary id={result.id} options={q}/>
          <Button label="이 지역 둘러보기" onPress={()=>router.push({pathname:'/region/[id]',params:{id:result.id,from:'random',duration:q.duration,styles:q.styles.join(',')}})}/>
          <Button quiet label="다른 여행지 뽑기" onPress={draw}/>
          <View style={s.row}><Chip label={saved?'♥ 찜 취소':'♡ 찜하기'} selected={!!saved} onPress={()=>{
            if(!isDemo&&owner==='guest')return router.push('/login');
            void toggle('saved',result.id).catch(()=>say('찜을 저장하지 못했어요. 다시 눌러 주세요.'));
          }}/><Chip label="공유하기" selected={false} onPress={()=>share(result.id)}/>
          <Chip label="조건 변경" selected={false} onPress={()=>change()}/></View>
        </Animated.View>:<>
          <View style={[s.card,{backgroundColor:colors.primary,alignItems:'center',gap:6,paddingBottom:24}]}>
            <Deck progress={progress}/>
            <Text style={[type.h2,{color:colors.paper,textAlign:'center'}]}>어디든 좋아, 떠나볼까?</Text>
            <Text style={[type.body,{color:colors.pale,textAlign:'center'}]}>당신의 다음 여행지를 찾아드릴게요.</Text>
          </View>
          {phase==='empty'&&<Copy>맞는 여행지가 없어요. 지역을 전국으로 넓히거나 기간과 스타일을 해제해 보세요.</Copy>}
          {group('여행 지역',Object.keys(areas) as Options['area'][],[q.area],area=>change({area}))}
          {group('여행 기간',durations,[q.duration],duration=>change({duration}))}
          {group('여행 스타일 · 복수 선택',['상관없음',...themes] as const,q.styles.length?q.styles:['상관없음'],t=>change({styles:t==='상관없음'?[]:q.styles.includes(t)?q.styles.filter(x=>x!==t):[...q.styles,t]}))}
          <Text style={s.eyebrow}>기간은 하루 3곳 기준으로 추천해요. 숙박 일정은 직접 계획해 주세요.</Text>
        </>}
      </View>
    </ScrollView>
    {archive&&!rolling&&phase!=='error'&&(!result||phase==='empty')&&<View style={{padding:16,paddingTop:8}}>
      <Pressable accessibilityRole="button" accessibilityLabel="나의 여행지 뽑기" onPress={draw} style={({pressed})=>[s.button,s.row,pressed&&s.dim]}>
        <Svg width={22} height={22} viewBox="0 0 24 24"><Shuffle color={colors.paper}/></Svg><Text style={s.buttonText}>나의 여행지 뽑기</Text>
      </Pressable></View>}
    {history&&archive&&<Modal visible onRequestClose={()=>show(false)}><SafeAreaView style={[s.safe,{padding:16,gap:16}]}>
      <View style={[s.row,{justifyContent:'space-between'}]}><Heading>추천 이력</Heading><Button quiet label="닫기" onPress={()=>show(false)}/></View>
      {!!notice&&<Copy>{notice}</Copy>}
      <FlatList data={archive.history} keyExtractor={v=>String(v.at)} ListEmptyComponent={<Copy>아직 추천 이력이 없어요.</Copy>}
        renderItem={({item:v})=><View style={[s.card,{marginBottom:12}]}>
          <Pressable accessibilityRole="button" disabled={saving} onPress={()=>{select(v);say('');show(false);set('idle');top();}}>
            <Label>{v.id.replace('-',' ')} ›</Label><Copy>{new Date(v.at).toLocaleString('ko-KR')}</Copy>
            <Text style={s.eyebrow}>{[v.options.area,v.options.duration,...v.options.styles].join(' · ')}</Text>
          </Pressable>
          <Button quiet label="이력 삭제" disabled={saving} onPress={()=>commit({...archive,history:archive.history.filter(x=>x!==v)}).catch(()=>say('삭제에 실패했어요. 다시 시도해 주세요.'))}/>
        </View>}/>
    </SafeAreaView></Modal>}
  </SafeAreaView>;
}


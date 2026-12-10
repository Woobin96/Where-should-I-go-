import {memo,useCallback,useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {ActivityIndicator,BackHandler,Pressable,StyleSheet,Text,TextInput,useWindowDimensions,View,VirtualizedList} from 'react-native';
import {Image} from 'expo-image';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect,useRouter} from 'expo-router';
import {useMapJournal} from './map-memory';
import {useAccount} from './account';
import {isDemo,listReviews,watchPlaceReviews} from './review-store';
import {DiscoveryPages} from './discovery-pages';
import {defaults,type Criteria,type PlaceCard,type Theme} from './discovery-query';
import {prepareStats,readDiscoveryPage} from './discovery-db';
import {Chip,ExploreFilters} from './explore-filters';
import {colors,s} from './ui';
import './explore.css';

export const icons:Record<Theme,string>={바다:'🌊',자연:'🌲',맛집:'🍜',캠핑:'⛺',데이트:'💑',액티비티:'🎢',힐링:'♨️',당일치기:'🚗'};
type Session={owner:string;pages:DiscoveryPages;choosing:boolean};
let current:Session|undefined;
export function activeExplore(owner:string){return current?.owner===owner?current:undefined;}
export function startExplore(owner:string,theme:Theme){
  current={owner,pages:new DiscoveryPages(defaults(theme),readDiscoveryPage,prepareStats),choosing:true};return current;
}
export function endExplore(){current=undefined;}

function Skeleton({height}:{height:number}){
  return <View accessible={false} style={[st.slot,{height}]}><View style={st.card}><View style={st.blankCover}/><View style={st.details}>
    <View style={st.line}/><View style={[st.line,{width:'65%'}]}/><View style={[st.line,{width:'80%'}]}/></View></View></View>;
}
const Card=memo(function Card({row,height,saved,press,heart}:{row:PlaceCard;height:number;saved:boolean;press:()=>void;heart:()=>void}){
  const [broken,setBroken]=useState(false);
  const icon=row.themes.split(' · ').find(t=>t!=='당일치기') as Theme|undefined;
  const source=row.photo==='anmok'?require('../assets/anmok.jpg'):row.photo?{uri:row.photo}:null;
  return <View style={[st.slot,{height}]}><View style={st.card}>
    <Pressable accessibilityRole="button" accessibilityLabel={row.name+' 상세 보기'} onPress={press} style={st.hit}>
      <View style={st.cover}>{source&&!broken?<Image source={source} cachePolicy="memory-disk" recyclingKey={row.id} contentFit="cover" style={StyleSheet.absoluteFill} onError={()=>setBroken(true)}/>:
        <><Text style={st.art}>{icons[icon??'당일치기']}</Text><Text style={st.caption}>테마 이미지</Text></>}</View>
      <View style={st.details}><Text style={st.kicker} numberOfLines={1}>{row.province} · {row.district}　{row.kind}</Text>
        <Text style={st.name} numberOfLines={2}>{row.name}</Text><Text style={st.meta} numberOfLines={1}>{row.address}</Text>
        <Text style={st.desc} numberOfLines={2}>{row.intro}</Text><Text style={st.kicker} numberOfLines={1}>{row.themes}</Text>
        <Text style={st.meta}>{row.n?'★ '+(row.points/row.n).toFixed(1)+' · 후기 '+row.n+'개':'평점 없음 · 후기 0개'}</Text></View>
    </Pressable><Pressable accessibilityRole="button" accessibilityLabel={row.name+(saved?' 찜 취소':' 찜하기')} accessibilityState={{selected:saved}} onPress={heart} style={st.heart}>
      <Text style={st.heartText}>{saved?'♥':'♡'}</Text></Pressable></View></View>;
});

export function ExploreScreen({session,close}:{session:Session;close:()=>void}){
  const {pages,owner}=session,router=useRouter(),{user}=useAccount();
  const revision=useSyncExternalStore(pages.subscribe,pages.snapshot,pages.snapshot);
  const [choosing,setChoosing]=useState(session.choosing),[query,setQuery]=useState(pages.criteria.search);
  const [notice,setNotice]=useState('');
  useEffect(()=>watchPlaceReviews(id=>{void listReviews({type:'place',id}).then(rows=>pages.updateRating(id,rows.length,rows.reduce((sum,r)=>sum+r.rating,0))).catch(()=>{});}),[pages]);
  const {journal,toggle}=useMapJournal(owner);
  const list=useRef<InstanceType<typeof VirtualizedList>>(null);
  const height=Math.round(202*Math.max(1,useWindowDimensions().fontScale));
  const restore=useRef(pages.offset), initialIndex=useRef(Math.floor(pages.offset/height));
  const visible=useRef([0,0]);
  const changed=useCallback(({viewableItems}:{viewableItems:ReadonlyArray<{index?:number|null}>})=>{
    const indices=viewableItems.map(v=>v.index).filter((i):i is number=>typeof i==='number');
    if(indices.length){visible.current=[Math.min(...indices),Math.max(...indices)];pages.visible(visible.current[0],visible.current[1]);}
  },[pages]);
  useEffect(()=>{pages.visible(visible.current[0],visible.current[1]);},[revision,pages]);
  function apply(q:Criteria){
    restore.current=0;initialIndex.current=0;visible.current=[0,0];
    list.current?.scrollToOffset({offset:0,animated:false});setQuery(q.search);setChoosing(false);session.choosing=false;
    void pages.reset(q);
  }
  useEffect(()=>{
    if(query===pages.criteria.search||choosing)return;
    const timer=setTimeout(()=>apply({...pages.criteria,search:query}),260);
    return ()=>clearTimeout(timer);
  },[query,choosing,pages]);
  useFocusEffect(useCallback(()=>{
    const sub=BackHandler.addEventListener('hardwareBackPress',()=>{close();return true;});return ()=>sub.remove();
  },[close]));
  const change=()=>setChoosing(true);
  const refresh=async()=>{
    if(pages.loading)return;
    await pages.reset(pages.criteria,true);
    if(pages.error===null)list.current?.scrollToOffset({offset:0,animated:false});
  };
  const cancel=()=>{if(session.choosing)close();else setChoosing(false);};
  return <SafeAreaView style={st.root} edges={['top','left','right']}><View style={st.column}>
    <View style={st.top}><Chip label="‹ 홈" press={close}/><Text accessibilityRole="header" style={s.label}>{pages.criteria.theme} 여행</Text><Chip label="조건 변경" press={change}/></View>
    <Text style={st.filter}>{[pages.criteria.province||'전국',pages.criteria.district,pages.criteria.extra,pages.criteria.order].filter(Boolean).join(' · ')}</Text>
    <View style={st.search}><TextInput accessibilityLabel="여행지명 검색" placeholder="여행지명 검색" value={query} onChangeText={setQuery} style={st.input}/>
      <Chip label="새로고침" press={()=>void refresh()}/></View>
    {!!notice&&<Text accessibilityLiveRegion="polite">{notice}</Text>}
    <VirtualizedList ref={list} testID="discovery-list" data={pages.count} extraData={[revision,journal.saved]} getItemCount={count=>count}
      getItem={(_,i)=>({row:pages.item(i),index:i})} keyExtractor={item=>String(item.index)} initialNumToRender={5} maxToRenderPerBatch={6} windowSize={5}
      getItemLayout={(_,index)=>({length:height,offset:index*height,index})} initialScrollIndex={initialIndex.current||undefined}
      onContentSizeChange={()=>{if(restore.current>0){const offset=restore.current;restore.current=0;list.current?.scrollToOffset({offset,animated:false});}}}
      onScroll={e=>{if(!restore.current)pages.offset=e.nativeEvent.contentOffset.y;}} scrollEventThrottle={32}
      onViewableItemsChanged={changed} refreshing={pages.refreshing} onRefresh={()=>void refresh()}
      renderItem={({item:{row}})=>row?<Card key={row.id} row={row} height={height} saved={journal.saved.includes(row.id)}
        press={()=>router.push({pathname:'/place/[id]',params:{id:row.id,from:'home'}})}
        heart={()=>{if(!isDemo&&!user){router.push('/login');return;}void toggle('saved',row.id).catch(()=>setNotice('찜을 저장하지 못했어요. 다시 눌러 주세요.'));}}/>:<Skeleton height={height}/>}
      ListFooterComponent={!choosing?<View style={st.footer}>{pages.loading&&!pages.refreshing&&<><Skeleton height={height}/>{!pages.count&&<Skeleton height={height}/>}<ActivityIndicator accessibilityLabel="여행지 불러오는 중"/></>}
        {pages.error!==null?<><Text style={s.copy}>여행지를 불러오지 못했어요.</Text><Chip label="다시 시도" press={()=>void pages.retry()}/></>:
        pages.end&&!pages.loading?<><Text style={s.copy}>{pages.count?'이 조건의 여행지를 모두 봤어요.':'조건에 맞는 여행지가 없어요.'}</Text><Chip label="다른 지역 탐색" press={change}/></>:null}</View>:undefined}/>
    {choosing&&<ExploreFilters initial={pages.criteria} apply={apply} cancel={cancel}/>}
  </View></SafeAreaView>;
}
const st=StyleSheet.create({
 root:{flex:1,backgroundColor:colors.paper},column:{flex:1,width:'100%',maxWidth:760,alignSelf:'center'},top:{paddingHorizontal:14,paddingTop:8,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},filter:{color:'#315F4D',fontWeight:'700',paddingHorizontal:18,paddingTop:6},
 search:{flexDirection:'row',gap:6,margin:12},input:{flex:1,paddingHorizontal:14,minHeight:42,backgroundColor:'white',borderRadius:14,fontSize:16,color:colors.ink},
 slot:{paddingHorizontal:12,paddingBottom:10},card:{flex:1,backgroundColor:'#FCFBF6',borderRadius:18,overflow:'hidden',borderWidth:1,borderColor:colors.pale,flexDirection:'row'},
 hit:{flex:1,flexDirection:'row',alignItems:'stretch'},cover:{width:'27%',backgroundColor:'#DDE8DD',alignItems:'center',justifyContent:'center',gap:8},art:{fontSize:34},caption:{fontSize:10,color:'#385443'},
 details:{flex:1,padding:10,gap:5,justifyContent:'center'},kicker:{fontSize:12,color:'#315F4D',fontWeight:'700'},name:{color:colors.ink,fontSize:19,fontWeight:'800'},meta:{color:colors.muted,fontSize:12},desc:{fontSize:14,color:colors.ink,lineHeight:19},
 heart:{position:'absolute',top:5,left:5,minHeight:38,minWidth:38,borderRadius:20,alignItems:'center',justifyContent:'center',backgroundColor:'#FAF9F5'},heartText:{fontSize:22,color:colors.ink},
 blankCover:{width:'27%',backgroundColor:colors.pale},line:{height:13,borderRadius:4,backgroundColor:'#E6E3D9',marginVertical:4},footer:{gap:9,paddingBottom:24,alignItems:'stretch',paddingHorizontal:12},
});


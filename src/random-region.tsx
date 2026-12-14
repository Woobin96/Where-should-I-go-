import {useCallback,useEffect,useMemo,useRef,useState,useSyncExternalStore} from 'react';
import {ActivityIndicator,Pressable,Text,useWindowDimensions,View,VirtualizedList} from 'react-native';
import {useLocalSearchParams,useRouter} from 'expo-router';
import {districtById,spots} from './atlas-data';
import {featuredCourse} from './courses';
import {places} from './catalog';
import {useTrip} from './trip';
import {useMapJournal} from './map-memory';
import {isDemo,listReviews,watchPlaceReviews} from './review-store';
import {Reviews} from './reviews';
import {durations,kinds,type Kind} from './random-model';
import {Summary} from './random-summary';
import {defaults,themes} from './discovery-query';
import {districtPage,prepareStats} from './discovery-db';
import {DiscoveryPages} from './discovery-pages';
import {Card,Skeleton} from './explore-screen';
import {Button,Chip,colors,Copy,Label,s} from './ui';

function Timeline({id,days,open}:{id:string;days:number;open:(place:string)=>void}){
  const [day,select]=useState(0);
  const district=districtById.get(id)!;
  const stops=district.stops.map(p=>({...spots.find(x=>x.district===id&&x.name===p.name)!,kind:p.kind}));
  const extra=featuredCourse(id)?.course.map(key=>places.find(p=>p.id===key)!).map(p=>({...p,kind:p.category}));
  const route=day===0?stops:day===1&&extra&&!extra.some(p=>stops.some(t=>t.name===p.name))?extra:[];
  return <View style={s.card}>
    <Label>추천 여행 코스</Label>
    <View style={s.row}>{Array.from({length:days},(_,i)=><Chip key={i} label={days===1?'당일치기':'DAY '+(i+1)} selected={day===i} onPress={()=>select(i)}/>)}</View>
    {route.length?<><Text style={s.eyebrow}>시간대는 일정 예시예요. 영업시간은 방문 전에 확인해 주세요.</Text>
      {route.map((p,i)=><Pressable key={p.id} accessibilityRole="button" accessibilityLabel={p.name+' 코스 상세보기'} onPress={()=>open(p.id)} style={{flexDirection:'row',gap:12}}>
        <View style={{alignItems:'center'}}><View style={{backgroundColor:colors.primary,borderRadius:16,minWidth:32,minHeight:32,justifyContent:'center'}}><Text style={s.buttonText}>{i+1}</Text></View>
          {i<route.length-1&&<View style={{width:2,flex:1,backgroundColor:colors.line}}/>}</View>
        <View style={{flex:1,gap:4,paddingBottom:12}}>
          <Text style={s.eyebrow}>{i===0?'오전':i===1&&route.length>2?'낮':'오후'} 추천 · {p.kind}</Text>
          <Label>{p.name}</Label><Copy>{p.intro}</Copy><Text style={s.eyebrow}>상세보기 ›</Text>
        </View>
      </Pressable>)}</>:<Copy>이날은 준비된 코스가 없어요. 아래에서 직접 장소를 골라 보세요.</Copy>}
  </View>;
}

export function RandomRegion({id,from}:{id:string;from:string}){
  const router=useRouter();
  const params=useLocalSearchParams<{duration?:string;styles?:string}>();
  const duration=durations.find(t=>t===params.duration)??'상관없음';
  const styles=themes.filter(t=>params.styles?.split(',').includes(t));
  const {owner}=useTrip();
  const {journal,toggle}=useMapJournal(owner);
  const [tab,setTab]=useState<Kind|'후기'>('랜드마크');
  const [notice,say]=useState('');
  const pages=useMemo(()=>new DiscoveryPages(defaults('당일치기'),(_,cursor)=>
    districtPage(id,tab==='후기'?'랜드마크':tab,cursor),prepareStats),[id,tab]);
  const revision=useSyncExternalStore(pages.subscribe,pages.snapshot,pages.snapshot);
  const visible=useRef([0,0]);
  useEffect(()=>{
    visible.current=[0,0];
    if(tab!=='후기')void pages.reset(pages.criteria);
    return watchPlaceReviews(place=>{
      void listReviews({type:'place',id:place}).then(rows=>pages.updateRating(place,rows.length,rows.reduce((n,r)=>n+r.rating,0))).catch(()=>{});
    });
  },[pages,tab]);
  const active=useRef(pages);
  active.current=pages;
  const changed=useCallback(({viewableItems}:{viewableItems:ReadonlyArray<{index?:number|null}>})=>{
    const indices=viewableItems.map(v=>v.index).filter((i):i is number=>typeof i==='number');
    if(indices.length){visible.current=[Math.min(...indices),Math.max(...indices)];active.current.visible(visible.current[0],visible.current[1]);}
  },[]);
  useEffect(()=>pages.visible(visible.current[0],visible.current[1]),[pages,revision]);
  const height=Math.round(202*Math.max(1,useWindowDimensions().fontScale));
  function open(place:string){router.push({pathname:'/place/[id]',params:{id:place,from}});}
  return <View style={s.safe}><VirtualizedList testID="region-list" style={{width:'100%',maxWidth:680,alignSelf:'center'}}
    data={pages.count} extraData={[revision,journal.saved]} getItemCount={count=>count} getItem={(_,i)=>({row:pages.item(i),index:i})}
    keyExtractor={item=>String(item.index)} initialNumToRender={4} maxToRenderPerBatch={5} windowSize={5} onViewableItemsChanged={changed}
    scrollEventThrottle={64} onScroll={({nativeEvent:e})=>{
      if(e.contentSize.height-e.contentOffset.y-e.layoutMeasurement.height<=height*5&&pages.count&&!pages.end)
        pages.visible(pages.count-1,pages.count-1);
    }}
    ListHeaderComponent={<View style={{gap:16,padding:16}}>
      <Summary id={id} options={{area:'전국',duration,styles}}/>
      <Timeline id={id} days={Math.max(1,durations.indexOf(duration))} open={open}/>
      <Button label="지도 보기" onPress={()=>router.push({pathname:'/map',params:{districtId:id}})}/>
      <Label>{districtById.get(id)!.name} 더 둘러보기</Label>
      <View style={s.row}>{([...Object.keys(kinds),'후기'] as (Kind|'후기')[]).map(name=>
        <Chip key={name} label={name} selected={tab===name} onPress={()=>setTab(name)}/>)}</View>
      {!!notice&&<Copy>{notice}</Copy>}
    </View>}
    renderItem={({item:{row}})=>row?<Card key={row.id} row={row} height={height} saved={journal.saved.includes(row.id)}
      press={()=>open(row.id)} heart={()=>{
        if(!isDemo&&owner==='guest')return router.push('/login');
        void toggle('saved',row.id).catch(()=>say('찜을 저장하지 못했어요. 다시 눌러 주세요.'));
      }}/>:<Skeleton height={height}/>}
    ListFooterComponent={<View style={{padding:16,gap:16,paddingBottom:40}}>
      {pages.loading&&<><Skeleton height={height}/><ActivityIndicator/></>}
      {pages.error!==null?<><Copy>장소를 불러오지 못했어요. 연결을 확인해 주세요.</Copy><Button label="다시 시도" onPress={()=>pages.retry()}/></>:
        pages.end&&!pages.count?<Copy>아직 등록된 {tab} 장소가 없어요.</Copy>:null}
      {(tab==='후기'||pages.end)&&<Reviews target={{type:'region',id:featuredCourse(id)?.id??id}}/>}
    </View>}/>
  </View>;
}

import { useCallback, useState } from 'react';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAccount } from '../src/account';
import {activeExplore,startExplore,endExplore,ExploreScreen} from '../src/explore-screen';
import {themes} from '../src/discovery-query';
import { type FeedReview } from '../src/feed';
import { destinationName, isDemo, listAllReviews } from '../src/review-store';
import { colors, Copy, Label, Page, s } from '../src/ui';

import { ThemeIcon, Icon } from '../src/icons';
import { type } from '../src/theme';

const featured = [
  {id:'gangneung',name:'강원 강릉',type:'안목해변 · 커피거리',photo:require('../assets/anmok.jpg')},
  {id:'gyeongju',name:'경북 경주',type:'고분 산책 · 황리단길',photo:require('../assets/gyeongju.jpg')},
];
const seasons = [
  {id:'강원-평창군',title:'겨울, 봉평의 문학 산책',desc:'이효석문화예술촌에서 봉평전통시장까지'},
  {id:'대전-서구',title:'봄, 수목원을 거닐어요',desc:'이응노미술관과 한밭수목원을 한 코스로'},
  {id:'인천-옹진군',title:'여름, 덕적도의 바다',desc:'서포리해변과 솔숲 산책로를 따라'},
  {id:'서울-종로구',title:'가을, 서촌 골목 산책',desc:'박노수미술관과 통인시장이 있는 동네'},
];

export default function Home() {
  const {ready,user,entry} = useAccount();
  const owner=user?.id??(entry==='demo'?'demo':'guest');
  const [,rerender]=useState(0);
  const close=useCallback(()=>{endExplore();rerender(n=>n+1);},[]);
  if (!ready) return <View style={{flex:1,backgroundColor:colors.paper}}/>;
  if (!user && !entry) return <Redirect href="/login"/>;
  const session=activeExplore(owner);
  if(session)return <ExploreScreen session={session} close={close}/>;
  return <Discovery select={t=>{startExplore(owner,t);rerender(n=>n+1);}} accountLabel={user || entry==='demo' ? '내 계정' : '로그인'}/>;
}

function Discovery({accountLabel,select}:{accountLabel:string;select:(theme:typeof themes[number])=>void}) {
  const router = useRouter();
  const [reviews,setReviews] = useState<FeedReview[]>([]);
  const [reviewStatus,setReviewStatus] = useState('loading');
  const [failedImages,setFailedImages] = useState<string[]>([]);
  const month = new Date().getMonth() + 1;
  const season = seasons[Math.floor(month%12/3)];
  useFocusEffect(useCallback(() => {
    let active = true;
    listAllReviews(2).then(rows => {
      if (active) {setReviews(rows);setReviewStatus('ready');}
    }).catch(() => {if (active) setReviewStatus('error');});
    return () => {active=false;};
  },[]));
  const openCourse = (id:string) => router.push({pathname:'/course/[id]',params:{id,from:'home'}});
  return <Page top>
    <View style={st.line}>
      <View style={st.signature}>
        <Image source={require('../assets/mark.png')} style={st.mark} accessible={false}/>
        <Text style={st.brand}>어디가지?</Text>
      </View>
      <Pressable accessibilityRole="button" onPress={()=>router.push('/login')} style={st.account}><Text style={st.accountText}>{accountLabel}</Text></Pressable>
    </View>
    <View style={st.pick}>
      <View style={st.scenery}>
        <View style={st.copy}>
          <Text style={st.kicker}>WHERE TO GO?</Text>
          <Text accessibilityRole="header" accessibilityLabel="이번엔 어디로 떠날까요?" style={st.head}>{'이번엔 어디로\n떠날까요?'}</Text>
        </View>
        <View style={st.window}>
          <Image source={require('../assets/anmok.jpg')} style={st.image} accessible={false}/>
        </View>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="랜덤 여행지 뽑기" onPress={()=>router.push({pathname:'/random',params:{roll:'1'}})} style={({pressed})=>[s.button,st.cta,pressed&&s.dim]}>
        <Icon name="dice" active size={22}/><Text style={st.ctaText}>랜덤 여행지 뽑기</Text>
      </Pressable>
    </View>
    <View style={s.group}><Label>어떤 여행을 원하세요?</Label>
      <View style={st.grid}>{themes.map(item => <Pressable key={item} accessibilityRole="button" accessibilityLabel={item} onPress={()=>select(item)} style={st.tile}>
        <ThemeIcon name={item}/><Text style={st.tileLabel}>{item}</Text>
      </Pressable>)}</View>
    </View>
    <View style={s.group}>
      <View style={st.line}><Label>추천 여행지</Label><Pressable accessibilityRole="button" onPress={()=>router.push('/map')} style={st.link}><Text style={st.small}>전국 지도　›</Text></Pressable></View>
      <View style={st.pair}>{featured.map(item=><Pressable key={item.id} accessibilityRole="button" accessibilityLabel={item.name+' 코스 보기'}
        onPress={()=>router.push({pathname:'/region/[id]',params:{id:item.id,from:'home'}})} style={st.photoCard}>
        <View style={st.photo}>{!failedImages.includes(item.id) && <Image source={item.photo} style={st.image}
          onError={()=>setFailedImages(prev=>[...prev,item.id])}/>}</View>
        <View style={st.legend}><Text style={st.strong}>{item.name}</Text><Text style={st.small}>{item.type}</Text></View>
      </Pressable>)}</View>
    </View>
    <View style={s.group}><Label>이번 달 추천 여행</Label>
      <Pressable accessibilityRole="button" onPress={()=>openCourse(season.id)} style={st.season}>
        <Text style={st.seasonKicker}>{month}월 추천 코스</Text><Text style={st.seasonTitle}>{season.title}　›</Text>
        <Text style={st.seasonDesc}>{season.desc}</Text></Pressable>
    </View>
    <View style={s.group}><View style={st.line}><Label>최근 여행 후기</Label>
      <Pressable accessibilityRole="button" onPress={()=>router.push('/list')} style={st.link}><Text style={st.small}>전체 후기　›</Text></Pressable></View>
      {reviewStatus==='ready' && reviews.length===0 && <Copy>아직 방문 후기가 없어요</Copy>}
      {reviewStatus==='error' && <Copy>후기를 불러오지 못했어요.</Copy>}
      {reviewStatus==='loading' && <Copy>후기를 불러오는 중이에요.</Copy>}
      {reviews.map(r=><Pressable key={r.id} accessibilityRole="button" style={st.panel} onPress={()=>router.push({
        pathname:r.target.type==='place'?'/place/[id]':'/region/[id]',params:{id:r.target.id,from:'home'}})}>
        <Text style={s.eyebrow}>{isDemo?'이 기기의 데모 후기':'공개 후기'} · <Text style={{color:colors.gold}}>★</Text> {r.rating}/5</Text>
        <Text style={st.strong}>{r.placeName??destinationName(r.target)}</Text><Text style={s.copy} numberOfLines={2}>{r.body}</Text>
      </Pressable>)}
    </View>
  </Page>;
}
const st=StyleSheet.create({
  line:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:6},
  signature:{flexDirection:'row',alignItems:'center',gap:4},
  mark:{width:36,height:36,tintColor:colors.primary},
  brand:{...type.h2,letterSpacing:-1.1,color:colors.primary},
  account:{minHeight:48,justifyContent:'center',paddingHorizontal:16,borderRadius:24,backgroundColor:colors.surface},
  accountText:{...type.body,fontWeight:'600',color:colors.primary},
  pick:{backgroundColor:colors.primary,padding:16,borderRadius:20,gap:16},
  scenery:{flexDirection:'row',gap:8,alignItems:'center',paddingTop:4},
  copy:{flex:1,gap:12,paddingLeft:4},
  window:{width:'34%',aspectRatio:0.84,borderTopLeftRadius:100,borderTopRightRadius:100,borderBottomLeftRadius:12,borderBottomRightRadius:12,overflow:'hidden',backgroundColor:colors.tint},
  kicker:{...type.caption,letterSpacing:1.6,color:colors.gold,fontWeight:'700'},
  head:{...type.h1,letterSpacing:-1.1,color:colors.paper},
  cta:{flexDirection:'row',gap:8,backgroundColor:colors.paper},
  ctaText:{...type.button,color:colors.primary},
  grid:{flexDirection:'row',flexWrap:'wrap',rowGap:8,justifyContent:'space-between'},
  tile:{width:'23.5%',paddingVertical:9,gap:4,alignItems:'center',backgroundColor:colors.surface,borderWidth:1,borderColor:colors.pale,borderRadius:14},
  chosen:{backgroundColor:colors.tint,borderColor:colors.primary},tileLabel:{fontWeight:'700',fontSize:13,color:colors.ink},
  panel:{backgroundColor:colors.surface,borderRadius:16,padding:14,gap:7},result:{paddingVertical:8,gap:4,borderTopWidth:1,borderColor:colors.pale},
  strong:{fontSize:17,fontWeight:'700',color:colors.ink},small:{fontSize:13,color:colors.muted,lineHeight:19},link:{minHeight:48,justifyContent:'center'},
  pair:{flexDirection:'row',gap:10},photoCard:{flex:1,borderRadius:20,overflow:'hidden',backgroundColor:colors.surface},
  photo:{backgroundColor:colors.pale,aspectRatio:1.5},image:{width:'100%',height:'100%'},legend:{padding:10,gap:4},
  season:{borderRadius:20,backgroundColor:colors.primary,padding:18,gap:6},seasonKicker:{color:colors.gold,fontWeight:'700'},seasonTitle:{fontSize:22,fontWeight:'700',color:colors.paper},seasonDesc:{color:colors.pale,lineHeight:22},
});


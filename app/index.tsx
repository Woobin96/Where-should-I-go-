import { useCallback, useState } from 'react';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAccount } from '../src/account';
import { courses } from '../src/courses';
import { destinationName, type FeedReview } from '../src/feed';
import { isDemo, listAllReviews } from '../src/review-store';
import { colors, Copy, External, Label, Page, s } from '../src/ui';

const themes = [
  {name:'바다',icon:'🌊',ids:['인천-옹진군','제주-제주시']},
  {name:'자연',icon:'🌲',ids:['대전-서구','강원-평창군']},
  {name:'맛집',icon:'🍜',ids:['전북-전주시','서울-종로구']},
  {name:'캠핑',icon:'⛺',ids:[]},
  {name:'데이트',icon:'💑',ids:['서울-종로구','경북-포항시']},
  {name:'액티비티',icon:'🎢',ids:['강원-태백시','경북-영천시']},
  {name:'힐링',icon:'♨️',ids:['대전-서구','인천-옹진군']},
  {name:'당일치기',icon:'🚗',ids:['서울-종로구','전북-군산시']},
];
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
  if (!ready) return <View style={{flex:1,backgroundColor:colors.paper}}/>;
  if (!user && !entry) return <Redirect href="/login"/>;
  return <Discovery accountLabel={user || entry==='demo' ? '내 계정' : '로그인'}/>;
}

function Discovery({accountLabel}:{accountLabel:string}) {
  const router = useRouter();
  const [theme,setTheme] = useState('');
  const [reviews,setReviews] = useState<FeedReview[]>([]);
  const [reviewStatus,setReviewStatus] = useState('loading');
  const [failedImages,setFailedImages] = useState<string[]>([]);
  const month = new Date().getMonth() + 1;
  const season = seasons[Math.floor(month%12/3)];
  const selected = themes.find(item => item.name===theme);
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
      <Text style={st.brand}>어디가지?</Text>
      <Pressable accessibilityRole="button" onPress={()=>router.push('/login')} style={st.account}><Text style={st.accountText}>{accountLabel}</Text></Pressable>
    </View>
    <View style={st.intro}><Text accessibilityRole="header" style={st.head}>이번엔 어디로 떠날까요?</Text>
      <Copy>아직 정하지 못했다면, 우리가 골라드릴게요.</Copy></View>
    <View style={st.pick}>
      <Text style={st.kicker}>DESTINATION PICK</Text>
      <Text style={st.pickTitle}>고민은 그만, 떠나자!</Text>
      <Text style={s.copy}>국내 어디든 새로운 여행지를 발견해 보세요.</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="랜덤 여행지 뽑기" onPress={()=>router.push({pathname:'/random',params:{roll:'1'}})} style={({pressed})=>[st.cta,pressed&&s.dim]}>
        <Text style={st.ctaText}>⚄　랜덤 여행지 뽑기</Text>
      </Pressable>
    </View>
    <View style={s.group}><Label>어떤 여행을 원하세요?</Label>
      <View style={st.grid}>{themes.map(item => <Pressable key={item.name} accessibilityRole="button" accessibilityLabel={item.name}
        accessibilityState={{selected:item.name===theme}} onPress={()=>setTheme(theme===item.name?'':item.name)}
        style={[st.tile,theme===item.name&&st.chosen]}>
        <Text style={st.emoji}>{item.icon}</Text><Text style={st.tileLabel}>{item.name}</Text>
      </Pressable>)}</View>
      {selected && <View style={st.panel}>
        <Text style={s.eyebrow}>{selected.name} 여행</Text>
        {selected.name==='캠핑' ? <External quiet label="고캠핑에서 캠핑장 찾기 ↗" url="https://www.gocamping.or.kr/"/> :
          selected.ids.map(id => {const course=courses.find(c=>c.id===id)!;
            return <Pressable key={id} accessibilityRole="button" onPress={()=>openCourse(id)} style={st.result}>
              <Text style={st.strong}>{course.province} {course.name}　›</Text>
              <Text style={st.small}>{course.stops.map(stop=>stop.name).join(' → ')}</Text>
            </Pressable>;})}
      </View>}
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
        <Text style={s.eyebrow}>{isDemo?'이 기기의 데모 후기':'공개 후기'} · ★ {r.rating}/5</Text>
        <Text style={st.strong}>{destinationName(r.target)}</Text><Text style={s.copy} numberOfLines={2}>{r.body}</Text>
      </Pressable>)}
    </View>
  </Page>;
}
const st=StyleSheet.create({
  line:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:6},
  brand:{fontSize:23,fontWeight:'900',letterSpacing:-1.4,color:colors.ink},account:{minHeight:44,justifyContent:'center',paddingHorizontal:14,borderRadius:22,backgroundColor:colors.pale},
  accountText:{fontWeight:'700',color:colors.ink},intro:{gap:4},head:{fontSize:27,fontWeight:'900',letterSpacing:-1.3,color:colors.ink},
  pick:{backgroundColor:'#DFEBDF',padding:20,borderRadius:22,gap:8},kicker:{fontSize:12,color:'#315F4D',fontWeight:'800',letterSpacing:1.4},
  pickTitle:{fontSize:26,fontWeight:'900',color:'#173E31',letterSpacing:-1.1},cta:{minHeight:50,marginTop:7,alignItems:'center',justifyContent:'center',backgroundColor:'#285E49',borderRadius:14,padding:10},
  ctaText:{color:'#fff',fontWeight:'800',fontSize:17},grid:{flexDirection:'row',flexWrap:'wrap',rowGap:8,justifyContent:'space-between'},
  tile:{width:'23.5%',paddingVertical:9,gap:4,alignItems:'center',backgroundColor:'#FBFAF6',borderWidth:1,borderColor:colors.pale,borderRadius:14},
  chosen:{backgroundColor:'#DFEBDF',borderColor:'#567864'},emoji:{fontSize:24},tileLabel:{fontWeight:'700',fontSize:13,color:colors.ink},
  panel:{backgroundColor:'#FBFAF6',borderRadius:16,padding:14,gap:7},result:{paddingVertical:8,gap:4,borderTopWidth:1,borderColor:colors.pale},
  strong:{fontSize:17,fontWeight:'800',color:colors.ink},small:{fontSize:13,color:colors.muted,lineHeight:19},link:{minHeight:44,justifyContent:'center'},
  pair:{flexDirection:'row',gap:10},photoCard:{flex:1,borderRadius:17,overflow:'hidden',backgroundColor:'#FBFAF6'},
  photo:{backgroundColor:colors.pale,aspectRatio:1.5},image:{width:'100%',height:'100%'},legend:{padding:10,gap:4},
  season:{borderRadius:18,backgroundColor:colors.ink,padding:18,gap:6},seasonKicker:{color:'#CEDACD',fontWeight:'700'},seasonTitle:{fontSize:22,fontWeight:'800',color:colors.paper},seasonDesc:{color:colors.pale,lineHeight:22},
});


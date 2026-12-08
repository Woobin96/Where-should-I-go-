import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Text, View, useWindowDimensions } from 'react-native';
import { places } from '../src/catalog';
import { courses, featuredCourse, provinceNames } from '../src/courses';
import NationalMap from '../src/national-map';
import { Button, Chip, colors, Copy, External, Heading, Label, Page, s } from '../src/ui';

export default function MapScreen() {
  const [selectedId,setSelectedId] = useState('');
  const [province,setProvince] = useState('');
  const [picker,setPicker] = useState(false);
  const {height} = useWindowDimensions();
  const router = useRouter();
  const selected = courses.find(course => course.id === selectedId);
  const featured = featuredCourse(selectedId);
  const options = courses.filter(course => course.province === province).sort((a,b) => a.name.localeCompare(b.name,'ko'));
  const selectProvince = (name:string) => {
    setProvince(name); setSelectedId(''); setPicker(Boolean(name));
  };
  const selectDistrict = (id:string) => {
    const district = courses.find(course => course.id === id);
    if (district) {setProvince(district.province); setSelectedId(id); setPicker(false);}
  };
  return <Page top>
    <View style={{borderTopWidth:3,borderColor:colors.ink,paddingTop:12,gap:3}}>
      <Heading>여행 지도</Heading><Text style={s.eyebrow}>전국 {provinceNames.length}개 시도 · {courses.length}개 지역 코스</Text>
    </View>
    <View style={{height:Math.min(480,Math.max(265,height*0.45)),overflow:'hidden',borderRadius:18,borderTopRightRadius:42,borderColor:colors.pale,borderWidth:1}}>
      <NationalMap selectedId={selectedId} province={province} dom={{style:{flex:1},scrollEnabled:false}}
        onSelect={async id => selectDistrict(id)} onProvince={async name => selectProvince(name)}/>
    </View>
    {selected && <View style={s.card} accessibilityLiveRegion="polite">
      <Text style={s.eyebrow}>{selected.province} · {selected.name}</Text>
      <Label>{featured?.area ?? selected.stops[0].name+' 주변'}</Label>
      <Copy>{(featured ? featured.course.map(id => places.find(place => place.id === id)!.name) : selected.stops.map(stop => stop.name)).join(' → ')}</Copy>
      <Button label="동네 코스 보기" onPress={() => router.push(featured ?
        {pathname:'/region/[id]',params:{id:featured.id,from:'map'}} :
        {pathname:'/course/[id]',params:{id:selected.id}})}/>
      {featured && <Button quiet label={selected.stops[0].name+' 주변 코스 보기'} onPress={() => router.push({pathname:'/course/[id]',params:{id:selected.id}})}/>}
    </View>}
    <View style={s.group}>
      <Label>{selected ? '다른 지역 찾기' : '어느 지역을 둘러볼까요?'}</Label>
      {!selected && <Copy>지도에서 시도와 시군구를 차례로 누르거나 목록에서 선택하세요.</Copy>}
      <Button quiet label={picker ? '지역 목록 닫기' : '지역 목록에서 선택'} onPress={() => setPicker(!picker)}/>
      {picker && <>
        <Label>시도</Label>
        <View style={s.row}>{provinceNames.map(name => <Chip key={name} label={name} selected={province===name} onPress={() => selectProvince(name)}/>)}</View>
        {!!province && <><Label>{province} 시군구</Label>
          <View style={s.row}>{options.map(item => <Chip key={item.id} label={item.name} selected={selectedId===item.id} onPress={() => selectDistrict(item.id)}/>)}</View></>}
      </>}
    </View>
    <External quiet label="지도 자료 출처" url="https://github.com/Woobin96/Where-should-I-go-/blob/main/assets/map/SOURCES.md"/>
  </Page>;
}


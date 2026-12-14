import { useLocalSearchParams } from 'expo-router';
import {useEffect,useState} from 'react';
import { Text, View } from 'react-native';
import { places, regions } from '../../src/catalog';
import { mapUrl } from '../../src/recommend';
import { Reviews } from '../../src/reviews';
import { spotById } from '../../src/atlas-data';
import { Button, colors, Copy, External, Heading, Label, Page, s } from '../../src/ui';
import {findDiscoveryPlace} from '../../src/discovery-db';
import type {PlaceCard} from '../../src/discovery-query';
import photos from '../../assets/discovery/photos.json';
import {Image} from 'expo-image';

export default function PlaceScreen() {
  const {id,reviews} = useLocalSearchParams<{id:string;reviews?:string}>();
  const registered = places.find(item => item.id === id);
  const spot=spotById.get(id);
  const [extra,setExtra]=useState<PlaceCard|null>(),[attempt,retry]=useState(0),[failed,setFailed]=useState(false);
  useEffect(()=>{
    let active=true;setExtra(undefined);setFailed(false);
    if(!registered&&!spot)findDiscoveryPlace(id).then(row=>{if(active)setExtra(row);}).catch(()=>{if(active)setFailed(true);});
    return ()=>{active=false;};
  },[id,registered,spot,attempt]);
  const place=registered??spot??(extra?.id===id?{...extra,category:extra.kind}:undefined);
  const area=regions.find(item=>item.id===registered?.region)?.name??spot?.district.replace('-',' ')??extra?.district;
  if(!place&&failed)return <Page><Copy>여행지 정보를 불러오지 못했어요.</Copy><Button label="다시 시도" onPress={()=>retry(v=>v+1)}/></Page>;
  if(!place&&extra===undefined)return <Page><Copy>여행지를 불러오는 중이에요.</Copy></Page>;
  if (!place || !area) return <Page><Heading>장소를 찾을 수 없어요</Heading></Page>;
  const credit=(photos as Record<string,{image:string;author:string;license:string;url:string;licenseUrl:string}>)[id];
  return <Page>
    <View style={s.group}>
      <Text style={s.eyebrow}>{area} · {place.category}</Text>
      <Heading>{place.name}</Heading><Copy>{place.intro}</Copy>
    </View>
    {credit&&<View style={s.group}><Image source={{uri:credit.image}} cachePolicy="memory-disk" style={{height:180,borderRadius:20,backgroundColor:colors.pale}} accessibilityLabel={place.name}/>
      <External quiet label={'사진 · '+credit.author+' · '+credit.license} url={credit.url}/>
      <External quiet label="사진 이용 조건" url={credit.licenseUrl}/></View>}
    {reviews==='1'&&<Reviews key={place.id} target={{type:'place',id:place.id}}/>}
    <External label="지도에서 보기" url={mapUrl(area,place.name,place.address)}/>
    <View style={s.card}>
      <Label>방문 정보</Label>
      <Copy>{'주소 · ' + (place.address ?? '방문 전 확인 (지도에서 장소명으로 검색)')}</Copy>
      <Copy>영업시간 · 방문 전 확인</Copy>
      <Copy>주차 · 방문 전 확인</Copy>
      <External label="공개 관광 자료 열기" url={place.source} quiet/>
    </View>
    {reviews!=='1'&&<Reviews key={place.id} target={{type:'place',id:place.id}}/>}
  </Page>;
}

import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { places, regions } from '../../src/catalog';
import { mapUrl } from '../../src/recommend';
import { Reviews } from '../../src/reviews';
import { spotById } from '../../src/atlas-data';
import { Copy, External, Heading, Label, Page, s } from '../../src/ui';

export default function PlaceScreen() {
  const {id,reviews} = useLocalSearchParams<{id:string;reviews?:string}>();
  const registered = places.find(item => item.id === id);
  const spot=spotById.get(id);
  const place=registered??spot;
  const area=regions.find(item=>item.id===registered?.region)?.name??spot?.district.replace('-',' ');
  if (!place || !area) return <Page><Heading>장소를 찾을 수 없어요</Heading></Page>;
  return <Page>
    <View style={s.group}>
      <Text style={s.eyebrow}>{area} · {place.category}</Text>
      <Heading>{place.name}</Heading><Copy>{place.intro}</Copy>
    </View>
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

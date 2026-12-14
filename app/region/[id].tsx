import {districtById} from '../../src/atlas-data';
import {RandomRegion} from '../../src/random-region';
import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { categories, places, regions, type Category, type Place } from '../../src/catalog';
import { Reviews } from '../../src/reviews';
import { Button, Chip, Copy, Heading, Label, Landscape, Page, s } from '../../src/ui';

export default function RegionScreen() {
  const {id,from} = useLocalSearchParams<{id:string;from?:string}>();
  const router = useRouter();
  const [category,setCategory] = useState<Category>('랜드마크');
  const region = regions.find(item => item.id === id);
  if(districtById.has(id))return <RandomRegion key={id} id={id} from={from??'random'}/>;
  if (!region) return <Page><Heading>지역을 찾을 수 없어요</Heading></Page>;
  const local = places.filter(place => place.region === id);
  function open(place: Place) {
    router.push({pathname:'/place/[id]',params:{id:place.id,from:from ?? 'map'}});
  }
  return <Page>
    <View style={s.group}><Text style={s.eyebrow}>{region.area}</Text><Heading>{region.name}</Heading><Copy>{region.intro}</Copy></View>
    <View style={s.group}><Label>추천 코스</Label>
      {region.course.map((placeId,index) => {
        const place = local.find(item => item.id === placeId);
        return place && <Button key={placeId} quiet label={String(index + 1) + ' · ' + place.name} onPress={() => open(place)}/>;
      })}
    </View>
    <Landscape palette={region.palette} coast={region.id === 'gangneung'}/>
    <View style={s.group}><Label>어디에 들러볼까요?</Label>
      <View style={s.row}>{categories.map(value => <Chip key={value} label={value} selected={value === category} onPress={() => setCategory(value)}/>)}</View>
      {local.filter(place => place.category === category).map(place => <View key={place.id} style={s.card}>
        <Button quiet label={place.name} onPress={() => open(place)}/><Copy>{place.intro}</Copy>
      </View>)}
    </View>
    <Reviews key={region.id} target={{type:'region',id:region.id}}/>
  </Page>;
}


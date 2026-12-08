import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Text, View, useWindowDimensions } from 'react-native';
import { regions } from '../src/catalog';
import NationalMap from '../src/national-map';
import { Button, Copy, External, Label, Page, s } from '../src/ui';

export default function MapScreen() {
  const [selected,setSelected] = useState(regions[0]);
  const {height} = useWindowDimensions();
  const router = useRouter();
  return <Page>
    <View style={{height:Math.min(520,Math.max(300,height*0.54)),overflow:'hidden',borderRadius:20}}>
      <NationalMap selectedId={selected.id} dom={{style:{flex:1},scrollEnabled:false}}
        onSelect={async id => {const region = regions.find(item => item.id===id); if(region) setSelected(region);}}/>
    </View>
    <View style={s.card} accessibilityLiveRegion="polite">
      <Text style={s.eyebrow}>{selected.name}</Text><Label>{selected.area}</Label><Copy>{selected.intro}</Copy>
      <Button label="동네 코스 보기" onPress={() => router.push({pathname:'/region/[id]',params:{id:selected.id,from:'map'}})}/>
    </View>
    <External quiet label="지도 자료 출처" url="https://github.com/Woobin96/Where-should-I-go-/blob/main/assets/map/SOURCES.md"/>
  </Page>;
}


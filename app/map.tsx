import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { regions } from '../src/catalog';
import { Icon } from '../src/icons';
import { Button, colors, Copy, Heading, Label, Page, s } from '../src/ui';

// 상대 위치를 보여 주는 국내 여행 약도. 핀 중심은 360 × 300 뷰박스 기준.
const positions: Record<string,[number,number]> = {
  wonju:[169,79], gangneung:[224,48], jeonju:[135,181], gunsan:[91,159], gyeongju:[244,173],
};
export default function MapScreen() {
  const [selected,setSelected] = useState(regions[0]);
  const router = useRouter();
  return <Page>
    <View style={s.group}><Heading>여행 지도</Heading><Copy>지도에서 가고 싶은 동네를 골라보세요.</Copy></View>
    <View style={styles.map}>
      <Svg width="100%" height="100%" viewBox="0 0 360 300" aria-hidden>
        <Path d="M95 -2H201Q213 28 231 49T251 92Q264 111 261 132L267 146 258 162 264 174 254 184 249 207 238 221 220 226 210 235 201 226 189 238 179 231 165 242 155 235 146 247 139 237 128 249 119 243 105 255 98 245 85 250 87 237 77 234 86 218 78 207 88 202 82 188 92 178 84 162 96 153 88 140 93 129 84 121 91 107 85 97 78 89 80 80 94 84 102 73 95 63 104 56 99 44 108 42 105 31 96 32 100 22 88 18Z"
          fill="#D5D0BF" stroke="#B4AE9C" strokeWidth={1.5}/>
        <Path d="M125 281q8-9 23-8 6 5-8 10-15 5-15-2Z" fill="#D5D0BF" stroke="#B4AE9C"/>
        <Circle cx={103} cy={257} r={2} fill="#B4AE9C"/>
        <Circle cx={155} cy={252} r={2.4} fill="#B4AE9C"/>
      </Svg>
      {regions.map(region => {
        const [x,y] = positions[region.id];
        const active = selected.id === region.id;
        return <Pressable key={region.id} accessibilityRole="button" accessibilityLabel={region.name + ' 지도 핀'}
          accessibilityState={{selected:active}} onPress={() => setSelected(region)}
          style={[styles.pin,{left:`${x / 360 * 100}%`,top:`${y / 300 * 100}%`,zIndex:active ? 2 : 1}]}>
          <Icon name="map" size={22} active={active}/><Text style={[styles.city,active && styles.current]}>{region.name}</Text>
        </Pressable>;
      })}
    </View>
    <View style={s.card} accessibilityLiveRegion="polite">
      <Text style={s.eyebrow}>{selected.name}</Text><Label>{selected.area}</Label><Copy>{selected.intro}</Copy>
      <Button label="동네 코스 보기" onPress={() => router.push({pathname:'/region/[id]',params:{id:selected.id,from:'map'}})}/>
    </View>
  </Page>;
}
const styles = StyleSheet.create({
  map:{width:'100%',aspectRatio:1.2,position:'relative',borderRadius:24,overflow:'hidden',backgroundColor:'#E5E6DF'},
  pin:{position:'absolute',alignItems:'center',justifyContent:'center',minWidth:44,minHeight:44,marginLeft:-22,marginTop:-22},
  city:{color:colors.ink,fontWeight:'700',fontSize:13,paddingHorizontal:5,backgroundColor:colors.paper,borderRadius:5},
  current:{color:colors.paper,backgroundColor:colors.ink},
});


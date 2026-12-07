import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { durations, transports, moods } from '../src/catalog';
import { Button, Chip, Copy, Heading, Label, Landscape, Page, s } from '../src/ui';
import { useTrip } from '../src/trip';
import { isDemo } from '../src/review-store';

export default function Home() {
  const router = useRouter();
  const {filters,changeFilters,roll} = useTrip();
  return <Page>
    <View style={s.group}>
      {isDemo && <Text style={s.eyebrow}>데모 모드</Text>}
      <Heading>이번엔 어디가지?</Heading>
    </View>
    <Button label="여행지 뽑기 🎲" onPress={() => {roll(); router.navigate("/random");}}/>
    <Landscape palette={['#E0DDCF','#534B52','#2D232E']}/>
    <Copy>조건을 골라도, 바로 뽑아도 좋아요.</Copy>
    <View style={s.group}><Label>여행 기간</Label><View style={s.row}>
      {durations.map(value => <Chip key={value} label={value} selected={filters.duration === value}
        onPress={() => changeFilters({...filters,duration:filters.duration === value ? undefined : value})}/>)}
    </View></View>
    <View style={s.group}><Label>이동 방법</Label><View style={s.row}>
      {transports.map(value => <Chip key={value} label={value} selected={filters.transport === value}
        onPress={() => changeFilters({...filters,transport:filters.transport === value ? undefined : value})}/>)}
    </View></View>
    <View style={s.group}><Label>여행 분위기</Label><View style={s.row}>
      {moods.map(value => <Chip key={value} label={value} selected={filters.moods.includes(value)}
        onPress={() => changeFilters({...filters,moods:filters.moods.includes(value)
          ? filters.moods.filter(mood => mood !== value) : [...filters.moods,value]})}/>)}
    </View></View>
  </Page>;
}




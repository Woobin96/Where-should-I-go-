import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { courses, courseSources } from '../../src/courses';
import { Copy, External, Heading, Label, Page, s } from '../../src/ui';
import { mapUrl } from '../../src/recommend';

export default function DistrictCourse() {
  const {id} = useLocalSearchParams<{id:string}>();
  const course = courses.find(item => item.id === id);
  if (!course) return <Page><Heading>코스를 찾을 수 없어요</Heading></Page>;
  return <Page>
    <View style={s.group}><Text style={s.eyebrow}>{course.province} · {course.name}</Text>
      <Heading>{course.stops[0].name} 주변</Heading>
      <Copy>{course.stops.map(stop => stop.name).join(' → ')}</Copy>
    </View>
    {course.stops.map((stop,index) => <View key={stop.name} style={s.card}>
      <Text style={s.eyebrow}>{index+1}번째 장소 · {stop.kind}</Text>
      <Label>{stop.name}</Label><Copy>{stop.address}</Copy>
      <External label={stop.name+' 지도에서 보기'} url={mapUrl(course.name,stop.name,stop.address)}/>
      <External quiet label="장소 자료 출처" url={courseSources[stop.kind]}/>
    </View>)}
  </Page>;
}


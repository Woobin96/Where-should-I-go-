import { Text, View } from 'react-native';
import { colors, s } from '../src/ui';

export default function Home() {
  return <View style={{flex:1,alignItems:'center',justifyContent:'center',padding:24,backgroundColor:colors.paper}}>
    <Text style={s.copy}>개발중입니다.</Text>
  </View>;
}

import { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../src/ui';

export default function Home() {
  const [photo,setPhoto] = useState(true);
  return <SafeAreaView style={styles.safe} edges={['top','left','right']}>
    <ScrollView contentContainerStyle={styles.frame}>
      <View style={styles.cover}>
        <View style={styles.masthead}>
          <Text accessibilityRole="header" style={styles.title}>어디가지?</Text>
          <Image accessible={false} source={require('../assets/icon.png')} style={styles.mark}/>
        </View>
        <View style={styles.photo}>
          {photo && <Image source={require('../assets/gyeongju.jpg')} resizeMode="cover" accessibilityLabel="경주의 봄 유채꽃밭"
            onError={() => setPhoto(false)} style={[StyleSheet.absoluteFill,{width:'100%',height:'100%'}]}/>}
          {photo && <View style={styles.caption}><Text style={styles.captionText}>경주 · 봄의 들녘</Text></View>}
        </View>
        <View style={styles.footer}><View style={styles.dot}/><Text style={styles.status}>개발중입니다.</Text></View>
      </View>
    </ScrollView>
  </SafeAreaView>;
}
const styles=StyleSheet.create({
  safe:{flex:1,backgroundColor:colors.paper},
  frame:{flexGrow:1,paddingHorizontal:20,paddingVertical:14,alignItems:'center'},
  cover:{width:'100%',maxWidth:660,flexGrow:1},
  masthead:{borderTopWidth:3,borderColor:colors.ink,paddingVertical:15,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},
  title:{fontSize:48,letterSpacing:-3,fontWeight:'900',color:colors.ink,flexShrink:1},
  mark:{height:40,width:40,borderRadius:13},
  photo:{minHeight:230,flexGrow:1,maxHeight:660,backgroundColor:colors.pale,overflow:'hidden',borderTopRightRadius:64,borderBottomLeftRadius:8,justifyContent:'flex-end',alignItems:'flex-start'},
  caption:{margin:14,paddingHorizontal:12,paddingVertical:7,borderRadius:20,backgroundColor:colors.ink},
  captionText:{color:colors.paper,fontSize:13,fontWeight:'700'},
  footer:{flexDirection:'row',alignItems:'center',gap:8,paddingVertical:14},
  dot:{width:7,height:7,borderRadius:4,backgroundColor:colors.muted},
  status:{fontSize:15,color:colors.muted,fontWeight:'600'},
});


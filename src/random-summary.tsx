import {useState} from 'react';
import {Linking,Pressable,Text,View} from 'react-native';
import {Image} from 'expo-image';
import names from '../assets/map/english.json';
import photos from '../assets/discovery/photos.json';
import data from '../assets/discovery/regions.json';
import {districtById,provinceLabels} from './atlas-data';
import {colors,Copy,Landscape,s} from './ui';
import type {Candidate,Options} from './random-model';

export const pool=data as Candidate[];
export function Summary({id,options,compact=false}:{id:string;options:Options;compact?:boolean}){
  const c=districtById.get(id)!;
  const item=pool.find(x=>x.id===id)!;
  const [broken,fail]=useState(false);
  const [loaded,ready]=useState(false);
  const credit=photos[item.photo as keyof typeof photos];
  const source=id==='강원-강릉시'?require('../assets/anmok.jpg'):id==='경북-경주시'?require('../assets/gyeongju.jpg'):credit?{uri:credit.image}:null;
  const tags=[...new Set([...options.styles.filter(t=>item.tags.includes(t)),...item.tags])].filter(t=>t!=='당일치기');
  const tag=tags[0]??item.tags[0];
  const duration=options.duration==='상관없음'?(item.tags.includes('당일치기')?'당일치기':'1박 2일'):options.duration;
  const picture=
    <View style={{borderRadius:16,overflow:'hidden',height:compact?82:188,backgroundColor:colors.sea}}>
      <View style={{transform:[{scale:1.48}],marginTop:compact?-28:28}}><Landscape palette={[colors.sea,colors.visited,colors.primary]} coast={tags.includes('바다')}/></View>
      {source&&!broken&&<Image source={source} recyclingKey={id} accessibilityLabel={c.name+' 여행 사진'} cachePolicy="memory-disk"
        style={{position:'absolute',width:'100%',height:compact?82:188,opacity:loaded?1:0}} contentFit="cover" onLoad={()=>ready(true)} onError={()=>fail(true)}/>}
    </View>;
  if(compact)return <View style={{gap:3}}>
    {picture}
    <Text numberOfLines={1} style={[s.eyebrow,{fontSize:11}]}>{provinceLabels[c.province]}</Text>
    <Text numberOfLines={1} style={s.label}>{c.name}</Text>
    <Text numberOfLines={1} style={[s.eyebrow,{fontSize:11}]}>{names[id as keyof typeof names]}</Text>
    <Text numberOfLines={1} style={{fontSize:11,color:colors.muted}}>{tags.slice(0,2).map(t=>'#'+t).join(' ')}</Text>
  </View>;
  return <View style={s.group}>
    {picture}
    {credit&&loaded&&!broken&&<View style={s.row}>{[[credit.author,credit.url],[credit.license,credit.licenseUrl]].map(([title,url])=>
      <Pressable key={url} accessibilityRole="link" style={{minHeight:48,justifyContent:'center',maxWidth:'100%'}} onPress={()=>Linking.openURL(url).catch(()=>fail(true))}><Text style={s.eyebrow}>{title} ↗</Text></Pressable>)}</View>}
    <Text style={s.eyebrow}>{provinceLabels[c.province]}　·　{names[id as keyof typeof names]}</Text>
    <Text accessibilityRole="header" testID="random-region" style={s.heading}>{c.name}</Text>
    <Copy>{c.stops[0].name}에서 {c.stops.at(-1)!.name.split('(')[0]}까지, {c.name}의 동네 코스를 따라가 보세요.</Copy>
    <Text style={[s.eyebrow,{lineHeight:22}]}>{[duration,...tags.slice(0,4).map(t=>'#'+t)].join('   ')}</Text>
    <View style={{borderLeftWidth:3,borderColor:colors.gold,paddingLeft:10}}>
      <Text style={s.copy}>{tag} 여행에 어울리는 ‘{item.examples[tag]}’ 등 이 지역에 등록된 장소 {item.count}곳을 탐색할 수 있어요.</Text>
    </View>
  </View>;
}

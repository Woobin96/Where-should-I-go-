import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from './ui';

type IconName = 'home' | 'map' | 'dice' | 'list';
export function Icon({name, size = 24, active = false, inverse = false}: {name: IconName; size?: number; active?: boolean; inverse?:boolean}) {
  const ink = inverse ? colors.pale : active ? colors.primary : colors.muted;
  const fill = active ? ink : 'none';
  const detail = active ? colors.paper : ink;
  return <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    {name === 'home' && <>
      <Path d="M3.4 10.5 12 3.2l8.6 7.3v9a1 1 0 0 1-1 1H4.4a1 1 0 0 1-1-1z"
        fill={fill} stroke={ink} strokeWidth={1.8} strokeLinejoin="round"/>
      <Path d="M9.5 20.5v-7h5v7" fill="none" stroke={detail} strokeWidth={1.8} strokeLinejoin="round"/>
    </>}
    {name === 'map' && <>
      <Path d="M19.8 10c0 5.2-7.8 11.2-7.8 11.2S4.2 15.2 4.2 10a7.8 7.8 0 1 1 15.6 0Z"
        fill={fill} stroke={ink} strokeWidth={1.8}/>
      <Circle cx={12} cy={10} r={2.5} fill={detail}/>
    </>}
    {name === 'list' && <>
      <Rect x={3.5} y={3} width={17} height={18} rx={3} fill={fill} stroke={ink} strokeWidth={1.8}/>
      <Path d="M7.5 8h9M7.5 12h9M7.5 16h6" fill="none" stroke={detail} strokeWidth={1.8} strokeLinecap="round"/>
    </>}
    {name === 'dice' && <>
      <Rect x={3} y={3} width={18} height={18} rx={4} fill={fill} stroke={ink} strokeWidth={1.8}/>
      {[[8,8],[16,8],[12,12],[8,16],[16,16]].map(([x,y]) => <Circle key={x + '-' + y} cx={x} cy={y} r={1.35} fill={detail}/>)}
    </>}
  </Svg>;
}



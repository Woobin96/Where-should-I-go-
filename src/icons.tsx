import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from './ui';

import type {Theme} from './discovery-query';

const themePaths:Record<Theme,string> = {
  바다:'M2 12q3-3 5 0t5 0 5 0 5 0 M2 17q3-3 5 0t5 0 5 0 5 0 M8 8a4 4 0 0 1 8 0',
  자연:'M12 2 6 10h3l-5 7h16l-5-7h3Z M12 17v5',
  맛집:'M3 12h18q-1 8-9 8t-9-8 M8 20h8 M6 9V6l15-3 M10 9V7l11-1',
  캠핑:'M3 20 14 3 M21 20 10 3 M2 20h20 M8 20l4-7 4 7',
  데이트:'M12 20 3.7 12C-1 6 7 0 12 6 17 0 25 6 20.3 12Z',
  액티비티:'M2 19 10 5l5 9 3-5 5 10Z M7 10l3 2 3-2 M10 5V2h5l-1 2h-4',
  힐링:'M12 20Q2 20 2 9q10 1 10 11 0-10 10-11 0 11-10 11 M8 10l4-7 4 7',
  당일치기:'M4 18V11l3-6h10l3 6v7H4Z M4 11h16 M7 14h1 M16 14h1 M6 18v2 M18 18v2',
};

export function ThemeIcon({name}:{name:Theme}) {
  return <Svg width={26} height={26} viewBox="0 0 24 24" aria-hidden>
    <Path d={themePaths[name]} stroke={colors.primary} strokeWidth={1.7} fill="none" strokeLinecap="round" strokeLinejoin="round"/>
  </Svg>;
}

type IconName = 'home' | 'map' | 'shuffle' | 'list';
export function Icon({name, size = 24, active = false}: {name: IconName; size?: number; active?: boolean}) {
  const ink = active ? colors.primary : colors.muted;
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
    {name === 'shuffle' && <Shuffle color={ink}/>}
  </Svg>;
}
export function Shuffle({color}:{color:string}){
  return <Path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 3-2 4-4m4-5c1-2 2-3 4-3h3m-3-3 3 3-3 3" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>;
}



import { createContext, useCallback, useContext, useRef, type ReactNode } from 'react';
import { regions, type Region } from './catalog';
import { draw } from './recommend';

const DrawContext = createContext<(() => Region) | null>(null);
export function TripProvider({children}: {children: ReactNode}) {
  const seen = useRef<string[]>([]);
  const pick = useCallback(() => {
    if (seen.current.length === regions.length) seen.current = [];
    const result = draw(regions,seen.current);
    if (result.kind !== 'result') throw new Error('등록된 여행지가 없습니다.');
    seen.current.push(result.region.id);
    return result.region;
  },[]);
  return <DrawContext.Provider value={pick}>{children}</DrawContext.Provider>;
}
export function useDraw() {
  const pick = useContext(DrawContext);
  if (!pick) throw new Error('TripProvider is required');
  return pick;
}

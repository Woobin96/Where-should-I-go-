import { createContext, useContext, useState, type ReactNode } from 'react';
import { regions, type Filters } from './catalog';
import { candidates, draw, filterKey } from './recommend';

function useTripState() {
  const [filters,setFilters] = useState<Filters>({moods:[]});
  const [history,setHistory] = useState<Record<string,string[]>>({});
  const [result,setResult] = useState<ReturnType<typeof draw>>();
  const [rolling,setRolling] = useState(false);
  function roll(reset = false) {
    const key = filterKey(filters);
    const seen = reset ? [] : history[key] ?? [];
    const next = draw(candidates(regions,filters),seen);
    setResult(next);
    setRolling(next.kind === 'result');
    if (next.kind === 'result') setHistory(previous => ({...previous,[key]:[...seen,next.region.id]}));
  }
  function changeFilters(next: Filters) {
    setFilters(next);
    setResult(undefined);
    setRolling(false);
  }
  return {filters,changeFilters,result,roll,rolling,setRolling};
}
const TripContext = createContext<ReturnType<typeof useTripState> | null>(null);
export function TripProvider({children}: {children: ReactNode}) {
  const state = useTripState();
  return <TripContext.Provider value={state}>{children}</TripContext.Provider>;
}
export function useTrip() {
  const trip = useContext(TripContext);
  if (!trip) throw new Error('TripProvider is required');
  return trip;
}

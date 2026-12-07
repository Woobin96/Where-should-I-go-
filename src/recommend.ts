import type { Filters, Region } from './catalog.ts';

export function candidates(regions: readonly Region[], filters: Filters) {
  return regions.filter(region =>
    (!filters.duration || region.durations.includes(filters.duration)) &&
    (!filters.transport || region.transports.includes(filters.transport)) &&
    (!filters.moods.length || filters.moods.some(mood => region.moods.includes(mood))));
}

export function draw(pool: Region[], seen: string[], random = Math.random) {
  const remaining = pool.filter(region => !seen.includes(region.id));
  if (!pool.length) return {kind: 'empty'} as const;
  if (!remaining.length) return {kind: 'exhausted'} as const;
  return {kind: 'result', region: remaining[Math.floor(random() * remaining.length)]} as const;
}

export function filterKey(filters: Filters) {
  return JSON.stringify([filters.duration, filters.transport, [...filters.moods].sort()]);
}

export function relaxation(regions: Region[], filters: Filters) {
  return [
    ['여행 기간', filters.duration, {...filters, duration: undefined}],
    ['이동 방법', filters.transport, {...filters, transport: undefined}],
    ['여행 분위기', filters.moods.length, {...filters, moods: []}],
  ].flatMap(([label, enabled, relaxed]) =>
    enabled && candidates(regions, relaxed as Filters).length ? [String(label)] : []);
}

export function mapUrl(region: string, name: string, address?: string) {
  return 'https://map.naver.com/p/search/' + encodeURIComponent(address ? name + ' ' + address : region + ' ' + name);
}

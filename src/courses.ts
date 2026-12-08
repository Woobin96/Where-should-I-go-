import data from '../assets/map/courses.json';
import { regions } from './catalog';

export const courses = data;
export const provinceNames = [...new Set(courses.map(course => course.province))].sort((a,b) => a.localeCompare(b,'ko'));
export function featuredCourse(id: string) {
  return regions.find(region => id.endsWith('-' + region.name + '시'));
}
export const courseSources: Record<string,string> = {
  '박물관·미술관':'https://www.data.go.kr/data/15017323/standard.do',
  '관광지':'https://www.data.go.kr/data/15021141/standard.do',
  '공원':'https://www.data.go.kr/data/15012890/standard.do',
  '전통시장':'https://www.data.go.kr/data/15012894/standard.do',
  '해변':'https://itour.incheon.go.kr/ssst/ssst/detail.do?cotId=ITD21122409301974310',
  '산책로':'https://itour.incheon.go.kr/ssst/ssst/detail.do?cotId=APD21120710052220112',
};


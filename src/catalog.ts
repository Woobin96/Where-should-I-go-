import { colors } from './theme.ts';

export const durations = ['당일치기', '1박 2일'] as const;
export const transports = ['자차', '대중교통'] as const;
export const moods = ['바다', '자연', '먹거리', '체험'] as const;
export const categories = ['랜드마크', '맛집', '카페', '체험'] as const;
export type Mood = typeof moods[number];
export type Category = typeof categories[number];
export type Filters = {
  duration?: typeof durations[number];
  transport?: typeof transports[number];
  moods: Mood[];
};
export type Region = {
  id: string;
  name: string;
  area: string;
  intro: string;
  durations: readonly Filters['duration'][];
  transports: readonly Filters['transport'][];
  moods: readonly Mood[];
  course: string[];
  palette: [string, string, string];
};
export type Place = {
  id: string;
  region: string;
  category: Category;
  name: string;
  intro: string;
  address?: string;
  source: string;
};

export const regions: Region[] = [
  {id:'wonju',name:'원주',area:'중앙동 시장 골목',intro:'옛 관청의 돌담을 지나 시장 골목으로. 중앙시장 2층에는 공방과 카페가 모여 있어요.',durations:['당일치기'],transports, moods:['먹거리','체험'],course:['gamyeong','wonju-market','miro-cafe'],palette:[colors.land,colors.boundary,colors.primary]},
  {id:'gangneung',name:'강릉',area:'안목·송정 해안',intro:'바다 가까이 걷다가 커피 향을 따라 잠깐 쉬어가세요. 안목에서 송정 쪽으로 해안 산책을 이어갈 수 있어요.',durations:['당일치기'],transports,moods:['바다','자연','먹거리'],course:['anmok','makguksu','coffee-street'],palette:[colors.sea,colors.visited,colors.primary]},
  {id:'jeonju',name:'전주',area:'한옥마을 교동',intro:'기와지붕 사이 골목을 걷고, 칼국수 한 그릇과 전통 공예를 함께 즐기는 코스예요.',durations,transports,moods:['먹거리','체험'],course:['gyeonggijeon','veteran','craft'],palette:[colors.sand,colors.boundary,colors.primary]},
  {id:'gunsan',name:'군산',area:'내항·월명동',intro:'내항을 따라 근대 건축과 영화 속 골목을 만나요. 중식당과 오래된 빵집도 같은 권역에 있어요.',durations:['당일치기'],transports,moods:['먹거리','체험'],course:['modern-museum','binhaewon','iseongdang'],palette:[colors.sea,colors.boundary,colors.muted]},
  {id:'gyeongju',name:'경주',area:'황남동 · 대릉원과 황리단길',intro:'고분 사이를 걷고 황리단길의 카페에서 쉬어가세요. 교촌까지 이어서 한옥 골목도 둘러볼 수 있어요.',durations,transports,moods:['먹거리','체험'],course:['daereungwon','hwangnambbang','no-words'],palette:[colors.tint,colors.visited,colors.primary]},
];

const wonjuMap = 'https://www.gangwon.to/page/gwtour2022/images/map/tourmap_02.pdf#page=2';
const gangneungGuide = 'https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=f8780f4a-af65-4428-bae9-bfa17a88d32a';
const jeonjuMap = 'https://hanok.jeonju.go.kr/assets/down/2203-hanokvillage-map-new.pdf';
const gunsanGuide = 'https://access.visitkorea.or.kr/cos/detail.do?cotId=5a438a23-a3f7-4449-9c4d-7d0f2ab8bcb9';
const gyeongjuMap = 'https://www.gyeongju.go.kr/design/tour2019/file/HroadMap.pdf';
type PlaceRow = [string, Category, string, string, string, string?];
function inRegion(region: string, rows: PlaceRow[]): Place[] {
  return rows.map(([id,category,name,intro,source,address]) => ({id,region,category,name,intro,address,source}));
}
export const places = [
  ...inRegion('wonju', [
    ['gamyeong','랜드마크','강원감영','조선시대 강원도 관찰사가 일하던 관청 터예요.', 'https://www.wonju.go.kr/www/downloadContentsFile.do?fileNm=cts3499_file01.pdf#page=167','강원특별자치도 원주시 원일로 85'],
    ['wonju-market','맛집','원주 중앙시장','시장 안 여러 점포에서 식사할 곳을 골라보세요.', 'https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=102622','강원특별자치도 원주시 중앙시장길 2'],
    ['miro-cafe','카페','미로예술시장 카페 구역','중앙시장 2층의 카페를 둘러보는 구역 안내예요.',wonjuMap,'강원특별자치도 원주시 중앙시장길 2, 2층'],
    ['miro-craft','체험','미로예술시장 공방 구역','시장 안 공방을 둘러보고 체험 가능 여부를 확인해 보세요.',wonjuMap,'강원특별자치도 원주시 중앙시장길 2, 2층'],
    ['culture-street','랜드마크','원주 문화의 거리','전통시장과 감영 주변을 잇는 도심 골목이에요.','https://www.wonju.go.kr/mayor/downloadContentsFile.do?fileNm=20240412_2_26.pdf#page=1'],
  ]),
  ...inRegion('gangneung', [
    ['anmok','랜드마크','안목해변','커피거리 앞에서 바다를 바라볼 수 있는 해변이에요.',gangneungGuide,'강원특별자치도 강릉시 창해로14번길 34 일대'],
    ['makguksu','맛집','해변막국수','해안 코스에 들를 수 있는 막국수 식당이에요.',gangneungGuide,'강원특별자치도 강릉시 창해로 95-7'],
    ['coffee-street','카페','강릉커피거리','해변을 따라 카페가 늘어선 거리예요.','https://access.visitkorea.or.kr/ms/detail.do?cotId=24329859-4dc1-44d0-96e5-fc20e0eb0553','강원특별자치도 강릉시 창해로14번길 20-1 일대'],
    ['songjeong-walk','체험','송정해변','안목 북쪽 해안에서 바다를 보며 걷는 야외 코스예요.','https://access.visitkorea.or.kr/ms/detail.do?cotId=1d37b90e-1f3b-4a94-8d9f-62f5af4c368a','강원특별자치도 강릉시 창해로 118'],
    ['gangmun','랜드마크','강문해변','송정에서 북쪽으로 이어지는 해안의 해변이에요.',gangneungGuide],
  ]),
  ...inRegion('jeonju', [
    ['gyeonggijeon','랜드마크','경기전','한옥마을 안에서 조선 왕실의 흔적을 볼 수 있어요.','https://japanese.visitkorea.or.kr/public/contents/columns/Jeonju_gotochi.pdf#page=4','전북특별자치도 전주시 완산구 태조로 44'],
    ['veteran','맛집','베테랑칼국수','들깨가루를 올린 칼국수가 소개된 교동 식당이에요.','https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=199603','전북특별자치도 전주시 완산구 경기전길 135'],
    ['hanok-cafe','카페','전주한옥마을전망대카페','한옥 지붕을 내려다보며 쉬어가기 좋은 전망 카페예요.','https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=a748195a-5e5c-407d-abd5-190da2049a9d','전북특별자치도 전주시 완산구 어진길 15'],
    ['craft','체험','전주공예품전시관','한지와 섬유 등 전통 공예를 만나는 곳이에요.',jeonjuMap,'전북특별자치도 전주시 완산구 태조로 15'],
    ['omokdae','랜드마크','오목대','둘레길과 전망대에서 한옥마을을 내려다보세요.',jeonjuMap],
  ]),
  ...inRegion('gunsan', [
    ['modern-museum','랜드마크','군산근대역사박물관','항구 도시 군산의 근대 생활상을 전시해요.','https://access.visitkorea.or.kr/cos/detail.do?cotId=98233de3-8684-4fb8-895d-6f892611e70a','전북특별자치도 군산시 해망로 240'],
    ['binhaewon','맛집','빈해원','근대 건물의 내부와 중식을 함께 만날 수 있는 곳이에요.','https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=2aa24f61-d006-497e-baa9-0e2628198f81','전북특별자치도 군산시 동령길 57'],
    ['iseongdang','카페','이성당','단팥빵과 야채빵으로 알려진 베이커리예요.',gunsanGuide,'전북특별자치도 군산시 중앙로 177'],
    ['chowon','체험','초원사진관','영화 8월의 크리스마스 촬영지를 둘러볼 수 있어요.','https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=15085','전북특별자치도 군산시 구영2길 12-1'],
    ['jinpo','랜드마크','진포해양테마공원','내항에서 퇴역 함선 등을 만날 수 있는 전시 공간이에요.','https://festival.gunsan.go.kr/files/2022_festival.pdf#page=16'],
  ]),
  ...inRegion('gyeongju', [
    ['daereungwon','랜드마크','대릉원','황리단길 옆 신라 고분군을 따라 산책해 보세요.','https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=fae63e1d-5b79-4bd6-b82c-2e35903f4192','경상북도 경주시 계림로 9'],
    ['hwangnambbang','맛집','황남빵','팥소를 채운 경주의 대표 간식을 만날 수 있어요.','https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=174265','경상북도 경주시 태종로 783'],
    ['no-words','카페','No Words','황리단길에 있는 2층 카페예요.','https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=d4fc13e0-49ae-4821-9535-cbb58cb75b93'],
    ['gyochon','체험','경주교촌마을','한옥 골목과 전통문화 체험 공간을 둘러볼 수 있어요.',gyeongjuMap],
    ['cheomseongdae','랜드마크','첨성대','신라 시대의 천문 관측 유적이에요.','https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=fae63e1d-5b79-4bd6-b82c-2e35903f4192','경상북도 경주시 첨성로 140-25'],
  ]),
];





# 대한민국 여행 지도 데이터

앱에 포함한 경계 파일은 geoBoundaries gbOpen KOR의 단순화 GeoJSON에서 좌표를 소수점 네 자리로 반올림하고 표기명을 한국어로 바꾼 사본입니다. 여행용 개략도로 제공합니다.

- 시도 경계 17개는 Natural Earth(2021), Public Domain입니다. [원본 ADM1](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/KOR/ADM1/geoBoundaries-KOR-ADM1_simplified.geojson)
- 시군구 경계 228개는 geoBoundaries와 citypopulation.de(2020), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)입니다. [원본 ADM2](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/KOR/ADM2/geoBoundaries-KOR-ADM2_simplified.geojson)

한국어 지명과 여행지 핀은 앱에서 추가했습니다. 작은 섬의 표식은 대략적인 위치를 나타냅니다. 최신 행정구역 개편과 도로 정보는 반영하지 않습니다.

## 동네 코스

2026년 12월 8일 공공데이터포털에서 내려받은 [전국박물관미술관정보](https://www.data.go.kr/data/15017323/standard.do), [전국관광지정보](https://www.data.go.kr/data/15021141/standard.do), [전국전통시장](https://www.data.go.kr/data/15012894/standard.do), [전국도시공원정보](https://www.data.go.kr/data/15012890/standard.do)의 장소명·주소·좌표를 사용했습니다. 자료 제공은 각 지자체 및 공공기관입니다. 덕적도는 인천투어의 [서포리해변](https://itour.incheon.go.kr/ssst/ssst/detail.do?cotId=ITD21122409301974310)과 [서포리웰빙삼림욕산책로](https://itour.incheon.go.kr/ssst/ssst/detail.do?cotId=APD21120710052220112)를 연결했습니다.

지도에 수록된 228개 시군구별로 같은 구역 안의 가까운 장소 2~3곳을 묶었습니다. 추천 순서는 앱에서 정했습니다. 장소 간 거리는 좌표로 비교했고 실제 보행 경로나 개방 여부는 현장에서 달라질 수 있습니다. 시군구 선택 이름은 지도 경계 기준이며 장소 주소는 제공 기관 표기를 따릅니다.

## 장소 핀

기존 지역 가이드의 장소는 이름·주소와 좌표를 대조할 수 있는 경우 지도에 함께 표시합니다. 관광지와 빈해원 좌표에는 [VisitKorea 공개 데이터 사본](https://github.com/fud21/visitkorea/tree/main/data/processed)을 사용했습니다. 원주 중앙시장 2층의 공방과 카페 구역은 전국전통시장 자료의 시장 대표 좌표를 공유합니다. 강릉 해안의 두 핀은 한국관광공사 열린관광의 [강릉커피거리](https://access.visitkorea.or.kr/ms/detail.do?cotId=24329859-4dc1-44d0-96e5-fc20e0eb0553)와 [씨마크호텔](https://access.visitkorea.or.kr/acm/detail.do?cotId=9731148d-0b30-49c2-b840-e8c09803c446) 자료를 따릅니다.

# 어디가지?

주사위를 눌러 국내 여행지 한 곳을 추천받는 Expo 앱입니다. 원주·강릉·전주·군산·경주의 코스와 장소 25곳을 앱에 포함합니다.

## 설치와 실행

Node.js 22.13 이상(22.x) 또는 24.3 이상(24.x)과 npm을 준비한 뒤 프로젝트 폴더에서 실행합니다.

```sh
npm ci
npm run web
```

터미널에 표시된 웹 주소를 엽니다. **환경변수 없이** 추천, 지역과 장소 상세, 데모 후기 작성·수정·삭제를 사용할 수 있습니다. 외부 지도와 출처 페이지를 열 때에는 인터넷 연결이 필요합니다.

### 폰에서 보기

1. iOS는 App Store, Android는 Google Play에서 **SDK 58을 지원하는 Expo Go**를 설치합니다. [Expo Go 설치 안내](https://expo.dev/go)
2. PC와 휴대폰을 같은 Wi-Fi에 연결하고 PC에서 `npx expo start --go`를 실행합니다.
3. iOS 카메라 또는 Android Expo Go의 QR 스캔으로 터미널 QR 코드를 엽니다.
4. QR 연결이 어려우면 `npm run web -- --lan`으로 실행하고 같은 Wi-Fi의 휴대폰 브라우저에서 터미널에 표시된 PC의 LAN 주소를 엽니다.

### Android APK 받기

[Android APK 빌드 목록](https://github.com/Woobin96/Where-should-I-go-/actions/workflows/android-apk.yml)에서 성공한 실행을 열고 **Artifacts → eodigaji.apk**를 다운로드합니다. GitHub 로그인 후 받은 APK를 Android 폰에서 열어 설치합니다. 다운로드 보관 기간은 30일입니다. 최신 코드로 다시 만들 때는 **Run workflow → main**을 선택합니다. Expo 템플릿의 테스트 서명으로 빌드하며 앱에 JavaScript가 포함됩니다.

### Windows에서 내 iPhone에 설치 (수동 빌드)

1. GitHub에 로그인하고 [iPhone IPA 빌드](https://github.com/Woobin96/Where-should-I-go-/actions/workflows/ios-ipa.yml)에서 성공한 실행을 엽니다. **Artifacts → eodigaji-iphone**을 다운로드하고 ZIP을 한 번 풀어 `eodigaji.ipa`를 꺼냅니다.
2. PC에 [Sideloadly](https://sideloadly.io/)를 설치합니다. 공식 사이트의 Windows용 iTunes·iCloud 설치 안내도 확인합니다.
3. iPhone을 USB로 연결하고 **이 컴퓨터를 신뢰**합니다. Sideloadly에서 iPhone을 선택하고 IPA를 끌어놓은 뒤 본인 Apple 계정을 입력하고 **Start**를 누릅니다.
4. 첫 실행 시 신뢰 안내가 뜨면 iPhone의 **설정 → 일반 → VPN 및 기기 관리**에서 본인 개발자 계정을 신뢰합니다. 개발자 모드를 요구하면 **설정 → 개인정보 보호 및 보안 → 개발자 모드**를 켜고 재시동합니다.

IPA는 설치할 때 본인 계정으로 서명합니다. 무료 계정의 서명은 7일간 유효하며 계속 사용하려면 같은 계정으로 갱신합니다. GitHub 빌드에는 Apple 계정이나 인증서를 입력할 필요가 없습니다.

## 추천과 장소 데이터

- 앱을 열면 지도 핀과 주사위를 결합한 브랜드 아이콘이 약 1.5초 동안 한 번 부드럽게 커졌다 돌아옵니다. 동작 줄이기 설정에서는 정지 아이콘을 표시합니다. 첫 실행은 로그인 화면으로 이어집니다. 비회원으로 둘러보거나 데모 계정으로 시작할 수 있습니다. 연결 모드에서는 이메일 가입·인증·로그인 후 Supabase 세션을 복원하고 자동 갱신합니다. 홈 오른쪽 계정 버튼에서 로그아웃할 수 있습니다. 하단 R의 주사위를 누르면 짧은 애니메이션 뒤 지역과 동네가 나옵니다. 다섯 곳을 모두 확인하면 다음 뽑기에서 목록이 새로 시작됩니다.
- List는 지역·장소 후기를 모아 FlashList로 보여줍니다. 데모에서는 이 기기에 작성한 후기가 먼저 나오고 샘플 100개가 이어집니다. 공유 모드에서는 Supabase의 공개 후기를 최신순으로 보여줍니다.
- 각 장소의 공개 관광 자료는 [장소 데이터](src/catalog.ts)와 장소 화면에서 확인할 수 있습니다. 카페 거리나 시장 구역처럼 개별 매장이 아닌 항목은 화면에 해당 범위를 표시합니다. 주소는 확보한 항목에 표시하고, 나머지는 장소명으로 지도에서 검색합니다. 영업시간·주차는 방문 전 확인으로 안내합니다.
### Map 사용법

1. **여행 지도**에서 시도를 누른 뒤 시군구를 선택합니다. 하단의 **동네 코스 보기**에서 코스 순서와 각 장소의 주소를 확인합니다. 전국 17개 시도, 여행 지도 경계 기준 228개 시군구, 장소 697곳을 담았습니다.
2. 지역명이나 장소명을 입력하거나 관광지·맛집·카페·숙소·체험을 선택해 핀을 좁힙니다. 지도를 옮긴 뒤 **현 지도에서 검색**을 누르면 화면 안의 결과만 나옵니다. **내 위치**는 누를 때 위치 권한을 요청합니다.
3. 지도를 확대하면 시도별 장소 수에서 시군구별 개수, 개별 장소 핀으로 바뀝니다. 숫자로 묶인 핀을 누르면 더 확대됩니다. 거리 지도는 인터넷 연결 시 OpenStreetMap 타일을 표시합니다. 연결이 없어도 경계, 장소 핀, 검색과 코스는 사용할 수 있습니다. 코스 연결선은 등록 순서를 표시합니다. [지도 출처](assets/map/SOURCES.md) · [OpenStreetMap 저작권](https://www.openstreetmap.org/copyright)
4. 장소 카드의 **길찾기**는 카카오맵 목적지 링크를 엽니다. **후기**는 해당 장소의 실제 저장된 평점·후기로 연결됩니다. **찜한 장소**와 **방문한 지역** 기록은 현재 기기에 계정별로 저장되며, 방문한 시도를 다시 누르면 기록을 취소할 수 있습니다.

Home 표지 사진은 Werwty의 [Gyeongju.jpg](https://commons.wikimedia.org/wiki/File:Gyeongju.jpg)를 축소하고 화면 비율에 맞게 자른 이미지입니다. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)으로 이용합니다.

홈은 랜덤 뽑기, 8개 여행 테마, 추천 지역, 계절 코스와 최근 후기 두 건을 보여줍니다. 추천 지역은 편집 추천이고 캠핑 테마는 한국관광공사 고캠핑으로 연결합니다. 강릉 카드 사진은 Mobius6의 [Anmok Beach 20220430 009](https://commons.wikimedia.org/wiki/File:Anmok_Beach_20220430_009.jpg)이며 카드 비율에 맞춰 표시합니다. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

## 데모 후기와 공유 후기

| 모드 | 읽기 | 작성 및 저장 |
|---|---|---|
| 데모 | 현재 기기의 데모 후기 | 로그인 없이 작성합니다. AsyncStorage에 저장하며 웹에서는 같은 브라우저 프로필과 사이트 주소에서 유지됩니다. |
| Supabase | 로그인 없이 공개 후기 읽기 | 이메일 계정으로 로그인한 뒤 작성합니다. 동일 Supabase 프로젝트를 사용하는 기기에서 공유됩니다. |

두 모드의 기록은 각각 저장됩니다. 데모 화면과 후기 카드에 로컬 저장임을 표시합니다. Supabase 후기의 수정과 삭제는 RLS로 작성자에게만 허용하고, 다른 이용자의 후기에는 로그인한 계정으로 신고할 수 있습니다. 신고는 DB에 접수되며 운영자가 Supabase에서 조회할 수 있습니다.

### 보유한 Supabase 프로젝트에 연결

1. Supabase Dashboard의 SQL Editor에서 [후기 기본 스키마](supabase/migrations/202612070001_reviews.sql), [지도 장소 등록](supabase/migrations/202612090001_atlas_places.sql) 순서로 실행합니다. 기존 스키마를 적용했다면 지도 장소 등록만 실행합니다. 지역·장소 ID를 변경할 때는 DB 대상에도 후속 마이그레이션을 적용합니다.
2. Authentication에서 이메일 로그인을 활성화합니다. 이메일 확인이 필요한 설정이라면 앱에서 가입하고 받은 메일로 계정을 확인한 뒤 앱에 돌아와 로그인합니다.
3. [.env.example](.env.example)을 `.env.local`로 복사하고 프로젝트 URL과 클라이언트용 **publishable key**를 채웁니다. `EXPO_PUBLIC_` 값은 앱에 포함되므로 service role 키 및 비밀 키는 사용하지 않습니다.
4. 실행 중인 Expo를 종료하고 다시 시작합니다. 두 값이 없거나 하나가 비어 있으면 데모 모드로 실행됩니다.
5. 비로그인 상태에서 후기 읽기, 계정 A로 작성, 계정 B로 조회 및 신고, 계정 A로 수정·삭제를 확인합니다.

## 검증

```sh
npm test
npm run typecheck
npx expo export --platform ios --platform android
```


### 실행 결과

| 항목 | 결과 |
|---|---|
| 추천·지도 URL·데모 저장소 단위 테스트 | 9개 통과. 전국 경계 228개와 코스 ID 일치, 코스당 2~3개 장소와 좌표상 근접성, 조건 없음, 기간·이동 방법·분위기, 중복 방지, 0개·1개·소진과 초기화, 장소 연결, 후기 저장 및 유효성 확인 |
| Chrome 320px | 아이콘 전용 진입 화면, 전국 확대·초기화, 제주 지역 선택, 장소 검색과 빈 결과, 숙소 필터, 모의 현재 위치와 현 지도 검색, 찜·방문 기록 새로고침 복구, 동네 코스 열기, 첫 실행 로그인·비회원 진입, 데모 계정 유지·로그아웃, 홈 테마와 뽑기, 주사위 뽑기와 중복 방지, 데모 후기 목록, 지역·장소 이동, 지도 검색 URL로 새 탭 열기, 빈 후기에서 작성, 페이지 새로고침 후 데모 표시와 저장 확인, 수정·삭제 통과. 외부 지도 전환은 테스트 응답으로 확인하고 거리 타일 요청은 차단해 오프라인 동작을 검증 |
| PostgreSQL RLS | PGlite에서 마이그레이션을 실행해 비로그인 읽기, 작성자 권한, 작성자 사칭 차단, 신고와 중복 신고 차단 확인 |
| Expo | TypeScript 검사와 iOS·Android용 JS 번들 내보내기 성공 |

브라우저와 DB 검사를 다시 실행하려면 아래 선택 테스트 도구를 설치합니다. 브라우저 검사는 설치된 Chrome을 사용합니다.

```sh
npm install --prefix .verification playwright-core @electric-sql/pglite
node tests/rls.cjs
npm run web -- --localhost --port 8093
```

웹 서버를 켜둔 상태에서 별도 터미널에서 `node tests/browser.cjs`를 실행합니다.

### 미확인 항목

- iOS·Android 실기기에서 Expo Go 실행, 지도 앱 전환, 앱 종료 후 네이티브 저장소 복구, 시스템 글자 확대와 VoiceOver·TalkBack 동작.
- 실제 Supabase 프로젝트의 인증 메일 수신, 로그인 세션 및 기기 간 후기 공유. DB 권한 테스트에서는 로컬에서 Supabase 역할과 사용자 ID를 재현했습니다.
- 현재 Expo SDK 58의 `npm audit`에 Expo Fingerprint 의존성 계열 중간 등급 항목 3개가 남습니다. npm이 제안하는 자동 변경은 Expo의 메이저 버전 변경입니다.

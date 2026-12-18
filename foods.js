/* 강아지 사료 칼로리 계산기 — foods.js
   인기 국내·글로벌 강아지 사료 열량 데이터베이스 (2026-12-18 확장, 93종)
   ─────────────────────────────────────────────
   · kcalPer100g : 제조사 표기 대사에너지(ME)를 100g 기준으로 환산한 값 (원물/as-fed)
   · protein / fat : 조단백·조지방(%). basis 가 "DM" 이면 수분 제거(건물) 기준,
                     "asFed" 이면 제품 그대로(수분 포함) 기준
   · moisture : 제품 표기 수분 함량(%) — 비교표 원물 ↔ 건물(DM) 환산에 사용.
                null 이면 수분 미공개(환산 불가로 표시).
   · moistureNote : 수분 값의 출처·기준 메모(예: 보장성분 최대값 기준 환산)
   · category : 건사료 / 동결건조 / 화식 / 에어드라이 / 습식 / 처방식
   · rx : true 이면 수의사 처방용 기능식(처방식). 일반 급여 전 수의사 상담 필요.
   · tags : 라벨 원료·표기에서 확인된 주요 단백질원/곡물 여부 (확인된 것만)
   · source : 값을 확인한 공식/신뢰 페이지
   · coupangUrl : (선택) 쿠팡 파트너스 승인 후 이 사료에 연결할 단축 URL.
                  비어 있으면 app.js 가 공통 파트너스 링크로 연결한다.
   리뉴얼·라인업에 따라 값이 달라질 수 있으므로 포장지 표기를 최종 확인할 것.
*/
window.DOG_FOODS = [
  {
    "id": "rc-mini-indoor-adult",
    "brand": "로얄캐닌",
    "name": "미니 인도어 어덜트",
    "brandEn": "Royal Canin",
    "kcalPer100g": 377,
    "protein": 19,
    "fat": 12,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "오리",
      "곡물"
    ],
    "note": "쌀·밀·옥수수 함유. 실내 소형견용.",
    "source": "https://www.royalcanin.com/kr/dogs/products/retail-products/mini-indoor-adult-2434",
    "moisture": 10.5,
    "moistureNote": "등록성분량 수분 10.5% 이하 (로얄캐닌 공식)"
  },
  {
    "id": "rc-mini-adult",
    "brand": "로얄캐닌",
    "name": "미니 어덜트",
    "brandEn": "Royal Canin",
    "kcalPer100g": 391,
    "protein": 25,
    "fat": 14,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "오리",
      "칠면조",
      "곡물"
    ],
    "note": "10개월 이후 10kg 미만 소형 성견.",
    "source": "https://www.royalcanin.com/kr/dogs/products/retail-products/mini-adult-3001",
    "moisture": 10.5,
    "moistureNote": "등록성분량 수분 10.5% 이하 (로얄캐닌 공식)"
  },
  {
    "id": "rc-mini-puppy",
    "brand": "로얄캐닌",
    "name": "미니 퍼피",
    "brandEn": "Royal Canin",
    "kcalPer100g": 407,
    "protein": 28.5,
    "fat": 18,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "오리",
      "칠면조",
      "곡물"
    ],
    "note": "2~10개월 소형견 자견용.",
    "source": "https://www.royalcanin.com/kr/dogs/products/retail-products/puppy---mini-3000"
  },
  {
    "id": "rc-maltese-adult",
    "brand": "로얄캐닌",
    "name": "말티즈 어덜트",
    "brandEn": "Royal Canin",
    "kcalPer100g": 403,
    "protein": 24,
    "fat": 18,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "오리",
      "칠면조",
      "곡물"
    ],
    "note": "견종별 전용. 쌀가루·옥수수가루 함유.",
    "source": "https://www.royalcanin.com/kr/dogs/products/retail-products/maltese-adult-3995"
  },
  {
    "id": "rc-poodle-adult",
    "brand": "로얄캐닌",
    "name": "푸들 어덜트",
    "brandEn": "Royal Canin",
    "kcalPer100g": 406,
    "protein": 30,
    "fat": 19,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "오리",
      "칠면조",
      "곡물"
    ],
    "note": "견종별 전용. 옥수수·밀글루텐 함유.",
    "source": "https://www.royalcanin.com/kr/dogs/products/retail-products/poodle-adult-3057"
  },
  {
    "id": "rc-bichon-adult",
    "brand": "로얄캐닌",
    "name": "비숑 프리제 어덜트",
    "brandEn": "Royal Canin",
    "kcalPer100g": 385,
    "protein": 29,
    "fat": 15,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "오리",
      "칠면조",
      "곡물"
    ],
    "note": "견종별 전용. 쌀·옥수수·밀 함유.",
    "source": "https://www.royalcanin.com/kr/dogs/products/retail-products/bichon-frise-adult-4134"
  },
  {
    "id": "rc-mini-adult-pouch",
    "brand": "로얄캐닌",
    "name": "미니 어덜트 파우치",
    "brandEn": "Royal Canin",
    "kcalPer100g": 86.7,
    "protein": 5.6,
    "fat": 3.2,
    "basis": "asFed",
    "category": "습식",
    "tags": [
      "닭고기",
      "돼지고기"
    ],
    "note": "수분 84.1%. 85g 파우치.",
    "source": "https://www.royalcanin.com/kr/dogs/products/retail-products/mini-adult-1096",
    "moisture": 84.1,
    "moistureNote": "제품 표기 수분 84.1%"
  },
  {
    "id": "hills-adult-small-bites",
    "brand": "힐스",
    "name": "사이언스 다이어트 어덜트 스몰 바이트 치킨&보리",
    "brandEn": "Hill's Science Diet",
    "kcalPer100g": 368.3,
    "protein": 24,
    "fat": 15.1,
    "basis": "DM",
    "category": "건사료",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "닭고기·보리·현미. 성분은 건물 기준.",
    "source": "https://www.hillspet.co.kr/dog-food/science-diet-adult-small-bites-dry",
    "moisture": 10,
    "moistureNote": "보장성분 수분 최대 10% 기준 환산(참고)"
  },
  {
    "id": "hills-adult-small-mini",
    "brand": "힐스",
    "name": "사이언스 다이어트 어덜트 스몰&미니",
    "brandEn": "Hill's Science Diet",
    "kcalPer100g": 369.9,
    "protein": 25,
    "fat": 15.3,
    "basis": "DM",
    "category": "건사료",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "소형견 일상식. 성분은 건물 기준.",
    "source": "https://www.hillspet.co.kr/dog-food/science-diet-adult-small-paws-breed-dry",
    "moisture": 10,
    "moistureNote": "보장성분 수분 최대 10% 기준 환산(참고)"
  },
  {
    "id": "hills-puppy-small-mini",
    "brand": "힐스",
    "name": "사이언스 다이어트 퍼피 스몰&미니 치킨&현미",
    "brandEn": "Hill's Science Diet",
    "kcalPer100g": 378,
    "protein": 28.9,
    "fat": 19.7,
    "basis": "DM",
    "category": "건사료",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "1세 이하 소형견. 성분은 건물 기준.",
    "source": "https://www.hillspet.co.kr/dog-food/science-diet-puppy-small-paws-breed-dry",
    "moisture": 10,
    "moistureNote": "보장성분 수분 최대 10% 기준 환산(참고)"
  },
  {
    "id": "hills-adult-light-small-mini",
    "brand": "힐스",
    "name": "사이언스 다이어트 어덜트 라이트 스몰&미니",
    "brandEn": "Hill's Science Diet",
    "kcalPer100g": 296.8,
    "protein": 24.9,
    "fat": 8.2,
    "basis": "DM",
    "category": "건사료",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "저칼로리 체중관리용. 성분은 건물 기준.",
    "source": "https://www.hillspet.co.kr/dog-food/science-diet-adult-light-small-paws-breed-dry",
    "moisture": 10,
    "moistureNote": "보장성분 수분 최대 10% 기준 환산(참고)"
  },
  {
    "id": "hills-adult7-small-mini",
    "brand": "힐스",
    "name": "사이언스 다이어트 어덜트 7+ 스몰&미니",
    "brandEn": "Hill's Science Diet",
    "kcalPer100g": 361.9,
    "protein": 21.5,
    "fat": 15,
    "basis": "DM",
    "category": "건사료",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "7세 이상 소형견. 성분은 건물 기준.",
    "source": "https://www.hillspet.com/dog-food/science-diet-mature-adult-small-paws-breed-dry",
    "moisture": 10,
    "moistureNote": "보장성분 수분 최대 10% 기준 환산(참고)"
  },
  {
    "id": "orijen-original",
    "brand": "오리젠",
    "name": "오리지널 독",
    "brandEn": "ORIJEN",
    "kcalPer100g": 386,
    "protein": 38,
    "fat": 18,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "칠면조",
      "생선",
      "계란",
      "그레인프리"
    ],
    "note": "전연령. 통원육(WHOLEPREY) 레시피.",
    "source": "https://www.doowonpet.co.kr/orijen/"
  },
  {
    "id": "orijen-six-fish",
    "brand": "오리젠",
    "name": "식스피쉬 독",
    "brandEn": "ORIJEN",
    "kcalPer100g": 388,
    "protein": 38,
    "fat": 18,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "생선",
      "그레인프리"
    ],
    "note": "전연령. 생선 단백 중심.",
    "source": "https://www.doowonpet.co.kr/orijen/"
  },
  {
    "id": "orijen-small-breed",
    "brand": "오리젠",
    "name": "스몰브리드 독",
    "brandEn": "ORIJEN",
    "kcalPer100g": 390,
    "protein": 39,
    "fat": 18,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "칠면조",
      "생선",
      "그레인프리"
    ],
    "note": "소형 성견용.",
    "source": "https://www.doowonpet.co.kr/orijen/"
  },
  {
    "id": "orijen-puppy",
    "brand": "오리젠",
    "name": "퍼피 독",
    "brandEn": "ORIJEN",
    "kcalPer100g": 400,
    "protein": 38,
    "fat": 20,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "칠면조",
      "생선",
      "계란",
      "그레인프리"
    ],
    "note": "소·중형견 자견용.",
    "source": "https://www.doowonpet.co.kr/orijen/"
  },
  {
    "id": "orijen-senior",
    "brand": "오리젠",
    "name": "시니어 독",
    "brandEn": "ORIJEN",
    "kcalPer100g": 371,
    "protein": 38,
    "fat": 15,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "칠면조",
      "생선",
      "그레인프리"
    ],
    "note": "노령견용.",
    "source": "https://www.doowonpet.co.kr/orijen/"
  },
  {
    "id": "orijen-fit-trim",
    "brand": "오리젠",
    "name": "피트앤트림 독",
    "brandEn": "ORIJEN",
    "kcalPer100g": 353,
    "protein": 40,
    "fat": 13,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "칠면조",
      "생선",
      "그레인프리"
    ],
    "note": "체중 관리용.",
    "source": "https://www.doowonpet.co.kr/orijen/"
  },
  {
    "id": "acana-adult-small-breed",
    "brand": "아카나",
    "name": "어덜트 스몰 브리드 레시피",
    "brandEn": "ACANA",
    "kcalPer100g": 351,
    "protein": 31,
    "fat": 17,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "칠면조",
      "생선",
      "계란",
      "그레인프리"
    ],
    "note": "소형 성견용.",
    "source": "https://apac.acana.com/ko-KR/ap-ns-aca-adult-small.html"
  },
  {
    "id": "acana-puppy-small-breed",
    "brand": "아카나",
    "name": "퍼피 스몰 브리드 레시피",
    "brandEn": "ACANA",
    "kcalPer100g": 366,
    "protein": 33,
    "fat": 20,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "칠면조",
      "생선",
      "계란",
      "그레인프리"
    ],
    "note": "소형견 자견용.",
    "source": "https://apac.acana.com/ko-KR/ap-ns-aca-puppy-small.html"
  },
  {
    "id": "acana-grassfed-lamb",
    "brand": "아카나",
    "name": "싱글 그래스펙 램 레시피",
    "brandEn": "ACANA",
    "kcalPer100g": 339.3,
    "protein": 31,
    "fat": 15,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "양고기",
      "그레인프리"
    ],
    "note": "단일 동물성 원료(양고기). 전연령.",
    "source": "https://apac.acana.com/ko-KR/ap-ns-aca-singles-lamb-new.html"
  },
  {
    "id": "now-small-breed-adult",
    "brand": "나우 프레쉬",
    "name": "스몰브리드 어덜트",
    "brandEn": "NOW FRESH",
    "kcalPer100g": 371.1,
    "protein": 28,
    "fat": 18,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "칠면조",
      "연어",
      "오리",
      "계란",
      "그레인프리"
    ],
    "note": "뼈를 발라낸 칠면조·연어·오리.",
    "source": "https://petfood.best/foods/445"
  },
  {
    "id": "now-small-breed-puppy",
    "brand": "나우 프레쉬",
    "name": "스몰브리드 퍼피",
    "brandEn": "NOW FRESH",
    "kcalPer100g": 377.3,
    "protein": 29,
    "fat": 19,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "칠면조",
      "연어",
      "오리",
      "계란",
      "그레인프리"
    ],
    "note": "소형견 자견용.",
    "source": "https://petfood.best/foods/444"
  },
  {
    "id": "now-small-breed-senior",
    "brand": "나우 프레쉬",
    "name": "스몰브리드 시니어",
    "brandEn": "NOW FRESH",
    "kcalPer100g": 340.6,
    "protein": 26,
    "fat": 12,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "칠면조",
      "연어",
      "오리",
      "계란",
      "그레인프리"
    ],
    "note": "7세 이상 소형견.",
    "source": "https://petfood.best/foods/446"
  },
  {
    "id": "ziwi-air-beef",
    "brand": "지위픽",
    "name": "에어드라이 소고기 독",
    "brandEn": "ZIWI Peak",
    "kcalPer100g": 490,
    "protein": 38,
    "fat": 30,
    "basis": "asFed",
    "category": "에어드라이",
    "tags": [
      "소고기",
      "그레인프리"
    ],
    "note": "뉴질랜드산 에어드라이. 전연령.",
    "source": "https://petfood.best/foods/867"
  },
  {
    "id": "ziwi-air-lamb",
    "brand": "지위픽",
    "name": "에어드라이 양고기 독",
    "brandEn": "ZIWI Peak",
    "kcalPer100g": 495,
    "protein": 38,
    "fat": 30,
    "basis": "asFed",
    "category": "에어드라이",
    "tags": [
      "양고기",
      "그레인프리"
    ],
    "note": "뉴질랜드산 에어드라이. 전연령.",
    "source": "https://petfood.best/foods/866"
  },
  {
    "id": "ziwi-air-venison",
    "brand": "지위픽",
    "name": "에어드라이 사슴고기 독",
    "brandEn": "ZIWI Peak",
    "kcalPer100g": 465,
    "protein": 44,
    "fat": 24,
    "basis": "asFed",
    "category": "에어드라이",
    "tags": [
      "사슴고기",
      "그레인프리"
    ],
    "note": "단일 단백질(사슴고기). 전연령.",
    "source": "https://petfood.best/foods/868"
  },
  {
    "id": "ziwi-air-mackerel-lamb",
    "brand": "지위픽",
    "name": "에어드라이 고등어&양고기 독",
    "brandEn": "ZIWI Peak",
    "kcalPer100g": 450,
    "protein": 44,
    "fat": 24,
    "basis": "asFed",
    "category": "에어드라이",
    "tags": [
      "생선",
      "양고기",
      "그레인프리"
    ],
    "note": "고등어+양고기. 전연령.",
    "source": "https://petfood.best/foods/870"
  },
  {
    "id": "ziwi-can-beef",
    "brand": "지위픽",
    "name": "캔 소고기",
    "brandEn": "ZIWI Peak",
    "kcalPer100g": 125,
    "protein": 9,
    "fat": 5.5,
    "basis": "asFed",
    "category": "습식",
    "tags": [
      "소고기",
      "그레인프리"
    ],
    "note": "수분 78%. 170g/390g 캔.",
    "source": "https://petfood.best/foods/771",
    "moisture": 78,
    "moistureNote": "제품 표기 수분 78%"
  },
  {
    "id": "nb-lid-salmon-sweet-potato",
    "brand": "내추럴발란스",
    "name": "L.I.D. 고구마 & 연어",
    "brandEn": "Natural Balance",
    "kcalPer100g": 331,
    "protein": 21,
    "fat": 10,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "연어",
      "생선",
      "그레인프리"
    ],
    "note": "제한원료(L.I.D.) 레시피.",
    "source": "https://petfood.best/foods/93"
  },
  {
    "id": "nb-li-duck-potato",
    "brand": "내추럴발란스",
    "name": "L.I. 오리 & 감자",
    "brandEn": "Natural Balance",
    "kcalPer100g": 357.1,
    "protein": 24,
    "fat": 10,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "오리",
      "그레인프리"
    ],
    "note": "제한원료(L.I.) 레시피.",
    "source": "https://petfood.best/foods/1243"
  },
  {
    "id": "proplan-small-toy-adult",
    "brand": "퓨리나 프로플랜",
    "name": "스몰앤토이 어덜트",
    "brandEn": "Purina Pro Plan",
    "kcalPer100g": 380,
    "protein": 29,
    "fat": 17,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "10kg 미만 소형 성견.",
    "source": "https://petfood.best/foods/991"
  },
  {
    "id": "proplan-optilife-small-mini",
    "brand": "퓨리나 프로플랜",
    "name": "옵티라이프 스몰 & 미니 어덜트",
    "brandEn": "Purina Pro Plan",
    "kcalPer100g": 367,
    "protein": 24,
    "fat": 15,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "소형견 일상식.",
    "source": "https://petfood.best/foods/156"
  },
  {
    "id": "proplan-small-toy-puppy",
    "brand": "퓨리나 프로플랜",
    "name": "스몰앤토이 퍼피",
    "brandEn": "Purina Pro Plan",
    "kcalPer100g": 390,
    "protein": 32,
    "fat": 20,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "소형견 자견용.",
    "source": "https://petfood.best/foods/932"
  },
  {
    "id": "proplan-sensitive-skin-small",
    "brand": "퓨리나 프로플랜",
    "name": "스몰&미니 센서티브 스킨 (연어)",
    "brandEn": "Purina Pro Plan",
    "kcalPer100g": 398,
    "protein": 30,
    "fat": 18,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "연어",
      "생선",
      "곡물"
    ],
    "note": "연어가 1원료. 밀 무첨가.",
    "source": "https://www.purina.co.uk/dog/dog-food/product-proplan-adult-small-sensitive-skin-salmon"
  },
  {
    "id": "nutro-natural-choice-small-breed",
    "brand": "뉴트로",
    "name": "내추럴초이스 스몰브리드 어덜트 치킨&현미",
    "brandEn": "NUTRO",
    "kcalPer100g": 369.7,
    "protein": 26,
    "fat": 16,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "닭고기·현미·보리·귀리.",
    "source": "https://meongbap.com/foods/591/"
  },
  {
    "id": "nutro-natural-choice-adult",
    "brand": "뉴트로",
    "name": "내추럴초이스 어덜트 치킨&현미",
    "brandEn": "NUTRO",
    "kcalPer100g": 363.1,
    "protein": 24,
    "fat": 14,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "중·대형 성견 일상식.",
    "source": "https://meongbap.com/foods/590/"
  },
  {
    "id": "harim-thereal-crunch-chicken",
    "brand": "하림 더리얼",
    "name": "크런치 닭고기 어덜트",
    "brandEn": "Harim TheReal",
    "kcalPer100g": 376,
    "protein": 26,
    "fat": 16,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기"
    ],
    "note": "국산. 단일 육류(닭고기) 설계.",
    "source": "https://petfood.best/foods/60"
  },
  {
    "id": "harim-thereal-crunch-salmon",
    "brand": "하림 더리얼",
    "name": "크런치 연어 어덜트",
    "brandEn": "Harim TheReal",
    "kcalPer100g": 376,
    "protein": 26,
    "fat": 16,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "연어",
      "생선"
    ],
    "note": "국산. 단일 육류(연어) 설계.",
    "source": "https://petfood.best/foods/1602"
  },
  {
    "id": "naturalcore-eco1-lamb",
    "brand": "내추럴코어",
    "name": "에코1 하이포알러제닉 양고기",
    "brandEn": "Natural Core",
    "kcalPer100g": 350,
    "protein": 24,
    "fat": 12,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "양고기",
      "곡물"
    ],
    "note": "가수분해 양고기. 유기농 현미·보리.",
    "source": "https://www.mongseng.io/food/feed/9d5d6d9fca74e69f266a180caa801dc6"
  },
  {
    "id": "naturalcore-eco6-salmon",
    "brand": "내추럴코어",
    "name": "에코6 센시티브 살몬",
    "brandEn": "Natural Core",
    "kcalPer100g": 350,
    "protein": 23,
    "fat": 12,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "연어",
      "생선",
      "오리",
      "곡물"
    ],
    "note": "가수분해 연어·오리 살코기.",
    "source": "https://www.naturalcore.co/product/eco6-sensitive-skin-salmon-dog/"
  },
  {
    "id": "naturalcore-eco10-vegetarian",
    "brand": "내추럴코어",
    "name": "에코10 베지테리안",
    "brandEn": "Natural Core",
    "kcalPer100g": 350.8,
    "protein": 22,
    "fat": 10,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "곡물"
    ],
    "note": "육류·생선 무첨가 채식 레시피.",
    "source": "https://evinutri.com/foods/natural-core-eco10-vegetarian-1922"
  },
  {
    "id": "anf-6free-indoor-duck-salmon",
    "brand": "ANF",
    "name": "식스프리플러스 인도어 오리&연어",
    "brandEn": "ANF",
    "kcalPer100g": 360,
    "protein": 27,
    "fat": 10,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "오리",
      "연어",
      "생선",
      "곡물"
    ],
    "note": "오리고기·연어. 유기농 쌀·현미·귀리.",
    "source": "https://wooriwa.com/anf-6free-plus-indoor-dog-duck-salmon/"
  },
  {
    "id": "anf-holistic-salmon-oat",
    "brand": "ANF",
    "name": "홀리스틱 연어 & 귀리",
    "brandEn": "ANF",
    "kcalPer100g": 372,
    "protein": 25,
    "fat": 12,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "연어",
      "생선",
      "곡물"
    ],
    "note": "연어·귀리 기반.",
    "source": "https://petallergy.net/사료/anf-독-홀리스틱-연어-귀리/"
  },
  {
    "id": "k9-natural-freeze-dried-chicken",
    "brand": "K9 내추럴",
    "name": "동결건조 치킨",
    "brandEn": "K9 Natural",
    "kcalPer100g": 465,
    "protein": 48,
    "fat": 27,
    "moisture": 8,
    "basis": "asFed",
    "category": "동결건조",
    "tags": [
      "닭고기",
      "그레인프리"
    ],
    "note": "뉴질랜드. 자유방목 닭고기·그린트라이프·녹색입홍합. 고단백(48%).",
    "source": "https://www.po-ong.com/shop/1042"
  },
  {
    "id": "primal-freeze-dried-nugget-chicken",
    "brand": "프라이멀",
    "name": "동결건조 너겟 치킨",
    "brandEn": "Primal",
    "kcalPer100g": 473,
    "protein": 45,
    "fat": 32,
    "moisture": 5,
    "basis": "asFed",
    "category": "동결건조",
    "tags": [
      "닭고기",
      "생선",
      "그레인프리"
    ],
    "note": "미국. 닭고기·대구·유기농 채소·과일·유산균 발효. 닭·대구 알러지 주의.",
    "source": "https://www.po-ong.com/shop/718"
  },
  {
    "id": "primal-kibble-in-raw-chicken",
    "brand": "프라이멀",
    "name": "키블인더로우 동결건조 치킨",
    "brandEn": "Primal",
    "kcalPer100g": 432,
    "protein": 30,
    "fat": 23,
    "moisture": 5,
    "basis": "asFed",
    "category": "동결건조",
    "tags": [
      "닭고기",
      "연어",
      "생선",
      "그레인프리"
    ],
    "note": "키블+동결건조 융합. 닭고기·연어·대구. 물에 불려 습식처럼 급여 가능.",
    "source": "https://www.po-ong.com/shop/929"
  },
  {
    "id": "frontier-freeze-dried-pork",
    "brand": "프론티어",
    "name": "동결건조 포크",
    "brandEn": "Frontier Pets",
    "kcalPer100g": 501,
    "protein": 43.47,
    "fat": 37.95,
    "moisture": 3.5,
    "basis": "asFed",
    "category": "동결건조",
    "tags": [
      "돼지고기",
      "소고기",
      "그레인프리"
    ],
    "note": "돼지고기+소고기 이중 단백질. 고지방·고열량(100g 501kcal).",
    "source": "https://www.po-ong.com/shop/1016"
  },
  {
    "id": "woof-freeze-dried-lamb",
    "brand": "워프",
    "name": "동결건조 양고기",
    "brandEn": "WOOF",
    "kcalPer100g": 532,
    "protein": 34,
    "fat": 32,
    "moisture": 5,
    "basis": "asFed",
    "category": "동결건조",
    "tags": [
      "양고기",
      "그레인프리"
    ],
    "note": "뉴질랜드. 육류 원료 85%. 고열량(100g 532kcal).",
    "source": "https://www.po-ong.com/shop/516"
  },
  {
    "id": "woof-freeze-dried-wild-goat",
    "brand": "워프",
    "name": "동결건조 야생 염소",
    "brandEn": "WOOF",
    "kcalPer100g": 453,
    "protein": 44,
    "fat": 26,
    "moisture": 5,
    "basis": "asFed",
    "category": "동결건조",
    "tags": [
      "염소고기",
      "양고기",
      "그레인프리"
    ],
    "note": "야생 염소고기 + 양 위장·내장. 워프 라인 중 저지방·저칼로리.",
    "source": "https://www.po-ong.com/shop/515"
  },
  {
    "id": "woof-freeze-dried-wild-venison",
    "brand": "워프",
    "name": "동결건조 야생 사슴",
    "brandEn": "WOOF",
    "kcalPer100g": 514,
    "protein": 40,
    "fat": 32,
    "moisture": 5,
    "basis": "asFed",
    "category": "동결건조",
    "tags": [
      "사슴고기",
      "양고기",
      "그레인프리"
    ],
    "note": "야생 사슴고기 + 양고기·양 내장. 양고기 함유.",
    "source": "https://www.po-ong.com/shop/514"
  },
  {
    "id": "shepherdboy-freeze-dried-chicken",
    "brand": "셰퍼드보이팜즈",
    "name": "동결건조 치킨",
    "brandEn": "Shepherd Boy Farms",
    "kcalPer100g": 455,
    "protein": 45,
    "fat": 25,
    "moisture": 8,
    "basis": "asFed",
    "category": "동결건조",
    "tags": [
      "닭고기",
      "생선",
      "계란",
      "그레인프리"
    ],
    "note": "닭고기·대구·계란·채소. 휴먼그레이드 동결건조.",
    "source": "https://www.po-ong.com/shop/963"
  },
  {
    "id": "ziwi-steam-dried-chicken",
    "brand": "지위픽",
    "name": "스팀&드라이드 닭고기 & 과일",
    "brandEn": "ZIWI Peak",
    "kcalPer100g": 430,
    "protein": 36,
    "fat": 26,
    "moisture": 12,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "그레인프리"
    ],
    "note": "스팀 건조(Steam-Dried). 공식 보장성분 최소값(조단백 36%·조지방 26%·수분 최대 12%).",
    "source": "https://ziwipets.com/ko-kr/products/steam-dried-cage-free-chicken-with-orchard-fruits-recipe-for-dogs"
  },
  {
    "id": "huggby-fresh-chicken",
    "brand": "허그바이",
    "name": "화식 닭",
    "brandEn": "HUGBY",
    "kcalPer100g": 120,
    "protein": 13.15,
    "fat": 4.95,
    "moisture": 68.85,
    "basis": "asFed",
    "category": "화식",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "국내산 닭·현미·고구마전분·당근·브로콜리. 100g 단위 냉동 익힌 화식.",
    "source": "https://www.po-ong.com/shop/16"
  },
  {
    "id": "huggby-fresh-duck",
    "brand": "허그바이",
    "name": "화식 오리(중단백)",
    "brandEn": "HUGBY",
    "kcalPer100g": 109,
    "protein": 10.52,
    "fat": 2.45,
    "moisture": 70.6,
    "basis": "asFed",
    "category": "화식",
    "tags": [
      "오리",
      "곡물"
    ],
    "note": "오리 가슴살·간, 현미·고구마전분·당근·브로콜리. 화식 라인 중 저단백·저지방.",
    "source": "https://www.po-ong.com/shop/17"
  },
  {
    "id": "huggby-fresh-beef",
    "brand": "허그바이",
    "name": "화식 소",
    "brandEn": "HUGBY",
    "kcalPer100g": 104,
    "protein": 11.5,
    "fat": 3.95,
    "moisture": 73.07,
    "basis": "asFed",
    "category": "화식",
    "tags": [
      "소고기",
      "곡물"
    ],
    "note": "소 홍두깨살·목심·간, 현미·고구마전분·브로콜리. 화식 라인 중 최저 열량.",
    "source": "https://www.po-ong.com/shop/18"
  },
  {
    "id": "huggby-fresh-blackpork",
    "brand": "허그바이",
    "name": "화식 흑돼지",
    "brandEn": "HUGBY",
    "kcalPer100g": 109,
    "protein": 13.53,
    "fat": 3.95,
    "moisture": 70.1,
    "basis": "asFed",
    "category": "화식",
    "tags": [
      "돼지고기",
      "곡물"
    ],
    "note": "국내산 흑돼지 뒷다리·등심·간, 현미·당근·브로콜리.",
    "source": "https://www.po-ong.com/shop/419"
  },
  {
    "id": "zootopia-fresh-chicken",
    "brand": "주토피아프레시",
    "name": "닭고기 화식 100g",
    "brandEn": "Zootopia Fresh",
    "kcalPer100g": 130,
    "protein": 12.25,
    "fat": 3.13,
    "moisture": 67.1,
    "basis": "asFed",
    "category": "화식",
    "tags": [
      "닭고기"
    ],
    "note": "냉동 100g 팩. 등록성분 기준(수분 67.1%).",
    "source": "https://zootopia.co.kr/productDetail/1022"
  },
  {
    "id": "myvef-myschef-chicken-weight",
    "brand": "마이베프",
    "name": "마이슐랭 자연화식 닭가슴살 & 체중",
    "brandEn": "Myvef",
    "kcalPer100g": 150,
    "protein": 10,
    "fat": 2.5,
    "moisture": null,
    "basis": "asFed",
    "category": "화식",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "무항생제 닭가슴살·해바라기씨유·당근·귀리분말. 국내 등록성분(조단백 10%·조지방 2.5%), 수분 미공개.",
    "source": "https://petallergy.net/%EC%82%AC%EB%A3%8C/%EB%A7%88%EC%9D%B4%EB%B2%A0%ED%94%84-%EB%A7%88%EC%9D%B4%EC%8A%90%EB%9E%AD-%EC%9E%90%EC%97%B0%ED%99%94%EC%8B%9D-%EB%8B%AD%EA%B0%80%EC%8A%B4%EC%82%B4-%EC%B2%B4%EC%A4%91/"
  },
  {
    "id": "rc-small-indoor-adult",
    "brand": "로얄캐닌",
    "name": "스몰 인도어 어덜트",
    "brandEn": "Royal Canin",
    "kcalPer100g": 360.9,
    "protein": 19,
    "fat": 12,
    "moisture": 10,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "실내 소형견용. 상위 원료 쌀·닭 부산물분·옥수수.",
    "source": "https://evinutri.com/foods/guides/royal-canin-dog-food-analysis"
  },
  {
    "id": "rc-small-puppy",
    "brand": "로얄캐닌",
    "name": "스몰 퍼피",
    "brandEn": "Royal Canin",
    "kcalPer100g": 383.2,
    "protein": 29,
    "fat": 18,
    "moisture": 10.5,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "소형견 성장기용. 상위 원료 닭 부산물분·쌀·닭 지방.",
    "source": "https://evinutri.com/foods/guides/royal-canin-dog-food-analysis"
  },
  {
    "id": "rc-xsmall-adult",
    "brand": "로얄캐닌",
    "name": "X-스몰 어덜트",
    "brandEn": "Royal Canin",
    "kcalPer100g": 384,
    "protein": 22,
    "fat": 16,
    "moisture": 10,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "초소형견(4kg 미만) 성견용.",
    "source": "https://evinutri.com/foods/guides/royal-canin-dog-food-analysis"
  },
  {
    "id": "rc-small-weight-care",
    "brand": "로얄캐닌",
    "name": "스몰 웨이트 케어",
    "brandEn": "Royal Canin",
    "kcalPer100g": 327.3,
    "protein": 28,
    "fat": 9,
    "moisture": null,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "소형견 체중관리용. 조섬유 10%·완두섬유·차전자피. 수분 미공개.",
    "source": "https://evinutri.com/foods/royal-canin-small-weight-care-dry-dog-food-1714"
  },
  {
    "id": "hills-perfect-weight-small-mini",
    "brand": "힐스",
    "name": "어덜트 퍼펙트 웨이트 스몰&미니",
    "brandEn": "Hill's Science Diet",
    "kcalPer100g": 318.9,
    "protein": 28.8,
    "fat": 11.2,
    "moisture": 10,
    "basis": "DM",
    "category": "건사료",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "체중관리(저칼로리). 공식 평균값은 건물(DM) 기준, 수분은 보장성분 최대 10% 기준 환산.",
    "source": "https://evinutri.com/foods/hill-s-adult-perfect-weight-small-mini-chicken-brown-rice-recipe-dog-food-hill-s-science-diet-1492",
    "moistureNote": "보장성분 수분 최대 10% 기준 환산(참고)"
  },
  {
    "id": "hills-perfect-digestion-small-mini",
    "brand": "힐스",
    "name": "어덜트 퍼펙트 다이제스천 스몰&미니",
    "brandEn": "Hill's Science Diet",
    "kcalPer100g": 370.9,
    "protein": 28,
    "fat": 15.7,
    "moisture": 10,
    "basis": "DM",
    "category": "건사료",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "소화기 건강. 공식 평균값은 건물(DM) 기준, 수분은 보장성분 최대 10% 기준 환산.",
    "source": "https://evinutri.com/foods/hill-s-adult-perfect-digestion-small-mini-chicken-brown-rice-recipe-dog-food-hill-s-science-diet-1471",
    "moistureNote": "보장성분 수분 최대 10% 기준 환산(참고)"
  },
  {
    "id": "hills-sensitive-stomach-skin-small-mini",
    "brand": "힐스",
    "name": "어덜트 센서티브 스토막&스킨 스몰&미니",
    "brandEn": "Hill's Science Diet",
    "kcalPer100g": 372.8,
    "protein": 25.9,
    "fat": 15.8,
    "moisture": 10,
    "basis": "DM",
    "category": "건사료",
    "tags": [
      "닭고기",
      "계란",
      "곡물"
    ],
    "note": "민감한 소화·피부. 공식 평균값은 건물(DM) 기준, 수분은 보장성분 최대 10% 기준 환산.",
    "source": "https://evinutri.com/foods/hill-s-science-diet-adult-sensitive-stomach-skin-small-mini-chicken-recipe-dog-food-1493",
    "moistureNote": "보장성분 수분 최대 10% 기준 환산(참고)"
  },
  {
    "id": "acana-adult-dog",
    "brand": "아카나",
    "name": "어덜트 독",
    "brandEn": "ACANA",
    "kcalPer100g": 351,
    "protein": 29,
    "fat": 17,
    "moisture": null,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "칠면조",
      "계란",
      "생선",
      "그레인프리"
    ],
    "note": "성견. 신선 닭고기 13%·닭고기 13%·칠면조·계란·대구·청어. 렌틸·병아리콩 함유. 수분 미공개.",
    "source": "https://evinutri.com/foods/acana-adult-dog-recipe-1952"
  },
  {
    "id": "acana-light-fit",
    "brand": "아카나",
    "name": "라이트 앤 피트",
    "brandEn": "ACANA",
    "kcalPer100g": 307,
    "protein": 35,
    "fat": 11,
    "moisture": null,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "칠면조",
      "생선",
      "그레인프리"
    ],
    "note": "체중관리. 조단백 35%·조지방 11%·저칼로리. 수분 미공개.",
    "source": "https://evinutri.com/foods/acana-light-fit-recipe-1899"
  },
  {
    "id": "acana-wild-prairie",
    "brand": "아카나",
    "name": "와일드 프레이리",
    "brandEn": "ACANA",
    "kcalPer100g": 385,
    "protein": 35,
    "fat": 17,
    "moisture": null,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "칠면조",
      "그레인프리"
    ],
    "note": "전연령. 신선 닭고기 11%·칠면조 9%. 수분 미공개.",
    "source": "https://evinutri.com/foods/guides/acana-dog-food-analysis"
  },
  {
    "id": "orijen-regional-red",
    "brand": "오리젠",
    "name": "리저널 레드",
    "brandEn": "ORIJEN",
    "kcalPer100g": 386,
    "protein": 38,
    "fat": 18,
    "moisture": null,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "소고기",
      "돼지고기",
      "연어",
      "생선",
      "그레인프리"
    ],
    "note": "성견. 소고기 11%·돼지고기 10%·연어 7%. 수분 미공개.",
    "source": "https://evinutri.com/foods/guides/orijen-acana-dog-food-analysis"
  },
  {
    "id": "proplan-complete-essentials-adult",
    "brand": "퓨리나 프로플랜",
    "name": "컴플리트 에센셜 어덜트 치킨&쌀",
    "brandEn": "Purina Pro Plan",
    "kcalPer100g": 379,
    "protein": 26,
    "fat": 16,
    "moisture": 12,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "성견 일상식. 닭고기·쌀·통밀·가금 부산물분·옥수수.",
    "source": "https://evinutri.com/foods/purina-pro-plan-complete-essentials-adult-shredded-blend-chicken-rice-1567"
  },
  {
    "id": "proplan-sensitive-skin-stomach-salmon",
    "brand": "퓨리나 프로플랜",
    "name": "센서티브 스킨&스토먹 어덜트 연어&쌀",
    "brandEn": "Purina Pro Plan",
    "kcalPer100g": 390.3,
    "protein": 26,
    "fat": 16,
    "moisture": 12,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "연어",
      "생선",
      "곡물"
    ],
    "note": "민감 피부·소화. 연어·쌀·보리.",
    "source": "https://evinutri.com/foods/purina-pro-plan-sensitive-skin-stomach-adult-salmon-rice-1574"
  },
  {
    "id": "proplan-bright-mind-adult7",
    "brand": "퓨리나 프로플랜",
    "name": "브라이트 마인드 어덜트 7+ 치킨&쌀",
    "brandEn": "Purina Pro Plan",
    "kcalPer100g": 379.1,
    "protein": 29,
    "fat": 14,
    "moisture": 12,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "7세 이상 노령견 인지·활력. 글루코사민 500mg/kg.",
    "source": "https://evinutri.com/foods/purina-pro-plan-bright-mind-adult-7-chicken-rice-1576"
  },
  {
    "id": "proplan-small-breed-adult",
    "brand": "퓨리나 프로플랜",
    "name": "스몰브리드 어덜트 치킨&쌀",
    "brandEn": "Purina Pro Plan",
    "kcalPer100g": 407.5,
    "protein": 29,
    "fat": 17,
    "moisture": null,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "소형견 성견. 글루코사민 400mg/kg. 수분 미공개.",
    "source": "https://evinutri.com/foods/purina-pro-plan-adult-small-breed-chicken-rice-1569"
  },
  {
    "id": "wellness-core-original",
    "brand": "웰니스",
    "name": "코어 오리지널 터키&치킨 그레인프리",
    "brandEn": "Wellness",
    "kcalPer100g": 380,
    "protein": 34,
    "fat": 15,
    "moisture": 10,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "칠면조",
      "닭고기",
      "그레인프리"
    ],
    "note": "고단백 그레인프리. 칠면조·닭고기. 렌틸·감자·완두 함유.",
    "source": "https://evinutri.com/foods/wellness-core-original-turkey-chicken-grain-free-1811"
  },
  {
    "id": "wellness-complete-health-chicken-oat",
    "brand": "웰니스",
    "name": "컴플리트헬스 치킨&오트밀 어덜트",
    "brandEn": "Wellness",
    "kcalPer100g": 350,
    "protein": 24,
    "fat": 11,
    "moisture": 10,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "균형 잡힌 성견 일상식. 닭고기·오트밀·보리.",
    "source": "https://evinutri.com/foods/guides/wellness-core-complete-health-dog-food-analysis"
  },
  {
    "id": "blue-buffalo-life-protection-adult",
    "brand": "블루버팔로",
    "name": "라이프프로텍션 치킨&현미 어덜트",
    "brandEn": "Blue Buffalo",
    "kcalPer100g": 363.3,
    "protein": 24,
    "fat": 14,
    "moisture": null,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "미국. 닭고기·현미·보리·귀리. 수분 미공개.",
    "source": "https://evinutri.com/foods/blue-buffalo-life-protection-formula-adult-chicken-brown-rice-1300"
  },
  {
    "id": "blue-buffalo-wilderness-chicken-adult",
    "brand": "블루버팔로",
    "name": "윌더니스 치킨 어덜트",
    "brandEn": "Blue Buffalo",
    "kcalPer100g": 365.2,
    "protein": 34,
    "fat": 15,
    "moisture": null,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "닭고기",
      "그레인프리"
    ],
    "note": "고단백 그레인프리. 완두·타피오카·어분 포함. 수분 미공개.",
    "source": "https://evinutri.com/foods/blue-buffalo-wilderness-high-protein-adult-chicken-1308"
  },
  {
    "id": "victor-professional",
    "brand": "빅터",
    "name": "프로페셔널",
    "brandEn": "Victor",
    "kcalPer100g": 376.5,
    "protein": 26,
    "fat": 18,
    "moisture": null,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "소고기",
      "돼지고기",
      "닭고기",
      "곡물"
    ],
    "note": "활동량 많은 개용. 비프밀·수수·기장·닭지방·혈분. 수분 미공개.",
    "source": "https://evinutri.com/foods/victor-professional-formula-1800"
  },
  {
    "id": "pedigree-complete-adult-steak",
    "brand": "페디그리",
    "name": "컴플리트 뉴트리션 스테이크 어덜트",
    "brandEn": "Pedigree",
    "kcalPer100g": 338.5,
    "protein": 21,
    "fat": 10,
    "moisture": null,
    "basis": "asFed",
    "category": "건사료",
    "tags": [
      "곡물"
    ],
    "note": "가성비 성견 일상식. 상위 원료 통옥수수·육골분·대두박. 수분 미공개.",
    "source": "https://evinutri.com/foods/pedigree-complete-nutrition-adult-grilled-steak-vegetable-1620"
  },
  {
    "id": "hills-pd-id-chicken",
    "brand": "힐스",
    "name": "프리스크립션 다이어트 i/d 치킨",
    "brandEn": "Hill's Prescription Diet",
    "kcalPer100g": 358.9,
    "protein": 26.2,
    "fat": 13.6,
    "moisture": 10,
    "basis": "DM",
    "category": "처방식",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "수의사 처방. 소화기 관리(i/d). 공식 평균값 건물(DM) 기준, 수분 최대 10% 환산.",
    "source": "https://www.hillspet.co.kr/dog-food/prescription-diet-id-digestive-care-dry",
    "moistureNote": "보장성분 수분 최대 10% 기준 환산(참고)",
    "rx": true
  },
  {
    "id": "hills-pd-id-low-fat",
    "brand": "힐스",
    "name": "프리스크립션 다이어트 i/d 로우팻",
    "brandEn": "Hill's Prescription Diet",
    "kcalPer100g": 331.1,
    "protein": 26.1,
    "fat": 7.5,
    "moisture": 10,
    "basis": "DM",
    "category": "처방식",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "수의사 처방. 소화기·저지방(i/d Low Fat). 공식 평균값 DM 기준.",
    "source": "https://www.hillspet.co.kr/dog-food/prescription-diet-id-low-fat-digestive-care-dry",
    "moistureNote": "보장성분 수분 최대 10% 기준 환산(참고)",
    "rx": true
  },
  {
    "id": "hills-pd-kd-chicken",
    "brand": "힐스",
    "name": "프리스크립션 다이어트 k/d 키드니 케어 치킨",
    "brandEn": "Hill's Prescription Diet",
    "kcalPer100g": 399.1,
    "protein": 15.6,
    "fat": 21.1,
    "moisture": 10,
    "basis": "DM",
    "category": "처방식",
    "tags": [
      "닭고기",
      "계란",
      "곡물"
    ],
    "note": "수의사 처방. 신장 관리(k/d). 인 0.29%·나트륨 0.17%. DM 기준.",
    "source": "https://evinutri.com/foods/hill-s-k-d-kidney-care-with-chicken-dry-dog-food-hill-s-prescription-diet-1879",
    "moistureNote": "보장성분 수분 최대 10% 기준 환산(참고)",
    "rx": true
  },
  {
    "id": "hills-pd-gi-biome",
    "brand": "힐스",
    "name": "프리스크립션 다이어트 가스트로인테스티널 바이옴",
    "brandEn": "Hill's Prescription Diet",
    "kcalPer100g": 332.7,
    "protein": 21,
    "fat": 12.6,
    "moisture": 10,
    "basis": "DM",
    "category": "처방식",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "수의사 처방. 소화기·장내 바이옴. DM 기준.",
    "source": "https://evinutri.com/foods/hill-s-gastrointestinal-biome-dry-dog-food-hill-s-prescription-diet-1452",
    "moistureNote": "보장성분 수분 최대 10% 기준 환산(참고)",
    "rx": true
  },
  {
    "id": "hills-pd-cd-multicare",
    "brand": "힐스",
    "name": "프리스크립션 다이어트 c/d 멀티케어 치킨",
    "brandEn": "Hill's Prescription Diet",
    "kcalPer100g": 382,
    "protein": 22.3,
    "fat": 17.2,
    "moisture": 10,
    "basis": "DM",
    "category": "처방식",
    "tags": [
      "닭고기",
      "계란",
      "곡물"
    ],
    "note": "수의사 처방. 요로 관리(c/d). DM 기준.",
    "source": "https://evinutri.com/foods/hill-s-c-d-multicare-chicken-flavor-dog-food-hill-s-prescription-diet-1445",
    "moistureNote": "보장성분 수분 최대 10% 기준 환산(참고)",
    "rx": true
  },
  {
    "id": "hills-pd-cd-metabolic",
    "brand": "힐스",
    "name": "프리스크립션 다이어트 c/d 멀티케어 + 메타볼릭",
    "brandEn": "Hill's Prescription Diet",
    "kcalPer100g": 317,
    "protein": 27.5,
    "fat": 12.5,
    "moisture": 10,
    "basis": "DM",
    "category": "처방식",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "수의사 처방. 요로+체중관리. 조섬유 15%. DM 기준.",
    "source": "https://evinutri.com/foods/hill-s-c-d-multicare-metabolic-weight-dry-dog-food-hill-s-prescription-diet-1449",
    "moistureNote": "보장성분 수분 최대 10% 기준 환산(참고)",
    "rx": true
  },
  {
    "id": "hills-pd-zd",
    "brand": "힐스",
    "name": "프리스크립션 다이어트 z/d 가수분해 치킨",
    "brandEn": "Hill's Prescription Diet",
    "kcalPer100g": 350.5,
    "protein": 20.1,
    "fat": 14.5,
    "moisture": 10,
    "basis": "DM",
    "category": "처방식",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "수의사 처방. 알러지 식이시험용 가수분해 처방식. DM 기준.",
    "source": "https://evinutri.com/knowledge/compare/1480-vs-1885",
    "moistureNote": "보장성분 수분 최대 10% 기준 환산(참고)",
    "rx": true
  },
  {
    "id": "hills-pd-metabolic-lamb",
    "brand": "힐스",
    "name": "프리스크립션 다이어트 메타볼릭 램밀&쌀",
    "brandEn": "Hill's Prescription Diet",
    "kcalPer100g": 309.4,
    "protein": 27.2,
    "fat": 11.3,
    "moisture": 10,
    "basis": "DM",
    "category": "처방식",
    "tags": [
      "양고기",
      "곡물"
    ],
    "note": "수의사 처방. 체중관리(메타볼릭). DM 기준.",
    "source": "https://evinutri.com/foods/hill-s-metabolic-lamb-meal-rice-formula-dry-dog-food-hill-s-prescription-diet-1433",
    "moistureNote": "보장성분 수분 최대 10% 기준 환산(참고)",
    "rx": true
  },
  {
    "id": "hills-pd-wd",
    "brand": "힐스",
    "name": "프리스크립션 다이어트 w/d 멀티베네핏 치킨",
    "brandEn": "Hill's Prescription Diet",
    "kcalPer100g": 310,
    "protein": 20.7,
    "fat": 13,
    "moisture": 10,
    "basis": "DM",
    "category": "처방식",
    "tags": [
      "닭고기",
      "곡물"
    ],
    "note": "수의사 처방. 체중·당대사·소화·요로 관리. 조섬유 16%. DM 기준.",
    "source": "https://evinutri.com/foods/hill-s-w-d-multi-benefit-chicken-flavor-dry-dog-food-hill-s-prescription-diet-1881",
    "moistureNote": "보장성분 수분 최대 10% 기준 환산(참고)",
    "rx": true
  },
  {
    "id": "rc-gastrointestinal",
    "brand": "로얄캐닌",
    "name": "가스트로인테스티날",
    "brandEn": "Royal Canin",
    "kcalPer100g": 347,
    "protein": 22,
    "fat": 7,
    "moisture": null,
    "basis": "asFed",
    "category": "처방식",
    "tags": [
      "닭고기",
      "오리",
      "곡물"
    ],
    "note": "수의사 처방. 소화기(GI) 관리. 쌀·옥수수·닭·오리 육분. 수분 미공개.",
    "source": "https://evinutri.com/foods/royal-canin-canine-gastrointestinal-1883",
    "rx": true
  },
  {
    "id": "rc-renal-support-a",
    "brand": "로얄캐닌",
    "name": "레날 서포트 A",
    "brandEn": "Royal Canin",
    "kcalPer100g": 399.5,
    "protein": 16,
    "fat": 18,
    "moisture": null,
    "basis": "asFed",
    "category": "처방식",
    "tags": [
      "계란",
      "곡물"
    ],
    "note": "수의사 처방. 신장 관리. 인 0.2%·나트륨 0.2%. 수분 미공개.",
    "source": "https://evinutri.com/foods/royal-canin-canine-renal-support-a-1882",
    "rx": true
  },
  {
    "id": "rc-hypoallergenic",
    "brand": "로얄캐닌",
    "name": "하이포알러제닉",
    "brandEn": "Royal Canin",
    "kcalPer100g": 407,
    "protein": 21,
    "fat": 19,
    "moisture": 9.5,
    "basis": "asFed",
    "category": "처방식",
    "tags": [
      "닭고기",
      "오리",
      "칠면조",
      "돼지고기",
      "곡물"
    ],
    "note": "수의사 처방. 가수분해 대두단백 기반 알러지 식이시험용. 수분 9.5%.",
    "source": "https://evinutri.com/foods/royal-canin-canine-hydrolyzed-protein-hp-1885",
    "rx": true
  },
  {
    "id": "rc-satiety",
    "brand": "로얄캐닌",
    "name": "사티에티 서포트 웨이트 매니지먼트",
    "brandEn": "Royal Canin",
    "kcalPer100g": 269.6,
    "protein": 30,
    "fat": 9.5,
    "moisture": null,
    "basis": "asFed",
    "category": "처방식",
    "tags": [
      "닭고기",
      "칠면조",
      "오리",
      "곡물"
    ],
    "note": "수의사 처방. 비만 관리. 조섬유 6.8%·L-카르니틴. 수분 미공개.",
    "source": "https://evinutri.com/foods/royal-canin-canine-satiety-support-weight-management-1884",
    "rx": true
  }
];

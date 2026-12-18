/* 강아지 사료 칼로리 계산기 — app.js
   RER = 70 × (체중 kg)^0.75
   MER = RER × 활동 계수
   하루 사료량(g) = MER ÷ 사료 칼로리(kcal/100g) × 100
*/

/* ───────── 쿠팡 파트너스 중앙 설정 ─────────
   · links[foodId] : 사료별 단축 URL(link.coupang.com/a/...)을 사료 id 로 매핑해 두면
                     그 사료는 개별 링크로 바로 연결됩니다.
   · foods.js 의 개별 사료에 coupangUrl 필드가 있으면 그 값이 가장 먼저 쓰입니다.
   · 둘 다 없으면 defaultPartnerUrl(공식 파트너스 단축 링크)로 연결하고,
     그 값도 비어 있을 때만 브랜드+제품명 쿠팡 검색 결과로 연결합니다.
*/
var COUPANG_CONFIG = {
  searchBase: 'https://www.coupang.com/np/search?component=&q=',
  partnerTag: 'AF5329276',
  defaultPartnerUrl: 'https://link.coupang.com/a/jwWVZsCV0m',
  links: {}
};

function coupangHref(food) {
  if (food && food.coupangUrl) return food.coupangUrl;
  if (food && COUPANG_CONFIG.links && COUPANG_CONFIG.links[food.id]) return COUPANG_CONFIG.links[food.id];
  if (COUPANG_CONFIG.defaultPartnerUrl) return COUPANG_CONFIG.defaultPartnerUrl;
  if (!food) return COUPANG_CONFIG.searchBase;
  var url = COUPANG_CONFIG.searchBase + encodeURIComponent((food.brand + ' ' + food.name).trim());
  if (COUPANG_CONFIG.partnerTag) url += '&tag=' + encodeURIComponent(COUPANG_CONFIG.partnerTag);
  return url;
}
(function () {
  'use strict';

  var STATES = {
    neutered:     { name: '중성화 완료 성견', factor: 1.6 },
    intact:       { name: '미중성화 성견', factor: 1.8 },
    active:       { name: '활동량 많은 성견', factor: 2.0 },
    senior:       { name: '노령견 · 저활동', factor: 1.4 },
    diet:         { name: '체중 감량 · 다이어트', factor: 1.0 },
    puppy_under4: { name: '성장기 강아지 (4개월 미만)', factor: 3.0 },
    puppy_4to12:  { name: '성장기 강아지 (4~12개월)', factor: 2.0 },
    pregnant:     { name: '임신 중 (마지막 4주)', factor: 1.8 },
    lactating:    { name: '수유 중', factor: 3.0 }
  };

  /* 체형 점수(BCS, 9점 척도) 5단계 보정 — 체중 감량 모드에서는 목표 체중 기준 ×1.0을 쓰므로 따로 곱하지 않음 */
  var BCS_LEVELS = {
    thin:  { name: '마름', score: 'BCS 1~2/9', factor: 1.15, desc: '갈비뼈와 척추·골반뼈가 쉽게 만져지고 지방이 거의 없어요. 체중을 조금 늘려야 해요.' },
    lean:  { name: '약간마름', score: 'BCS 3/9', factor: 1.05, desc: '갈비뼈가 쉽게 만져지고 지방층이 얇아요. 정상 범위보다 살짝 마른 편이에요.' },
    ideal: { name: '적정', score: 'BCS 4~5/9', factor: 1.0, desc: '갈비뼈가 만져지되 눈에 보이지 않고, 위에서 보면 허리선이 살짝 들어가요.' },
    over:  { name: '과체중', score: 'BCS 6~7/9', factor: 0.9, desc: '갈비뼈가 잘 만져지지 않고 허리선이 거의 없어요. 지방이 조금 쌓인 상태예요.' },
    obese: { name: '비만', score: 'BCS 8~9/9', factor: 0.8, desc: '갈비뼈가 만져지지 않고 배가 아래로 처지거나 허리선이 보이지 않아요.' }
  };

  var LIMITS = {
    weight: { min: 0.1, max: 150 },
    kcal100: { min: 1, max: 1000 },
    kcalkg: { min: 10, max: 10000 },
    treats: { min: 0, max: 5000 }
  };

  var DEFAULTS = {
    weight: '',
    state: 'neutered',
    bcs: 'ideal',
    calorie: '360',
    unit: '100g',
    meals: '2',
    treats: '',
    target: ''
  };

  var STORE_KEY = 'dogcal.v1';
  var WATER_PER_KG = { min: 50, max: 60 };

  var HELP = {
    kcal100: '사료 포장지의 열량 표시를 확인하세요. 대부분의 건사료는 100g당 300~450 kcal예요.',
    kcalkg: 'kcal/kg 표시는 10으로 나누면 kcal/100g이 돼요. (예: 3,600 kcal/kg = 360 kcal/100g)'
  };

  function $(id) { return document.getElementById(id); }

  var el = {
    weight: $('weight'),
    state: $('state'),
    bcs: $('bcs'),
    bcsGuide: $('bcs-guide'),
    bdBcs: $('bd-bcs'),
    saveCard: $('save-card'),
    profileChips: $('profile-chips'),
    profileEdit: $('profile-edit'),
    profileName: $('profile-name'),
    profileDelete: $('profile-delete'),
    profileHint: $('profile-hint'),
    calorie: $('calorie'),
    reset: $('reset-btn'),
    weightErr: $('weight-err'),
    calorieErr: $('calorie-err'),
    stateHelp: $('state-help'),
    calorieUnit: $('calorie-unit'),
    calorieHelp: $('calorie-help'),
    treats: $('treats'),
    treatErr: $('treats-err'),
    treatsFill: $('treats-fill'),
    dietField: $('diet-field'),
    targetWeight: $('target-weight'),
    targetErr: $('target-err'),
    empty: $('empty-state'),
    emptyTitle: $('empty-title'),
    emptyDesc: $('empty-desc'),
    body: $('result-body'),
    resState: $('res-state'),
    resDailyG: $('res-daily-g'),
    resPerMeal: $('res-per-meal'),
    resMeals: $('res-meals'),
    resTreatTail: $('res-treat-tail'),
    resRer: $('res-rer'),
    resMer: $('res-mer'),
    resTreats: $('res-treats'),
    resWater: $('res-water'),
    warn: $('result-warn'),
    bdRer: $('bd-rer'),
    bdMer: $('bd-mer'),
    bdTreat: $('bd-treat'),
    bdFoodKcal: $('bd-food-kcal'),
    bdFood: $('bd-food'),
    bdMeal: $('bd-meal'),
    bdTreats: $('bd-treats'),
    bdWater: $('bd-water'),
    copyBtn: $('copy-result'),
    shareBtn: $('share-result'),
    autosave: $('autosave-note'),
    toast: $('toast'),
    srSummary: $('sr-summary')
  };

  if (!el.weight || !el.state || !el.calorie) return;

  var currentUnit = DEFAULTS.unit;
  var amountRefresher = null;
  var lastResult = null;
  var saveTimer = null;
  var toastTimer = null;

  var nf = new Intl.NumberFormat('ko-KR');
  var nf1 = new Intl.NumberFormat('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  function fmtInt(n) {
    var rounded = Math.round(n);
    if (rounded === 0 && n > 0) return '<1';
    return nf.format(rounded);
  }
  function fmt1(n) { return nf1.format(n); }
  function fmtG(n) { return (!isFinite(n) || n === 0) ? '0' : (n < 10 ? nf1.format(n) : nf.format(Math.round(n))); }
  function plainNum(n) { return String(Math.round(n * 100) / 100); }

  function checkedValue(name) {
    var node = document.querySelector('input[name="' + name + '"]:checked');
    return node ? node.value : null;
  }

  function setRadio(name, value) {
    var nodes = document.querySelectorAll('input[name="' + name + '"]');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].checked = (nodes[i].value === value);
    }
  }

  function setFieldError(input, errEl, message) {
    if (!input || !errEl) return;
    if (message) {
      errEl.textContent = message;
      errEl.hidden = false;
      input.classList.add('is-invalid');
      input.setAttribute('aria-invalid', 'true');
    } else {
      errEl.textContent = '';
      errEl.hidden = true;
      input.classList.remove('is-invalid');
      input.removeAttribute('aria-invalid');
    }
  }

  function showEmpty(title, desc) {
    el.body.hidden = true;
    el.empty.hidden = false;
    el.emptyTitle.textContent = title;
    el.emptyDesc.textContent = desc;
    el.srSummary.textContent = '';
    if (amountRefresher) amountRefresher();
  }

  function syncUnitFields() {
    var isKg = currentUnit === 'kg';
    el.calorieUnit.textContent = isKg ? 'kcal/kg' : 'kcal/100g';
    el.calorie.step = isKg ? '10' : '1';
    el.calorie.min = isKg ? '10' : '1';
    el.calorie.max = isKg ? '10000' : '1000';
    el.calorieHelp.textContent = isKg ? HELP.kcalkg : HELP.kcal100;
  }

  function convertCalorie(newUnit) {
    if (newUnit === currentUnit) return;
    var raw = el.calorie.value.trim();
    if (raw !== '') {
      var v = Number(raw);
      if (isFinite(v) && v > 0) {
        var converted = newUnit === 'kg' ? v * 10 : v / 10;
        converted = Math.round(converted * 100) / 100;
        el.calorie.value = String(converted);
      }
    }
    currentUnit = newUnit;
  }

  function render(d) {
    el.resState.textContent = d.state.name + ' · ×' + d.state.factor.toFixed(1) +
      (d.targetUsed ? ' · 목표 ' + fmt1(d.rerWeight) + 'kg' : '') +
      (d.bcsKey !== 'ideal' ? ' · 체형 ' + d.bcs.name : '');
    el.resDailyG.textContent = fmtG(d.dailyG);
    el.resPerMeal.textContent = fmtG(d.perMealG) + ' g';
    el.resMeals.textContent = d.meals + '회';
    el.resRer.textContent = fmtInt(d.rer);
    el.resMer.textContent = fmtInt(d.mer);
    el.resTreats.textContent = fmtInt(d.treatAllow);
    if (el.resWater) el.resWater.textContent = waterText(d.water);
    if (el.resTreatTail) {
      el.resTreatTail.textContent = d.treatKcal > 0 ? ' · 간식 ' + fmtInt(d.treatKcal) + ' kcal 뺐어요' : '';
    }

    el.bdRer.textContent = '70 × ' + plainNum(d.rerWeight) + '^0.75 = ' + fmt1(d.rer) + ' kcal' +
      (d.targetUsed ? ' (목표 체중 기준)' : '');
    el.bdMer.textContent = (d.bcsFactor !== 1
      ? fmt1(d.rer) + ' × ' + d.state.factor.toFixed(1) + ' × 체형 ' + d.bcsFactor.toFixed(2) + ' = ' + fmt1(d.mer) + ' kcal'
      : fmt1(d.rer) + ' × ' + d.state.factor.toFixed(1) + ' = ' + fmt1(d.mer) + ' kcal');
    if (el.bdBcs) {
      el.bdBcs.textContent = d.bcsApplies
        ? d.bcs.name + ' (' + d.bcs.score + ') · ×' + d.bcs.factor.toFixed(2) + (d.bcs.factor === 1 ? ' — 보정 없음' : ' 적용')
        : '체중 감량 모드 — 목표 체중 기준 ×1.0 적용 (BCS 보정 제외)';
    }
    if (el.bdTreat) {
      el.bdTreat.textContent = fmtInt(d.treatKcal) + ' kcal (허용 ' + fmtInt(d.treatAllow) + ' kcal)';
    }
    if (el.bdFoodKcal) {
      el.bdFoodKcal.textContent = fmt1(d.mer) + ' − ' + fmtInt(d.treatKcal) + ' = ' + fmt1(d.foodKcal) + ' kcal';
    }
    if (currentUnit === 'kg') {
      el.bdFood.textContent = fmt1(d.foodKcal) + ' ÷ ' + nf.format(d.cal) + ' kcal/kg × 1,000 = ' + fmt1(d.dailyG) + ' g';
    } else {
      el.bdFood.textContent = fmt1(d.foodKcal) + ' ÷ ' + nf.format(d.cal) + ' kcal/100g × 100 = ' + fmt1(d.dailyG) + ' g';
    }
    el.bdMeal.textContent = fmt1(d.dailyG) + ' ÷ ' + d.meals + ' = ' + fmt1(d.perMealG) + ' g';
    el.bdTreats.textContent = fmt1(d.mer) + ' × 10% = ' + fmt1(d.treatAllow) + ' kcal';
    if (el.bdWater) el.bdWater.textContent = fmt1(d.weight) + 'kg × 50~60 = ' + waterText(d.water) + ' ml';

    renderWarnings(d);
  }

  function waterText(water) {
    return nf.format(Math.round(water.min)) + '~' + nf.format(Math.round(water.max));
  }

  function showToast(message) {
    if (!el.toast) return;
    el.toast.textContent = message;
    el.toast.hidden = false;
    el.toast.classList.add('on');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.toast.classList.remove('on');
      toastTimer = setTimeout(function () { el.toast.hidden = true; toastTimer = null; }, 200);
    }, 2400);
  }

  function renderWarnings(d) {
    if (!el.warn) return;
    var warns = [];
    if (d.treatKcal >= d.mer && d.mer > 0) {
      warns.push('간식만으로 하루 권장 칼로리를 다 채웠어요. 사료는 0 g으로 계산됐어요.');
    } else if (d.treatKcal > d.treatAllow) {
      warns.push('간식 ' + fmtInt(d.treatKcal) + ' kcal은 하루 권장의 10%(' + fmtInt(d.treatAllow) + ' kcal)를 넘어요.');
    }
    if (d.stateKey === 'diet' && !d.targetUsed) {
      warns.push('감량 중이라면 목표 체중을 넣어 주세요. 그 체중 기준으로 더 정확히 계산해 드려요.');
    }
    if (d.weight > 0 && d.weight < 2) {
      warns.push('2kg 미만 초소형견은 공식값과 실제 필요량 차이가 커요. 체형(BCS)을 함께 봐 주세요.');
    }
    if (d.weight > 40) {
      warns.push('40kg 이상은 활동량에 따라 필요량 차이가 커서 수의사 상담이 좋아요.');
    }
    if ((d.stateKey === 'puppy_under4' || d.stateKey === 'puppy_4to12') && d.weight > 15) {
      warns.push('대형견 성장기는 성견 예상 체중 기준 급여표가 더 정확해요.');
    }
    if (d.stateKey !== 'diet' && (d.bcsKey === 'over' || d.bcsKey === 'obese')) {
      warns.push(d.bcsKey === 'obese'
        ? '체형이 비만(BCS 8~9)이면 목표 체중을 정해 상태에서 “체중 감량”을 선택하면 더 정확해요. 수의사와 감량 계획을 상담하세요.'
        : '체형이 과체중이면 목표 체중을 정해 상태에서 “체중 감량”으로 계산하는 게 더 정확해요.');
    }
    if (!warns.length) {
      el.warn.hidden = true;
      el.warn.textContent = '';
      return;
    }
    el.warn.textContent = warns.join('\n');
    el.warn.hidden = false;
  }

  function syncDietField() {
    if (!el.dietField) return;
    el.dietField.hidden = el.state.value !== 'diet';
  }

  function update() {
    syncDietField();

    var weightRaw = el.weight.value.trim();
    var calRaw = el.calorie.value.trim();
    var treatRaw = el.treats ? el.treats.value.trim() : '';
    var targetRaw = el.targetWeight ? el.targetWeight.value.trim() : '';
    var weightBad = !!(el.weight.validity && el.weight.validity.badInput);
    var calBad = !!(el.calorie.validity && el.calorie.validity.badInput);
    var weight = Number(weightRaw);
    var cal = Number(calRaw);
    var treatVal = Number(treatRaw);
    var targetVal = Number(targetRaw);
    var treatBad = !!(el.treats && el.treats.validity && el.treats.validity.badInput);
    var targetBad = !!(el.targetWeight && el.targetWeight.validity && el.targetWeight.validity.badInput);

    var weightMsg = '';
    if (weightRaw !== '') {
      if (weightBad || !isFinite(weight)) {
        weightMsg = '숫자로 체중을 입력해 주세요.';
      } else if (weight < LIMITS.weight.min || weight > LIMITS.weight.max) {
        weightMsg = '0.1~150 kg 사이의 체중을 입력해 주세요.';
      }
    }

    var calMsg = '';
    if (calRaw !== '') {
      var lim = currentUnit === 'kg' ? LIMITS.kcalkg : LIMITS.kcal100;
      if (calBad || !isFinite(cal)) {
        calMsg = '숫자로 칼로리를 입력해 주세요.';
      } else if (cal < lim.min || cal > lim.max) {
        calMsg = currentUnit === 'kg'
          ? '10~10,000 kcal/kg 사이로 입력해 주세요.'
          : '1~1,000 kcal/100g 사이로 입력해 주세요.';
      }
    }

    var treatMsg = '';
    if (treatRaw !== '') {
      if (treatBad || !isFinite(treatVal)) {
        treatMsg = '숫자로 간식 칼로리를 입력해 주세요.';
      } else if (treatVal < LIMITS.treats.min || treatVal > LIMITS.treats.max) {
        treatMsg = '0~5,000 kcal 사이로 입력해 주세요.';
      }
    }

    var isDiet = el.state.value === 'diet';
    var targetMsg = '';
    if (isDiet && targetRaw !== '') {
      if (targetBad || !isFinite(targetVal)) {
        targetMsg = '숫자로 목표 체중을 입력해 주세요.';
      } else if (targetVal < LIMITS.weight.min || targetVal > LIMITS.weight.max) {
        targetMsg = '0.1~150 kg 사이로 입력해 주세요.';
      } else if (weightRaw !== '' && !weightMsg && targetVal >= weight) {
        targetMsg = '목표 체중은 현재 체중보다 작아야 해요. 지금은 현재 체중으로 계산할게요.';
      }
    }

    setFieldError(el.weight, el.weightErr, weightMsg);
    setFieldError(el.calorie, el.calorieErr, calMsg);
    setFieldError(el.treats, el.treatErr, treatMsg);
    setFieldError(el.targetWeight, el.targetErr, targetMsg);

    var stateKey = el.state.value;
    var st = STATES[stateKey] || STATES.neutered;
    var bcsKey = (el.bcs && BCS_LEVELS[el.bcs.value]) ? el.bcs.value : 'ideal';
    var bcs = BCS_LEVELS[bcsKey];
    var bcsApplies = stateKey !== 'diet';
    var bcsFactor = bcsApplies ? bcs.factor : 1;
    var help = st.name + ' · RER에 활동 계수 ' + st.factor.toFixed(1) + '을 곱해요.';
    if (stateKey === 'pregnant' || stateKey === 'lactating') {
      help += ' 새끼 수·단계에 따라 크게 달라지니 수의사와 상담하세요.';
    } else if (stateKey === 'puppy_under4' || stateKey === 'puppy_4to12') {
      help += ' 성장기에는 체중을 자주 재서 다시 계산해 주세요.';
    }
    el.stateHelp.textContent = help;
    if (el.bcsGuide) {
      el.bcsGuide.textContent = bcs.desc + ' · 권장 칼로리 보정 ×' + bcs.factor.toFixed(2) +
        (bcsApplies ? '' : ' (체중 감량 모드는 목표 체중 기준 ×1.0 적용)');
    }

    if (weightRaw === '') {
      showEmpty('체중만 알려주시면 돼요!', '입력하는 즉시 하루 칼로리랑 사료 양을 계산해 드릴게요.');
      queueSave();
      return;
    }
    if (weightMsg) {
      showEmpty('체중을 확인해 주세요', weightMsg);
      queueSave();
      return;
    }
    if (calRaw === '') {
      showEmpty('사료 칼로리를 입력해 주세요', '사료 포장지의 열량 표시를 참고해 입력해 주세요.');
      queueSave();
      return;
    }
    if (calMsg) {
      showEmpty('사료 칼로리를 확인해 주세요', calMsg);
      queueSave();
      return;
    }
    if (treatMsg) {
      showEmpty('간식 칼로리를 확인해 주세요', treatMsg);
      queueSave();
      return;
    }

    var meals = Number(checkedValue('meals')) || 2;
    var rerWeight = weight;
    var targetUsed = false;
    if (isDiet && targetRaw !== '' && !targetMsg && targetVal > 0 && targetVal < weight) {
      rerWeight = targetVal;
      targetUsed = true;
    }

    var rer = 70 * Math.pow(rerWeight, 0.75);
    var mer = rer * st.factor * bcsFactor;
    var kcalPer100 = currentUnit === 'kg' ? cal / 10 : cal;
    var treatKcal = isFinite(treatVal) && treatVal > 0 ? treatVal : 0;
    var treatAllow = mer * 0.1;
    var foodKcal = Math.max(0, mer - treatKcal);
    var dailyG = kcalPer100 > 0 ? foodKcal / kcalPer100 * 100 : 0;
    var perMealG = dailyG / meals;

    var data = {
      weight: weight,
      state: st,
      stateKey: stateKey,
      bcsKey: bcsKey,
      bcs: bcs,
      bcsApplies: bcsApplies,
      bcsFactor: bcsFactor,
      cal: cal,
      meals: meals,
      rerWeight: rerWeight,
      targetUsed: targetUsed,
      rer: rer,
      mer: mer,
      kcalPer100: kcalPer100,
      treatKcal: treatKcal,
      treatAllow: treatAllow,
      foodKcal: foodKcal,
      dailyG: dailyG,
      perMealG: perMealG,
      water: { min: weight * WATER_PER_KG.min, max: weight * WATER_PER_KG.max }
    };
    lastResult = data;
    render(data);

    el.empty.hidden = true;
    el.body.hidden = false;
    el.srSummary.textContent =
      '하루 권장 사료량 약 ' + fmtG(dailyG) + '그램, 한 끼 ' + fmtG(perMealG) + '그램, ' + meals + '회 기준. ' +
      '기초대사량 ' + fmtInt(rer) + ' 킬로칼로리, 하루 권장 칼로리 ' + fmtInt(mer) + ' 킬로칼로리, 간식 허용량 ' + fmtInt(treatAllow) + ' 킬로칼로리.' +
      (treatKcal > 0 ? ' 간식 ' + fmtInt(treatKcal) + ' 킬로칼로리를 뺀 값이에요.' : '') +
      ' 하루 물 권장량 ' + waterText(data.water) + ' 밀리리터.';

    if (amountRefresher) amountRefresher();
    queueSave();
  }

  function resetAll() {
    el.weight.value = DEFAULTS.weight;
    el.state.value = DEFAULTS.state;
    if (el.bcs) el.bcs.value = DEFAULTS.bcs;
    currentUnit = DEFAULTS.unit;
    setRadio('unit', DEFAULTS.unit);
    el.calorie.value = DEFAULTS.calorie;
    setRadio('meals', DEFAULTS.meals);
    if (el.treats) el.treats.value = DEFAULTS.treats;
    if (el.targetWeight) el.targetWeight.value = DEFAULTS.target;
    syncUnitFields();
    syncDietField();
    clearFeedSelection();
    if (feedSearch) feedSearch.value = '';
    update();
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    clearStored();
    var activeForReset = getActiveProfile();
    if (activeForReset) {
      var snapReset = profileSnapshot();
      for (var rk in snapReset) activeForReset[rk] = snapReset[rk];
      profileStorageWrite();
      updateActiveChip();
    }
    setAutosaveNote(false);
    el.weight.focus();
  }

  /* ───────── 입력값 자동 저장 (이 브라우저에만) ───────── */
  function setAutosaveNote(restored) {
    if (!el.autosave) return;
    el.autosave.hidden = false;
    el.autosave.textContent = restored
      ? '지난번에 입력한 우리 아이 정보를 불러왔어요 · 이 브라우저에 자동 저장돼요'
      : '입력한 값은 이 브라우저에 자동 저장돼 다음에도 이어서 볼 수 있어요';
  }

  function collectState() {
    return {
      w: el.weight.value,
      s: el.state.value,
      b: el.bcs ? el.bcs.value : 'ideal',
      c: el.calorie.value,
      u: currentUnit,
      m: checkedValue('meals') || '2',
      t: el.treats ? el.treats.value : '',
      g: el.targetWeight ? el.targetWeight.value : '',
      f: (typeof feedState !== 'undefined' && feedState && feedState.selectedId) ? feedState.selectedId : null
    };
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(collectState()));
    } catch (e) { /* 저장 공간이 막힌 브라우저는 조용히 넘어감 */ }
    saveActiveProfile();
  }

  function queueSave() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { saveTimer = null; saveState(); }, 350);
  }

  function clearStored() {
    try { window.localStorage.removeItem(STORE_KEY); } catch (e) { }
  }

  function restoreState() {
    var data = null;
    try { data = JSON.parse(window.localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { return false; }
    if (!data || typeof data !== 'object') return false;
    var any = false;
    if (data.w !== undefined && data.w !== null && String(data.w) !== '') { el.weight.value = String(data.w); any = true; }
    if (data.s && STATES[data.s]) { el.state.value = data.s; any = true; }
    if (el.bcs && data.b && BCS_LEVELS[data.b]) { el.bcs.value = data.b; any = true; }
    if (data.u === 'kg' || data.u === '100g') { currentUnit = data.u; setRadio('unit', data.u); any = true; }
    if (data.m && /^[123]$/.test(String(data.m))) { setRadio('meals', String(data.m)); any = true; }
    if (data.c !== undefined && data.c !== null && String(data.c) !== '') { el.calorie.value = String(data.c); any = true; }
    if (el.treats && data.t !== undefined && data.t !== null && String(data.t) !== '') { el.treats.value = String(data.t); any = true; }
    if (el.targetWeight && data.g !== undefined && data.g !== null && String(data.g) !== '') { el.targetWeight.value = String(data.g); any = true; }
    if (data.f && findFood(data.f)) {
      feedState.selectedId = data.f;
      renderFeedSelected();
      any = true;
    }
    return any;
  }

  /* ───────── 다견 프로필 (이 브라우저에만 저장) ───────── */
  var PROFILES_KEY = 'dogcal.profiles.v1';
  var MAX_PROFILES = 8;
  var profileState = { activeId: null, list: [] };
  var deleteArmTimer = null;

  function genProfileId() {
    return 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36);
  }
  function defaultProfileName() {
    var n = 1, used = {};
    for (var i = 0; i < profileState.list.length; i++) used[profileState.list[i].name] = 1;
    while (used['강아지 ' + n]) n++;
    return '강아지 ' + n;
  }
  function profileStorageRead() {
    try {
      var raw = JSON.parse(window.localStorage.getItem(PROFILES_KEY) || 'null');
      if (!raw || !raw.list || !raw.list.length) return null;
      return raw;
    } catch (e) { return null; }
  }
  function profileStorageWrite() {
    try {
      window.localStorage.setItem(PROFILES_KEY, JSON.stringify({ activeId: profileState.activeId, list: profileState.list }));
    } catch (e) { }
  }
  function getActiveProfile() {
    for (var i = 0; i < profileState.list.length; i++) {
      if (profileState.list[i].id === profileState.activeId) return profileState.list[i];
    }
    return null;
  }
  function profileSnapshot() {
    var st = collectState();
    return { w: st.w, s: st.s, b: st.b, c: st.c, u: st.u, m: st.m, t: st.t, g: st.g, f: st.f, updatedAt: Date.now() };
  }
  function profileSummary(p) {
    var w = Number(p.w);
    return (p.w !== '' && p.w !== undefined && p.w !== null && isFinite(w) && w > 0) ? fmt1(w) + 'kg' : '체중 미입력';
  }
  function renderProfiles() {
    if (!el.profileChips) return;
    el.profileChips.innerHTML = '';
    for (var i = 0; i < profileState.list.length; i++) {
      (function (p) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'profile-chip' + (p.id === profileState.activeId ? ' is-active' : '');
        btn.dataset.profileId = p.id;
        btn.setAttribute('aria-pressed', p.id === profileState.activeId ? 'true' : 'false');
        var nm = document.createElement('span');
        nm.className = 'profile-chip-name';
        nm.textContent = p.name || '이름 없음';
        var wt = document.createElement('span');
        wt.className = 'profile-chip-meta';
        wt.textContent = profileSummary(p);
        btn.appendChild(nm);
        btn.appendChild(wt);
        btn.addEventListener('click', function () {
          if (p.id !== profileState.activeId) switchProfile(p.id);
        });
        el.profileChips.appendChild(btn);
      })(profileState.list[i]);
    }
    var add = document.createElement('button');
    add.type = 'button';
    add.className = 'profile-add';
    add.id = 'profile-add';
    add.textContent = '＋ 새 강아지';
    add.disabled = profileState.list.length >= MAX_PROFILES;
    add.addEventListener('click', addProfile);
    el.profileChips.appendChild(add);

    var active = getActiveProfile();
    if (el.profileEdit) el.profileEdit.hidden = !active;
    if (active && el.profileName) el.profileName.value = active.name || '';
    if (el.profileDelete) {
      el.profileDelete.disabled = !active;
      el.profileDelete.textContent = '삭제';
      el.profileDelete.classList.remove('is-armed');
    }
    if (el.profileHint) {
      el.profileHint.textContent = profileState.list.length
        ? '프로필은 이 브라우저에만 저장돼요. 이름을 바꾸면 바로 반영되고, 여러 마리를 눌러서 오가며 계산할 수 있어요.'
        : '체중을 입력하면 프로필이 자동으로 저장돼요. 여러 마리를 키우면 ‘＋ 새 강아지’로 추가하세요.';
    }
  }
  function updateActiveChip() {
    var active = getActiveProfile();
    if (!active || !el.profileChips) return;
    var chip = el.profileChips.querySelector('[data-profile-id="' + active.id + '"]');
    if (!chip) return;
    var nm = chip.querySelector('.profile-chip-name');
    var mt = chip.querySelector('.profile-chip-meta');
    if (nm) nm.textContent = active.name || '이름 없음';
    if (mt) mt.textContent = profileSummary(active);
  }
  function saveActiveProfile() {
    var active = getActiveProfile();
    if (!active) {
      if (el.weight.value.trim() !== '' && profileState.list.length < MAX_PROFILES) {
        var created = { id: genProfileId(), name: defaultProfileName() };
        var snapNew = profileSnapshot();
        for (var nk in snapNew) created[nk] = snapNew[nk];
        profileState.list.push(created);
        profileState.activeId = created.id;
        profileStorageWrite();
        renderProfiles();
      }
      return;
    }
    var snap = profileSnapshot();
    for (var key in snap) active[key] = snap[key];
    profileStorageWrite();
    updateActiveChip();
  }
  function applyProfile(profile) {
    if (!profile) return;
    el.weight.value = (profile.w !== undefined && profile.w !== null) ? String(profile.w) : '';
    if (profile.s && STATES[profile.s]) el.state.value = profile.s;
    if (el.bcs) el.bcs.value = (profile.b && BCS_LEVELS[profile.b]) ? profile.b : 'ideal';
    if (profile.u === 'kg' || profile.u === '100g') { currentUnit = profile.u; setRadio('unit', profile.u); }
    if (profile.m && /^[123]$/.test(String(profile.m))) setRadio('meals', String(profile.m));
    el.calorie.value = (profile.c !== undefined && profile.c !== null && String(profile.c) !== '') ? String(profile.c) : DEFAULTS.calorie;
    if (el.treats) el.treats.value = (profile.t !== undefined && profile.t !== null) ? String(profile.t) : '';
    if (el.targetWeight) el.targetWeight.value = (profile.g !== undefined && profile.g !== null) ? String(profile.g) : '';
    feedState.selectedId = (profile.f && findFood(profile.f)) ? profile.f : null;
    renderFeedSelected();
    syncUnitFields();
    syncDietField();
    update();
    setAutosaveNote(true);
  }
  function switchProfile(id) {
    saveActiveProfile();
    var target = null;
    for (var i = 0; i < profileState.list.length; i++) if (profileState.list[i].id === id) target = profileState.list[i];
    if (!target) return;
    profileState.activeId = id;
    profileStorageWrite();
    applyProfile(target);
    renderProfiles();
    showToast((target.name || '프로필') + ' 프로필로 전환했어요.');
  }
  function addProfile() {
    if (profileState.list.length >= MAX_PROFILES) { showToast('프로필은 최대 ' + MAX_PROFILES + '마리까지 저장할 수 있어요.'); return; }
    saveActiveProfile();
    var p = { id: genProfileId(), name: defaultProfileName(), w: '', s: 'neutered', b: 'ideal', c: DEFAULTS.calorie, u: '100g', m: '2', t: '', g: '', f: null, updatedAt: Date.now() };
    profileState.list.push(p);
    profileState.activeId = p.id;
    profileStorageWrite();
    applyProfile(p);
    renderProfiles();
    if (el.profileName) { el.profileName.focus(); if (el.profileName.select) el.profileName.select(); }
    showToast(p.name + ' 프로필을 추가했어요. 이름을 바꿔 보세요.');
  }
  function renameActiveProfile() {
    var active = getActiveProfile();
    if (!active || !el.profileName) return;
    var name = el.profileName.value.trim().slice(0, 14);
    active.name = name || active.name || defaultProfileName();
    profileStorageWrite();
    updateActiveChip();
  }
  function deleteActiveProfile() {
    var active = getActiveProfile();
    if (!active) return;
    profileState.list = profileState.list.filter(function (p) { return p.id !== active.id; });
    profileState.activeId = profileState.list.length ? profileState.list[0].id : null;
    profileStorageWrite();
    if (profileState.activeId) applyProfile(profileState.list[0]);
    renderProfiles();
    showToast((active.name || '프로필') + ' 프로필을 삭제했어요.');
  }
  function initProfiles() {
    if (!el.profileChips) return;
    var stored = profileStorageRead();
    if (stored) {
      profileState.list = stored.list.filter(function (p) { return p && p.id; }).map(function (p) {
        return {
          id: p.id, name: p.name || '강아지', w: (p.w !== undefined && p.w !== null) ? p.w : '', s: STATES[p.s] ? p.s : 'neutered',
          b: (p.b && BCS_LEVELS[p.b]) ? p.b : 'ideal', c: (p.c !== undefined && p.c !== null) ? p.c : DEFAULTS.calorie,
          u: p.u === 'kg' ? 'kg' : '100g', m: /^[123]$/.test(String(p.m)) ? String(p.m) : '2',
          t: (p.t !== undefined && p.t !== null) ? p.t : '', g: (p.g !== undefined && p.g !== null) ? p.g : '', f: p.f || null, updatedAt: p.updatedAt || 0
        };
      }).slice(0, MAX_PROFILES);
      profileState.activeId = stored.activeId;
      if (profileState.list.length && !getActiveProfile()) profileState.activeId = profileState.list[0].id;
      if (profileState.list.length) {
        applyProfile(getActiveProfile());
        renderProfiles();
        return;
      }
    }
    // 기존 단일 저장값(dogcal.v1)이 있으면 첫 프로필로 이전
    var legacy = null;
    try { legacy = JSON.parse(window.localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { }
    if (legacy && typeof legacy === 'object') {
      var hasLegacy = legacy.f || (legacy.s && legacy.s !== 'neutered') || (legacy.b && legacy.b !== 'ideal') ||
        ['w', 't', 'g'].some(function (k) { return legacy[k] !== undefined && legacy[k] !== null && String(legacy[k]) !== ''; });
      if (hasLegacy) {
        var first = {
          id: genProfileId(), name: '우리 아이', w: (legacy.w !== undefined && legacy.w !== null) ? legacy.w : '',
          s: STATES[legacy.s] ? legacy.s : 'neutered', b: (legacy.b && BCS_LEVELS[legacy.b]) ? legacy.b : 'ideal',
          c: (legacy.c !== undefined && legacy.c !== null) ? legacy.c : DEFAULTS.calorie, u: legacy.u === 'kg' ? 'kg' : '100g',
          m: /^[123]$/.test(String(legacy.m)) ? String(legacy.m) : '2', t: (legacy.t !== undefined && legacy.t !== null) ? legacy.t : '',
          g: (legacy.g !== undefined && legacy.g !== null) ? legacy.g : '', f: legacy.f || null, updatedAt: Date.now()
        };
        profileState.list = [first];
        profileState.activeId = first.id;
        profileStorageWrite();
      }
    }
    renderProfiles();
  }

  /* ───────── 결과 복사·공유 ───────── */
  function resultText() {
    var d = lastResult;
    if (!d) return '';
    var food = (typeof feedState !== 'undefined' && feedState && feedState.selectedId) ? findFood(feedState.selectedId) : null;
    var unit = currentUnit === 'kg' ? 'kcal/kg' : 'kcal/100g';
    var lines = ['[강아지 사료 칼로리 계산기]'];
    lines.push('체중 ' + plainNum(d.weight) + 'kg · ' + d.state.name + (d.targetUsed ? ' · 목표 ' + fmt1(d.rerWeight) + 'kg 기준' : '') + (d.bcsKey !== 'ideal' ? ' · 체형 ' + d.bcs.name : ''));
    lines.push('사료 ' + (food ? food.brand + ' ' + food.name + ' ' : '') + nf.format(d.cal) + ' ' + unit);
    lines.push('하루 권장 칼로리 ' + fmtInt(d.mer) + 'kcal');
    if (d.treatKcal > 0) lines.push('간식 ' + fmtInt(d.treatKcal) + 'kcal 반영 → 사료 ' + fmtInt(d.foodKcal) + 'kcal');
    lines.push('하루 사료량 약 ' + fmtG(d.dailyG) + 'g · ' + d.meals + '회(한 끼 ' + fmtG(d.perMealG) + 'g)');
    lines.push('간식 허용 ' + fmtInt(d.treatAllow) + 'kcal · 물 ' + waterText(d.water) + 'ml');
    lines.push('https://rlaharo.github.io/dog-calorie-calculator/');
    return lines.join('\n');
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function copyResult() {
    var text = resultText();
    if (!text) { showToast('체중을 먼저 입력해 주세요.'); return; }
    var done = function () { showToast('결과를 복사했어요. 카톡·메모에 붙여넣어 보세요.'); };
    var fail = function () { showToast('복사가 안 됐어요. 화면을 길게 눌러 직접 복사해 주세요.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { legacyCopy(text) ? done() : fail(); });
    } else {
      legacyCopy(text) ? done() : fail();
    }
  }

  /* ───────── 사료 검색·선택 (foods.js) ───────── */
  var FEEDS = (window.DOG_FOODS || []).slice();
  var feedSearch = $('feed-search');
  var feedList = $('feed-list');
  var feedSelectedBox = $('feed-selected');
  var feedClearBtn = $('feed-clear');
  var feedPicker = $('feed-picker');
  var FEED_LIMIT = 40;
  var feedState = { selectedId: null, active: -1, options: [], open: false };

  function findFood(id) {
    for (var i = 0; i < FEEDS.length; i++) {
      if (FEEDS[i].id === id) return FEEDS[i];
    }
    return null;
  }

  function fmtNum(n) { return String(Math.round(n * 10) / 10); }

  /* 현재 단위(kcal/100g ↔ kcal/kg)로 환산한 값 */
  function foodUnitValue(food) {
    return currentUnit === 'kg'
      ? Math.round(food.kcalPer100g * 100) / 10
      : food.kcalPer100g;
  }

  function normText(s) { return String(s || '').toLowerCase().replace(/\s+/g, ''); }

  function filterFeeds(query) {
    var q = normText(query);
    if (!q) return FEEDS.slice();
    var out = [];
    for (var i = 0; i < FEEDS.length; i++) {
      var f = FEEDS[i];
      var hay = normText(f.brand + f.name + (f.brandEn || '') + (f.note || '') + (f.tags || []).join('') + f.category);
      if (hay.indexOf(q) !== -1) out.push(f);
    }
    out.sort(function (a, b) {
      var an = normText(a.brand + a.name);
      var bn = normText(b.brand + b.name);
      var as = an.indexOf(q) === 0 ? 0 : 1;
      var bs = bn.indexOf(q) === 0 ? 0 : 1;
      return as - bs;
    });
    return out;
  }

  function closeFeedList() {
    feedList.hidden = true;
    feedState.open = false;
    feedState.active = -1;
    feedSearch.setAttribute('aria-expanded', 'false');
    feedSearch.removeAttribute('aria-activedescendant');
  }

  function setActive(index) {
    var opts = feedList.querySelectorAll('.feed-option');
    if (!opts.length) return;
    if (index < 0) index = opts.length - 1;
    if (index >= opts.length) index = 0;
    feedState.active = index;
    for (var i = 0; i < opts.length; i++) {
      if (i === index) opts[i].classList.add('is-active');
      else opts[i].classList.remove('is-active');
    }
    feedSearch.setAttribute('aria-activedescendant', opts[index].id);
    if (opts[index].scrollIntoView) {
      try { opts[index].scrollIntoView({ block: 'nearest' }); } catch (e) { }
    }
  }

  function makeOption(kind, food, index) {
    var li = document.createElement('li');
    li.className = 'feed-option' + (kind === 'direct' ? ' is-direct' : '');
    li.id = 'feed-opt-' + index;
    li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', String(kind !== 'direct' && feedState.selectedId === food.id));
    li.dataset.index = String(index);

    var main = document.createElement('span');
    main.className = 'feed-option-main';
    if (kind === 'direct') {
      var nm = document.createElement('span');
      nm.className = 'feed-option-name';
      nm.textContent = '직접 입력 (포장지 열량 그대로 입력)';
      main.appendChild(nm);
    } else {
      var br = document.createElement('span');
      br.className = 'feed-option-brand';
      br.textContent = food.brand;
      var name = document.createElement('span');
      name.className = 'feed-option-name';
      name.textContent = food.name;
      main.appendChild(br);
      main.appendChild(name);
    }
    li.appendChild(main);

    if (kind !== 'direct') {
      var meta = document.createElement('span');
      meta.className = 'feed-option-meta';
      meta.textContent = fmtNum(food.kcalPer100g) + ' kcal';
      li.appendChild(meta);
    }

    li.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
    li.addEventListener('click', function () {
      if (kind === 'direct') chooseDirectFood();
      else chooseFood(food.id);
    });

    feedState.options.push({ kind: kind, food: food });
    return li;
  }

  function renderFeedList(query) {
    var matches = filterFeeds(query);
    var shown = matches.slice(0, FEED_LIMIT);
    feedList.innerHTML = '';
    feedState.options = [];

    feedList.appendChild(makeOption('direct', null, 0));
    for (var i = 0; i < shown.length; i++) {
      feedList.appendChild(makeOption('feed', shown[i], i + 1));
    }

    var note = document.createElement('li');
    note.setAttribute('role', 'presentation');
    if (!shown.length) {
      note.className = 'feed-empty';
      note.textContent = '검색 결과가 없어요. 아래 칸에 포장지 열량을 직접 입력해 주세요.';
    } else {
      note.className = 'feed-more';
      note.textContent = matches.length > shown.length
        ? '결과 ' + matches.length + '개 중 ' + shown.length + '개 표시 · 검색어를 더 입력해 좁혀 보세요'
        : '사료 ' + matches.length + '개';
    }
    feedList.appendChild(note);

    feedList.hidden = false;
    feedState.open = true;
    feedSearch.setAttribute('aria-expanded', 'true');
    setActive(shown.length ? 1 : 0);
  }

  function renderFeedSelected() {
    var food = feedState.selectedId ? findFood(feedState.selectedId) : null;
    feedSelectedBox.innerHTML = '';
    if (!food) {
      feedSelectedBox.hidden = true;
      feedClearBtn.hidden = true;
      return;
    }
    feedClearBtn.hidden = false;

    var line1 = document.createElement('div');
    var nameEl = document.createElement('strong');
    nameEl.textContent = food.brand + ' ' + food.name;
    line1.appendChild(nameEl);
    feedSelectedBox.appendChild(line1);

    var line2 = document.createElement('div');
    line2.textContent = fmtNum(food.kcalPer100g) + ' kcal/100g (' +
      nf.format(Math.round(food.kcalPer100g * 10)) + ' kcal/kg) · 조단백 ' +
      fmtNum(food.protein) + '% · 조지방 ' + fmtNum(food.fat) + '%' +
      (food.basis === 'DM' ? ' (건물 기준)' : '') + ' · ' + food.category;
    feedSelectedBox.appendChild(line2);

    if (food.note) {
      var line3 = document.createElement('div');
      line3.textContent = food.note;
      feedSelectedBox.appendChild(line3);
    }

    if (food.tags && food.tags.length) {
      var wrap = document.createElement('div');
      wrap.className = 'feed-tags';
      for (var t = 0; t < food.tags.length; t++) {
        var tag = document.createElement('span');
        tag.className = 'feed-tag';
        tag.textContent = food.tags[t];
        wrap.appendChild(tag);
      }
      feedSelectedBox.appendChild(wrap);
    }

    feedSelectedBox.hidden = false;
  }

  function chooseFood(id) {
    var food = findFood(id);
    if (!food) return;
    feedState.selectedId = id;
    el.calorie.value = fmtNum(foodUnitValue(food));
    closeFeedList();
    feedSearch.value = '';
    renderFeedSelected();
    update();
  }

  function chooseDirectFood() {
    feedState.selectedId = null;
    renderFeedSelected();
    closeFeedList();
    feedSearch.value = '';
    el.calorie.focus();
    if (el.calorie.select) el.calorie.select();
  }

  function clearFeedSelection() {
    if (!feedState.selectedId) return;
    feedState.selectedId = null;
    renderFeedSelected();
  }

  /* 사용자가 숫자를 직접 수정하면 선택 상태를 해제 */
  function syncSelectionWithCalorie() {
    if (!feedState.selectedId) return;
    var food = findFood(feedState.selectedId);
    if (!food) { clearFeedSelection(); return; }
    var raw = el.calorie.value.trim();
    var v = Number(raw);
    if (raw === '' || !isFinite(v) || Math.abs(v - foodUnitValue(food)) > 1e-6) {
      clearFeedSelection();
    }
  }

  /* 선택된 사료의 값을 현재 단위로 다시 채움 (단위 전환 시) */
  function reapplyFeedValue() {
    if (!feedState.selectedId) return;
    var food = findFood(feedState.selectedId);
    if (!food) return;
    el.calorie.value = fmtNum(foodUnitValue(food));
  }

  if (feedSearch && feedList && FEEDS.length) {
    renderFeedSelected();

    feedSearch.addEventListener('focus', function () {
      if (!feedState.open) renderFeedList(feedSearch.value);
    });
    feedSearch.addEventListener('mousedown', function () {
      if (!feedState.open) renderFeedList(feedSearch.value);
    });
    feedSearch.addEventListener('input', function () {
      renderFeedList(feedSearch.value);
    });
    feedSearch.addEventListener('keydown', function (ev) {
      var key = ev.key;
      if (key === 'ArrowDown') {
        ev.preventDefault();
        if (!feedState.open) renderFeedList(feedSearch.value);
        else setActive(feedState.active + 1);
      } else if (key === 'ArrowUp') {
        ev.preventDefault();
        if (!feedState.open) renderFeedList(feedSearch.value);
        else setActive(feedState.active - 1);
      } else if (key === 'Enter') {
        if (!feedState.open) return;
        ev.preventDefault();
        var target = feedState.options[feedState.active] || feedState.options[0];
        if (!target) return;
        if (target.kind === 'direct') chooseDirectFood();
        else chooseFood(target.food.id);
      } else if (key === 'Escape') {
        if (feedState.open) { ev.preventDefault(); closeFeedList(); }
      } else if (key === 'Tab') {
        closeFeedList();
      }
    });

    feedClearBtn.addEventListener('click', function () {
      clearFeedSelection();
      feedSearch.focus();
    });

    document.addEventListener('mousedown', function (ev) {
      if (!feedState.open) return;
      if (feedPicker && feedPicker.contains(ev.target)) return;
      closeFeedList();
    });
  }

  el.weight.addEventListener('input', update);
  el.calorie.addEventListener('input', function () {
    syncSelectionWithCalorie();
    update();
  });
  el.state.addEventListener('change', update);
  if (el.bcs) el.bcs.addEventListener('change', update);
  if (el.treats) el.treats.addEventListener('input', update);
  if (el.targetWeight) el.targetWeight.addEventListener('input', update);
  el.reset.addEventListener('click', resetAll);

  if (el.treatsFill) {
    el.treatsFill.addEventListener('click', function () {
      if (!lastResult) { showToast('체중을 먼저 입력해 주세요.'); return; }
      el.treats.value = String(Math.round(lastResult.treatAllow));
      update();
      if (el.treats.focus) el.treats.focus();
    });
  }

  if (el.copyBtn) el.copyBtn.addEventListener('click', copyResult);
  if (el.shareBtn) {
    if (navigator.share) {
      el.shareBtn.hidden = false;
      el.shareBtn.addEventListener('click', function () {
        navigator.share({ title: '강아지 사료 칼로리 계산기', text: resultText() }).catch(function () { });
      });
    }
  }

  /* ───────── 결과 카드 이미지 (Canvas PNG 다운로드) ───────── */
  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }
  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    var words = String(text || '').split(/\s+/);
    var line = '', lines = [];
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = words[i];
        if (maxLines && lines.length >= maxLines) { line = ''; break; }
      } else {
        line = test;
      }
    }
    if (line && (!maxLines || lines.length < maxLines)) lines.push(line);
    for (var j = 0; j < lines.length; j++) ctx.fillText(lines[j], x, y + j * lineHeight);
    return lines.length;
  }
  function drawCanvasPaw(ctx, cx, cy, size, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(cx, cy + size * 0.22, size * 0.42, size * 0.34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx - size * 0.5, cy - size * 0.18, size * 0.18, size * 0.24, -0.42, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx - size * 0.17, cy - size * 0.5, size * 0.17, size * 0.25, -0.14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + size * 0.17, cy - size * 0.5, size * 0.17, size * 0.25, 0.14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + size * 0.5, cy - size * 0.18, size * 0.18, size * 0.24, 0.42, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function renderResultCard() {
    return new Promise(function (resolve, reject) {
      var d = lastResult;
      if (!d) { reject(new Error('no result')); return; }
      var W = 1080, H = 1350;
      var canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = H;
      var ctx = canvas.getContext('2d');
      var FONT = '"Pretendard Variable", Pretendard, "Malgun Gothic", "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
      function font(weight, size) { ctx.font = weight + ' ' + size + 'px ' + FONT; }

      function draw(mascot) {
        var bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#FBF5EE'); bg.addColorStop(0.55, '#FFF6EC'); bg.addColorStop(1, '#FCE9DA');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(244,178,110,.22)';
        ctx.beginPath(); ctx.arc(980, 60, 260, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(40, 1290, 220, 0, Math.PI * 2); ctx.fill();

        ctx.save();
        ctx.shadowColor = 'rgba(74,45,22,.18)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 18;
        ctx.fillStyle = '#FFFFFF';
        roundRectPath(ctx, 60, 60, 960, 1230, 56); ctx.fill();
        ctx.restore();

        var mark = ctx.createLinearGradient(112, 110, 174, 172);
        mark.addColorStop(0, '#EA7A3F'); mark.addColorStop(1, '#D2551C');
        ctx.fillStyle = mark;
        roundRectPath(ctx, 112, 110, 62, 62, 18); ctx.fill();
        drawCanvasPaw(ctx, 143, 142, 34, '#FFFFFF');
        ctx.fillStyle = '#2B211C'; font(800, 32);
        ctx.fillText('강아지 사료 칼로리 계산기', 192, 152);
        ctx.fillStyle = '#8B7D74'; font(600, 20);
        ctx.textAlign = 'right';
        ctx.fillText('rlaharo.github.io/dog-calorie-calculator', 972, 150);
        ctx.textAlign = 'left';

        var active = getActiveProfile();
        var dogName = (active && active.name) ? active.name : '우리 아이';
        ctx.fillStyle = '#2B211C'; font(800, 46);
        ctx.fillText(dogName, 112, 262);
        ctx.fillStyle = '#5E514A'; font(600, 25);
        var stateLine = '체중 ' + plainNum(d.weight) + 'kg · ' + d.state.name + ' ×' + d.state.factor.toFixed(1) +
          (d.bcsKey !== 'ideal' ? ' · 체형 ' + d.bcs.name : (d.targetUsed ? ' · 목표 ' + fmt1(d.rerWeight) + 'kg' : ''));
        ctx.fillText(stateLine, 112, 304);

        var hero = ctx.createLinearGradient(112, 350, 970, 620);
        hero.addColorStop(0, '#33231B'); hero.addColorStop(0.55, '#4A3024'); hero.addColorStop(1, '#6A3D25');
        ctx.fillStyle = hero;
        roundRectPath(ctx, 108, 350, 864, 270, 40); ctx.fill();
        ctx.save(); ctx.globalAlpha = 0.08; drawCanvasPaw(ctx, 900, 560, 190, '#FFFFFF'); ctx.restore();
        ctx.fillStyle = '#F6D9C4'; font(700, 26);
        ctx.fillText('하루 권장 사료량', 150, 412);
        ctx.fillStyle = '#FFF7F0'; font(800, 148);
        ctx.fillText('약 ' + fmtG(d.dailyG) + ' g', 146, 552);
        ctx.fillStyle = '#F1D7C5'; font(600, 28);
        ctx.fillText('한 끼 ' + fmtG(d.perMealG) + ' g × ' + d.meals + '회' +
          (d.treatKcal > 0 ? ' · 간식 ' + fmtInt(d.treatKcal) + ' kcal 반영' : ''), 150, 598);

        // 마스코트 (히어로 블록 위에 그려 겹침 방지)
        if (mascot) {
          ctx.save();
          ctx.beginPath(); ctx.arc(896, 278, 72, 0, Math.PI * 2); ctx.closePath();
          ctx.fillStyle = '#FFF3EA'; ctx.fill(); ctx.clip();
          ctx.drawImage(mascot, 824, 206, 144, 144);
          ctx.restore();
          ctx.lineWidth = 4; ctx.strokeStyle = '#F2D9A7';
          ctx.beginPath(); ctx.arc(896, 278, 72, 0, Math.PI * 2); ctx.stroke();
        }

        var tiles = [
          { label: '기초대사량 (RER)', value: fmtInt(d.rer), unit: 'kcal', bg: '#FFF9F3', line: '#EADCD0', ink: '#2B211C' },
          { label: '하루 권장 칼로리 (MER)', value: fmtInt(d.mer), unit: 'kcal', bg: '#FFF3EA', line: '#F6D8C2', ink: '#B44816' },
          { label: '간식 허용량 (10%)', value: fmtInt(d.treatAllow), unit: 'kcal', bg: '#E2F3EE', line: '#CDE8DF', ink: '#1F7460' },
          { label: '하루 물 권장량', value: waterText(d.water), unit: 'ml', bg: '#EEF6FB', line: '#D5E7F3', ink: '#1E6E96' }
        ];
        var tx = 108, ty = 646, tw = 420, th = 128, gap = 24;
        for (var i = 0; i < tiles.length; i++) {
          var cx = tx + (i % 2) * (tw + gap);
          var cy = ty + Math.floor(i / 2) * (th + gap);
          ctx.fillStyle = tiles[i].bg; roundRectPath(ctx, cx, cy, tw, th, 26); ctx.fill();
          ctx.strokeStyle = tiles[i].line; ctx.lineWidth = 2; roundRectPath(ctx, cx, cy, tw, th, 26); ctx.stroke();
          ctx.fillStyle = '#5E514A'; font(700, 22); ctx.fillText(tiles[i].label, cx + 28, cy + 42);
          ctx.fillStyle = tiles[i].ink; font(800, 42); ctx.fillText(tiles[i].value, cx + 28, cy + 96);
          var vw = ctx.measureText(tiles[i].value).width;
          ctx.fillStyle = '#8B7D74'; font(700, 22); ctx.fillText(tiles[i].unit, cx + 28 + vw + 8, cy + 96);
        }

        var food = (feedState && feedState.selectedId) ? findFood(feedState.selectedId) : null;
        ctx.fillStyle = '#2B211C'; font(700, 24);
        var foodLine = food ? ('사료 · ' + food.brand + ' ' + food.name + ' (' + fmtNum(food.kcalPer100g) + ' kcal/100g)')
          : ('사료 열량 · ' + nf.format(d.cal) + (currentUnit === 'kg' ? ' kcal/kg' : ' kcal/100g'));
        ctx.fillText(foodLine, 112, 950);
        ctx.fillStyle = '#5E514A'; font(600, 22);
        ctx.fillText('체형 ' + d.bcs.name + ' (' + d.bcs.score + ') · 보정 ×' + (d.bcsApplies ? d.bcs.factor.toFixed(2) : '1.00'), 112, 988);
        ctx.fillStyle = '#8B7D74'; font(500, 20);
        wrapCanvasText(ctx, d.bcs.desc, 112, 1022, 860, 28, 2);

        ctx.strokeStyle = '#EADCD0'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(112, 1094); ctx.lineTo(968, 1094); ctx.stroke();
        ctx.fillStyle = '#5E514A'; font(700, 22);
        ctx.fillText('참고용 계산기 · 질환이 있으면 수의사와 상담하세요', 112, 1140);
        ctx.fillStyle = '#8B7D74'; font(500, 20);
        var today = new Date();
        ctx.fillText(today.getFullYear() + '.' + (today.getMonth() + 1) + '.' + today.getDate() + ' · 수의학 RER·MER 공식 기준', 112, 1176);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#DE6328'; font(800, 22);
        ctx.fillText('무료 · 가입 없음', 968, 1140);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#B44816'; font(700, 20);
        ctx.fillText('rlaharo.github.io/dog-calorie-calculator', 112, 1230);

        resolve(canvas);
      }

      var img = new Image();
      img.onload = function () { draw(img); };
      img.onerror = function () { draw(null); };
      img.src = 'mascot-eat.png';
    });
  }

  function saveResultCard() {
    if (!lastResult) { showToast('체중을 먼저 입력해 주세요.'); return; }
    renderResultCard().then(function (canvas) {
      var active = getActiveProfile();
      var nm = (active && active.name) ? active.name : '우리아이';
      var t = new Date();
      var stamp = t.getFullYear() + ('0' + (t.getMonth() + 1)).slice(-2) + ('0' + t.getDate()).slice(-2);
      var filename = '강아지-사료량-' + nm.replace(/[\\/:*?"<>|\s]/g, '_') + '-' + stamp + '.png';
      var finish = function (blob) {
        if (!blob) { showToast('이미지를 만들지 못했어요. 다시 시도해 주세요.'); return; }
        try {
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url; a.download = filename;
          document.body.appendChild(a); a.click(); document.body.removeChild(a);
          setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
          showToast('결과 카드를 이미지로 저장했어요. 카톡·SNS에 공유해 보세요.');
        } catch (e) { showToast('이미지 저장이 막힌 브라우저예요. 화면을 길게 눌러 저장해 주세요.'); }
      };
      if (canvas.toBlob) canvas.toBlob(finish, 'image/png');
      else {
        try {
          var a2 = document.createElement('a');
          a2.href = canvas.toDataURL('image/png'); a2.download = filename;
          document.body.appendChild(a2); a2.click(); document.body.removeChild(a2);
          showToast('결과 카드를 이미지로 저장했어요.');
        } catch (e2) { showToast('이미지 저장이 막힌 브라우저예요.'); }
      }
    }, function () { showToast('체중을 먼저 입력해 주세요.'); });
  }
  if (el.saveCard) el.saveCard.addEventListener('click', saveResultCard);

  var mealRadios = document.querySelectorAll('input[name="meals"]');
  for (var i = 0; i < mealRadios.length; i++) {
    mealRadios[i].addEventListener('change', update);
  }

  var unitRadios = document.querySelectorAll('input[name="unit"]');
  for (var j = 0; j < unitRadios.length; j++) {
    unitRadios[j].addEventListener('change', function (event) {
      if (!event.target.checked) return;
      convertCalorie(event.target.value);
      syncUnitFields();
      reapplyFeedValue();
      update();
    });
  }

  /* ═════════ 2단계: 성분 필터 · 사료 비교 · 쿠팡 연결 ═════════ */
  var TAG_IMPLIES = { '생선': ['연어'] };      // 생선을 고르면 연어 표기도 함께 포함/제외
  var FINDER_CATS = ['전체', '건사료', '동결건조', '화식', '에어드라이', '습식', '처방식'];
  var MAX_COMPARE = 4;

  var finderEl = {
    includeChips: $('include-chips'),
    excludeChips: $('exclude-chips'),
    catChips: $('cat-chips'),
    status: $('finder-status'),
    grid: $('food-grid'),
    empty: $('food-empty'),
    filterReset: $('filter-reset'),
    compareCard: $('compare'),
    compareBody: $('compare-body'),
    compareEmpty: $('compare-empty'),
    compareCount: $('compare-count'),
    compareClear: $('compare-clear'),
    compareHint: $('compare-hint'),
    compareNote: $('compare-note'),
    jump: $('compare-jump'),
    jumpCount: $('compare-jump-count')
  };

  var filterState = { include: [], exclude: [], category: '전체' };
  var compareState = [];
  var compareBasis = 'asFed';   // 'asFed' 원물 기준 / 'DM' 건물 기준
  var lastMatch = { shown: 0, total: FEEDS.length };
  var noteTimer = null;

  /* 비교표 원물 ↔ 건물(DM) 환산 helpers */
  function foodMoisture(food) {
    return (food && typeof food.moisture === 'number' && food.moisture > 0 && food.moisture < 100) ? food.moisture : null;
  }
  function convertNutrient(food, value) {
    if (value === null || value === undefined || value === '' || !isFinite(Number(value))) {
      return { value: null, converted: false, missing: true };
    }
    var v = Number(value);
    var m = foodMoisture(food);
    if (compareBasis === 'DM') {
      if (m === null) return { value: null, converted: false, missing: true };
      if (food.basis === 'DM') return { value: v, converted: false, missing: false };
      return { value: v / (100 - m) * 100, converted: true, missing: false };
    }
    if (food.basis === 'asFed') return { value: v, converted: false, missing: false };
    if (m === null) return { value: null, converted: false, missing: true };
    return { value: v * (100 - m) / 100, converted: true, missing: false };
  }
  function fmt1dp(v) { return String(Math.round(v * 10) / 10); }
  /* 열량(kcal/100g)은 제조사 표기가 항상 원물(as-fed) 기준 → 원물 보기에서는 그대로, DM 보기에서는 건물 비율로 나눠 환산 */
  function convertEnergy(food, kcal) {
    if (kcal === null || kcal === undefined || !isFinite(Number(kcal))) return { value: null, missing: true };
    if (compareBasis !== 'DM') return { value: Number(kcal), missing: false };
    var m = foodMoisture(food);
    if (m === null) return { value: null, missing: true };
    return { value: Number(kcal) / (100 - m) * 100, missing: false };
  }

  function mkEl(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function foodTags(food) { return (food && food.tags) || []; }

  function foodHasTag(food, tag) {
    var tags = foodTags(food);
    if (tags.indexOf(tag) !== -1) return true;
    var implied = TAG_IMPLIES[tag];
    if (implied) {
      for (var i = 0; i < implied.length; i++) {
        if (tags.indexOf(implied[i]) !== -1) return true;
      }
    }
    return false;
  }

  function matchesFilter(food) {
    if (filterState.category !== '전체' && food.category !== filterState.category) return false;
    var i;
    for (i = 0; i < filterState.exclude.length; i++) {
      if (foodHasTag(food, filterState.exclude[i])) return false;
    }
    if (!filterState.include.length) return true;
    for (i = 0; i < filterState.include.length; i++) {
      if (foodHasTag(food, filterState.include[i])) return true;
    }
    return false;
  }

  /* ── 필터 칩 ── */
  function buildFilters() {
    var seen = {};
    var tags = [];
    for (var i = 0; i < FEEDS.length; i++) {
      var t = foodTags(FEEDS[i]);
      for (var j = 0; j < t.length; j++) {
        if (!seen[t[j]]) { seen[t[j]] = 1; tags.push(t[j]); }
      }
    }
    var order = ['닭고기', '오리', '소고기', '양고기', '연어', '생선', '칠면조', '사슴고기', '염소고기', '돼지고기', '계란', '곡물', '그레인프리'];
    var ordered = [];
    for (var k = 0; k < order.length; k++) {
      if (seen[order[k]]) ordered.push(order[k]);
    }
    for (var m = 0; m < tags.length; m++) {
      if (ordered.indexOf(tags[m]) === -1) ordered.push(tags[m]);
    }

    if (finderEl.includeChips) {
      for (var a = 0; a < ordered.length; a++) finderEl.includeChips.appendChild(buildTagChip(ordered[a], 'include'));
    }
    if (finderEl.excludeChips) {
      for (var b = 0; b < ordered.length; b++) finderEl.excludeChips.appendChild(buildTagChip(ordered[b], 'exclude'));
    }
    if (finderEl.catChips) {
      for (var c = 0; c < FINDER_CATS.length; c++) finderEl.catChips.appendChild(buildCatChip(FINDER_CATS[c]));
    }
  }

  function buildTagChip(tag, kind) {
    var btn = mkEl('button', 'chip', tag);
    btn.type = 'button';
    btn.dataset.tag = tag;
    btn.dataset.kind = kind;
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', function () { toggleTag(kind, tag); });
    return btn;
  }

  function buildCatChip(cat) {
    var btn = mkEl('button', 'chip-cat', cat);
    btn.type = 'button';
    btn.dataset.cat = cat;
    btn.setAttribute('aria-pressed', cat === filterState.category ? 'true' : 'false');
    btn.addEventListener('click', function () {
      if (filterState.category === cat) return;
      filterState.category = cat;
      syncCatChips();
      renderGrid();
    });
    return btn;
  }

  function syncTagChips() {
    var rows = [
      { box: finderEl.includeChips, list: filterState.include },
      { box: finderEl.excludeChips, list: filterState.exclude }
    ];
    for (var i = 0; i < rows.length; i++) {
      if (!rows[i].box) continue;
      var chips = rows[i].box.querySelectorAll('.chip');
      for (var j = 0; j < chips.length; j++) {
        chips[j].setAttribute('aria-pressed', rows[i].list.indexOf(chips[j].dataset.tag) !== -1 ? 'true' : 'false');
      }
    }
  }

  function syncCatChips() {
    if (!finderEl.catChips) return;
    var chips = finderEl.catChips.querySelectorAll('.chip-cat');
    for (var i = 0; i < chips.length; i++) {
      chips[i].setAttribute('aria-pressed', chips[i].dataset.cat === filterState.category ? 'true' : 'false');
    }
  }

  function toggleTag(kind, tag) {
    var list = kind === 'exclude' ? filterState.exclude : filterState.include;
    var other = kind === 'exclude' ? filterState.include : filterState.exclude;
    var idx = list.indexOf(tag);
    if (idx >= 0) {
      list.splice(idx, 1);
    } else {
      list.push(tag);
      var otherIdx = other.indexOf(tag);
      if (otherIdx >= 0) other.splice(otherIdx, 1);  // 같은 성분을 동시에 포함·제외하지 않음
    }
    syncTagChips();
    renderGrid();
  }

  function resetFilters() {
    filterState.include = [];
    filterState.exclude = [];
    filterState.category = '전체';
    syncTagChips();
    syncCatChips();
    renderGrid();
  }

  /* ── 상태 문구 ── */
  function renderStatus() {
    if (!finderEl.status) return;
    var html = '사료 <strong>' + lastMatch.total + '종</strong> 중 <strong>' + lastMatch.shown + '종</strong> 표시';
    var cond = [];
    if (filterState.include.length) cond.push('포함 ' + filterState.include.join('·'));
    if (filterState.exclude.length) cond.push('<span class="finder-status-alert">제외 ' + filterState.exclude.join('·') + '</span>');
    if (filterState.category !== '전체') cond.push(filterState.category);
    if (cond.length) html += ' · ' + cond.join(' · ');
    finderEl.status.innerHTML = html;
  }

  function flashNote(message) {
    if (!finderEl.status) return;
    finderEl.status.innerHTML = '<span class="finder-status-alert">' + message + '</span>';
    if (noteTimer) clearTimeout(noteTimer);
    noteTimer = setTimeout(function () { noteTimer = null; renderStatus(); }, 4000);
  }

  /* ── 사료 카드 ── */
  function statCell(label, value, unit) {
    var box = mkEl('div');
    box.appendChild(mkEl('dt', null, label));
    var dd = mkEl('dd', null, value);
    if (unit) dd.appendChild(mkEl('span', null, unit));
    box.appendChild(dd);
    return box;
  }

  function tagNodes(food) {
    var wrap = mkEl('div', 'food-tags');
    var tags = foodTags(food);
    for (var i = 0; i < tags.length; i++) {
      var excluded = filterState.exclude.indexOf(tags[i]) !== -1;
      wrap.appendChild(mkEl('span', excluded ? 'food-tag is-excluded' : 'food-tag', tags[i]));
    }
    return wrap;
  }

  function searchHref(food) {
    return 'https://www.coupang.com/np/search?q=' + encodeURIComponent((food.brand + ' ' + food.name).trim());
  }

  function buildCard(food) {
    var card = mkEl('article', 'food-card');
    card.dataset.foodId = food.id;

    var top = mkEl('div', 'food-card-top');
    top.appendChild(mkEl('span', 'food-cat', food.category));
    if (food.rx) top.appendChild(mkEl('span', 'food-rx', '수의사 처방'));
    card.appendChild(top);

    card.appendChild(mkEl('p', 'food-brand', food.brand));
    card.appendChild(mkEl('h3', 'food-name', food.name));
    if (food.note) card.appendChild(mkEl('p', 'food-note', food.note));

    var dl = mkEl('dl', 'food-stats');
    dl.appendChild(statCell('열량', fmtNum(food.kcalPer100g), 'kcal/100g'));
    dl.appendChild(statCell('조단백', fmtNum(food.protein), food.basis === 'DM' ? '% (DM)' : '%'));
    dl.appendChild(statCell('조지방', fmtNum(food.fat), food.basis === 'DM' ? '% (DM)' : '%'));
    card.appendChild(dl);

    var daily = mkEl('p', 'food-daily');
    daily.appendChild(mkEl('span', null, '하루 권장량'));
    var amt = mkEl('strong', 'js-amount');
    amt.dataset.kcal = String(food.kcalPer100g);
    amt.dataset.empty = '체중 입력 시 계산';
    daily.appendChild(amt);
    card.appendChild(daily);

    card.appendChild(tagNodes(food));

    var actions = mkEl('div', 'food-actions');
    var calcBtn = mkEl('button', 'btn btn-calc', '이 사료로 계산하기');
    calcBtn.type = 'button';
    calcBtn.addEventListener('click', function () { applyFood(food); });
    actions.appendChild(calcBtn);

    var cmpBtn = mkEl('button', 'btn btn-cmp', '비교 담기');
    cmpBtn.type = 'button';
    cmpBtn.dataset.cmp = food.id;
    cmpBtn.setAttribute('aria-pressed', 'false');
    cmpBtn.addEventListener('click', function () { toggleCompare(food.id); });
    actions.appendChild(cmpBtn);

    var link = mkEl('a', 'btn btn-coupang', '쿠팡에서 보기');
    link.href = coupangHref(food);
    link.target = '_blank';
    link.rel = 'noopener noreferrer nofollow sponsored';
    link.setAttribute('aria-label', food.brand + ' ' + food.name + ' 쿠팡에서 보기 (새 창)');
    actions.appendChild(link);

    var searchLink = mkEl('a', 'food-search-link', '이 사료만 검색 ↗');
    searchLink.href = searchHref(food);
    searchLink.target = '_blank';
    searchLink.rel = 'noopener noreferrer';
    searchLink.setAttribute('aria-label', food.brand + ' ' + food.name + ' 쿠팡에서 검색 (새 창)');
    actions.appendChild(searchLink);

    card.appendChild(actions);
    return card;
  }

  function renderGrid() {
    if (!finderEl.grid) return;
    var list = [];
    for (var i = 0; i < FEEDS.length; i++) {
      if (matchesFilter(FEEDS[i])) list.push(FEEDS[i]);
    }
    lastMatch.shown = list.length;
    lastMatch.total = FEEDS.length;

    finderEl.grid.innerHTML = '';
    for (var j = 0; j < list.length; j++) finderEl.grid.appendChild(buildCard(list[j]));
    if (finderEl.empty) finderEl.empty.hidden = list.length > 0;

    syncCompareButtons();
    updateAmounts();
    renderStatus();
  }

  /* ── 하루 권장량 ── */
  function finderMer() {
    var raw = el.weight.value.trim();
    var w = Number(raw);
    if (raw === '' || !isFinite(w) || w < LIMITS.weight.min || w > LIMITS.weight.max) return null;
    var st = STATES[el.state.value] || STATES.neutered;
    var rerWeight = w;
    if (el.state.value === 'diet' && el.targetWeight) {
      var t = Number(el.targetWeight.value.trim());
      if (isFinite(t) && t > 0 && t < w) rerWeight = t;
    }
    var bcsForFinder = (el.bcs && BCS_LEVELS[el.bcs.value]) ? BCS_LEVELS[el.bcs.value] : BCS_LEVELS.ideal;
    var bcsFacForFinder = el.state.value !== 'diet' ? bcsForFinder.factor : 1;
    var mer = 70 * Math.pow(rerWeight, 0.75) * st.factor * bcsFacForFinder;
    var treat = el.treats ? Number(el.treats.value.trim()) : 0;
    if (!isFinite(treat) || treat < 0) treat = 0;
    return Math.max(0, mer - treat);
  }

  function updateAmounts() {
    var mer = finderMer();
    var nodes = document.querySelectorAll('.js-amount');
    for (var i = 0; i < nodes.length; i++) {
      var kcal = Number(nodes[i].dataset.kcal);
      if (!isFinite(kcal) || kcal <= 0) {
        nodes[i].textContent = nodes[i].dataset.empty || '-';
        nodes[i].classList.add('is-empty');
        continue;
      }
      if (mer === null) {
        nodes[i].textContent = nodes[i].dataset.empty || '-';
        nodes[i].classList.add('is-empty');
      } else {
        nodes[i].textContent = '약 ' + fmtG(mer * 100 / kcal) + ' g';
        nodes[i].classList.remove('is-empty');
      }
    }
  }

  /* ── 비교 담기 ── */
  function syncCompareButtons() {
    var btns = document.querySelectorAll('[data-cmp]');
    for (var i = 0; i < btns.length; i++) {
      var on = compareState.indexOf(btns[i].dataset.cmp) !== -1;
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      btns[i].textContent = on ? '비교에서 빼기' : '비교 담기';
      var card = btns[i].closest ? btns[i].closest('.food-card') : null;
      if (card) card.classList.toggle('is-compared', on);
    }
  }

  function toggleCompare(id) {
    var idx = compareState.indexOf(id);
    if (idx >= 0) {
      compareState.splice(idx, 1);
    } else if (compareState.length >= MAX_COMPARE) {
      flashNote('비교는 최대 ' + MAX_COMPARE + '개까지 담을 수 있어요. 하나를 빼고 담아 주세요.');
      return;
    } else {
      compareState.push(id);
    }
    syncCompareButtons();
    renderCompare();
  }

  function renderCompare() {
    if (!finderEl.compareBody) return;
    var n = compareState.length;
    if (finderEl.compareCount) finderEl.compareCount.textContent = n + '/' + MAX_COMPARE;
    if (finderEl.compareClear) finderEl.compareClear.hidden = n === 0;
    if (finderEl.compareEmpty) finderEl.compareEmpty.hidden = n > 0;
    finderEl.compareBody.hidden = n === 0;
    if (finderEl.jumpCount) finderEl.jumpCount.textContent = String(n);
    if (finderEl.jump) finderEl.jump.hidden = n === 0;
    finderEl.compareBody.innerHTML = '';
    if (n === 0) {
      if (finderEl.compareHint) finderEl.compareHint.hidden = true;
      if (finderEl.compareNote) finderEl.compareNote.hidden = true;
      return;
    }

    var foods = [];
    for (var i = 0; i < n; i++) {
      var f = findFood(compareState[i]);
      if (f) foods.push(f);
    }

    var wrap = mkEl('div', 'compare-scroll');
    var table = mkEl('table', 'compare-table');
    table.style.minWidth = (92 + foods.length * 112) + 'px';
    table.appendChild(mkEl('caption', 'sr-only', '선택한 사료 성분 비교'));

    var thead = mkEl('thead');
    var hr = mkEl('tr');
    var corner = mkEl('th');
    corner.setAttribute('scope', 'col');
    corner.appendChild(mkEl('span', 'sr-only', '비교 항목'));
    hr.appendChild(corner);

    for (var a = 0; a < foods.length; a++) {
      (function (food) {
        var th = mkEl('th');
        th.setAttribute('scope', 'col');
        var head = mkEl('div', 'compare-head');
        var box = mkEl('div', 'compare-head-name');
        box.appendChild(mkEl('span', 'compare-head-brand', food.brand));
        box.appendChild(mkEl('span', 'compare-head-title', food.name));
        head.appendChild(box);
        var rm = mkEl('button', 'compare-remove', '×');
        rm.type = 'button';
        rm.setAttribute('aria-label', food.brand + ' ' + food.name + ' 비교에서 빼기');
        rm.addEventListener('click', function () { toggleCompare(food.id); });
        head.appendChild(rm);
        th.appendChild(head);
        hr.appendChild(th);
      })(foods[a]);
    }
    thead.appendChild(hr);
    table.appendChild(thead);

    var tbody = mkEl('tbody');
    function addRow(label, cellFn) {
      var tr = mkEl('tr');
      var th = mkEl('th', null, label);
      th.setAttribute('scope', 'row');
      tr.appendChild(th);
      for (var b = 0; b < foods.length; b++) {
        var td = mkEl('td');
        cellFn(td, foods[b]);
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }

    addRow('사료 종류', function (td, f) { td.textContent = f.category; });

    addRow('열량', function (td, f) {
      var c = convertEnergy(f, f.kcalPer100g);
      if (c.missing) {
        td.appendChild(mkEl('span', 'compare-val is-missing', '—'));
        td.appendChild(mkEl('span', 'compare-sub', '수분 미공개'));
        return;
      }
      td.appendChild(mkEl('span', 'compare-val', fmtNum(c.value)));
      td.appendChild(mkEl('span', 'compare-sub', compareBasis === 'DM' ? 'kcal/100g DM' : 'kcal/100g'));
    });

    addRow('하루 권장량', function (td, f) {
      var amt = mkEl('strong', 'js-amount compare-val');
      amt.dataset.kcal = String(f.kcalPer100g);
      amt.dataset.empty = '-';
      td.appendChild(amt);
      td.appendChild(mkEl('span', 'compare-sub', '원물 기준 · 실제 급여량'));
    });

    addRow('조단백', function (td, f) {
      var c = convertNutrient(f, f.protein);
      if (c.missing) {
        td.appendChild(mkEl('span', 'compare-val is-missing', '—'));
        td.appendChild(mkEl('span', 'compare-sub', '수분 미공개'));
        return;
      }
      td.appendChild(mkEl('span', 'compare-val', fmt1dp(c.value) + '%'));
      td.appendChild(mkEl('span', 'compare-sub', compareBasis === 'DM'
        ? (c.converted ? 'DM 환산' : '건물(DM) 기준')
        : (c.converted ? '원물 환산' : '원물 기준')));
    });

    addRow('조지방', function (td, f) {
      var c = convertNutrient(f, f.fat);
      if (c.missing) {
        td.appendChild(mkEl('span', 'compare-val is-missing', '—'));
        td.appendChild(mkEl('span', 'compare-sub', '수분 미공개'));
        return;
      }
      td.appendChild(mkEl('span', 'compare-val', fmt1dp(c.value) + '%'));
      td.appendChild(mkEl('span', 'compare-sub', compareBasis === 'DM'
        ? (c.converted ? 'DM 환산' : '건물(DM) 기준')
        : (c.converted ? '원물 환산' : '원물 기준')));
    });

    addRow('수분', function (td, f) {
      var m = foodMoisture(f);
      if (m === null) {
        td.appendChild(mkEl('span', 'compare-val is-missing', '—'));
        td.appendChild(mkEl('span', 'compare-sub', '미공개'));
      } else {
        td.appendChild(mkEl('span', 'compare-val', fmt1dp(m) + '%'));
        td.appendChild(mkEl('span', 'compare-sub', '제품 표기'));
      }
    });

    addRow('주요 성분', function (td, f) {
      td.appendChild(tagNodes(f));
    });

    addRow('가격', function (td, f) {
      var link = mkEl('a', 'btn btn-coupang', '쿠팡에서 가격 보기');
      link.href = coupangHref(f);
      link.target = '_blank';
      link.rel = 'noopener noreferrer nofollow sponsored';
      link.setAttribute('aria-label', f.brand + ' ' + f.name + ' 쿠팡 가격 보기 (새 창)');
      td.className = 'compare-price';
      td.appendChild(link);
    });

    table.appendChild(tbody);
    wrap.appendChild(table);
    finderEl.compareBody.appendChild(wrap);
    updateAmounts();
    updateCompareHint();
    updateCompareNote(foods);
  }

  function updateCompareHint() {
    if (!finderEl.compareHint || !finderEl.compareBody) return;
    var scroller = finderEl.compareBody.querySelector('.compare-scroll');
    var over = !!scroller && (scroller.scrollWidth - scroller.clientWidth) > 8;
    finderEl.compareHint.hidden = !(over && compareState.length > 0);
  }

  function updateCompareNote(foods) {
    if (!finderEl.compareNote) return;
    if (!foods || !foods.length) { finderEl.compareNote.hidden = true; return; }
    var dm = 0, asFed = 0, noMoisture = 0;
    for (var i = 0; i < foods.length; i++) {
      if (foods[i].basis === 'DM') dm++; else asFed++;
      if (foodMoisture(foods[i]) === null) noMoisture++;
    }
    var parts = [];
    if (compareBasis === 'DM') {
      parts.push('지금은 수분을 뺀 <strong>건물(DM) 기준</strong>이에요. DM% = 원물% ÷ (100 − 수분%) × 100');
    } else {
      parts.push('지금은 제품 그대로인 <strong>원물 기준</strong>이에요. 위 토글로 건물(DM) 기준과 비교할 수 있어요.');
    }
    if (dm > 0 && asFed > 0) parts.push('표기 기준이 다른 사료(건물 ' + dm + '종·원물 ' + asFed + '종)가 섞여 있어요.');
    if (noMoisture > 0) parts.push('수분이 공개되지 않은 ' + noMoisture + '종은 환산할 수 없어 ‘—’로 표시했어요.');
    finderEl.compareNote.innerHTML = parts.join(' ');
    finderEl.compareNote.hidden = false;
  }

  /* ── 이 사료로 계산하기 ── */
  function applyFood(food) {
    chooseFood(food.id);
    update();

    var formCard = document.querySelector('.form-card');
    if (formCard) {
      formCard.classList.remove('is-flash');
      void formCard.offsetWidth;
      formCard.classList.add('is-flash');
      if (formCard.scrollIntoView) {
        try { formCard.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
        catch (e) { formCard.scrollIntoView(); }
      }
    }

    var hasWeight = el.weight.value.trim() !== '';
    if (!hasWeight) {
      try { el.weight.focus({ preventScroll: true }); } catch (e2) { el.weight.focus(); }
    }
    el.srSummary.textContent = food.brand + ' ' + food.name + ' 사료를 계산기에 넣었어요.' +
      (hasWeight ? '' : ' 체중을 입력하면 하루 급여량이 계산돼요.');
  }

  if (finderEl.grid) {
    buildFilters();
    syncCatChips();
    renderGrid();
    renderCompare();
    amountRefresher = updateAmounts;

    if (finderEl.filterReset) finderEl.filterReset.addEventListener('click', resetFilters);
    var basisRadios = document.querySelectorAll('input[name="basis"]');
    for (var br = 0; br < basisRadios.length; br++) {
      basisRadios[br].addEventListener('change', function (ev) {
        if (!ev.target.checked) return;
        compareBasis = ev.target.value === 'DM' ? 'DM' : 'asFed';
        renderCompare();
      });
    }
    if (finderEl.compareClear) {
      finderEl.compareClear.addEventListener('click', function () {
        compareState.length = 0;
        syncCompareButtons();
        renderCompare();
      });
    }
    if (finderEl.jump) {
      finderEl.jump.addEventListener('click', function () {
        if (!finderEl.compareCard || !finderEl.compareCard.scrollIntoView) return;
        try { finderEl.compareCard.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
        catch (e) { finderEl.compareCard.scrollIntoView(); }
      });
    }
    if ('IntersectionObserver' in window && finderEl.compareCard && finderEl.jump) {
      new IntersectionObserver(function (entries) {
        var visible = entries[0] && entries[0].isIntersecting;
        if (visible) finderEl.jump.hidden = true;
        else if (compareState.length) finderEl.jump.hidden = false;
      }, { threshold: 0.12 }).observe(finderEl.compareCard);
    }
  }

  syncUnitFields();
  var restored = restoreState();
  syncUnitFields();
  syncDietField();
  update();
  if (restored) setAutosaveNote(true);
  else if (el.autosave) el.autosave.hidden = true;

  /* 다견 프로필 초기화·이벤트 */
  initProfiles();
  if (el.profileName) {
    el.profileName.addEventListener('input', renameActiveProfile);
    el.profileName.addEventListener('change', renameActiveProfile);
  }
  if (el.profileDelete) {
    el.profileDelete.addEventListener('click', function () {
      if (el.profileDelete.classList.contains('is-armed')) {
        if (deleteArmTimer) { clearTimeout(deleteArmTimer); deleteArmTimer = null; }
        el.profileDelete.classList.remove('is-armed');
        deleteActiveProfile();
      } else {
        el.profileDelete.classList.add('is-armed');
        el.profileDelete.textContent = '한 번 더 누르면 삭제';
        deleteArmTimer = setTimeout(function () {
          deleteArmTimer = null;
          el.profileDelete.classList.remove('is-armed');
          el.profileDelete.textContent = '삭제';
        }, 3500);
      }
    });
  }

  /* PWA 서비스워커 등록 (https/localhost) */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { });
    });
  }

  /* 테스트용 훅 (라이브 회귀 점검) */
  window.__dogcal = {
    foodsCount: FEEDS.length,
    renderResultCard: renderResultCard,
    convertNutrient: convertNutrient,
    convertEnergy: convertEnergy,
    setCompareBasis: function (b) {
      compareBasis = b === 'DM' ? 'DM' : 'asFed';
      var r = document.querySelector('input[name="basis"][value="' + compareBasis + '"]');
      if (r) r.checked = true;
      renderCompare();
    },
    getState: function () {
      return {
        lastResult: lastResult,
        compareBasis: compareBasis,
        profiles: profileState.list.map(function (p) {
          return { id: p.id, name: p.name, w: p.w, s: p.s, b: p.b, c: p.c, u: p.u, m: p.m, t: p.t, g: p.g, f: p.f };
        }),
        activeId: profileState.activeId,
        selectedId: feedState.selectedId,
        compare: compareState.slice(),
        filter: { include: filterState.include.slice(), exclude: filterState.exclude.slice(), category: filterState.category }
      };
    }
  };

  if (window.addEventListener) {
    window.addEventListener('resize', function () {
      updateCompareHint();
    }, { passive: true });
  }
})();

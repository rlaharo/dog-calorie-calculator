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

  var LIMITS = {
    weight: { min: 0.1, max: 150 },
    kcal100: { min: 1, max: 1000 },
    kcalkg: { min: 10, max: 10000 },
    treats: { min: 0, max: 5000 }
  };

  var DEFAULTS = {
    weight: '',
    state: 'neutered',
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
      (d.targetUsed ? ' · 목표 ' + fmt1(d.rerWeight) + 'kg' : '');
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
    el.bdMer.textContent = fmt1(d.rer) + ' × ' + d.state.factor.toFixed(1) + ' = ' + fmt1(d.mer) + ' kcal';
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
    var help = st.name + ' · RER에 활동 계수 ' + st.factor.toFixed(1) + '을 곱해요.';
    if (stateKey === 'pregnant' || stateKey === 'lactating') {
      help += ' 새끼 수·단계에 따라 크게 달라지니 수의사와 상담하세요.';
    } else if (stateKey === 'puppy_under4' || stateKey === 'puppy_4to12') {
      help += ' 성장기에는 체중을 자주 재서 다시 계산해 주세요.';
    }
    el.stateHelp.textContent = help;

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
    var mer = rer * st.factor;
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

  /* ───────── 결과 복사·공유 ───────── */
  function resultText() {
    var d = lastResult;
    if (!d) return '';
    var food = (typeof feedState !== 'undefined' && feedState && feedState.selectedId) ? findFood(feedState.selectedId) : null;
    var unit = currentUnit === 'kg' ? 'kcal/kg' : 'kcal/100g';
    var lines = ['[강아지 사료 칼로리 계산기]'];
    lines.push('체중 ' + plainNum(d.weight) + 'kg · ' + d.state.name + (d.targetUsed ? ' · 목표 ' + fmt1(d.rerWeight) + 'kg 기준' : ''));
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
  var FINDER_CATS = ['전체', '건사료', '에어드라이', '습식'];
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
  var lastMatch = { shown: 0, total: FEEDS.length };
  var noteTimer = null;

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
    var order = ['닭고기', '오리', '소고기', '양고기', '연어', '생선', '칠면조', '사슴고기', '돼지고기', '계란', '곡물', '그레인프리'];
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
    card.appendChild(top);

    card.appendChild(mkEl('p', 'food-brand', food.brand));
    card.appendChild(mkEl('h3', 'food-name', food.name));
    if (food.note) card.appendChild(mkEl('p', 'food-note', food.note));

    var dl = mkEl('dl', 'food-stats');
    dl.appendChild(statCell('열량', fmtNum(food.kcalPer100g), 'kcal/100g'));
    dl.appendChild(statCell('조단백', fmtNum(food.protein), '%'));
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
    var mer = 70 * Math.pow(rerWeight, 0.75) * st.factor;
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
      td.appendChild(mkEl('span', 'compare-val', fmtNum(f.kcalPer100g)));
      td.appendChild(mkEl('span', 'compare-sub', 'kcal/100g'));
    });

    addRow('하루 권장량', function (td, f) {
      var amt = mkEl('strong', 'js-amount compare-val');
      amt.dataset.kcal = String(f.kcalPer100g);
      amt.dataset.empty = '-';
      td.appendChild(amt);
    });

    addRow('조단백', function (td, f) {
      td.appendChild(mkEl('span', 'compare-val', fmtNum(f.protein) + '%'));
      td.appendChild(mkEl('span', 'compare-sub', f.basis === 'DM' ? '건물(DM) 기준' : '원물 기준'));
    });

    addRow('조지방', function (td, f) {
      td.appendChild(mkEl('span', 'compare-val', fmtNum(f.fat) + '%'));
      td.appendChild(mkEl('span', 'compare-sub', f.basis === 'DM' ? '건물(DM) 기준' : '원물 기준'));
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
    var dm = 0, asFed = 0;
    for (var i = 0; i < (foods || []).length; i++) {
      if (foods[i].basis === 'DM') dm++;
      else asFed++;
    }
    finderEl.compareNote.hidden = !(dm > 0 && asFed > 0);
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

  if (window.addEventListener) {
    window.addEventListener('resize', function () {
      updateCompareHint();
    }, { passive: true });
  }
})();

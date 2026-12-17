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
    puppy_4to12:  { name: '성장기 강아지 (4~12개월)', factor: 2.0 }
  };

  var LIMITS = {
    weight: { min: 0.1, max: 150 },
    kcal100: { min: 1, max: 1000 },
    kcalkg: { min: 10, max: 10000 }
  };

  var DEFAULTS = {
    weight: '',
    state: 'neutered',
    calorie: '360',
    unit: '100g',
    meals: '2'
  };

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
    empty: $('empty-state'),
    emptyTitle: $('empty-title'),
    emptyDesc: $('empty-desc'),
    body: $('result-body'),
    resState: $('res-state'),
    resDailyG: $('res-daily-g'),
    resPerMeal: $('res-per-meal'),
    resMeals: $('res-meals'),
    resRer: $('res-rer'),
    resMer: $('res-mer'),
    resTreats: $('res-treats'),
    bdRer: $('bd-rer'),
    bdMer: $('bd-mer'),
    bdFood: $('bd-food'),
    bdMeal: $('bd-meal'),
    bdTreats: $('bd-treats'),
    srSummary: $('sr-summary')
  };

  if (!el.weight || !el.state || !el.calorie) return;

  var currentUnit = DEFAULTS.unit;
  var amountRefresher = null;

  var nf = new Intl.NumberFormat('ko-KR');
  var nf1 = new Intl.NumberFormat('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  function fmtInt(n) {
    var rounded = Math.round(n);
    if (rounded === 0 && n > 0) return '<1';
    return nf.format(rounded);
  }
  function fmt1(n) { return nf1.format(n); }
  function fmtG(n) { return n < 10 ? nf1.format(n) : nf.format(Math.round(n)); }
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
    el.resState.textContent = d.state.name + ' · ×' + d.state.factor.toFixed(1);
    el.resDailyG.textContent = fmtG(d.dailyG);
    el.resPerMeal.textContent = fmtG(d.perMealG) + ' g';
    el.resMeals.textContent = d.meals + '회';
    el.resRer.textContent = fmtInt(d.rer);
    el.resMer.textContent = fmtInt(d.mer);
    el.resTreats.textContent = fmtInt(d.treats);

    el.bdRer.textContent = '70 × ' + plainNum(d.weight) + '^0.75 = ' + fmt1(d.rer) + ' kcal';
    el.bdMer.textContent = fmt1(d.rer) + ' × ' + d.state.factor.toFixed(1) + ' = ' + fmt1(d.mer) + ' kcal';
    if (currentUnit === 'kg') {
      el.bdFood.textContent = fmt1(d.mer) + ' ÷ ' + nf.format(d.cal) + ' kcal/kg × 1,000 = ' + fmt1(d.dailyG) + ' g';
    } else {
      el.bdFood.textContent = fmt1(d.mer) + ' ÷ ' + nf.format(d.cal) + ' kcal/100g × 100 = ' + fmt1(d.dailyG) + ' g';
    }
    el.bdMeal.textContent = fmt1(d.dailyG) + ' ÷ ' + d.meals + ' = ' + fmt1(d.perMealG) + ' g';
    el.bdTreats.textContent = fmt1(d.mer) + ' × 10% = ' + fmt1(d.treats) + ' kcal';
  }

  function update() {
    var weightRaw = el.weight.value.trim();
    var calRaw = el.calorie.value.trim();
    var weightBad = !!(el.weight.validity && el.weight.validity.badInput);
    var calBad = !!(el.calorie.validity && el.calorie.validity.badInput);
    var weight = Number(weightRaw);
    var cal = Number(calRaw);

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

    setFieldError(el.weight, el.weightErr, weightMsg);
    setFieldError(el.calorie, el.calorieErr, calMsg);

    var stateKey = el.state.value;
    var st = STATES[stateKey] || STATES.neutered;
    el.stateHelp.textContent = st.name + ' · RER에 활동 계수 ' + st.factor.toFixed(1) + '을 곱해요.';

    if (weightRaw === '') {
      showEmpty('체중만 알려주시면 돼요!', '입력하는 즉시 하루 칼로리랑 사료 양을 계산해 드릴게요.');
      return;
    }
    if (weightMsg) {
      showEmpty('체중을 확인해 주세요', weightMsg);
      return;
    }
    if (calRaw === '') {
      showEmpty('사료 칼로리를 입력해 주세요', '사료 포장지의 열량 표시를 참고해 입력해 주세요.');
      return;
    }
    if (calMsg) {
      showEmpty('사료 칼로리를 확인해 주세요', calMsg);
      return;
    }

    var meals = Number(checkedValue('meals')) || 2;
    var rer = 70 * Math.pow(weight, 0.75);
    var mer = rer * st.factor;
    var kcalPer100 = currentUnit === 'kg' ? cal / 10 : cal;
    var dailyG = mer / kcalPer100 * 100;
    var perMealG = dailyG / meals;
    var treats = mer * 0.1;

    render({
      weight: weight,
      state: st,
      cal: cal,
      meals: meals,
      rer: rer,
      mer: mer,
      dailyG: dailyG,
      perMealG: perMealG,
      treats: treats
    });

    el.empty.hidden = true;
    el.body.hidden = false;
    el.srSummary.textContent =
      '하루 권장 사료량 약 ' + fmtG(dailyG) + '그램, 한 끼 ' + fmtG(perMealG) + '그램, ' + meals + '회 기준. ' +
      '기초대사량 ' + fmtInt(rer) + ' 킬로칼로리, 하루 권장 칼로리 ' + fmtInt(mer) + ' 킬로칼로리, 간식 허용량 ' + fmtInt(treats) + ' 킬로칼로리.';

    if (amountRefresher) amountRefresher();
  }

  function resetAll() {
    el.weight.value = DEFAULTS.weight;
    el.state.value = DEFAULTS.state;
    currentUnit = DEFAULTS.unit;
    setRadio('unit', DEFAULTS.unit);
    el.calorie.value = DEFAULTS.calorie;
    setRadio('meals', DEFAULTS.meals);
    syncUnitFields();
    clearFeedSelection();
    if (feedSearch) feedSearch.value = '';
    update();
    el.weight.focus();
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
  el.reset.addEventListener('click', resetAll);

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
    return 70 * Math.pow(w, 0.75) * st.factor;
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
    if (n === 0) return;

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
  update();
})();

/* 강아지 사료 칼로리 계산기 — app.js
   RER = 70 × (체중 kg)^0.75
   MER = RER × 활동 계수
   하루 사료량(g) = MER ÷ 사료 칼로리(kcal/100g) × 100
*/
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
      showEmpty('체중을 입력해 주세요', '입력하는 즉시 하루 칼로리와 사료량이 계산돼요.');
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
      br.textContent = food.brand + ' · ' + food.category;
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
    feedSearch.addEventListener('click', function () {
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

    document.addEventListener('click', function (ev) {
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

  syncUnitFields();
  update();
})();

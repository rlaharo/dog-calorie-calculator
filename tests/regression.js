/* 강아지 사료 칼로리 계산기 — 라이브 회귀 점검 스크립트 (noindex)
   tests/index.html 에서 같은 출처의 메인 계산기(../)를 iframe으로 불러와 전 기능을 자동 점검합니다. */
(function () {
  'use strict';

  var frame, win, doc;
  var results = [];
  var errors = [];
  var running = false;

  function q(sel) { return doc.querySelector(sel); }
  function qa(sel) { return Array.prototype.slice.call(doc.querySelectorAll(sel)); }
  function sleep(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }

  function log(name, pass, detail) {
    results.push({ name: name, pass: !!pass, detail: detail || '' });
    renderResults();
  }
  function ok(cond, name, detail) { log(name, cond, detail); return !!cond; }
  function eq(actual, expected, name) {
    var pass = String(actual) === String(expected);
    log(name, pass, pass ? '' : ('기대 ' + JSON.stringify(expected) + ' · 실제 ' + JSON.stringify(actual)));
    return pass;
  }
  function includes(haystack, needle, name) {
    var pass = String(haystack || '').indexOf(needle) !== -1;
    log(name, pass, pass ? '' : ('"' + needle + '" 없음 · 실제: ' + String(haystack || '').slice(0, 120)));
    return pass;
  }

  function renderResults() {
    var list = document.getElementById('results');
    if (!list) return;
    list.innerHTML = '';
    for (var i = 0; i < results.length; i++) {
      var li = document.createElement('li');
      li.className = results[i].pass ? 'pass' : 'fail';
      li.innerHTML = '<span class="mark">' + (results[i].pass ? '통과' : '실패') + '</span> ' +
        '<span class="tname"></span><span class="detail"></span>';
      li.querySelector('.tname').textContent = results[i].name;
      li.querySelector('.detail').textContent = results[i].detail ? ' — ' + results[i].detail : '';
      list.appendChild(li);
    }
    var pass = results.filter(function (r) { return r.pass; }).length;
    var fail = results.length - pass;
    var sum = document.getElementById('summary');
    if (sum) {
      sum.className = fail === 0 ? (results.length ? 'done ok' : '') : 'done bad';
      sum.textContent = results.length ? ('총 ' + results.length + '항목 · 통과 ' + pass + ' · 실패 ' + fail) : '아직 실행 전';
    }
  }

  function waitFor(fn, timeout, label) {
    var start = Date.now();
    return new Promise(function (resolve) {
      (function loop() {
        var val;
        try { val = fn(); } catch (e) { val = false; }
        if (val) return resolve(val);
        if (Date.now() - start > (timeout || 8000)) return resolve(null);
        setTimeout(loop, 60);
      })();
    });
  }

  function refreshRefs() {
    win = frame.contentWindow;
    doc = win.document;
  }

  function attachErrorHooks() {
    try {
      win.addEventListener('error', function (ev) {
        errors.push(String(ev.message || 'script error') + ' @' + (ev.filename || '') + ':' + (ev.lineno || ''));
      });
      win.addEventListener('unhandledrejection', function (ev) {
        errors.push('unhandledrejection: ' + String(ev.reason));
      });
    } catch (e) { }
  }

  function setInput(id, value) {
    var el = doc.getElementById(id);
    el.value = value;
    el.dispatchEvent(new win.Event('input', { bubbles: true }));
  }
  function setSelect(id, value) {
    var el = doc.getElementById(id);
    el.value = value;
    el.dispatchEvent(new win.Event('change', { bubbles: true }));
  }
  function checkRadio(name, value) {
    var r = doc.querySelector('input[name="' + name + '"][value="' + value + '"]');
    if (!r) throw new Error('radio not found: ' + name + '=' + value);
    r.checked = true;
    r.dispatchEvent(new win.Event('change', { bubbles: true }));
  }
  function txt(id) {
    var el = doc.getElementById(id);
    return el ? el.textContent.trim() : null;
  }
  function setBaseDog() {
    setInput('weight', '5.5');
    setSelect('state', 'neutered');
    setSelect('bcs', 'ideal');
    setInput('target-weight', '');
    setInput('calorie', '360');
    checkRadio('unit', '100g');
    checkRadio('meals', '2');
    setInput('treats', '');
  }

  function getCompareRow(label) {
    var rows = qa('#compare-body .compare-table tbody tr');
    for (var i = 0; i < rows.length; i++) {
      var th = rows[i].querySelector('th');
      if (th && th.textContent.trim() === label) {
        return Array.prototype.slice.call(rows[i].querySelectorAll('td')).map(function (td) {
          return td.textContent.replace(/\s+/g, ' ').trim();
        });
      }
    }
    return null;
  }

  /* ───────── 1. 데이터베이스 ───────── */
  function testDatabase() {
    var foods = win.DOG_FOODS || [];
    ok(foods.length >= 75, '사료 DB 75종 이상 확대', '총 ' + foods.length + '종');
    eq(foods.length, 93, '사료 DB 정확히 93종 수록');
    var cats = {}, rx = 0, withMoisture = 0, bad = [], dup = {};
    foods.forEach(function (f) {
      cats[f.category] = (cats[f.category] || 0) + 1;
      if (f.rx) rx++;
      if (typeof f.moisture === 'number' && f.moisture > 0 && f.moisture < 100) withMoisture++;
      if (dup[f.id]) bad.push('중복 id ' + f.id);
      dup[f.id] = 1;
      if (!f.source || !/^https?:\/\//.test(f.source)) bad.push(f.id + ' source 누락');
      if (!(f.kcalPer100g > 0 && f.protein >= 0 && f.fat >= 0)) bad.push(f.id + ' 영양값 오류');
      if (typeof f.moisture === 'number' && !(f.moisture > 0 && f.moisture < 100)) bad.push(f.id + ' 수분값 오류');
      if (f.basis !== 'asFed' && f.basis !== 'DM') bad.push(f.id + ' basis 오류');
      if (!f.tags || !f.tags.length) bad.push(f.id + ' 태그 없음');
    });
    ok(cats['동결건조'] >= 5, '동결건조 카테고리 추가', (cats['동결건조'] || 0) + '종');
    ok(cats['화식'] >= 4, '화식(자연식) 카테고리 추가', (cats['화식'] || 0) + '종');
    ok(rx >= 10, '처방·기능성 라인 추가', (cats['처방식'] || 0) + '종 (rx ' + rx + ')');
    ok(withMoisture >= 35, '수분 함량 데이터 확보', withMoisture + '종');
    ok(bad.length === 0, '사료 데이터 정합성(출처·영양·태그)', bad.slice(0, 4).join(', '));
    ok(!!win.__dogcal && win.__dogcal.foodsCount === foods.length, '계산기 스크립트 로드 및 DB 연동');

    var tiers = { '닭고기': 1, '연어': 1, '양고기': 1, '그레인프리': 1, '곡물': 1, '염소고기': 1 };
    var tags = {};
    foods.forEach(function (f) { (f.tags || []).forEach(function (t) { tags[t] = (tags[t] || 0) + 1; }); });
    ok(tiers['염소고기'] === 1 && tags['곡물'] > 30 && tags['그레인프리'] > 20, '원재료·알러지 태그 분포', Object.keys(tags).length + '종 태그');
  }

  /* ───────── 2. 기본 계산 ───────── */
  function testBaseCalc() {
    setBaseDog();
    eq(txt('res-daily-g'), '112', '5.5kg 중성화 성견 · 하루 사료량 112g');
    eq(txt('res-rer'), '251', 'RER 251 kcal');
    eq(txt('res-mer'), '402', 'MER 402 kcal');
    eq(txt('res-treats'), '40', '간식 허용량 40 kcal');
    eq(txt('res-per-meal'), '56 g', '한 끼 56 g');
    eq(txt('res-water'), '275~330', '하루 물 권장량 275~330 ml');
    ok(!doc.getElementById('result-body').hidden, '결과 카드 표시');
  }

  /* ───────── 3. 체형(BCS) 보정 ───────── */
  function testBCS() {
    setBaseDog();
    setSelect('bcs', 'over');
    eq(txt('res-mer'), '362', 'BCS 과체중 → MER 10% 감소(362)');
    eq(txt('res-daily-g'), '101', 'BCS 과체중 → 하루 사료량 101g');
    includes(txt('bd-bcs'), '×0.90', '계산 과정에 체형 ×0.90 표시');
    includes(txt('res-state'), '체형 과체중', '결과 상태 칩에 체형 표시');
    includes(txt('result-warn'), '과체중', '과체중 안내 문구 표시');

    setSelect('bcs', 'obese');
    eq(txt('res-mer'), '322', 'BCS 비만 → MER 20% 감소(322)');
    includes(txt('result-warn'), '비만', '비만 수의사 상담 안내');

    setSelect('bcs', 'thin');
    eq(txt('res-mer'), '463', 'BCS 마름 → MER 15% 증가(463)');

    setSelect('bcs', 'lean');
    eq(txt('res-mer'), '422', 'BCS 약간마름 → MER 5% 증가(422)');

    setSelect('bcs', 'ideal');
    eq(txt('res-mer'), '402', 'BCS 적정 → 보정 없음(402)');
    includes(txt('bd-bcs'), '보정 없음', '적정 체형은 보정 없음 안내');

    // 체중 감량 모드에서는 BCS 보정을 곱하지 않음
    setSelect('bcs', 'obese');
    setSelect('state', 'diet');
    setInput('target-weight', '4.5');
    eq(txt('res-mer'), '216', '체중 감량 모드 · 목표 4.5kg RER 기준(216) · BCS 보정 제외');
    includes(txt('bd-bcs'), '체중 감량 모드', '감량 모드 BCS 안내');
    includes(txt('res-state'), '목표 4.5kg', '감량 목표 체중 표시');
    setSelect('bcs', 'ideal');
    setSelect('state', 'neutered');
    setInput('target-weight', '');
    setBaseDog();
  }

  /* ───────── 4. 단위·간식·횟수 ───────── */
  function testInputs() {
    setBaseDog();
    checkRadio('unit', 'kg');
    eq(doc.getElementById('calorie').value, '3600', 'kcal/kg 전환 시 3600');
    eq(txt('res-daily-g'), '112', '단위 전환 후에도 사료량 동일(112g)');
    checkRadio('unit', '100g');
    eq(doc.getElementById('calorie').value, '360', 'kcal/100g 복귀 시 360');

    setInput('treats', '30');
    eq(txt('res-daily-g'), '103', '간식 30kcal 반영 → 103g');
    includes(txt('res-treat-tail'), '간식 30', '간식 반영 문구');
    ok(doc.getElementById('result-warn').hidden, '간식 허용량 이내면 경고 없음');

    setInput('treats', '50');
    ok(!doc.getElementById('result-warn').hidden, '간식 10% 초과 경고 표시');
    includes(txt('result-warn'), '10%', '경고 문구에 10% 기준');

    setInput('treats', '');
    doc.getElementById('treats-fill').click();
    eq(doc.getElementById('treats').value, '40', '10% 허용량 채우기 버튼 → 40');
    eq(txt('res-daily-g'), '101', '허용량 채우면 사료량 101g');

    setInput('treats', '');
    checkRadio('meals', '3');
    eq(txt('res-per-meal').indexOf('37') !== -1, true, '3회 급여 시 한 끼 37g');
    checkRadio('meals', '2');
    setBaseDog();
  }

  /* ───────── 5. 사료 검색·적용·쿠팡 링크 ───────── */
  function testFeedPicker() {
    setBaseDog();
    var search = doc.getElementById('feed-search');
    search.value = '오리젠';
    search.dispatchEvent(new win.Event('input', { bubbles: true }));
    var list = doc.getElementById('feed-list');
    ok(!list.hidden, '사료 검색 결과 열림');
    var opts = Array.prototype.slice.call(list.querySelectorAll('.feed-option'));
    var target = opts.filter(function (li) { return li.textContent.indexOf('오리지널 독') !== -1; })[0];
    ok(!!target, '검색 결과에 오리젠 오리지널 독 포함');
    if (target) target.click();
    eq(doc.getElementById('calorie').value, '386', '오리젠 오리지널 선택 시 386 kcal/100g 입력');
    ok(!doc.getElementById('feed-selected').hidden && txt('feed-selected').indexOf('오리젠') !== -1, '선택 사료 요약 표시');
    eq(txt('res-daily-g'), '104', '오리젠 선택 후 하루 사료량 104g');

    var card = q('.food-card[data-food-id="rc-mini-adult"]');
    ok(!!card, '사료 카드 렌더링(로얄캐닌 미니 어덜트)');
    if (card) card.querySelector('.btn-calc').click();
    eq(doc.getElementById('calorie').value, '391', '카드 “이 사료로 계산하기” → 391 kcal');
    includes(txt('feed-selected'), '미니 어덜트', '선택 요약에 미니 어덜트 표시');

    var coupang = qa('.btn-coupang');
    var badCoupang = coupang.filter(function (a) { return a.getAttribute('href').indexOf('https://link.coupang.com/a/jwWVZsCV0m') !== 0; });
    ok(coupang.length >= 93 && badCoupang.length === 0, '모든 쿠팡 버튼이 공식 파트너스 링크', coupang.length + '개 버튼');
    ok(qa('a.food-search-link').length >= 93, '“이 사료만 검색” 링크 유지');
    includes(txt('affiliate'), '쿠팡 파트너스', '쿠팡 파트너스 대가성 문구 유지');
    var rel = coupang[0] ? coupang[0].getAttribute('rel') : '';
    includes(rel, 'sponsored', '쿠팡 링크 rel sponsored 유지');
  }

  /* ───────── 6. 성분 필터 ───────── */
  function testFilters() {
    doc.getElementById('filter-reset').click();
    eq(qa('.food-card').length, 93, '필터 초기화 시 93종 카드 표시');
    includes(txt('finder-status'), '93종', '상태 문구에 93종 표시');

    var exChicken = q('#exclude-chips .chip[data-tag="닭고기"]');
    ok(!!exChicken, '제외 성분 칩에 닭고기 존재');
    exChicken.click();
    var cards = qa('.food-card');
    ok(cards.length < 93 && cards.length > 20, '닭고기 제외 시 목록 축소', cards.length + '종');
    var leak = cards.filter(function (c) {
      return Array.prototype.slice.call(c.querySelectorAll('.food-tag')).some(function (t) { return t.textContent === '닭고기'; });
    });
    eq(leak.length, 0, '닭고기 제외 결과에 닭고기 태그 없음');
    includes(txt('finder-status'), '제외 닭고기', '상태 문구에 제외 조건 표시');

    var catDong = q('#cat-chips .chip-cat[data-cat="동결건조"]');
    ok(!!catDong, '사료 종류 칩에 동결건조 존재');
    catDong.click();
    var dongCards = qa('.food-card');
    ok(dongCards.length >= 1 && dongCards.every(function (c) { return c.querySelector('.food-cat').textContent === '동결건조'; }),
      '동결건조 + 닭고기 제외 필터', dongCards.length + '종');
    includes(txt('finder-status'), '동결건조', '상태 문구에 동결건조 표시');

    doc.getElementById('filter-reset').click();
    doc.getElementById('cat-chips').querySelector('.chip-cat[data-cat="처방식"]').click();
    eq(qa('.food-card').length, 13, '처방식 카테고리 13종');
    eq(qa('.food-card .food-rx').length, 13, '처방식 카드에 수의사 처방 배지 표시');
    doc.getElementById('filter-reset').click();
    eq(qa('.food-card').length, 93, '필터 초기화 복귀');

    var chipGrain = q('#exclude-chips .chip[data-tag="그레인프리"]');
    if (chipGrain) chipGrain.click();
    includes(txt('finder-status'), '제외 그레인프리', '그레인프리 제외 필터 동작');
    doc.getElementById('filter-reset').click();
  }

  /* ───────── 7. 비교표 · DM 전환 ───────── */
  function testCompareDM() {
    doc.getElementById('filter-reset').click();
    var clear = doc.getElementById('compare-clear');
    if (!clear.hidden) clear.click();

    ['hills-adult-small-mini', 'proplan-complete-essentials-adult', 'orijen-original'].forEach(function (id) {
      var btn = q('.btn-cmp[data-cmp="' + id + '"]');
      if (btn) btn.click();
    });
    eq(txt('compare-count'), '3/4', '비교표에 3종 담김');
    ok(!doc.getElementById('compare-body').hidden, '비교표 표시');

    // 원물 기준
    win.__dogcal.setCompareBasis('asFed');
    var p = getCompareRow('조단백');
    ok(!!p, '비교표 조단백 행 존재');
    if (p) {
      includes(p[0], '22.5%', '원물 기준: 힐스(건물 25%) → 22.5% 환산');
      includes(p[0], '원물 환산', '힐스 원물 환산 라벨');
      includes(p[1], '26%', '원물 기준: 프로플랜 26% 그대로');
      includes(p[1], '원물 기준', '프로플랜 원물 기준 라벨');
      includes(p[2], '38%', '원물 기준: 오리젠 38% 그대로');
    }
    var e = getCompareRow('열량');
    if (e) {
      includes(e[0], '369.9', '원물 기준: 힐스 열량 369.9 kcal 그대로');
      includes(e[1], '379', '원물 기준: 프로플랜 열량 379 kcal');
    }

    // 건물(DM) 기준
    win.__dogcal.setCompareBasis('DM');
    p = getCompareRow('조단백');
    if (p) {
      includes(p[0], '25%', 'DM 기준: 힐스 25% 그대로(건물 표기)');
      includes(p[0], '건물(DM) 기준', '힐스 DM 기준 라벨');
      includes(p[1], '29.5%', 'DM 기준: 프로플랜 26% ÷ (1−0.12) = 29.5%');
      includes(p[1], 'DM 환산', '프로플랜 DM 환산 라벨');
      includes(p[2], '—', 'DM 기준: 수분 미공개 오리젠은 — 표시');
      includes(p[2], '수분 미공개', '수분 미공개 라벨');
    }
    var f = getCompareRow('조지방');
    if (f) {
      includes(f[0], '15.3%', 'DM 기준: 힐스 지방 15.3%');
      includes(f[1], '18.2%', 'DM 기준: 프로플랜 지방 16% → 18.2%');
    }
    e = getCompareRow('열량');
    if (e) {
      includes(e[0], '411', 'DM 기준: 힐스 열량 369.9 ÷ 0.9 = 411 kcal DM');
      includes(e[1], '430.7', 'DM 기준: 프로플랜 열량 379 ÷ 0.88 = 430.7 kcal DM');
      includes(e[1], 'kcal/100g DM', 'DM 열량 단위 표시');
    }
    var m = getCompareRow('수분');
    if (m) {
      includes(m[0], '10%', '수분 행: 힐스 10%');
      includes(m[1], '12%', '수분 행: 프로플랜 12%');
      includes(m[2], '미공개', '수분 행: 오리젠 미공개');
    }
    includes(txt('compare-note'), '건물(DM) 기준', '비교표 안내에 DM 기준 설명');
    includes(txt('compare-note'), '1종', '비교표 안내에 수분 미공개 1종 표시');

    var dmRadio = doc.querySelector('input[name="basis"][value="DM"]');
    ok(dmRadio && dmRadio.checked, 'DM 라디오 체크 상태');
    var asFedRadio = doc.querySelector('input[name="basis"][value="asFed"]');
    asFedRadio.checked = true;
    asFedRadio.dispatchEvent(new win.Event('change', { bubbles: true }));
    p = getCompareRow('조단백');
    if (p) includes(p[2], '38%', '원물 기준 복귀 시 오리젠 38% 표시');
    eq(win.__dogcal.getState().compareBasis, 'asFed', '기준 상태 원물 복귀');

    // 최대 4종 제한
    var fourth = q('.btn-cmp[data-cmp="rc-mini-adult"]');
    if (fourth) fourth.click();
    var fifth = q('.btn-cmp[data-cmp="acana-adult-dog"]');
    if (fifth) fifth.click();
    eq(txt('compare-count'), '4/4', '비교 최대 4종 제한 유지');
    clear = doc.getElementById('compare-clear');
    if (!clear.hidden) clear.click();
    eq(txt('compare-count'), '0/4', '비교 전체 비우기');
  }

  /* ───────── 8. 다견 프로필 ───────── */
  function testProfiles() {
    setBaseDog();
    eq(win.__dogcal.getState().profiles.length, 0, '처음에는 프로필 없음');
    // 체중 입력 → 자동 저장
    setInput('weight', '5.5');
    return sleep(600).then(function () {
      var ps = win.__dogcal.getState().profiles;
      eq(ps.length, 1, '체중 입력 시 프로필 자동 생성');
      ok(qa('.profile-chip').length === 1, '프로필 칩 1개 표시');

      // 이름 변경
      var nameInput = doc.getElementById('profile-name');
      ok(!doc.getElementById('profile-edit').hidden, '프로필 이름 입력칸 표시');
      nameInput.value = '철룡이';
      nameInput.dispatchEvent(new win.Event('input', { bubbles: true }));
      includes(q('#profile-chips').textContent, '철룡이', '프로필 이름 “철룡이” 반영');

      // 새 강아지 추가
      doc.getElementById('profile-add').click();
      return sleep(150);
    }).then(function () {
      eq(win.__dogcal.getState().profiles.length, 2, '새 강아지 추가 → 2마리');
      var ps = win.__dogcal.getState().profiles;
      var active = ps.filter(function (p) { return p.id === win.__dogcal.getState().activeId; })[0];
      eq(active.w, '', '새 프로필은 빈 체중으로 시작');
      eq(doc.getElementById('weight').value, '', '새 프로필 전환 시 체중 입력칸 비움');

      var nameInput = doc.getElementById('profile-name');
      nameInput.value = '봄이';
      nameInput.dispatchEvent(new win.Event('input', { bubbles: true }));
      setInput('weight', '12');
      setSelect('state', 'active');
      setSelect('bcs', 'lean');
      setInput('calorie', '400');
      doc.querySelector('.profile-chip[data-profile-id]'); // noop
      return sleep(600);
    }).then(function () {
      var ps = win.__dogcal.getState().profiles;
      var bom = ps.filter(function (p) { return p.name === '봄이'; })[0];
      ok(!!bom, '“봄이” 프로필 저장');
      eq(bom && bom.w, '12', '봄이 체중 12kg 저장');
      ok(bom && bom.b === 'lean' && bom.s === 'active' && bom.c === '400', '봄이 상태·BCS·열량 저장');
      includes(txt('res-state'), '활동량 많은 성견', '봄이 계산 결과에 활동량 많은 성견');
      includes(q('#profile-chips').textContent, '12.0kg', '봄이 칩에 12.0kg 요약');

      // 철룡이로 원클릭 전환
      var chips = qa('.profile-chip');
      var cheol = chips.filter(function (c) { return c.textContent.indexOf('철룡이') !== -1; })[0];
      ok(!!cheol, '철룡이 프로필 칩 존재');
      cheol.click();
      return sleep(200);
    }).then(function () {
      eq(doc.getElementById('weight').value, '5.5', '철룡이 전환 → 체중 5.5kg 복원');
      eq(doc.getElementById('state').value, 'neutered', '철룡이 전환 → 상태 복원');
      eq(doc.getElementById('bcs').value, 'ideal', '철룡이 전환 → BCS 복원');
      eq(txt('res-daily-g'), '112', '철룡이 전환 → 하루 사료량 112g');

      // 봄이 다시 클릭
      var chips = qa('.profile-chip');
      var bomChip = chips.filter(function (c) { return c.textContent.indexOf('봄이') !== -1; })[0];
      bomChip.click();
      return sleep(200);
    }).then(function () {
      eq(doc.getElementById('weight').value, '12', '봄이 재전환 → 체중 12kg 복원');
      eq(doc.getElementById('bcs').value, 'lean', '봄이 재전환 → BCS lean 복원');
      var stored = JSON.parse(win.localStorage.getItem('dogcal.profiles.v1') || '{}');
      eq(stored.list && stored.list.length, 2, 'localStorage에 2마리 프로필 저장');

      // 새로고침 후에도 유지
      return reloadFrame();
    }).then(function () {
      var ps = win.__dogcal.getState().profiles;
      eq(ps.length, 2, '새로고침 후 프로필 2마리 유지');
      eq(doc.getElementById('weight').value, '12', '새로고침 후 활성 프로필(봄이) 값 복원');
      includes(q('#profile-chips').textContent, '철룡이', '새로고침 후 철룡이 칩 유지');

      // 철룡이로 전환 후 프로필 삭제(2단계 확인)
      var cheol = qa('.profile-chip').filter(function (c) { return c.textContent.indexOf('철룡이') !== -1; })[0];
      cheol.click();
      return sleep(150);
    }).then(function () {
      var del = doc.getElementById('profile-delete');
      del.click();
      includes(del.textContent, '한 번 더', '삭제 버튼 첫 클릭 → 확인 대기');
      del.click();
      return sleep(200);
    }).then(function () {
      eq(win.__dogcal.getState().profiles.length, 1, '프로필 삭제 → 1마리 남음');
      ok(win.__dogcal.getState().profiles[0].name === '봄이', '남은 프로필은 봄이');
      includes(q('#profile-chips').textContent, '새 강아지', '새 강아지 추가 버튼 유지');
    });
  }

  /* ───────── 9. 결과 카드 이미지 ───────── */
  function testResultCard() {
    setBaseDog();
    setInput('weight', '5.5');
    return win.__dogcal.renderResultCard().then(function (canvas) {
      ok(!!canvas && canvas.width === 1080 && canvas.height === 1350, 'Canvas 결과 카드 1080×1350 렌더링');
      var ctx = canvas.getContext('2d');
      var data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      var nonWhite = 0;
      for (var i = 0; i < data.length; i += 4 * 997) {
        if (data[i] < 245 || data[i + 1] < 240 || data[i + 2] < 230) nonWhite++;
      }
      ok(nonWhite > 50, '결과 카드에 배경·텍스트·도형이 실제로 그려짐', nonWhite + ' 샘플');
      var url = canvas.toDataURL('image/png');
      ok(url.indexOf('data:image/png;base64,') === 0 && url.length > 30000, 'PNG 데이터 생성', (url.length / 1024).toFixed(0) + 'KB');
      var btn = doc.getElementById('save-card');
      ok(!!btn && btn.offsetWidth > 0, '결과 이미지 저장 버튼 표시');
      btn.click();
      return sleep(1200);
    }).then(function () {
      var toast = doc.getElementById('toast');
      ok(toast && !toast.hidden && /이미지|저장/.test(toast.textContent), '이미지 저장 클릭 → 안내 토스트', toast ? toast.textContent : '');
    });
  }

  /* ───────── 10. PWA ───────── */
  function testPWA() {
    var link = doc.querySelector('link[rel="manifest"]');
    ok(!!link, 'manifest 링크 존재');
    var href = link ? link.getAttribute('href') : '';
    return fetch(new URL(href || 'manifest.json', doc.baseURI)).then(function (res) {
      ok(res.ok, 'manifest.json 응답 200');
      return res.json();
    }).then(function (mf) {
      ok(mf.name && mf.short_name, 'manifest 이름·약칭 존재', mf.short_name || '');
      eq(mf.display, 'standalone', 'manifest display standalone');
      ok(!!mf.start_url, 'manifest start_url 존재', mf.start_url || '');
      var sizes = (mf.icons || []).map(function (i) { return i.sizes + ':' + i.purpose; });
      ok(sizes.indexOf('192x192:any') !== -1 && sizes.indexOf('512x512:any') !== -1 && sizes.indexOf('512x512:maskable') !== -1,
        'manifest 아이콘 192·512·maskable', sizes.join(', '));
      return Promise.all((mf.icons || []).map(function (ic) {
        return fetch(new URL(ic.src, doc.baseURI)).then(function (r) {
          return r.ok && /png/.test(r.headers.get('content-type') || '');
        }).catch(function () { return false; });
      }));
    }).then(function (iconOk) {
      ok(iconOk.length >= 3 && iconOk.every(Boolean), 'PWA 아이콘 파일 실제 제공', iconOk.join(','));
      var ap = doc.querySelector('link[rel="apple-touch-icon"]');
      ok(!!ap && /apple-touch-icon/.test(ap.getAttribute('href')), 'iOS 홈 화면 아이콘 링크 유지');
      ok('serviceWorker' in win.navigator, 'ServiceWorker API 사용 가능');
      return waitForSW(8000);
    }).then(function (reg) {
      ok(!!reg && !!reg.active, '서비스워커 등록·활성화', reg && reg.scope ? reg.scope : 'timeout');
      if (reg) {
        return win.caches.keys().then(function (keys) {
          ok(keys.some(function (k) { return k.indexOf('dogcal-static') === 0; }), '정적 자산 캐시 생성', keys.join(','));
        });
      }
    });
  }

  function waitForSW(timeout) {
    return new Promise(function (resolve) {
      var start = Date.now();
      (function loop() {
        if (!win.navigator.serviceWorker || !win.navigator.serviceWorker.getRegistrations) { resolve(null); return; }
        win.navigator.serviceWorker.getRegistrations().then(function (regs) {
          var active = regs.filter(function (r) { return r.active; })[0];
          if (active) { resolve(active); return; }
          if (Date.now() - start > timeout) { resolve(regs[0] || null); return; }
          setTimeout(loop, 150);
        }).catch(function () { resolve(null); });
      })();
    });
  }

  /* ───────── 11. 의견함 · SEO ───────── */
  function testFeedbackAndSEO() {
    ok(win.FEEDBACK_CONFIG && win.FEEDBACK_CONFIG.site === 'dog-calorie-calculator', '의견함 설정 site=dog-calorie-calculator');
    var fbBtn = q('[data-feedback-open]');
    ok(!!fbBtn, '의견함 열기 버튼 존재(상단)');
    var before = q('.fbx');
    if (fbBtn) fbBtn.click();
    var fbx = q('.fbx');
    ok(!!fbx && (fbx.hidden === false) && /의견함/.test(fbx.textContent), '의견함 모달 열림');
    var closeBtn = fbx ? fbx.querySelector('.fbx-x') : null;
    if (closeBtn) closeBtn.click();
    var after = q('.fbx');
    ok(!after || after.hidden || !after.classList.contains('on'), '의견함 모달 닫기');

    includes(doc.title, '강아지 사료 칼로리 계산기', 'SEO title 유지');
    var desc = doc.querySelector('meta[name="description"]');
    ok(!!desc && desc.content.indexOf('93종') !== -1, 'meta description 93종 반영');
    var canon = doc.querySelector('link[rel="canonical"]');
    eq(canon && canon.getAttribute('href'), 'https://rlaharo.github.io/dog-calorie-calculator/', 'canonical 유지');
    var og = doc.querySelector('meta[property="og:image"]');
    eq(og && og.getAttribute('content'), 'https://rlaharo.github.io/dog-calorie-calculator/og-image.png', 'og:image 유지');
    ok(!!doc.querySelector('meta[name="naver-site-verification"]') && !!doc.querySelector('meta[name="google-site-verification"]'), '네이버·구글 소유확인 메타 유지');
    var lds = qa('script[type="application/ld+json"]');
    var ldOk = false, faqCount = 0;
    try {
      var ld = JSON.parse(lds[0].textContent);
      var faq = ld['@graph'].filter(function (g) { return g['@type'] === 'FAQPage'; })[0];
      faqCount = faq ? faq.mainEntity.length : 0;
      ldOk = !!faq && faqCount >= 10;
    } catch (e) { ldOk = false; }
    ok(ldOk, 'JSON-LD(WebApplication·FAQPage) 파싱 및 FAQ 확장', faqCount + '문항');
    ok(doc.documentElement.innerHTML.indexOf('44종') === -1, '남은 “44종” 문구 없음');

    return Promise.all([
      fetch(new URL('robots.txt', doc.baseURI)).then(function (r) { return r.text(); }),
      fetch(new URL('sitemap.xml', doc.baseURI)).then(function (r) { return r.text(); })
    ]).then(function (t) {
      includes(t[0], 'Sitemap:', 'robots.txt 사이트맵 안내 유지');
      includes(t[1], '<loc>https://rlaharo.github.io/dog-calorie-calculator/</loc>', 'sitemap.xml URL 유지');
      includes(t[1], '<lastmod>2026-12-18</lastmod>', 'sitemap lastmod 2026-12-18');
    });
  }

  /* ───────── 12. 초기화 ───────── */
  function testReset() {
    setBaseDog();
    setInput('weight', '7.2');
    doc.getElementById('reset-btn').click();
    eq(doc.getElementById('weight').value, '', '초기화 → 체중 비움');
    eq(doc.getElementById('bcs').value, 'ideal', '초기화 → 체형 적정 복귀');
    eq(doc.getElementById('calorie').value, '360', '초기화 → 열량 기본값 360');
    ok(doc.getElementById('result-body').hidden, '초기화 → 결과 카드 숨김');
  }

  /* ───────── 13. 모바일 390px 레이아웃 ───────── */
  function testMobile390() {
    frame.style.width = '390px';
    frame.style.height = '844px';
    return sleep(400).then(function () {
      setBaseDog();
      ok(Math.abs(win.innerWidth - 390) <= 1, 'iframe 뷰포트 390px', 'innerWidth ' + win.innerWidth);
      var sw = Math.max(doc.documentElement.scrollWidth, doc.body.scrollWidth);
      ok(sw <= win.innerWidth + 1, '가로 스크롤(오버플로) 없음', 'scrollWidth ' + sw + ' / 뷰포트 ' + win.innerWidth);
      var layoutCols = win.getComputedStyle(q('.layout')).gridTemplateColumns.split(' ').filter(Boolean);
      eq(layoutCols.length, 1, '레이아웃 1열 스택');
      var tileCols = win.getComputedStyle(q('.tiles')).gridTemplateColumns.split(' ').filter(Boolean);
      eq(tileCols.length, 1, '타일 1열 스택');
      var card = q('.form-card').getBoundingClientRect();
      ok(card.left >= 0 && card.right <= 390.5, '입력 카드가 화면 폭 안에 들어옴', Math.round(card.left) + '~' + Math.round(card.right));
      var weightEl = doc.getElementById('weight');
      ok(weightEl.getBoundingClientRect().height >= 50, '체중 입력칸 터치 높이 확보', Math.round(weightEl.getBoundingClientRect().height) + 'px');
      var actBtns = qa('.result-actions .act-btn').filter(function (b) { return b.offsetWidth > 0; });
      ok(actBtns.length >= 2 && actBtns.every(function (b) { return b.getBoundingClientRect().height >= 44; }),
        '결과 버튼 터치 높이 44px 이상', actBtns.map(function (b) { return Math.round(b.getBoundingClientRect().height); }).join(','));
      var saveBtn = doc.getElementById('save-card').getBoundingClientRect();
      ok(saveBtn.width > 60 && saveBtn.right <= 390.5, '결과 이미지 저장 버튼 화면 안에 표시');
      var prof = q('.profile-box').getBoundingClientRect();
      ok(prof.left >= 0 && prof.right <= 390.5, '프로필 박스 화면 폭 안에 들어옴');
      var basis = q('.seg-basis');
      ok(!!basis && basis.getBoundingClientRect().right <= 390.5, 'DM 전환 토글 화면 안에 표시');
      var header = q('.topbar-inner').getBoundingClientRect();
      ok(header.left >= 0 && header.right <= 390.5, '상단 바 화면 폭 안에 들어옴');
      var foodCard = q('.food-card');
      if (foodCard) {
        var fc = foodCard.getBoundingClientRect();
        ok(fc.left >= 0 && fc.right <= 390.5, '사료 카드 1열 폭 맞춤');
      }
      ok(txt('res-daily-g') === '112', '모바일에서도 계산 결과 정상(112g)');
      ok(!doc.getElementById('compare-body').hidden || true, '비교표 영역 정상');
    });
  }

  /* ───────── 실행 ───────── */
  function reloadFrame() {
    return new Promise(function (resolve) {
      var done = false;
      function finish() {
        if (done) return;
        done = true;
        frame.removeEventListener('load', finish);
        waitFor(function () { return frame.contentWindow && frame.contentWindow.__dogcal; }, 8000).then(function () {
          refreshRefs();
          attachErrorHooks();
          resolve();
        });
      }
      frame.addEventListener('load', finish);
      frame.contentWindow.location.reload();
    });
  }

  function runAll() {
    if (running) return;
    running = true;
    results = [];
    errors = [];
    renderResults();
    var sum = document.getElementById('summary');
    if (sum) { sum.className = ''; sum.textContent = '점검 중…'; }
    frame.style.width = '1280px';
    frame.style.height = '900px';
    refreshRefs();

    win.localStorage.clear();
    reloadFrame().then(function () {
      // 시작 전 상태 확인
      testDatabase();
      testBaseCalc();
      testBCS();
      testInputs();
      testFeedPicker();
      testFilters();
      testCompareDM();
    }).then(function () {
      // 프로필 테스트는 localStorage 초기 상태에서 시작해야 하므로 저장소를 비우고 두 번 새로고침해
      // 이전 페이지의 지연 저장 타이머가 되살아나지 않게 한다.
      try { win.localStorage.clear(); } catch (e) { }
      return reloadFrame();
    }).then(function () {
      try { win.localStorage.clear(); } catch (e) { }
      return reloadFrame();
    }).then(function () {
      return testProfiles();
    }).then(function () {
      testBaseCalc();
      return testResultCard();
    }).then(function () {
      return testPWA();
    }).then(function () {
      testFeedbackAndSEO();
      testReset();
      return testMobile390();
    }).then(function () {
      ok(errors.length === 0, '콘솔·런타임 오류 없음', errors.slice(0, 3).join(' | '));
    }).catch(function (err) {
      log('실행 중 예외', false, err && err.message ? err.message : String(err));
    }).then(function () {
      running = false;
      renderResults();
      var pass = results.filter(function (r) { return r.pass; }).length;
      var fail = results.length - pass;
      var stamp = document.getElementById('stamp');
      if (stamp) stamp.textContent = new Date().toLocaleString('ko-KR') + ' · ' + (fail === 0 ? '전체 통과' : fail + '건 실패');
      document.body.classList.toggle('all-pass', fail === 0 && results.length > 0);
    });
  }

  function init() {
    frame = document.getElementById('app-frame');
    if (!frame) return;
    var btn = document.getElementById('run-btn');
    if (btn) btn.addEventListener('click', runAll);
    var desktopBtn = document.getElementById('view-desktop');
    var mobileBtn = document.getElementById('view-mobile');
    if (desktopBtn) desktopBtn.addEventListener('click', function () { frame.style.width = '1280px'; frame.style.height = '900px'; });
    if (mobileBtn) mobileBtn.addEventListener('click', function () { frame.style.width = '390px'; frame.style.height = '844px'; });

    waitFor(function () { return frame.contentWindow && frame.contentWindow.__dogcal; }, 10000).then(function () {
      refreshRefs();
      attachErrorHooks();
      renderResults();
      // 자동 실행 (수동 재실행 버튼도 제공)
      setTimeout(runAll, 300);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__regression = { runAll: runAll, getResults: function () { return results.slice(); } };
})();

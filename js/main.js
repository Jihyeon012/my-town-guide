// 서귀포 신시가지 첫걸음 - 공통 스크립트
// 기능: 햄버거 메뉴, 다크 모드, 페이드 인, 종류별 필터, 즐겨찾기
(function () {
  'use strict';

  // ---------- 안전한 localStorage (막혀 있어도 사이트는 동작) ----------
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  // ---------- 1. 햄버거 메뉴 ----------
  var menuBtn = document.getElementById('menu-btn');
  var mobileMenu = document.getElementById('mobile-menu');
  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener('click', function () {
      var open = menuBtn.getAttribute('aria-expanded') === 'true';
      menuBtn.setAttribute('aria-expanded', String(!open));
      menuBtn.setAttribute('aria-label', open ? '메뉴 열기' : '메뉴 닫기');
      mobileMenu.classList.toggle('hidden', open);
    });
  }

  // ---------- 2. 다크 모드 (모든 페이지에서 유지) ----------
  var root = document.documentElement;
  function paintThemeButtons() {
    var dark = root.classList.contains('dark');
    document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(dark));
      b.setAttribute('aria-label', dark ? '밝은 모드로 바꾸기' : '어두운 모드로 바꾸기');
      var icon = b.querySelector('[data-theme-icon]');
      if (icon) icon.textContent = dark ? '☀️' : '🌙';
    });
  }
  document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
    b.addEventListener('click', function () {
      var dark = root.classList.toggle('dark');
      store.set('sgp-theme', dark ? 'dark' : 'light');
      paintThemeButtons();
    });
  });
  paintThemeButtons();

  // ---------- 3. 페이드 인 ----------
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }

  // ---------- 4. 즐겨찾기 ----------
  var FAV_KEY = 'sgp-favs';
  function readFavs() {
    try { var a = JSON.parse(store.get(FAV_KEY) || '[]'); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  }
  function writeFavs(a) { store.set(FAV_KEY, JSON.stringify(a)); }

  function paintFavButton(btn, on) {
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', on ? '즐겨찾기에서 빼기' : '즐겨찾기에 담기');
    btn.textContent = on ? '★ 저장됨' : '☆ 저장';
    btn.classList.toggle('bg-tangerine-500', on);
    btn.classList.toggle('text-basalt-900', on);
    btn.classList.toggle('border-tangerine-500', on);
  }

  // ---------- 5. 필터 + 즐겨찾기만 보기 (함께 동작) ----------
  var grid = document.querySelector('[data-card-grid]');
  var state = { cat: 'all', favOnly: false };

  function applyFilter() {
    if (!grid) return;
    var favs = readFavs();
    var shown = 0;
    grid.querySelectorAll('[data-card]').forEach(function (card) {
      var okCat = state.cat === 'all' || card.dataset.category === state.cat;
      var okFav = !state.favOnly || favs.indexOf(card.dataset.id) !== -1;
      var show = okCat && okFav;
      card.classList.toggle('hidden', !show);
      if (show) { shown++; card.classList.add('is-visible'); }
    });
    var empty = document.getElementById('empty-msg');
    if (empty) empty.classList.toggle('hidden', shown !== 0);
    var count = document.getElementById('result-count');
    if (count) count.textContent = shown + '곳';
  }

  document.querySelectorAll('[data-filter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.cat = btn.dataset.filter;
      document.querySelectorAll('[data-filter]').forEach(function (b) {
        var on = b === btn;
        b.setAttribute('aria-pressed', String(on));
        b.classList.toggle('bg-sea-700', on);
        b.classList.toggle('text-white', on);
        b.classList.toggle('border-sea-700', on);
      });
      applyFilter();
    });
  });

  var favOnlyBtn = document.getElementById('fav-only');
  if (favOnlyBtn) {
    favOnlyBtn.addEventListener('click', function () {
      state.favOnly = !state.favOnly;
      favOnlyBtn.setAttribute('aria-pressed', String(state.favOnly));
      favOnlyBtn.textContent = state.favOnly ? '★ 즐겨찾기만 보는 중' : '☆ 즐겨찾기만 보기';
      favOnlyBtn.classList.toggle('bg-tangerine-500', state.favOnly);
      favOnlyBtn.classList.toggle('text-basalt-900', state.favOnly);
      applyFilter();
    });
  }

  document.querySelectorAll('[data-fav]').forEach(function (btn) {
    var id = btn.dataset.fav;
    paintFavButton(btn, readFavs().indexOf(id) !== -1);
    btn.addEventListener('click', function () {
      var favs = readFavs();
      var i = favs.indexOf(id);
      if (i === -1) favs.push(id); else favs.splice(i, 1);
      writeFavs(favs);
      paintFavButton(btn, i === -1);
      applyFilter();
    });
  });
  applyFilter();

  // ---------- 6. 홈: 저장한 장소 개수 ----------
  var favCount = document.getElementById('fav-count');
  if (favCount) favCount.textContent = String(readFavs().length);

  // ---------- 7. 하루 코스: 날씨 스위치 (맑은 날 / 비 온 다음 날) ----------
  var planBtns = document.querySelectorAll('[data-plan]');
  function showPlan(name) {
    document.querySelectorAll('[data-plan-panel]').forEach(function (p) {
      var on = p.dataset.planPanel === name;
      p.classList.toggle('hidden', !on);
      if (on) p.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('is-visible'); });
    });
    planBtns.forEach(function (b) {
      var on = b.dataset.plan === name;
      b.setAttribute('aria-pressed', String(on));
      b.classList.toggle('bg-sea-700', on);
      b.classList.toggle('text-white', on);
    });
    store.set('sgp-plan', name);
  }
  if (planBtns.length) {
    planBtns.forEach(function (b) { b.addEventListener('click', function () { showPlan(b.dataset.plan); }); });
    showPlan(store.get('sgp-plan') === 'rain' ? 'rain' : 'sunny');
  }
})();

(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var hd = $('#header'), top = $('#quick .btn_top');
  function onScroll() { hd.classList.toggle('scroll', scrollY > 40); if (top) top.classList.toggle('show', scrollY > 300); }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if (top) top.addEventListener('click', function () { scrollTo({ top: 0, behavior: 'smooth' }); });

  // 모바일 메뉴
  var panel = $('.navPanel'), open = $('.navOpen');
  function toggle(on) { panel.classList.toggle('open', on); document.body.classList.toggle('hidden', on); open.setAttribute('aria-expanded', on); }
  open.addEventListener('click', function () { toggle(true); });
  $('.navClose').addEventListener('click', function () { toggle(false); });
  $('.menuBg').addEventListener('click', function () { toggle(false); });
  $$('.navPanel .hasSub > a').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var li = a.parentNode, on = !li.classList.contains('open');
      $$('.navPanel .hasSub').forEach(function (x) { x.classList.remove('open'); $('ul', x).style.display = ''; });
      if (on) { li.classList.add('open'); $('ul', li).style.display = 'block'; }
    });
  });

  // 현재 위치 메뉴
  function closePath(except) { $$('#path li.show').forEach(function (li) { if (li !== except) { li.classList.remove('show'); var b = $('button', li); b.classList.remove('rotate'); b.setAttribute('aria-expanded', false); } }); }
  $$('.pathBtn').forEach(function (b) {
    b.addEventListener('click', function (e) { e.stopPropagation(); var li = b.parentNode; closePath(li); var on = li.classList.toggle('show'); b.classList.toggle('rotate', on); b.setAttribute('aria-expanded', on); });
  });
  document.addEventListener('click', function () { closePath(); });

  // 메인 슬라이드
  if (window.Swiper && $('.swiper-main-visual')) {
    var cur = $('#mainVisual .current'), bar = $('.autoplay-progress svg'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    new Swiper('.swiper-main-visual', {
      effect: 'fade', fadeEffect: { crossFade: true }, loop: true, speed: 1000,
      autoplay: still ? false : { delay: 5000, disableOnInteraction: false },
      navigation: { prevEl: '#mainVisual .swiper-button-prev', nextEl: '#mainVisual .swiper-button-next' },
      on: {
        slideChange: function (s) { cur.textContent = '0' + (s.realIndex + 1); },
        autoplayTimeLeft: function (s, t, p) { bar.style.setProperty('--progress', 1 - p); }
      }
    });
  }
  // 둘러보기
  if (window.Swiper && $('.gallery-large')) {
    var small = new Swiper('.gallery-small', { slidesPerView: 6, spaceBetween: 8, watchSlidesProgress: true });
    new Swiper('.gallery-large', { loop: true, autoHeight: true, speed: 600, navigation: { prevEl: '.gallery-large .swiper-button-prev', nextEl: '.gallery-large .swiper-button-next' }, thumbs: { swiper: small } });
  }
  // 오늘 요일 표시
  $$('.drs .week tr').forEach(function (tr) { var c = tr.children[(new Date().getDay() + 6) % 7 + 1]; if (c) c.classList.add('today'); });
  // 메인 최신 칼럼
  var grid = $('#latest-columns');
  if (grid && window.loadPostList) loadPostList().then(function (list) {
    if (!list.length) { grid.innerHTML = '<p class="state">등록된 칼럼이 없습니다.</p>'; return; }
    grid.innerHTML = list.slice(0, 3).map(function (p) {
      return '<a href="/column-view?id=' + encodeURIComponent(p.id) + '"><div class="th"><img src="' + esc(p.thumb) + '" alt="" loading="lazy"></div><div class="tx"><span class="cat">' + esc(CAT[p.category] || '건강칼럼') + '</span><h5>' + esc(p.title) + '</h5><p>' + esc(p.excerpt) + '</p></div></a>';
    }).join('');
  }).catch(function () { grid.innerHTML = '<p class="state">칼럼을 불러오지 못했습니다. <a href="/column">건강칼럼 페이지</a>에서 확인해 주세요.</p>'; });
})();

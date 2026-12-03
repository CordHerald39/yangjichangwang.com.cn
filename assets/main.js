/* ============================================================
   yangjichangwang.com.cn 全站脚本（无依赖 / 无第三方库）
   1) 弹窗广告：每次打开页面都弹出，刷新也弹，不写任何本地标记
   2) 全站广告位：顶部通栏 / 中部横幅 / 侧栏 / 右下角浮层
   3) 移动端菜单 / 回到顶部 / 滚动入场 / 实时数据
   SEO 说明：弹窗为纯 DOM 结构，不阻塞首屏渲染、
             不遮挡服务端输出的正文，不影响爬虫抓取主体内容
   ============================================================ */
(function () {
  'use strict';

  /* ========== 一、弹窗广告：每次打开页面 / 每次刷新都会弹出 ==========
     实现要点：
       - 不使用 sessionStorage / localStorage / Cookie，所以没有任何
         “已关闭就不再弹”的记忆，刷新必然重弹；
       - 不使用 defer 延迟到点击后再弹，DOMContentLoaded 后即弹；
       - 前进/后退 bfcache 恢复（pageshow.persisted）也重新弹出。
     ============================================================ */
  (function () {
    var popup = document.querySelector('.popup-ad');
    if (!popup) { return; }

    var LOCAL_AD = '/assets/ad-popup.png';      /* 外链图挂了就用本地方案图兜底 */
    var mask = document.querySelector('.popup-mask');
    var closeBtn = popup.querySelector('.popup-close');
    var lastFocus = null;
    var opened = false;

    /* 广告图片兜底：外链 404 / 被拦截时切换本地图，避免出现裂图 */
    function guardImg(img) {
      if (!img) { return; }
      var broken = function () {
        if (img.getAttribute('data-fb') === '1') { return; }
        img.setAttribute('data-fb', '1');
        img.src = LOCAL_AD;
      };
      if (img.complete && img.naturalWidth === 0) { broken(); }
      img.addEventListener('error', broken);
    }
    var adImgs = document.querySelectorAll('.popup-image, .float-ad-link img, .ad-creative img');
    for (var k = 0; k < adImgs.length; k++) {
      if (adImgs[k].getAttribute('src') !== LOCAL_AD) { guardImg(adImgs[k]); }
    }

    function open() {
      if (opened) { return; }
      opened = true;
      lastFocus = document.activeElement;
      popup.classList.add('is-visible');
      popup.setAttribute('aria-hidden', 'false');
      if (mask) { mask.classList.add('is-visible'); }
      document.documentElement.style.overflow = 'hidden';
      if (closeBtn) { try { closeBtn.focus({ preventScroll: true }); } catch (e) {} }
    }
    function close() {
      opened = false;
      popup.classList.remove('is-visible');
      popup.setAttribute('aria-hidden', 'true');
      if (mask) { mask.classList.remove('is-visible'); }
      document.documentElement.style.overflow = '';
      if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
    }

    /* 页面一打开就弹（600ms 让首屏正文先完成绘制，爬虫优先读到正文） */
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { setTimeout(open, 600); });
    } else {
      setTimeout(open, 600);
    }

    /* bfcache / 前进后退恢复时重新弹出 */
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) { close(); setTimeout(open, 300); }
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation(); close();
      });
    }
    if (mask) { mask.addEventListener('click', close); }
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && popup.classList.contains('is-visible')) { close(); }
    });
  })();

  /* ========== 二、顶部通栏广告关闭 ========== */
  var topAd = document.querySelector('.top-ad-bar');
  if (topAd) {
    var tc = topAd.querySelector('.top-ad-close');
    if (tc) { tc.addEventListener('click', function () { topAd.parentNode.removeChild(topAd); }); }
  }

  /* ========== 三、右下角浮层广告关闭 ========== */
  var floatAd = document.querySelector('.float-ad');
  if (floatAd) {
    var fc = floatAd.querySelector('.float-ad-close');
    if (fc) { fc.addEventListener('click', function () { floatAd.parentNode.removeChild(floatAd); }); }
  }

  /* ========== 四、移动端菜单 ========== */
  var navToggle = document.querySelector('.nav-toggle');
  var navLinks = document.getElementById('navLinks');
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', function () {
      var isOpen = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
  }

  /* ========== 五、回到顶部 ========== */
  var toTop = document.querySelector('.to-top');
  if (toTop) {
    window.addEventListener('scroll', function () {
      toTop.classList.toggle('show', window.scrollY > 600);
    }, { passive: true });
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ========== 六、滚动入场 ========== */
  var reveals = document.querySelectorAll('[data-reveal]');
  if (reveals.length) {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
      reveals.forEach(function (el) { io.observe(el); });
    } else {
      reveals.forEach(function (el) { el.classList.add('in'); });
    }
  }

  /* ========== 七、首页实时数据微动效 ========== */
  var pings = document.querySelectorAll('[data-live-ping]');
  if (pings.length) {
    setInterval(function () {
      pings.forEach(function (el) {
        var base = parseInt(el.getAttribute('data-live-ping'), 10);
        if (isNaN(base)) { return; }
        var v = base + Math.round((Math.random() - 0.5) * 4);
        el.textContent = v;
        el.classList.toggle('hot', v >= 118);
        el.classList.toggle('bad', v >= 126);
      });
    }, 2600);
  }

  /* ========== 八、年份 ========== */
  var yearEl = document.getElementById('year');
  if (yearEl) { yearEl.textContent = new Date().getFullYear(); }
})();

/* Maple Skills — Native Engineering-Manual Portal Federation (Pure Data Layer v2.1)
 * - Unified Carousel Standard: Left/Right Arrows + <=5 Sliding Window Dots + Centered Text + Session Temp Dismiss
 * - Consumes ONLY Master SCALE OS data (Sponsors, Works Matrix, Friends, 3 Community QRs).
 * - Announcements are 100% Maple Skills local (from MAPLE_SKILLS_RELEASES).
 */
(function () {
  'use strict';

  var MASTER_ORIGIN = 'https://scale-os.hongmaple.top';
  var RAIL_INTERVAL_MS = 4500;
  var NOTICE_INTERVAL_MS = 5500;
  var MAX_DOTS = 5;

  function getLang() {
    var l = (document.documentElement.getAttribute('lang') || '').toLowerCase();
    return l.indexOf('en') === 0 ? 'en' : 'zh';
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function computeDots(mdc, active, total) {
    if (mdc && typeof mdc.computePaginationWindow === 'function') {
      return mdc.computePaginationWindow(active, total, MAX_DOTS);
    }
    var count = Math.min(total, MAX_DOTS);
    var start = Math.max(0, active - Math.floor(count / 2));
    if (start + count > total) start = Math.max(0, total - count);
    var indices = [];
    for (var i = 0; i < count; i++) indices.push(start + i);
    return { indices: indices, hasPrevWindow: start > 0, hasNextWindow: start + count < total };
  }

  function renderDotsHtml(mdc, active, total, labels, attrName, wrapCls, dotCls) {
    if (total < 2) return '';
    var win = computeDots(mdc, active, total);
    return '<div class="' + wrapCls + '" role="tablist">' +
      win.indices.map(function (dotIdx, pos) {
        var isEdge = (pos === 0 && win.hasPrevWindow) || (pos === win.indices.length - 1 && win.hasNextWindow);
        var cls = dotCls + (dotIdx === active ? ' is-active' : '') + (isEdge ? ' is-edge' : '');
        return '<button type="button" class="' + cls + '" ' + attrName + '="' + dotIdx + '" role="tab" aria-selected="' + String(dotIdx === active) + '" aria-label="' + esc(labels[dotIdx] || ('Slide ' + (dotIdx + 1))) + '"></button>';
      }).join('') +
    '</div>';
  }

  function initMasterDropdown() {
    var wrap = document.getElementById('masterNavMore');
    var btn = document.getElementById('masterNavBtn');
    var menu = document.getElementById('masterNavMenu');
    if (!wrap || !btn || !menu) return;
    var setOpen = function (open) {
      menu.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      setOpen(menu.hidden);
    });
    document.addEventListener('click', function (e) {
      if (!menu.hidden && !wrap.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) { setOpen(false); btn.focus(); }
    });
  }

  function mountPartnerRail(mdc) {
    var rail = document.getElementById('partner-rail') || document.getElementById('skillsPartnerRail');
    if (!rail) return null;
    try { if (sessionStorage.getItem('skills:rail:closed') === '1') { rail.hidden = true; return null; } } catch (_) {}

    var header = document.querySelector('.site-header');
    var syncTop = function () {
      if (header) {
        var h = Math.round(header.getBoundingClientRect().height) + 'px';
        document.documentElement.style.setProperty('--header-h', h);
        rail.style.top = h;
      }
    };
    syncTop();
    window.addEventListener('resize', syncTop, { passive: true });

    var motionQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var applyMotion = function () { rail.classList.toggle('is-instant', !!(motionQ && motionQ.matches)); };
    applyMotion();
    if (motionQ && motionQ.addEventListener) motionQ.addEventListener('change', applyMotion);

    var builtSlides = [];
    var idx = 0;
    var timer = null;
    var lastData = null;

    var stop = function () { if (timer) { clearInterval(timer); timer = null; } };
    var paint = function () {
      if (!builtSlides.length || rail.hidden) return;
      if (idx < 0 || idx >= builtSlides.length) idx = 0;
      var isEn = getLang() === 'en';
      var labels = builtSlides.map(function (s) { return s.name; });

      rail.innerHTML =
        '<div class="container pr-inner">' +
          '<div class="pr-side">' +
            '<span class="pr-tag">' + (isEn ? 'PARTNER' : '主站与伙伴') + '</span>' +
            (builtSlides.length > 1 ? '<button type="button" class="pr-nav" data-pr-prev aria-label="' + (isEn ? 'Previous' : '上一条') + '">&#8249;</button>' : '') +
          '</div>' +
          '<div class="pr-viewport">' +
            builtSlides.map(function (item, k) {
              var ext = item.external ? (' target="_blank" rel="' + (item.sponsored ? 'sponsored noopener noreferrer' : 'noopener noreferrer') + '"') : '';
              var badgeCls = item.kind === 'author' ? 'pr-badge is-author' : 'pr-badge';
              return '<a class="pr-slide' + (k === idx ? ' is-active' : '') + '" aria-hidden="' + String(k !== idx) + '"' + (k === idx ? '' : ' tabindex="-1"') + ' href="' + esc(item.href) + '"' + ext + '>' +
                '<span class="' + badgeCls + '">' + esc(item.badge) + '</span>' +
                '<span class="pr-name">' + esc(item.name) + '</span>' +
                '<span class="pr-copy">' + esc(item.copy) + '</span>' +
                '<span class="pr-cta">' + esc(item.cta) + ' ↗</span>' +
              '</a>';
            }).join('') +
          '</div>' +
          '<div class="pr-side">' +
            renderDotsHtml(mdc, idx, builtSlides.length, labels, 'data-pr-dot', 'pr-dots', 'pr-dot') +
            (builtSlides.length > 1 ? '<button type="button" class="pr-nav" data-pr-next aria-label="' + (isEn ? 'Next' : '下一条') + '">&#8250;</button>' : '') +
            '<button type="button" class="pr-close" data-pr-close aria-label="' + (isEn ? 'Close' : '关闭') + '">×</button>' +
          '</div>' +
        '</div>';

      var pBtn = rail.querySelector('[data-pr-prev]');
      var nBtn = rail.querySelector('[data-pr-next]');
      var cBtn = rail.querySelector('[data-pr-close]');
      if (pBtn) pBtn.addEventListener('click', function () { step(-1); });
      if (nBtn) nBtn.addEventListener('click', function () { step(1); });
      if (cBtn) cBtn.addEventListener('click', function () {
        stop();
        rail.hidden = true;
        try { sessionStorage.setItem('skills:rail:closed', '1'); } catch (_) {}
      });
      rail.querySelectorAll('[data-pr-dot]').forEach(function (dot) {
        dot.addEventListener('click', function () {
          var next = Number(dot.getAttribute('data-pr-dot'));
          if (Number.isFinite(next)) { idx = next; paint(); start(); }
        });
      });
    };

    var start = function () {
      stop();
      if (builtSlides.length < 2 || rail.hidden || document.hidden) return;
      timer = setInterval(function () { idx = (idx + 1) % builtSlides.length; paint(); }, RAIL_INTERVAL_MS);
    };
    var step = function (d) {
      if (builtSlides.length < 2) return;
      idx = (idx + d + builtSlides.length) % builtSlides.length;
      paint();
      start();
    };

    var render = function (payload) {
      if (!payload) return;
      lastData = payload;
      var lang = getLang();
      builtSlides = mdc.buildSubsiteRailSlides(payload, {
        siteId: 'maple-skills',
        siteName: 'Maple Skills',
        lang: lang,
        aboutGuide: {
          href: '#community',
          name: 'Maple Skills · 社区与授权',
          nameEn: 'Maple Skills · Community & License',
          copy: '加入微信交流群与知识星球「枫琳 Agent 社群」，查看开源双轨协议',
          copyEn: 'Join WeChat group, Knowledge Planet & read dual-track license',
          cta: '关于与社区',
          ctaEn: 'Community',
        },
        sponsorGuide: {
          href: '#sponsors',
          name: '赞助商与伙伴席位',
          nameEn: 'Sponsor & Partner Slot',
          copy: '付费或分成合作 · 面向优质 AI 与开发者工具开放，查看赞助详情',
          copyEn: 'Paid or revenue-share placement for AI & developer tools',
          cta: '查看赞助区',
          ctaEn: 'Sponsors',
        },
      }) || [];
      if (!builtSlides.length) return;
      idx = 0;
      paint();
      start();
    };

    rail.addEventListener('pointerenter', stop);
    rail.addEventListener('pointerleave', start);
    rail.addEventListener('focusin', stop);
    rail.addEventListener('focusout', start);
    rail.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    });
    var touchX = null;
    rail.addEventListener('touchstart', function (e) { touchX = e.touches && e.touches[0] ? e.touches[0].clientX : null; }, { passive: true });
    rail.addEventListener('touchend', function (e) {
      if (touchX == null) return;
      var dx = (e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : touchX) - touchX;
      touchX = null;
      if (Math.abs(dx) >= 36) step(dx < 0 ? 1 : -1);
    }, { passive: true });
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });

    return { render: render, rerender: function () { if (lastData) render(lastData); } };
  }

  function mountLocalNotice(mdc) {
    var host = document.getElementById('skillsNoticeBar');
    if (!host) return null;
    try { if (sessionStorage.getItem('skills:notice:closed') === '1') { host.hidden = true; return null; } } catch (_) {}

    var timer = null;
    var idx = 0;
    var items = [];
    var stop = function () { if (timer) { clearInterval(timer); timer = null; } };

    var buildItems = function () {
      var isEn = getLang() === 'en';
      var rel = window.MAPLE_SKILLS_RELEASES || {};
      var ver = rel.current || '1.3.0';
      var latest = Array.isArray(rel.changelog) && rel.changelog[0] ? rel.changelog[0] : null;
      var latestSummary = latest && (isEn ? latest.en && latest.en.summary : latest.zh && latest.zh.summary);

      var list = [
        {
          tag: 'v' + ver,
          text: latestSummary || (isEn ? 'Maple Skills v' + ver + ' released: 10 zero-dep executable engineering skills.' : 'Maple Skills v' + ver + ' 已发布：10 项零依赖可执行工程技能，双宿主即装即验。'),
          href: '#changelog',
        },
        {
          tag: isEn ? 'AUDITS' : '门禁',
          text: isEn ? '8 offline static audit gates (R1-R13 release surface, frontend UX, backend & ops hygiene).' : '内置 8 项离线静态门禁（R1–R13 发布面、去 AI 味前端、企业后端与全端运维统计）。',
          href: '#catalog',
        },
        {
          tag: isEn ? 'DUAL-TRACK' : '双轨协议',
          text: isEn ? 'All 10 skills and docs are free for personal & commercial use under Community License v2.0.' : '全部 10 项技能与脚本遵循 Community v2.0 免费开放，支持个人与企业商用。',
          href: '#community',
        },
      ];
      var rmNow = rel.roadmap && Array.isArray(rel.roadmap.now) ? rel.roadmap.now : [];
      for (var i = 0; i < rmNow.length && list.length < 6; i++) {
        var r = rmNow[i];
        var loc = isEn ? r.en : r.zh;
        if (loc && loc.title) {
          list.push({
            tag: isEn ? 'ROADMAP' : '路线图',
            text: loc.title + (loc.desc ? (' — ' + loc.desc) : ''),
            href: '#roadmap',
          });
        }
      }
      return list;
    };

    var paint = function () {
      if (!items.length || host.hidden) return;
      if (idx < 0 || idx >= items.length) idx = 0;
      var isEn = getLang() === 'en';
      var labels = items.map(function (it) { return it.tag; });

      host.innerHTML =
        '<div class="container ln-inner">' +
          '<div class="ln-side">' +
            '<span class="ln-pill">' + (isEn ? 'NOTICE' : '站内公告') + '</span>' +
            (items.length > 1 ? '<button type="button" class="ln-ctrl" data-ln-prev aria-label="' + (isEn ? 'Previous notice' : '上一条公告') + '">&#8249;</button>' : '') +
          '</div>' +
          '<div class="ln-viewport" role="status" aria-live="polite">' +
            items.map(function (it, k) {
              return '<a class="ln-slide' + (k === idx ? ' is-active' : '') + '" aria-hidden="' + String(k !== idx) + '"' + (k === idx ? '' : ' tabindex="-1"') + ' href="' + esc(it.href) + '">' +
                '<span class="ln-tag">[' + esc(it.tag) + ']</span>' +
                '<span class="ln-text">' + esc(it.text) + '</span>' +
              '</a>';
            }).join('') +
          '</div>' +
          '<div class="ln-side">' +
            renderDotsHtml(mdc, idx, items.length, labels, 'data-ln-dot', 'ln-dots', 'ln-dot') +
            (items.length > 1 ? '<button type="button" class="ln-ctrl" data-ln-next aria-label="' + (isEn ? 'Next notice' : '下一条公告') + '">&#8250;</button>' : '') +
            '<button type="button" class="ln-ctrl" data-ln-close aria-label="' + (isEn ? 'Dismiss notice' : '收起公告') + '">×</button>' +
          '</div>' +
        '</div>';

      var pBtn = host.querySelector('[data-ln-prev]');
      var nBtn = host.querySelector('[data-ln-next]');
      var cBtn = host.querySelector('[data-ln-close]');
      if (pBtn) pBtn.addEventListener('click', function () { step(-1); });
      if (nBtn) nBtn.addEventListener('click', function () { step(1); });
      if (cBtn) cBtn.addEventListener('click', function () {
        stop();
        host.hidden = true;
        try { sessionStorage.setItem('skills:notice:closed', '1'); } catch (_) {}
      });
      host.querySelectorAll('[data-ln-dot]').forEach(function (dot) {
        dot.addEventListener('click', function () {
          var next = Number(dot.getAttribute('data-ln-dot'));
          if (Number.isFinite(next)) { idx = next; paint(); start(); }
        });
      });
    };

    var start = function () {
      stop();
      if (items.length > 1 && !host.hidden && !document.hidden) {
        timer = setInterval(function () { idx = (idx + 1) % items.length; paint(); }, NOTICE_INTERVAL_MS);
      }
    };
    var step = function (d) {
      if (items.length < 2) return;
      idx = (idx + d + items.length) % items.length;
      paint();
      start();
    };

    var render = function () {
      stop();
      items = buildItems();
      idx = 0;
      paint();
      start();
    };

    host.addEventListener('pointerenter', stop);
    host.addEventListener('pointerleave', start);
    host.addEventListener('focusin', stop);
    host.addEventListener('focusout', start);
    host.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    });
    var touchX = null;
    host.addEventListener('touchstart', function (e) { touchX = e.touches && e.touches[0] ? e.touches[0].clientX : null; }, { passive: true });
    host.addEventListener('touchend', function (e) {
      if (touchX == null) return;
      var dx = (e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : touchX) - touchX;
      touchX = null;
      if (Math.abs(dx) >= 36) step(dx < 0 ? 1 : -1);
    }, { passive: true });
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });

    render();
    return { rerender: render };
  }

  function renderSponsorsSection(mdc, payload) {
    var host = document.getElementById('sponsors');
    if (!host || !payload) return;
    var isEn = getLang() === 'en';
    var list = mdc.getCommercialSponsors(payload);
    if (!list.length) { host.hidden = true; return; }
    host.hidden = false;

    host.innerHTML =
      '<div class="container">' +
        '<div class="fed-head">' +
          '<div>' +
            '<p class="res-tag mono">SPONSORS · SCALE OS SSOT</p>' +
            '<h2 id="skillsSponsorsTitle">' + (isEn ? 'Sponsors & Partners' : '赞助商与生态伙伴') + '</h2>' +
            '<p class="section-desc">' + (isEn ? 'Synced live from master SCALE OS. Every affiliate/sponsored placement is explicitly disclosed.' : '赞助商清单实时同步自主站 SCALE OS · 全部推广/联盟链接均明确披露，绝不影响开源协议与技术评审。') + '</p>' +
          '</div>' +
          '<a class="btn btn-sm btn-secondary" href="' + MASTER_ORIGIN + '/sponsors" target="_blank" rel="noopener noreferrer">' + (isEn ? 'Become a Sponsor ↗' : '赞助与合作说明 ↗') + '</a>' +
        '</div>' +
        '<div class="fed-sponsor-grid">' +
          list.map(function (s) {
            return '<article class="fed-card">' +
              '<div class="fed-card-top">' +
                '<span class="fed-badge is-accent">' + esc(isEn ? (s.badgeEn || 'SPONSOR') : (s.badge || '赞助商')) + '</span>' +
                '<span class="mono" style="font-size:0.74rem;color:var(--ink-faint)">' + esc(s.displayUrl || '') + '</span>' +
              '</div>' +
              '<h3>' + esc(isEn ? (s.nameEn || s.name) : s.name) + '</h3>' +
              '<p>' + esc(isEn ? (s.taglineEn || s.bannerTextEn || s.tagline) : (s.tagline || s.bannerText)) + '</p>' +
              '<div class="fed-card-foot">' +
                '<a class="btn btn-sm btn-primary" href="' + esc(s.url) + '" target="_blank" rel="sponsored noopener noreferrer">' + esc(isEn ? (s.ctaLabelEn || 'Visit') : (s.ctaLabel || '立即体验')) + ' ↗</a>' +
              '</div>' +
            '</article>';
          }).join('') +
        '</div>' +
        '<p class="fed-disclosure">' + (isEn ? 'Disclosure: Sponsored/affiliate links carry rel="sponsored" — you pay the same, and this project may earn a commission.' : '披露说明：推广与联盟链接均标注 rel="sponsored"；你的购买价格不变，本站可能获得少量返佣用于维护。') + '</p>' +
      '</div>';
  }

  function renderCommunityQr(mdc, payload) {
    var qr = mdc.resolveCommunityQrUrls(payload, {
      localWechatQr: './assets/wechat-group-qr.webp',
      localZsxqQr: './assets/knowledge-planet-poster.webp',
      localWechatPublicQr: './assets/wechat-public-qr.jpg',
    });

    // Enhance existing Official Account QR image in #community to load Master-first with fallback
    document.querySelectorAll('img[src*="wechat-mp.png"]').forEach(function (img) {
      var chain = qr.wechatPublic.concat(['assets/wechat-mp.png']);
      mdc.bindResilientImg(img, chain);
    });

    var host = document.getElementById('skillsCommunityQr');
    if (!host || !payload) return;
    var isEn = getLang() === 'en';
    host.innerHTML =
      '<div class="fed-qr-grid">' +
        '<div class="fed-qr-item">' +
          '<span class="fed-qr-frame"><img id="skillsFedWxQr" alt="' + (isEn ? 'WeChat Tech Group QR' : '微信技术交流群二维码') + '" decoding="async" /></span>' +
          '<div><strong>' + (isEn ? 'WeChat Tech Group' : '微信技术交流群') + '</strong><small>' + (isEn ? 'Instant local render + silent master hot-swap' : '本地 0ms 秒显 + 主站热更新 · 断网自动本地回退') + '</small></div>' +
        '</div>' +
        '<div class="fed-qr-item">' +
          '<span class="fed-qr-frame"><img id="skillsFedZsxqQr" alt="' + (isEn ? 'Knowledge Planet QR' : '知识星球「枫琳 Agent 社群」二维码') + '" decoding="async" /></span>' +
          '<div><strong>' + (isEn ? 'Knowledge Planet · Fenglin' : '知识星球 · 枫琳 Agent 社群') + '</strong><small>' + (isEn ? 'Deep-dive agent architecture & source discussions' : '夏韵鸿峰 · 深度工程实战与源码交流') + '</small></div>' +
        '</div>' +
        '<div class="fed-qr-item">' +
          '<span class="fed-qr-frame"><img id="skillsFedPubQr" alt="' + (isEn ? 'WeChat Official Account QR' : '微信公众号「鸿枫技术栈」二维码') + '" decoding="async" /></span>' +
          '<div><strong>' + (isEn ? 'WeChat Official · Hongfeng' : '微信公众号 · 鸿枫技术栈') + '</strong><small>' + (isEn ? 'Synced live with master · engineering field notes & releases' : '主站统一同步 · 获取工程治理文章与版本更新') + '</small></div>' +
        '</div>' +
      '</div>';
    mdc.bindResilientImg(document.getElementById('skillsFedWxQr'), qr.wechat);
    mdc.bindResilientImg(document.getElementById('skillsFedZsxqQr'), qr.zsxq);
    mdc.bindResilientImg(document.getElementById('skillsFedPubQr'), qr.wechatPublic);
  }

  function createWorksRenderer(mdc) {
    var host = document.getElementById('worksMatrix');
    var group = 'all';
    var items = [];
    var paint = function () {
      if (!host || !items.length) return;
      var isEn = getLang() === 'en';
      var groups = [
        { id: 'all', label: isEn ? 'All' : '全部作品' },
        { id: 'flagship', label: isEn ? 'Flagship' : '旗舰作品' },
        { id: 'opensource', label: isEn ? 'Open Source' : '开源生态' },
        { id: 'online', label: isEn ? 'Online Apps' : '在线应用' },
      ];
      var filtered = group === 'all' ? items : items.filter(function (w) { return w.group === group; });
      host.innerHTML =
        '<div class="container">' +
          '<div class="fed-head">' +
            '<div>' +
              '<p class="res-tag mono">WORKS MATRIX · SCALE OS SSOT</p>' +
              '<h2 id="skillsWorksTitle">' + (isEn ? 'Hongmaple Works Matrix' : '鸿枫作品矩阵') + '</h2>' +
              '<p class="section-desc">' + (isEn ? 'Synced live from SCALE OS master data source — workflows, memory OS, plugins & AI apps.' : '数据源实时同步自主站 SCALE OS · 涵盖工作流、记忆 OS、插件套装与在线 AI 应用。') + '</p>' +
            '</div>' +
            '<a class="btn btn-sm btn-secondary" href="' + MASTER_ORIGIN + '/works" target="_blank" rel="noopener noreferrer">' + (isEn ? 'Master Works ↗' : '主站完整矩阵 ↗') + '</a>' +
          '</div>' +
          '<div class="fed-tabs">' +
            groups.map(function (g) {
              var c = g.id === 'all' ? items.length : items.filter(function (w) { return w.group === g.id; }).length;
              return '<button type="button" class="fed-tab' + (g.id === group ? ' is-active' : '') + '" data-sk-group="' + g.id + '">' + esc(g.label) + ' (' + c + ')</button>';
            }).join('') +
          '</div>' +
          '<div class="fed-works-grid">' +
            filtered.map(function (w) {
              var isSelf = mdc.isCurrentWork(w, 'maple-skills');
              var shot = w.screenshotUrl || (w.screenshot && w.screenshot.charAt(0) === '/' ? MASTER_ORIGIN + w.screenshot : '');
              return '<article class="fed-card' + (isSelf ? ' is-current' : '') + '">' +
                (shot ? '<div class="fed-card-shot"><img src="' + esc(shot) + '" alt="' + esc(w.screenshotAlt || w.name) + '" loading="lazy" decoding="async" onerror="this.parentElement.style.display=\'none\'"></div>' : '') +
                '<div class="fed-card-top">' +
                  '<span class="fed-badge' + (isSelf ? ' is-accent' : '') + '">' + esc(isSelf ? (isEn ? 'CURRENT SITE' : '当前站点') : (w.badge || w.group || '')) + '</span>' +
                  (w.githubUrl ? '<a class="mono" style="font-size:0.74rem;color:var(--ink-soft)" href="' + esc(w.githubUrl) + '" target="_blank" rel="noopener noreferrer">GitHub ↗</a>' : '') +
                '</div>' +
                '<h3>' + esc(w.name) + '</h3>' +
                '<p>' + esc(w.tagline || w.category || '') + '</p>' +
                '<div class="fed-card-foot">' +
                  (isSelf
                    ? '<span class="btn btn-sm btn-secondary">' + (isEn ? 'Current Site' : '当前所在站点') + '</span>'
                    : '<a class="btn btn-sm btn-primary" href="' + esc(w.siteUrl) + '" target="_blank" rel="noopener noreferrer">' + (isEn ? 'Visit Site ↗' : '访问官网 ↗') + '</a>') +
                  (w.githubUrl ? '<a class="btn btn-sm btn-secondary" href="' + esc(w.githubUrl) + '" target="_blank" rel="noopener noreferrer">' + (isEn ? 'Source' : '源码') + '</a>' : '') +
                '</div>' +
              '</article>';
            }).join('') +
          '</div>' +
        '</div>';
      host.querySelectorAll('[data-sk-group]').forEach(function (btn) {
        btn.addEventListener('click', function () { group = btn.getAttribute('data-sk-group') || 'all'; paint(); });
      });
    };
    return {
      update: function (payload) {
        if (payload && Array.isArray(payload.works) && payload.works.length) { items = payload.works; paint(); }
      },
      rerender: paint,
    };
  }

  function createFriendsRenderer(mdc) {
    var host = document.getElementById('friends');
    var list = [];
    var paint = function () {
      if (!host || !list.length) return;
      var isEn = getLang() === 'en';
      host.innerHTML =
        '<div class="container">' +
          '<div class="fed-head">' +
            '<div>' +
              '<p class="res-tag mono">FRIEND LINKS · SCALE OS SSOT</p>' +
              '<h2 id="skillsFriendsTitle">' + (isEn ? 'Friend Links' : '友情链接') + '</h2>' +
              '<p class="section-desc">' + (isEn ? 'Synced live from SCALE OS — sister projects & open-source ecosystem partners.' : '数据源实时同步自主站 SCALE OS · 同系作品与开源生态伙伴。') + '</p>' +
            '</div>' +
            '<a class="btn btn-sm btn-secondary" href="' + MASTER_ORIGIN + '/friends" target="_blank" rel="noopener noreferrer">' + (isEn ? 'Master Friends ↗' : '申请友链 / 主站 ↗') + '</a>' +
          '</div>' +
          '<div class="fed-friends-grid">' +
            list.map(function (f) {
              return '<article class="fed-card">' +
                '<div class="fed-card-top">' +
                  '<span class="fed-badge">' + esc(isEn ? (f.badgeEn || f.badge || 'Friend') : (f.badge || '友情链接')) + '</span>' +
                  '<span class="mono" style="font-size:0.72rem;color:var(--ink-faint)">' + esc(f.displayUrl || '') + '</span>' +
                '</div>' +
                '<h3><a href="' + esc(f.url) + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none;color:inherit">' + esc(f.name) + ' ↗</a></h3>' +
                '<p>' + esc(isEn ? (f.taglineEn || f.tagline || '') : (f.tagline || '')) + '</p>' +
                '<div class="fed-card-foot">' +
                  '<a class="btn btn-sm btn-secondary" href="' + esc(f.url) + '" target="_blank" rel="noopener noreferrer">' + (isEn ? 'Visit ↗' : '直达站点 ↗') + '</a>' +
                  (f.pluginUrl ? '<a class="btn btn-sm btn-secondary" href="' + esc(f.pluginUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(f.pluginLabel || (isEn ? 'Plugin' : '配套插件')) + ' ↗</a>' : '') +
                '</div>' +
              '</article>';
            }).join('') +
          '</div>' +
        '</div>';
    };
    return {
      update: function (payload) {
        if (!payload) return;
        list = mdc.filterFriendsForSubsite(payload, 'maple-skills');
        paint();
      },
      rerender: paint,
    };
  }

  document.addEventListener('DOMContentLoaded', function () {
    initMasterDropdown();
    var mdc = window.MapleDataClient;
    var noticeApi = mountLocalNotice(mdc);
    if (!mdc) return;

    var railApi = mountPartnerRail(mdc);
    var worksApi = createWorksRenderer(mdc);
    var friendsApi = createFriendsRenderer(mdc);
    var latestSponsors = null;

    var applySponsors = function (res) {
      if (!res || !res.data) return;
      latestSponsors = res.data;
      if (railApi) railApi.render(res.data);
      renderSponsorsSection(mdc, res.data);
      renderCommunityQr(mdc, res.data);
    };
    var fbS = mdc.getFallback('sponsors');
    if (fbS) applySponsors({ data: fbS });
    mdc.loadSponsors(applySponsors).then(function (r) { if (r && r.source !== 'fallback') applySponsors(r); });

    var fbW = mdc.getFallback('works');
    if (fbW) worksApi.update(fbW);
    mdc.loadWorks(function (r) { if (r && r.data) worksApi.update(r.data); })
      .then(function (r) { if (r && r.source !== 'fallback' && r.data) worksApi.update(r.data); });

    var fbF = mdc.getFallback('friends');
    if (fbF) friendsApi.update(fbF);
    mdc.loadFriends(function (r) { if (r && r.data) friendsApi.update(r.data); })
      .then(function (r) { if (r && r.source !== 'fallback' && r.data) friendsApi.update(r.data); });

    var langBtn = document.getElementById('langToggle');
    if (langBtn) {
      langBtn.addEventListener('click', function () {
        setTimeout(function () {
          if (noticeApi) noticeApi.rerender();
          if (railApi) railApi.rerender();
          if (latestSponsors) {
            renderSponsorsSection(mdc, latestSponsors);
            renderCommunityQr(mdc, latestSponsors);
          }
          worksApi.rerender();
          friendsApi.rerender();
        }, 0);
      });
    }
  });
})();

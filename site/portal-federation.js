/* Maple Skills — Native Engineering-Manual Portal Federation (Pure Data Layer v2.1)
 * - Unified Carousel Standard: Left/Right Arrows + <=5 Sliding Window Dots + Centered Text + Session Temp Dismiss
 * - Consumes ONLY Master SCALE OS data (Sponsors, Works Matrix, Friends, 3 Community QRs).
 * - Announcements are 100% Maple Skills local (from MAPLE_SKILLS_RELEASES).
 */
(function () {
  'use strict';

  function getMasterOrigin() {
    return (window.MapleDataClient && typeof window.MapleDataClient.getActiveMasterOrigin === 'function')
      ? window.MapleDataClient.getActiveMasterOrigin()
      : 'https://hongmaple.top';
  }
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
    if (!rail || !mdc || typeof mdc.mountUnifiedCarousel !== 'function') return null;

    var ctrl = null;
    var lastData = null;

    var render = function (payload) {
      if (!payload) return;
      lastData = payload;
      var lang = getLang();
      var builtSlides = mdc.buildSubsiteRailSlides(payload, {
        siteId: 'maple-skills',
        siteName: 'Maple Skills',
        lang: lang,
      }) || [];
      if (!builtSlides.length) return;
      if (!ctrl) {
        ctrl = mdc.mountUnifiedCarousel(rail, {
          palette: 'skills',
          role: 'sponsor',
          sticky: 'sticky',
          headerSelector: '.site-header',
          theme: 'auto',
          dismissible: false,
          lang: lang,
          ariaLabel: lang === 'en' ? 'Official site and sponsors' : '主站与首席赞助商轮播',
          slides: builtSlides,
        });
      } else {
        ctrl.update(builtSlides, { lang: lang });
      }
    };

    return { render: render, rerender: function () { if (lastData) render(lastData); } };
  }

  function mountLocalNotice(mdc) {
    var host = document.getElementById('skillsNoticeBar');
    if (!host || !mdc || typeof mdc.mountUnifiedCarousel !== 'function') return null;

    var ctrl = null;

    var buildItems = function () {
      var isEn = getLang() === 'en';
      var rel = window.MAPLE_SKILLS_RELEASES || {};
      var ver = rel.current || '1.3.0';
      var latest = Array.isArray(rel.changelog) && rel.changelog[0] ? rel.changelog[0] : null;
      var latestSummary = latest && (isEn ? latest.en && latest.en.summary : latest.zh && latest.zh.summary);

      var list = [
        {
          tag: 'v' + ver,
          name: isEn ? ('Maple Skills v' + ver + ' released') : ('Maple Skills v' + ver + ' 已发布'),
          copy: latestSummary || (isEn ? '11 zero-dep executable engineering skills.' : '11 项零依赖可执行工程技能，双宿主即装即验。'),
          href: '#changelog',
          cta: isEn ? 'Changelog' : '查看更新',
        },
        {
          tag: isEn ? 'AUDITS' : '门禁',
          name: isEn ? '8 offline static audit gates' : '内置 8 项离线静态门禁',
          copy: isEn ? 'R1-R13 release surface, frontend UX, backend & ops hygiene.' : 'R1–R13 发布面、去 AI 味前端、企业后端与全端运维统计。',
          href: '#catalog',
          cta: isEn ? 'Explore' : '查看技能',
        },
        {
          tag: isEn ? 'DUAL-TRACK' : '双轨协议',
          name: 'Community License v2.0',
          copy: isEn ? 'All 11 skills and docs are free for personal & commercial use.' : '全部 11 项技能与脚本免费开放，支持个人与企业商用。',
          href: '#community',
          cta: isEn ? 'License' : '了解协议',
        },
      ];
      var rmNow = rel.roadmap && Array.isArray(rel.roadmap.now) ? rel.roadmap.now : [];
      for (var i = 0; i < rmNow.length && list.length < 6; i++) {
        var r = rmNow[i];
        var loc = isEn ? r.en : r.zh;
        if (loc && loc.title) {
          list.push({
            tag: isEn ? 'ROADMAP' : '路线图',
            name: loc.title,
            copy: loc.desc || '',
            href: '#roadmap',
            cta: isEn ? 'Roadmap' : '路线图',
          });
        }
      }
      return mdc.buildSubsiteNoticeSlides(list, {
        lang: isEn ? 'en' : 'zh',
        sponsorGuide: {
          href: '#sponsors',
          name: '品牌与生态合作',
          nameEn: 'Sponsor & Partner Slot',
          copy: '面向优质 AI 与开发者工具开放品牌合作席位，查看合作详情',
          copyEn: 'Brand & partner placements open for AI & developer tools',
          cta: '前往合作区',
          ctaEn: 'Sponsors',
        },
        aboutGuide: {
          href: '#community',
          name: 'Maple Skills · 社区与授权',
          nameEn: 'Maple Skills · Community & License',
          copy: '加入微信交流群与知识星球「枫琳 Agent 社群」，查看开源双轨协议',
          copyEn: 'Join WeChat group, Knowledge Planet & read dual-track license',
          cta: '加入社区',
          ctaEn: 'Community',
        },
      });
    };

    var render = function () {
      var lang = getLang();
      var slides = buildItems();
      if (!ctrl) {
        ctrl = mdc.mountUnifiedCarousel(host, {
          palette: 'skills',
          role: 'notice',
          sticky: false,
          theme: 'auto',
          dismissible: false,
          lang: lang,
          ariaLabel: lang === 'en' ? 'Sponsors, community & Maple Skills notices' : '赞助入口、社区与站内公告轮播',
          slides: slides,
        });
      } else {
        ctrl.update(slides, { lang: lang });
      }
    };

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
            '<p class="res-tag mono">' + (isEn ? 'SPONSORS & PARTNERS' : '生态伙伴') + '</p>' +
            '<h2 id="skillsSponsorsTitle">' + (isEn ? 'Sponsors & Partners' : '赞助商与生态伙伴') + '</h2>' +
            '<p class="section-desc">' + (isEn ? 'Selected AI and developer ecosystem partners. Independent from open-source licensing and technical reviews.' : '精选优质 AI 与开发者生态合作伙伴，绝不影响开源协议与技术评审。') + '</p>' +
          '</div>' +
          '<a class="btn btn-sm btn-secondary" href="' + getMasterOrigin() + '/sponsors" target="_blank" rel="noopener noreferrer">' + (isEn ? 'Become a Sponsor ↗' : '赞助与合作说明 ↗') + '</a>' +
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
        '<p class="fed-disclosure">' + (isEn ? 'Partner links are clearly distinguished. External services are provided by their respective platforms and never affect open-source features.' : '生态合作外链均已清晰区分，外部服务由对应平台提供，不影响本项目全部开源能力。') + '</p>' +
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
          '<div><strong>' + (isEn ? 'WeChat Tech Group' : '微信技术交流群') + '</strong><small>' + (isEn ? 'Scan to join for frontend & agent engineering discussions' : '扫码加入交流前端规范与 Agent 工程实践') + '</small></div>' +
        '</div>' +
        '<div class="fed-qr-item">' +
          '<span class="fed-qr-frame"><img id="skillsFedZsxqQr" alt="' + (isEn ? 'Knowledge Planet QR' : '知识星球「枫琳 Agent 社群」二维码') + '" decoding="async" /></span>' +
          '<div><strong>' + (isEn ? 'Knowledge Planet · Fenglin' : '知识星球 · 枫琳 Agent 社群') + '</strong><small>' + (isEn ? 'Deep-dive agent architecture & source discussions' : '夏韵鸿峰 · 深度工程实战与源码交流') + '</small></div>' +
        '</div>' +
        '<div class="fed-qr-item">' +
          '<span class="fed-qr-frame"><img id="skillsFedPubQr" alt="' + (isEn ? 'WeChat Official Account QR' : '微信公众号「鸿枫技术栈」二维码') + '" decoding="async" /></span>' +
          '<div><strong>' + (isEn ? 'WeChat Official · Hongfeng' : '微信公众号 · 鸿枫技术栈') + '</strong><small>' + (isEn ? 'Engineering field notes & release updates' : '关注获取工程治理文章与版本更新') + '</small></div>' +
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
              '<p class="res-tag mono">' + (isEn ? 'WORKS MATRIX' : '作品矩阵') + '</p>' +
              '<h2 id="skillsWorksTitle">' + (isEn ? 'Hongmaple Works Matrix' : '鸿枫作品矩阵') + '</h2>' +
              '<p class="section-desc">' + (isEn ? 'Works across workflows, memory systems, plugin suites & online AI apps.' : '涵盖工作流、记忆系统、插件套装与在线 AI 应用的产品矩阵。') + '</p>' +
            '</div>' +
            '<a class="btn btn-sm btn-secondary" href="' + getMasterOrigin() + '/works" target="_blank" rel="noopener noreferrer">' + (isEn ? 'All Works ↗' : '查看完整矩阵 ↗') + '</a>' +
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
              var shot = w.screenshotUrl ? mdc.rewriteMasterOrigin(w.screenshotUrl) : (w.screenshot && w.screenshot.charAt(0) === '/' ? getMasterOrigin() + w.screenshot : '');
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
              '<p class="res-tag mono">' + (isEn ? 'FRIEND LINKS' : '友情链接') + '</p>' +
              '<h2 id="skillsFriendsTitle">' + (isEn ? 'Friend Links' : '友情链接') + '</h2>' +
              '<p class="section-desc">' + (isEn ? 'Sister projects & open-source ecosystem partners.' : '精选同系作品与开源生态伙伴站点。') + '</p>' +
            '</div>' +
            '<a class="btn btn-sm btn-secondary" href="' + getMasterOrigin() + '/friends" target="_blank" rel="noopener noreferrer">' + (isEn ? 'All Friends ↗' : '申请友链 / 主站 ↗') + '</a>' +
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

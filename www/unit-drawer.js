/* ============================================================
   武将情报抽屉 · unit-drawer.js
   战斗页点击底部左侧武将信息条（头像 / 姓名 / 攻防数值整块）后从右侧滑出详情。
   数据复用游戏自身填充的 #unitIntel 字段，不改动战斗规则。
   ============================================================ */
(function () {
  'use strict';

  if (document.getElementById('unitDrawer')) return;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }
  function byId(id) {
    return document.getElementById(id);
  }
  function txt(id) {
    var n = byId(id);
    return n ? String(n.textContent || '').replace(/\s+/g, ' ').trim() : '';
  }
  function pct(styleWidth) {
    var w = String(styleWidth || '0');
    return /%$/.test(w) ? w : '0%';
  }

  var root = document.documentElement;
  var drawer = null, panel = null, body = null;
  var portraitBox = null, nameEl = null, sideEl = null, kindEl = null;
  var tagsEl = null, statsEl = null, metersEl = null, noteEl = null;
  var skillList = null, skillNext = null, treasureList = null, guardEl = null;
  var minionIntelEl = null;

  function build() {
    if (drawer) return;
    drawer = el('div', 'unit-drawer');
    drawer.id = 'unitDrawer';
    drawer.hidden = true;

    var back = el('div', 'ud-backdrop');
    back.setAttribute('data-ud-close', '1');
    panel = el('aside', 'ud-panel');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', '武将详情');

    var close = el('button', 'ud-close', '\u00D7');
    close.type = 'button';
    close.setAttribute('aria-label', '关闭武将详情');
    close.setAttribute('data-ud-close', '1');
    panel.appendChild(close);

    body = el('div', 'ud-body');

    // ---- 头像 + 名称行 ----
    var hero = el('section', 'ud-hero');
    portraitBox = el('div', 'ud-portrait');
    guardEl = el('span', 'ud-guard', '盾');
    guardEl.hidden = true;
    portraitBox.appendChild(guardEl);

    var ident = el('div', 'ud-identity');
    var titleLine = el('div', 'ud-titleline');
    sideEl = el('span', 'ud-side blue', '我军');
    nameEl = el('h3', 'ud-name', '\u2014');
    titleLine.appendChild(sideEl);
    titleLine.appendChild(nameEl);
    kindEl = el('p', 'ud-kind', '');
    tagsEl = el('div', 'ud-tags');
    ident.appendChild(titleLine);
    ident.appendChild(kindEl);
    ident.appendChild(tagsEl);
    hero.appendChild(portraitBox);
    hero.appendChild(ident);
    body.appendChild(hero);

    // ---- 能力 / 状态 / 技能 / 宝物，去掉所有标题行 ----
    statsEl = el('div', 'ud-stats');
    body.appendChild(statsEl);

    metersEl = el('div', 'ud-meters');
    body.appendChild(metersEl);

    noteEl = el('p', 'ud-note', '');
    body.appendChild(noteEl);

    skillList = el('ul', 'ud-list');
    skillNext = el('p', 'ud-next', '');
    skillNext.hidden = true;
    body.appendChild(skillList);
    body.appendChild(skillNext);

    treasureList = el('ul', 'ud-list');
    body.appendChild(treasureList);

    // 小兵辅助情报（类别特点 / 属性应对），仅查到配置时显示
    minionIntelEl = el('div', 'ud-minion-intel');
    minionIntelEl.hidden = true;
    body.appendChild(minionIntelEl);

    panel.appendChild(body);
    drawer.appendChild(back);
    drawer.appendChild(panel);
    (document.body || root).appendChild(drawer);
  }

  function dd(index) {
    var all = document.querySelectorAll('#selectionStats dd');
    return all && all[index] ? String(all[index].textContent || '').trim() : '\u2014';
  }

  function stat(label, value) {
    var box = el('div', 'ud-stat');
    box.appendChild(el('i', null, label));
    box.appendChild(el('b', null, value || '\u2014'));
    return box;
  }

  function meter(label, value, kind, width) {
    var wrap = el('div', 'ud-meter');
    var h = el('div', 'ud-meter-head');
    h.appendChild(el('span', null, label));
    h.appendChild(el('b', null, value || '\u2014'));
    var bar = el('div', 'ud-bar' + (kind ? ' ' + kind : ''));
    var fill = el('i');
    fill.style.width = pct(width);
    bar.appendChild(fill);
    wrap.appendChild(h);
    wrap.appendChild(bar);
    return wrap;
  }

  function fillPortrait(name) {
    portraitBox.replaceChildren(guardEl);
    var img = null;
    try {
      if (typeof window.__nzOfficerPortrait === 'function') {
        var src = window.__nzOfficerPortrait({ name: name });
        if (src) {
          img = el('img');
          img.alt = '';
          img.onerror = function () {
            if (img && img.parentNode) img.parentNode.replaceChild(el('span', 'ud-fallback', name.charAt(0)), img);
          };
          img.src = src;
          portraitBox.insertBefore(img, guardEl);
        }
      }
    } catch (e) { img = null; }
    if (!img) portraitBox.insertBefore(el('span', 'ud-fallback', name ? name.charAt(0) : '?'), guardEl);
  }

  function cloneList(target, source, emptyText) {
    target.replaceChildren();
    var items = source ? source.querySelectorAll('li') : [];
    if (!items.length) {
      target.appendChild(el('li', 'ud-empty', emptyText));
      return;
    }
    for (var i = 0; i < items.length; i++) {
      var li = el('li');
      li.innerHTML = items[i].innerHTML;
      // 描述压成一行，完整文字留在 title 里，避免占据高度
      var p = li.querySelector('p');
      if (p) {
        var d = String(p.textContent || '').replace(/\s+/g, ' ').trim();
        if (d) li.title = d;
        p.parentNode.removeChild(p);
      }
      target.appendChild(li);
    }
  }

  var EL_NAMES = {
    fire: '\u706B', ice: '\u51B0', thunder: '\u96F7',
    explosion: '\u7206', poison: '\u6BD2'
  };

  function bossConfig(name) {
    var api = window.__nzSGStages;
    return api && typeof api.boss === 'function' ? api.boss(name) : null;
  }

  // BOSS 也走普通武将那一套框架：名称下方的系别、四宫格、战况、列表。
  // 只是把这几格的内容替换成 BOSS 的属性 / 特点 / 被克制关系，不新增任何按钮或区块。
  function applyBossIntel(name, enemy) {
    var cfg = enemy ? bossConfig(name) : null;
    if (panel) panel.classList.toggle('ud-boss', !!cfg);
    noteEl.classList.toggle('is-boss', !!cfg);
    if (!cfg) return;

    var attr = String(cfg.attr || '');
    var sep = attr.indexOf('\u00B7');
    var genre = (sep >= 0 ? attr.slice(0, sep) : attr).trim() || '\u2014';
    var elem = (sep >= 0 ? attr.slice(sep + 1) : '').trim() || '\u2014';

    kindEl.textContent = attr || '\u2014';

    statsEl.replaceChildren();
    statsEl.appendChild(stat('\u7CFB', genre));
    statsEl.appendChild(stat('\u5C5E', elem));
    statsEl.appendChild(stat('\u5F31', cfg.weakness ? (EL_NAMES[cfg.weakness] || cfg.weakness) : '\u65E0'));
    statsEl.appendChild(stat('\u578B', 'BOSS'));

    noteEl.textContent = cfg.traits && cfg.traits.length ? cfg.traits.join('\uFF1B') : '\u2014';

    treasureList.replaceChildren();
    var li = el('li', 'ud-boss-counter');
    li.appendChild(el('b', null, '\u88AB\u514B\u4E8E / \u5E94\u5BF9\uFF1A'));
    li.appendChild(document.createTextNode(cfg.counter || '\u2014'));
    treasureList.appendChild(li);
  }

  // 小兵辅助情报：类别特点 / 应对提示（例如藤甲兵受火属性伤害加倍）。
  // 数据来自统一配置，只做展示，不改动任何战斗规则。
  function applyMinionIntel(name, show) {
    if (!minionIntelEl) return;
    minionIntelEl.replaceChildren();
    if (!show) { minionIntelEl.hidden = true; return; }
    var api = window.__nzSGStages;
    var cfg = api && typeof api.minion === 'function' ? api.minion(name) : null;
    if (!cfg) { minionIntelEl.hidden = true; return; }
    minionIntelEl.hidden = false;

    var head = el('div', 'ud-mi-head');
    head.appendChild(el('b', null, name));
    head.appendChild(el('span', null, cfg.attr || '\u2014'));
    minionIntelEl.appendChild(head);

    if (cfg.traits && cfg.traits.length) {
      var tl = el('ul', 'ud-mi-list');
      cfg.traits.forEach(function (t) { tl.appendChild(el('li', null, t)); });
      minionIntelEl.appendChild(tl);
    }
    if (cfg.counter) {
      var c = el('p', 'ud-mi-counter');
      c.appendChild(el('b', null, '\u5E94\u5BF9\uFF1A'));
      c.appendChild(document.createTextNode(cfg.counter));
      minionIntelEl.appendChild(c);
    }
  }

  function render() {
    var name = txt('unitName');
    if (!name) return false;

    // 三国战纪：详情只保留头像 / 名称 / 等级 / 技能，其余一律隐藏（mode-gated）
    var isStory = document.documentElement.classList.contains('sanguo-mode');
    if (panel) panel.classList.toggle('ud-story', isStory);

    fillPortrait(name);
    nameEl.textContent = name;

    var sideText = txt('unitSide');
    var enemy = /敌|red|\u66f9\u64cd/.test(sideText);
    sideEl.textContent = sideText || (enemy ? '敌军' : '我军');
    sideEl.className = 'ud-side ' + (enemy ? 'red' : 'blue');

    kindEl.textContent = txt('unitKind');
    tagsEl.replaceChildren();
    var lv = txt('range');
    if (lv) {
      var level = el('span', 'ud-tag level', 'Lv. ' + lv);
      tagsEl.appendChild(level);
    }
    var state = txt('unitState');
    if (state) tagsEl.appendChild(el('span', 'ud-tag', state));
    var bossCfg = enemy ? bossConfig(name) : null;
    if (bossCfg) tagsEl.appendChild(el('span', 'ud-tag boss', 'BOSS'));
    var guard = byId('portraitGuard');
    guardEl.hidden = !(guard && !guard.hidden);

    statsEl.replaceChildren();
    statsEl.appendChild(stat('武', dd(0)));
    statsEl.appendChild(stat('智', dd(1)));
    statsEl.appendChild(stat('攻', dd(2)));
    statsEl.appendChild(stat('防', dd(3)));

    var hpBar = byId('hpbar'), expBar = byId('expbar'), mpBar = byId('mpbar');
    metersEl.replaceChildren();
    metersEl.appendChild(meter('兵力', txt('hp'), '', hpBar && hpBar.style.width));
    metersEl.appendChild(meter('经验', txt('experience'), 'exp', expBar && expBar.style.width));
    metersEl.appendChild(meter(document.documentElement.classList.contains('sanguo-mode') ? '怒气' : '计谋', txt('mpValue'), 'mp', mpBar && mpBar.style.width));

    // 攻防已在上方四宫格展示，战况里只留地形与状态
    noteEl.textContent = (txt('condition') || '\u6682\u65e0\u6218\u51b5')
      .replace(/\s*\xB7\s*\u653B\s*\d+\s*\/\s*\u9632\s*\d+/, '');

    cloneList(skillList, byId('knownSkills'), '\u6682\u65e0\u8ba1\u8c0b');
    var next = byId('nextSkill');
    var nextText = next && !next.hidden ? txt('nextSkill') : '';
    skillNext.textContent = nextText;
    skillNext.hidden = !nextText;

    cloneList(treasureList, byId('knownTreasures'), '\u6682\u65e0\u5b9d\u7269');

    // 最后覆盖：BOSS 用同一套框架展示属性 / 特点 / 被克制关系
    applyBossIntel(name, enemy);
    // 小兵（非 BOSS 敌军）在详情里补充类别特点 / 应对提示
    applyMinionIntel(name, enemy && !bossCfg);

    body.scrollTop = 0;
    return true;
  }

  function open() {
    build();
    if (!render()) return;
    drawer.hidden = false;
    void drawer.offsetWidth; // 触发滑入动画
    drawer.classList.add('is-open');
    try { panel.focus && panel.focus({ preventScroll: true }); } catch (e) {}
  }

  function close() {
    if (!drawer || drawer.hidden) return;
    drawer.classList.remove('is-open');
    window.setTimeout(function () {
      if (drawer && !drawer.classList.contains('is-open')) drawer.hidden = true;
    }, 280);
  }

  document.addEventListener('click', function (e) {
    if (!(e.target instanceof Element)) return;

    if (e.target.closest('[data-ud-close]')) {
      close();
      return;
    }
    if (!document.body.classList.contains('battle-page')) return;

    // 点击底部左侧整块武将信息条（头像/姓名/攻防）打开详情；
    // 不拦截地图棋子点击，避免和移动/攻击/计谋菜单冲突
    var trigger = e.target.closest(
      '.selection-summary, .nz-bar-unit, .nz-officer-avatar, .nz-officer-name, #selectionName, #selectionStats'
    );
    if (trigger) open();
  }, false);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close();
  }, false);

  // 供其它脚本显式打开/关闭详情（例如三国战纪点击头像或名字）
  window.__nzUnitDrawer = { open: open, close: close };
})();

/* 三国战纪 · 入口、关卡选择与选将（仅在战略地图 index.html 加载） */
(function () {
  'use strict';
  var BRIDGE = window.__sanguoBridge;
  if (!BRIDGE) return;

  // 全 8 关配置来自统一配置脚本；关卡选择界面已放开全部关卡，方便直接选关测试。
  var CFG = window.__nzSGStages;
  var STAGES = CFG ? CFG.LEVELS.map(function (s) {
    return { id: s.id, name: s.name, desc: s.desc };
  }) : [];
  // 三国战纪专属 8 名武将：完全独立的一套固定数据，不再从当前存档时期的武将库按姓名查找。
  // 这样任何时期进入都是固定的 8 人，不会出现因时期缺人而只剩 7 人的情况。
  // id/force/iq 取时期5标准数据；skill 为该武将固有技能 id（与军演时期5技能表一致）。
  var WHITE = [
    { name: '诸葛亮', arm: 5, key: 'zhugeliang', id: 157, force: 26,  iq: 100, skill: 32 },
    { name: '关羽',   arm: 4, key: 'guanyu',     id: 89,  force: 106, iq: 81,  skill: 33 },
    { name: '张飞',   arm: 1, key: 'zhangfei',   id: 90,  force: 107, iq: 67,  skill: 34 },
    { name: '赵云',   arm: 0, key: 'zhaoyun',    id: 166, force: 98,  iq: 87,  skill: 35 },
    { name: '马超',   arm: 0, key: 'machao',     id: 57,  force: 101, iq: 53,  skill: 36 },
    { name: '黄忠',   arm: 2, key: 'huangzhong', id: 179, force: 93,  iq: 57,  skill: 37 },
    { name: '张辽',   arm: 2, key: 'zhangliao',  id: 22,  force: 93,  iq: 82,  skill: 44 },
    { name: '貂蝉',   arm: 6, key: 'diaocan',    id: 308, force: 28,  iq: 85,  skill: 64 }
  ];
  var MAX_PICK = 4;
  var PROGRESS_KEY = 'sanguo-pixel-story-progress-v1';
  var picked = [];       // 存姓名，跨时期稳定
  var dlg = null;
  var phase = 'stage';   // stage=选关卡，hero=选武将
  var stageId = 1;

  // ---------- 通关进度（独立于游戏存档，避免被状态归一化剥离） ----------
  function readProgress() {
    var p = { cleared: [], items: [] };
    try {
      var raw = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}');
      if (raw && Array.isArray(raw.cleared)) p.cleared = raw.cleared.map(Number).filter(function (n) { return n > 0; });
      if (raw && Array.isArray(raw.items)) p.items = raw.items.filter(function (k) { return typeof k === 'string'; });
    } catch (e) { /* 存储不可用时按新进度处理 */ }
    return p;
  }
  function writeProgress(p) {
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(p)); } catch (e) { /* 忽略 */ }
  }
  function stageById(id) {
    return STAGES.filter(function (s) { return s.id === id; })[0] || STAGES[0];
  }
  function itemLabel(key) {
    var names = {
      doll: '傀儡娃娃', cloak: '鱼鬣衣', yitian: '倚天剑', qinggang: '青缸剑',
      ganjiang: '干将剑', taia: '太阿剑', sleeve: '袖箭',
      hammer: '雷神锤', heshibi: '和氏璧', jiujie: '九节杖'
    };
    return names[key] || key;
  }

  function el(tag, text, cls) {
    var n = document.createElement(tag);
    if (text !== undefined && text !== null) n.textContent = String(text);
    if (cls) n.className = cls;
    return n;
  }
  function btn(text, fn, cls) {
    var b = el('button', text, cls);
    b.type = 'button';
    b.onclick = fn;
    return b;
  }

  function build() {
    dlg = window.BattleLoading.createDialog();
    dlg.className = 'civic-dialog drill-dialog sanguo-story-dialog';
    document.querySelector('.game').append(dlg);
  }

  function render() {
    var st = BRIDGE.S();
    var inner = el('div', null, 'civic-inner');
    dlg.replaceChildren(inner);

    // 顶部标题栏与关闭按钮已去掉：两个阶段都不生成顶部栏，选将阶段铺满全屏。
    if (phase === 'stage') {
      dlg.classList.remove('sanguo-pick-full');
      dlg.removeAttribute('aria-labelledby');
    } else {
      dlg.classList.add('sanguo-pick-full');
      dlg.removeAttribute('aria-labelledby');
    }

    if (st.war || st.drill || st.ending || st.pendingSuccession) {
      inner.append(el('p', '请先结束当前出征、军演或处理君主与战局结局，再进入三国战纪。'));
      return;
    }

    var progress = readProgress();
    if (phase === 'stage') renderStages(inner, progress);
    else renderHeroes(inner, st, progress);
  }

  // ---------- 第一步：关卡选择 ----------
  function renderStages(inner, progress) {
    inner.append(el('p', '先选择关卡，再选择出战武将。', 'month-explain'));
    inner.append(el('p', '闯关进度：已通关 ' + progress.cleared.length + ' / ' + STAGES.length + ' 关（测试模式：全部关卡已开放，可任意选择）', 'sanguo-progress-line'));

    // 测试模式：不再只显示「下一关」，全部关卡一次列出，任意点击即可进入选将。
    // 已通关的关卡加标记，方便区分；进度本身仍保留，不影响通关后继续闯关的逻辑。
    var grid = el('div', null, 'sanguo-stage-grid');
    STAGES.forEach(function (s) {
      var card = el('button', null, 'sanguo-stage-card');
      card.type = 'button';
      card.append(el('strong', '第' + s.id + '关 · ' + s.name));
      card.append(el('small', s.desc));
      if (progress.cleared.indexOf(s.id) >= 0) {
        card.classList.add('is-cleared');
        card.append(el('em', '已通关', 'sanguo-stage-cleared'));
      }
      card.onclick = function () {
        stageId = s.id;
        picked = [];
        phase = 'hero';
        if (BRIDGE && BRIDGE.sfxLoop) BRIDGE.sfxLoop('ui-sanguo-hero-select-v2.mp3', 0.7);
        render();
      };
      grid.append(card);
    });
    inner.append(grid);

    if (progress.items.length) {
      inner.append(el('p', '可继承道具：' + progress.items.map(itemLabel).join('、'), 'sanguo-carry-line'));
    }

    var actions = el('div', null, 'drill-actions');
    actions.append(btn('重置进度', function () {
      if (window.confirm('确定重置三国战纪通关进度？')) {
        writeProgress({ cleared: [], items: [] });
        if (BRIDGE && BRIDGE.sfxStopLoop) BRIDGE.sfxStopLoop();
        picked = [];
        stageId = 1;
        phase = 'stage';
        render();
      }
    }, 'secondary'));
    // 底部关闭按钮已去掉；选将阶段的返回按钮保留，dialog 仍可用 Esc 关闭。
    inner.append(actions);
  }

  // ---------- 第二步：选将 ----------
  function renderHeroes(inner, st, progress) {
    // 选将界面极简化：顶部标题/返回按钮、已选计数等提示全部去掉，只留 8 张头像；
    // 返回按钮只放在右下角，开始闯关按钮保留。
    // 选将界面极简化：只保留 8 张头像供选择，名字作小字标注，其余说明文字全部去掉。
    var grid = el('div', null, 'sanguo-pick-grid');
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', '选择武将');

    WHITE.forEach(function (w) {
      var card = el('button', null, 'sanguo-pick-card');
      card.type = 'button';
      var on = picked.indexOf(w.name) >= 0;
      card.classList.toggle('is-picked', on);
      // 头像图（与战斗场景同一套资源，带缓存版本避免旧图残留）
      var img = document.createElement('img');
      img.className = 'sanguo-pick-avatar';
      img.src = 'assets/sanguo-' + w.key + '-head.png?v=gy17';
      img.alt = w.name;
      img.draggable = false;
      img.loading = 'eager';
      card.append(img);
      card.append(el('span', w.name, 'sanguo-pick-name'));
      card.title = w.name;
      card.setAttribute('aria-label', w.name);
      card.setAttribute('aria-pressed', on ? 'true' : 'false');
      card.onclick = function () {
        var i = picked.indexOf(w.name);
        if (i >= 0) picked.splice(i, 1);
        else {
          // 已满 4 人时顶掉最早选中的那位（picked 按选中顺序追加，shift 即第一个）
          if (picked.length >= MAX_PICK) picked.shift();
          picked.push(w.name);
          if (BRIDGE && BRIDGE.sfx) {
            var __pickSfx = w.name === '关羽' ? 'ui-sanguo-hero-pick-guanyu-v1.mp3'
              : w.name === '张飞' ? 'ui-sanguo-hero-pick-zhangfei-v1.mp3'
              : w.name === '诸葛亮' ? 'ui-sanguo-hero-pick-zhugeliang-v1.mp3'
              : w.name === '貂蝉' ? 'ui-sanguo-hero-pick-diaochan-v1.mp3'
              : w.name === '马超' ? 'ui-sanguo-hero-pick-machao-v1.mp3'
              : w.name === '黄忠' ? 'ui-sanguo-hero-pick-huangzhong-v1.mp3'
              : w.name === '赵云' ? 'ui-sanguo-hero-pick-zhaoyun-v1.mp3'
              : w.name === '张辽' ? 'ui-sanguo-hero-pick-zhangliao-v1.mp3'
              : 'ui-sanguo-hero-pick-v1.mp3';
            BRIDGE.sfx(__pickSfx, 0.7);
          }
        }
        render();
      };
      grid.append(card);
    });
    inner.append(grid);

    // 底部操作：开始闯关保留；返回按钮只放在右下角，不再有其它按钮或提示文字。
    var actions = el('div', null, 'drill-actions');
    var backBtn = btn('返回', function () { if (BRIDGE && BRIDGE.sfxStopLoop) BRIDGE.sfxStopLoop(); phase = 'stage'; picked = []; render(); }, 'secondary sanguo-pick-back');
    var startBtn = btn('开始闯关', start, 'command-confirm');
    startBtn.disabled = picked.length < 1;
    actions.append(startBtn, backBtn);
    inner.append(actions);
  }

  function start() {
    var st = BRIDGE.S();
    if (st.war || st.drill || st.ending || st.pendingSuccession) { BRIDGE.notify('当前有其他战局，请先处理。'); return; }
    if (!picked.length || picked.length > MAX_PICK) { BRIDGE.notify('请选择 1 至 4 名武将。'); return; }

    var stage = stageById(stageId);
    var progress = readProgress();

    // 三国战纪专用小地图：16×10。地图场景（地形+主题）按关卡配置，前 3 关全平原。
    var lvCfg = CFG ? CFG.level(stage.id) : null;
    var mapKind = lvCfg ? lvCfg.map : 'plain';
    var map = {
      key: 'sanguo-stage-' + stage.id + '-map',
      name: stage.name,
      theme: (lvCfg && lvCfg.theme) || 'classic',
      width: 16,
      height: 10,
      tiles: [],
      blue: [],
      red: []
    };
    if (CFG && CFG.tiles && mapKind && mapKind !== 'plain') {
      map.tiles = CFG.tiles(mapKind);
    } else {
      for (var y = 0; y < map.height; y++) {
        var row = [];
        for (var x = 0; x < map.width; x++) row.push(1); // 1=平原
        map.tiles.push(row);
      }
    }
    // 我方武将集中在地图中部偏左竖排
    [3, 4, 5, 6].forEach(function (yy) { map.blue.push({ x: 5, y: yy }); });

    var units = [];
    picked.forEach(function (pname, i) {
      var white = WHITE.filter(function (w) { return w.name === pname; })[0];
      if (!white) return;
      // 三国战纪专属固定武将模板，取自 writing 好的 WHITE 数据，与当前时期武将库完全解耦。
      var tpl = {
        id: white.id, name: white.name, force: white.force, iq: white.iq,
        level: 1, armType: white.arm, equip: [0, 0]
      };
      var u = BRIDGE.mk(st, tpl, 'blue', map.blue[i % map.blue.length], i);
      u.rage = 0;
      u.sanguoHero = true;
      u.sourceName = pname;               // 记录所选姓名，战斗侧据此判断属性/阵营
      // 固有技能（时期无关）：手动写入，避免依赖时期5的 officerSkill 映射
      u.officerSkill = white.skill;
      // 撞击技能放入 specialSkill 槽位
      u.specialSkill = 900;
      units.push(u);
    });
    if (!units.length) { BRIDGE.notify('所选武将数据无效，请重选。'); return; }

    var warId = 'sanguo-story-' + Date.now();
    var battle = {
      mode: 'drill',
      drillMap: JSON.parse(JSON.stringify(map)),
      periodId: st.periodId,
      version: 2,
      rulesVersion: 'bbk-20260223',
      campaignWarId: warId,
      round: 1,
      side: 'blue',
      winner: null,
      resultReason: '',
      seed: st.seed || 1,
      weather: 1,
      food: { blue: 65535, red: 65535 },
      attacker: 'blue',
      leader: units[0].id,
      units: units,
      log: ['三国战纪 · ' + stage.name + '：' + stage.desc],
      // 本关专用标记
      sanguoStage1: true,
      sanguoLevel: stage.id,
      sanguoStage: 0,
      __nzAlwaysSunny: true,
      // 第一关不带道具；后续关卡继承上一关未用完的道具
      sanguoItems: stage.id === 1 ? [] : progress.items.slice(),
      sanguoRageMax: 3,
      sanguoBashHits: 0
    };
    var wrap = JSON.parse(JSON.stringify(st));
    wrap.drill = {
      id: warId,
      stageId: map.key,
      // 关卡全名由 app.js 拼成 ar().name + " · " + drillMap.name；
      // 这里只留 "三国战纪"，与 drillMap.name 拼出唯一的完整名，避免重复两次
      name: '三国战纪',
      officerIds: units.map(function (u) { return u.sourceId; }),
      rewards: { force: 0, iq: 0 },
      battle: battle
    };
    wrap.war = null;

    // 与军演相同的准备流程（结构化克隆 + 装备表注册）
    try { wrap = BRIDGE.prepare(wrap); } catch (e) { BRIDGE.notify('状态准备失败。'); return; }
    if (!wrap.drill || !wrap.drill.battle) { BRIDGE.notify('闯关数据丢失，请重试。'); return; }

    // 直接写入交存档并跳转（不经过军演的 lo() 校验，避免其剥离 drill 字段）
    var handoff = warId + '-' + Date.now();
    try {
      localStorage.setItem('sanguo-pixel-battle-handoff-' + handoff, JSON.stringify(wrap));
      sessionStorage.setItem('sanguo-pixel-battle-handoff', JSON.stringify(wrap));
    } catch (e) { BRIDGE.notify('浏览器存储不可用，无法进入战斗。'); return; }

    if (BRIDGE && BRIDGE.sfxStopLoop) BRIDGE.sfxStopLoop();
    dlg.close();
    BRIDGE.ready();
    location.replace('battle.html?campaign=1&handoff=' + encodeURIComponent(handoff) + '&drill=1');
  }

  window.SanguoMenu = {
    open: function () {
      if (BRIDGE && BRIDGE.sfxStopLoop) BRIDGE.sfxStopLoop();
      if (!dlg) build();
      picked = [];
      stageId = 1;
      phase = 'stage';
      render();
      dlg.showModal();
    }
  };
})();

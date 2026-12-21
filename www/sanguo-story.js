/* 三国战纪 · 第一关「截江救阿斗」战斗逻辑
 * 依赖 app.js 在内部埋点调用 window.SanguoStory.*
 * 仅在 state.sanguoStage1 为真时生效，不影响军演/主线。
 */
(function () {
  'use strict';
  var B = window.__sanguoBattle;
  if (!B) return;

  var S = null;          // 当前战斗状态
  var started = false;
  var level = 1;         // 当前关卡编号（1=截江救阿斗，2=定军斩夏侯）
  var hud = {};
  var itemMenu = null;
  var pendingItem = null;
  var tipTimer = 0;
  var dropQueue = [];        // 待展示的道具掉落 names，聚合后一次性弹窗
  var dropDlg = null;        // 掉落确定弹窗单例
  var dropFlushTimer = 0;    // 合并同一结算帧内的多次掉落

  // 属性：招式与道具
  var SKILL_ELEMENT = { 28: 'fire', 46: 'ice', 64: 'ice', 44: 'thunder' };
  var ITEMS = {
    doll:   { name: '傀儡娃娃', desc: '全场敌军魅惑 1 回合' },
    cloak:  { name: '鱼鬣衣',   desc: '指定一名我方武将隐身，敌军无法对其攻击或施法', icon: 'assets/item-cloak.png' },
    yitian: { name: '倚天剑',   desc: '火属性武器', el: 'fire' },
    qinggang:{ name: '青缸剑',  desc: '冰属性武器', el: 'ice' },
    ganjiang:{ name: '干将剑',  desc: '电属性武器', el: 'thunder' },
    taia:   { name: '太阿剑',   desc: '爆属性武器', el: 'explosion' },
    sleeve: { name: '袖箭',     desc: '直线穿透投掷（本关简化为远程打击）' },
    hammer: { name: '雷神锤',   desc: '雷属性强化，对重装特攻', el: 'thunder' },
    heshibi:{ name: '和氏璧',   desc: '剧情宝物，火属性伤害减半' },
    jiujie: { name: '九节杖',   desc: '地面生成毒云，持续掉血' },
    zhangling: { name: '张陵剑', desc: '爆属性武器，无视闪避造成固定伤害', el: 'explosion', icon: 'assets/item-zhangling.png' },
    zhaonan: { name: '招安状',   desc: '全场敌军下回合无法行动，原地待命，不攻击不放技能' },
    jitui:   { name: '鸡腿',     desc: '指定一名我方武将，恢复其 1/3 最大兵力' },
    rendun:  { name: '人遁书',   desc: '指定一名我方武将，原地生成火柱 3 回合，每回合末灼烧九宫格敌军' },
    fantuan: { name: '饭团',     desc: '指定一名我方武将，恢复其 1/4 最大兵力', icon: 'assets/item-fantuan.png' },
    huoyandan: { name: '火焰弹', desc: '对全场敌军造成一次火属性伤害', icon: 'assets/item-huoyandan.png' },
    yanwudan:  { name: '烟雾弹', desc: '使全场敌军下回合无法行动', icon: 'assets/item-yanwudan.png' }
  };

  // 通知火柱图层刷新（图层由独立脚本挂载到 #map，通过 setFires 读取当前火柱数组）
  function refreshFireLayer() {
    try {
      var L = window.__nzSGFireLayer;
      if (L && L.setFires) L.setFires((S && S.sanguoFires) || []);
    } catch (e) {}
  }

  function byId(id) { return S && S.units.find(function (u) { return u.id === id; }); }
  function alive(u) { return !!u && B.alive(u); }
  function blueAlive() { return S.units.some(function (u) { return u.sanguoHero && u.side === 'blue' && alive(u); }); }
  function redAlive() { return S.units.some(function (u) { return u.side === 'red' && alive(u); }); }
  function log(text) { if (S) { B.log(S, text); } }
  function tip(text) {
    var n = hud.tip;
    if (!n) return;
    n.textContent = text;
    n.hidden = false;
    clearTimeout(tipTimer);
    tipTimer = setTimeout(function () { n.hidden = true; }, 2600);
  }

  /* 道具掉落确定弹窗：不自动消失，需点「确定」关闭。
   * 用原生 <dialog>.showModal()，挂在 body 上避免被战场容器 transform 影响。
   * 同一结算帧内的多次掉落先入队，合并成一次弹窗展示，避免连续弹窗打断。 */
  function ensureDropDialog() {
    if (dropDlg && dropDlg.isConnected) return dropDlg;
    var dlg = document.createElement('dialog');
    dlg.className = 'sanguo-drop-dialog';
    var inner = document.createElement('div');
    inner.className = 'sanguo-drop-inner';
    var eyebrow = document.createElement('span');
    eyebrow.className = 'sanguo-drop-eyebrow';
    eyebrow.textContent = '三国战纪 · 战利品';
    var title = document.createElement('h2');
    title.className = 'sanguo-drop-title';
    title.textContent = '获得道具';
    var body = document.createElement('div');
    body.className = 'sanguo-drop-body';
    var actions = document.createElement('div');
    actions.className = 'sanguo-drop-actions';
    var ok = document.createElement('button');
    ok.type = 'button';
    ok.className = 'sanguo-drop-ok command-confirm';
    ok.textContent = '确定';
    ok.onclick = function () { try { dlg.close(); } catch (e) {} };
    actions.appendChild(ok);
    inner.append(eyebrow, title, body, actions);
    dlg.appendChild(inner);
    // 不允许点背景/Esc 直接关掉而不显示完；close 后继续消费队列
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); try { dlg.close(); } catch (err) {} });
    dlg.addEventListener('close', function () { flushDropQueue(); });
    document.body.appendChild(dlg);
    dropDlg = dlg;
    return dlg;
  }

  function flushDropQueue() {
    if (!dropQueue.length) return;
    if (dropDlg && dropDlg.open) return; // 正在显示，等 close 后再来
    var names = dropQueue.slice();
    dropQueue = [];
    var dlg = ensureDropDialog();
    var body = dlg.querySelector('.sanguo-drop-body');
    if (body) {
      body.replaceChildren();
      names.forEach(function (nm) {
        var row = document.createElement('div');
        row.className = 'sanguo-drop-row';
        var it = ITEMS[nm];
        var b = document.createElement('strong');
        b.textContent = '【' + (it ? it.name : nm) + '】';
        var d = document.createElement('span');
        d.textContent = it ? it.desc : '已放入背包';
        row.append(b, d);
        body.appendChild(row);
      });
    }
    try { dlg.showModal(); } catch (e) {}
  }

  // 收集掉落道具 key，延迟合并展示（确定弹窗）
  function dropDialog(keys) {
    (Array.isArray(keys) ? keys : [keys]).forEach(function (k) {
      if (k && dropQueue.indexOf(k) < 0) dropQueue.push(k);
    });
    clearTimeout(dropFlushTimer);
    dropFlushTimer = setTimeout(flushDropQueue, 60);
  }

  /* 击杀普通小兵掉落消耗品：火焰弹 / 烟雾弹。
   * 每关在 boot() 里为两者各随机分配 1~2 个配额，击杀小兵时逐个消耗配额掉落，
   * 掉完为止；BOSS/机关兽/阿斗的击杀不走这里。 */
  function dropMinionConsumable(st) {
    if (!started || st !== S) return;
    var q = st.sanguoConsumableQuota;
    if (!q) return;
    var keys = [];
    if (q.huoyandan > 0) keys.push('huoyandan');
    if (q.yanwudan > 0) keys.push('yanwudan');
    if (!keys.length) return;
    var pick = keys[Math.floor(Math.random() * keys.length)];
    q[pick]--;
    if (!st.sanguoItems) st.sanguoItems = [];
    st.sanguoItems.push(pick);
    log('小兵掉落【' + ITEMS[pick].name + '】！');
    dropDialog([pick]);
  }

  function rageGet(u) {
    if (!S.sanguoRage) S.sanguoRage = {};
    return S.sanguoRage[u.id] || 0;
  }
  function rageSet(u, v) {
    if (!S.sanguoRage) S.sanguoRage = {};
    S.sanguoRage[u.id] = Math.max(0, Math.min(S.sanguoRageMax || 3, v));
  }
  /* 每个武将独立的怒气条进度（0~1），攒满 1 点则怒气点 +1 并清空 */
  function rageProgGet(u) {
    if (!S.sanguoRageProg) S.sanguoRageProg = {};
    return S.sanguoRageProg[u.id] || 0;
  }
  function rageProgSet(u, v) {
    if (!S.sanguoRageProg) S.sanguoRageProg = {};
    S.sanguoRageProg[u.id] = Math.max(0, Math.min(1, v));
  }
  function rageAdd(u, amount) {
    // 爆气状态下无法积攒怒气（普攻命中/受击都不再增长）
    if (u && u.sanguoBurst) return;
    var prog = rageProgGet(u) + amount;
    while (prog >= 1 && rageGet(u) < (S.sanguoRageMax || 3)) {
      prog -= 1;
      rageSet(u, rageGet(u) + 1);
    }
    if (rageGet(u) >= (S.sanguoRageMax || 3)) prog = 0; // 满点后不再积攒
    rageProgSet(u, prog);
  }

  // ---------- 单位生成 ----------
  /* 小兵血量分级：类别系数 × 关卡递增系数（仅作用于红方非 BOSS 小兵）。
   *   - 类别酌情：猛兽(精英) > 藤甲兵(皮厚) > 精锐/蛮兵 > 刀盾兵 > 弓兵(脆皮)；
   *   - 关卡逐步提高：第 1 关 1.00 → 第 9 关 1.96（每关 +0.12）。
   * 三国战纪伤害按目标最大血量比例结算，此分级让各类小兵的血条数值与耐久随关卡有明显区分。 */
  function minionHpMul(name, arm, opts, stageNo) {
    var nm = String(name || '');
    var cls = 1;
    if (opts && opts.beast) cls = 1.5;                                  // 南蛮猛兽：精英怪，最肉
    else if ((opts && opts.rattan) || /藤甲/.test(nm)) cls = 1.35;      // 藤甲兵：重甲皮厚
    else if (/虎贲|禁卫|亲兵/.test(nm)) cls = 1.2;                     // 精锐近卫
    else if (/蛮/.test(nm)) cls = 1.15;                                 // 蛮兵：壮硕
    else if (/弓|弩/.test(nm) || arm === 2) cls = 0.85;                 // 弓兵：脆皮远程
    else if (/刀盾|刀/.test(nm) || arm === 0) cls = 1.1;                // 刀盾兵：近战肉盾
    var sn = Math.max(1, Math.min(9, stageNo || 1));
    return cls * (1 + (sn - 1) * 0.12);
  }

  function makeUnit(o) {
    var tpl = S.units.find(function (u) { return u.side === 'blue'; });
    if (!tpl) return null;
    var u = JSON.parse(JSON.stringify(tpl));
    u.id = 'sg-' + o.key + '-' + S.round;
    u.sourceId = -Math.floor(Math.random() * 100000);
    u.name = o.name;
    u.side = o.side || 'red';
    u.x = o.x; u.y = o.y;
    u.baseArm = o.arm;
    u.level = o.level || 5;
    u.equip = [0, 0];
    u.officerSkill = 0;
    u.specialSkill = 0;
    u.isKing = false;
    u.state = 0;
    u.acted = false; u.moved = false; u.exp = 0; u.thew = 100;
    u.sanguoTag = o.tag || '';
    // 敌军/单位不应继承我方武将标记（复制自 blue 模板会带上）
    delete u.sanguoHero;
    delete u.sourceName;
    delete u.sanguoRage;
    delete u.sanguoRageProg;
    u.kind = (B.te.arms[o.arm] || B.te.arms[0]).name;
    u.max = B.maxTroops(u);
    u.hp = o.hp || u.max;
    u.mp = B.maxMp(u);
    u.life = B.life(u);
    u.move = B.move(u);
    ['concealed','sanguoInvisible','sanguoInvisibleUntil','moveOrigin','weaponAidRound','weaponVictoryRound','weaponRallyRound','guarded','engaged','inspirationBonus','weakenThrough']
      .forEach(function (k) { delete u[k]; });
    if (o.rattan) u.sanguoRattan = true;
    if (o.boss) {
      u.sanguoBoss = true;
      // BOSS 技能：能文能武的 BOSS 配一个专属主动技（随机取其一），由游戏 AI 自动释放；
      // 没有技能的 BOSS（孙姬/夏侯渊等早期关卡）保持沉默。
      var SG = window.__nzSGSkills;
      var bossSkill = (o.noSkill || !SG) ? null : SG.randomBossSkill(u);
      if (bossSkill) { u.officerSkill = bossSkill; u.sanguoBossSkill = true; }
      else u.sanguoNoSkill = true;
      // BOSS 属性弱点（来自统一配置），用于属性克制伤害加成
      var bcfg = window.__nzSGStages && window.__nzSGStages.boss
        ? window.__nzSGStages.boss(o.name) : null;
      if (bcfg && bcfg.weakness) u.sanguoWeakness = bcfg.weakness;
      if (o.noDrop) u.sanguoNoDrop = true;
    }
    // 阿斗（护送目标）：小孩不配备任何技能，普攻固定 1 点伤害（见 damage()）
    if (o.escort) { u.sanguoEscort = true; u.sanguoNoSkill = true; }
    // BOSS 战随机援军标记：用于判断"这批小兵是否全灭"以决定补刷（见 maybeRespawnBossMinions）
    if (o.bossMinion) u.sanguoBossMinion = true;
    // 南蛮动物小兵（熊/鹰/豹/老虎）：精英怪，行动力强化，专属两帧形象 + 普攻特效。
    // 伤害按目标最大血量比例结算，动物"偏强"体现为其攻击倍率更高（见 damage()）。
    if (o.beast) {
      u.sanguoBeast = true;
      u.move = Math.max(u.move, 4);
    }
    // 圣水机关兽：不可移动的固定机关，4 次普通攻击破坏，无法被技能锁定。
    // 血条固定 4 点（每次普攻固定 1 点），用超高到期回合实现永久定身（移动力 0）。
    if (o.mechanism) {
      u.sanguoMechanism = true;
      u.sanguoRooted = true;
      u.sanguoRootedUntil = 99999;
      u.move = 0;
      u.max = 4;
      u.hp = 4;
    }
    // 小兵血量分级：按类别酌情 + 按关卡逐步提高（BOSS/护送目标不参与，保持原设定）。
    // 动物精英、藤甲、精锐/蛮兵、刀盾、弓兵各有不同系数，并随关卡递进整体抬升。
    if (u.side === 'red' && !u.sanguoBoss && !u.sanguoEscort && !o.hp) {
      var stageNo = (S && S.sanguoLevel) || level || 1;
      var hpMul = minionHpMul(o.name, o.arm, o, stageNo);
      u.max = Math.max(1, Math.round(u.max * hpMul));
      u.hp = u.max;
    }
    // 所有小兵（敌方非 BOSS 单位）去掉技能，只能普攻。
    // 复用 app.js 的 Le()：`if(e.sanguoNoSkill)return[]` 是技能列表的硬拦截，
    // 清掉武将技/特殊技并打标记后，兵种按等级解锁的技能也不会再被返回。
    // BOSS 保留专属主动技（sanguoBossSkill）；玩家武将（蓝方 sanguoHero）不经过此函数，不受影响。
    if (u.side === 'red' && !u.sanguoBoss) {
      u.officerSkill = 0;
      u.specialSkill = 0;
      u.sanguoNoSkill = true;
    }
    return u;
  }

  function freeCell(prefer) {
    var m = B.Qe(S);
    var list = (prefer || []).concat([]);
    for (var y = 0; y < m.height; y++) for (var x = 0; x < m.width; x++) list.push({ x: x, y: y });
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c.x < 0 || c.y < 0 || c.x >= m.width || c.y >= m.height) continue;
      if (S.units.some(function (u) { return alive(u) && u.x === c.x && u.y === c.y; })) continue;
      return c;
    }
    return null;
  }

  // ---------- BOSS 战随机援军 ----------
  // BOSS 登场后刷 3 个随机兵种小兵；小兵全灭但 BOSS 仍存活时，回合切换再补刷 3 个，直到 BOSS 死亡。
  var BOSS_MINION_TYPES = [
    { names: ['刀盾兵甲', '刀盾兵乙', '刀盾兵丙', '刀盾兵丁'], arm: 0 },
    { names: ['弓箭兵甲', '弓箭兵乙', '弓箭兵丙', '弓箭兵丁'], arm: 2 },
    { names: ['藤甲兵甲', '藤甲兵乙', '藤甲兵丙'], arm: 1, rattan: true },
    { names: ['蛮兵甲', '蛮兵乙', '蛮兵丙', '蛮兵丁'], arm: 0 }
  ];
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function spawnBossMinions(first) {
    if (!started || !S) return;
    var round = (S.sanguoBossMinionRound || 0) + 1;
    S.sanguoBossMinionRound = round;
    var spawned = 0;
    for (var i = 0; i < 3; i++) {
      var t = pick(BOSS_MINION_TYPES);
      var nm = pick(t.names);
      var before = S.units.length;
      spawnWave('bsm' + round + '_' + i, [nm], t.arm, 5, { bossMinion: true, rattan: !!t.rattan });
      if (S.units.length > before) spawned++;
    }
    if (spawned) {
      log('敌军援军杀到：' + spawned + ' 名小兵加入战场！');
      if (first) tip('BOSS 会不断召唤援军，击倒 BOSS 方可停止');
      B.ui();
    }
  }
  function bossAlive(st) {
    return (st || S).units.some(function (u) { return u.side === 'red' && u.sanguoBoss && alive(u); });
  }
  function bossMinionsAlive(st) {
    return (st || S).units.some(function (u) { return u.sanguoBossMinion && alive(u); });
  }
  function maybeRespawnBossMinions(st) {
    if (!started || st !== S) return;
    if (!S.sanguoBossMinionPhase) return;   // 尚未进入 BOSS 阶段
    if (!bossAlive(st)) return;             // BOSS 已死，停止刷兵
    if (bossMinionsAlive(st)) return;       // 还有小兵存活
    spawnBossMinions(false);
  }

  function spawnWave(tag, names, arm, level, opts) {
    opts = opts || {};
    var cells = [];
    var m = B.Qe(S);
    // 敌军集中到地图中部偏右登场（原来贴在最右侧）
    var cx = Math.floor(m.width / 2);       // 16 列 -> 8
    var cy = Math.floor(m.height / 2);      // 10 行 -> 5
    for (var y = cy - 1; y <= cy + 1 && cells.length < names.length; y++) {
      for (var x = cx + 1; x <= cx + 2 && cells.length < names.length; x++) {
        if (x < 0 || x >= m.width || y < 0 || y >= m.height) continue;
        if (!S.units.some(function (u) { return alive(u) && u.x === x && u.y === y; })) cells.push({ x: x, y: y });
      }
    }
    names.forEach(function (nm, i) {
      var c = cells[i] || freeCell();
      if (!c) return;
      var u = makeUnit({
        key: tag + i, tag: tag + i, name: nm, arm: arm, level: level, x: c.x, y: c.y,
        side: opts.side || 'red', rattan: !!opts.rattan, boss: !!opts.boss,
        escort: !!opts.escort, hp: opts.hp,
        noSkill: !!opts.noSkill, noDrop: !!opts.noDrop, bossMinion: !!opts.bossMinion,
        beast: !!opts.beast, mechanism: !!opts.mechanism
      });
      if (u) S.units.push(u);
    });
    // BOSS 专属登场音效（每个 BOSS 每场战斗只播一次，尊重音效开关）
    if (opts.boss) {
      var __bossSfx = { '魏延': 'boss-weiyen-entrance-v1.mp3', '吕蒙': 'boss-lumeng-entrance-v1.mp3', '左慈': 'boss-zuci-entrance-v1.mp3', '孙姬': 'boss-sunji-entrance-v1.mp3' };
      if (!S.sanguoBossIntroPlayed) S.sanguoBossIntroPlayed = {};
      names.forEach(function (__nm) {
        var __file = __bossSfx[__nm];
        if (!__file || S.sanguoBossIntroPlayed[__nm]) return;
        S.sanguoBossIntroPlayed[__nm] = true;
        try {
          if (localStorage.getItem('sanguo-sound-effects-enabled') === 'off') return;
          var __bossAudio = new Audio(new URL('./assets/sfx/' + __file, document.baseURI).href);
          __bossAudio.volume = 0.85;
          var __bossPlay = __bossAudio.play();
          if (__bossPlay && __bossPlay.catch) __bossPlay.catch(function () {});
        } catch (e) {}
      });
    }
    // BOSS 登场动画：张辽/沙摩柯等，每个 BOSS 每场战斗只播一次（GIF 逐帧全屏演出）
    if (opts.boss && window.__nzBossIntro) {
      var __introBosses = ['张辽', '沙摩柯'];
      if (!S.sanguoBossIntroAnimPlayed) S.sanguoBossIntroAnimPlayed = {};
      __introBosses.forEach(function (__nm) {
        if (names.indexOf(__nm) < 0 || S.sanguoBossIntroAnimPlayed[__nm]) return;
        S.sanguoBossIntroAnimPlayed[__nm] = true;
        try { window.__nzBossIntro.play(__nm); } catch (e) {}
      });
    }
    // BOSS 登场时触发双方主将互相嘲讽（开局嘲讽已在 battle-fx.js 对三国战纪禁用）
    if (opts.boss && window.__nzBossTaunt) {
      try { window.__nzBossTaunt(S, names); } catch (e) {}
    }
    // BOSS 登场：进入刷兵阶段并刷出第一批 3 个随机兵种小兵
    if (opts.boss) {
      S.sanguoBossMinionPhase = true;
      // 延迟到本波 BOSS 全部生成后再刷援军（spawnBosses 一次生成多 BOSS 时避免过早判定）
      try { spawnBossMinions(true); } catch (e) {}
    }
  }

  // 生成一批 BOSS，并记录 id 供多 BOSS 掉落结算与血条显示使用
  function spawnBosses(tag, names, arm, lv, moreOpts) {
    var before = S.units.length;
    var bossOpts = { boss: true };
    if (moreOpts) Object.keys(moreOpts).forEach(function (k) { bossOpts[k] = moreOpts[k]; });
    spawnWave(tag, names, arm, lv, bossOpts);
    if (!S.sanguoBossIds) S.sanguoBossIds = [];
    S.units.slice(before).forEach(function (u) {
      if (S.sanguoBossIds.indexOf(u.id) < 0) S.sanguoBossIds.push(u.id);
    });
    if (!S.sanguoBossId && S.sanguoBossIds.length) S.sanguoBossId = S.sanguoBossIds[0];
  }

  // ---------- 阶段控制 ----------
  function stage0() {
    S.sanguoStage = 0;
    spawnWave('archer', ['弓箭兵甲', '弓箭兵乙', '弓箭兵丙'], 2, 1);
    // 第一关第一波：额外布置 2 台圣水机关兽（固定不动，直线喷火；4 次普攻破坏）。
    // 两台全部破坏后掉落张陵剑。
    var before = S.units.length;
    spawnWave('mech', ['圣水机关兽甲', '圣水机关兽乙'], 0, 1, { mechanism: true, hp: 4 });
    S.sanguoMechIds = [];
    S.units.slice(before).forEach(function (u) {
      if (u.sanguoMechanism && S.sanguoMechIds.indexOf(u.id) < 0) S.sanguoMechIds.push(u.id);
    });
    log('第一阶段：击退 3 名弓箭兵，并破坏 2 台圣水机关兽。');
    tip('圣水机关兽：无法移动、免疫技能，需普攻 4 次破坏');
  }
  function stage1() {
    S.sanguoStage = 1;
    spawnWave('spear', ['执戟兵甲', '执戟兵乙', '执戟兵丙'], 1, 1);
    log('第二阶段：执戟兵杀到——长戟突刺，注意保持阵型。');
    tip('执戟兵：近战突进，优先远程或火攻压制');
  }
  function stage2() {
    S.sanguoStage = 2;
    spawnWave('rattan', ['藤甲兵甲', '藤甲兵乙', '藤甲兵丙'], 1, 1, { rattan: true });
    log('第三阶段：藤甲兵出现——普攻减半，火攻加倍。');
    tip('藤甲兵：普攻伤害减半，火属性伤害加倍');
  }
  function stage3() {
    S.sanguoStage = 3;
    spawnWave('boss', ['孙姬'], 4, 20, { boss: true });
    spawnWave('adou', ['阿斗'], 0, 1, { escort: true, hp: 1, side: 'red' });
    var boss = S.units.filter(function (u) { return u.sanguoBoss; })[0];
    var adou = S.units.filter(function (u) { return u.sanguoEscort; })[0];
    if (boss) S.sanguoBossId = boss.id;
    if (adou) S.sanguoAdouId = adou.id;
    // 城池格在击败孙姬后、于我方主将位置生成（见 afterHit）
    log('最终阶段：孙姬与阿斗现身。');
  }

  // ---------- 第二关「定军斩夏侯」 ----------
  function lv2Stage0() {
    S.sanguoStage = 0;
    spawnWave('blade', ['刀盾兵甲', '刀盾兵乙', '刀盾兵丙', '刀盾兵丁'], 0, 3);
    log('第一阶段：击退 4 名刀盾兵。');
  }
  function lv2Stage1() {
    S.sanguoStage = 1;
    spawnWave('archer', ['弓箭兵甲', '弓箭兵乙', '弓箭兵丙', '弓箭兵丁'], 2, 4);
    spawnWave('rattan', ['藤甲兵甲', '藤甲兵乙'], 1, 3, { rattan: true });
    log('第二阶段：弓箭兵与藤甲兵联手——火攻可破藤甲。');
    tip('藤甲兵：普攻减半，火属性伤害加倍');
  }
  function lv2Stage2() {
    S.sanguoStage = 2;
    spawnWave('xiahou', ['夏侯渊'], 4, 20, { boss: true });
    var boss = S.units.filter(function (u) { return u.sanguoBoss; })[0];
    if (boss) {
      S.sanguoBossId = boss.id;
      S.sanguoBossName = '夏侯渊';
    }
    log('最终阶段：击败夏侯渊即可通关第二关。');
    tip('夏侯渊已登场');
  }

  // ---------- 第三关「威震汉中地」：第三关全部 BOSS ----------
  function lv3Stage0() {
    S.sanguoStage = 0;
    spawnWave('mangbing', ['蛮兵甲', '蛮兵乙', '蛮兵丙', '蛮兵丁'], 0, 4);
    spawnWave('beast', ['熊', '鹰', '豹', '老虎'], 0, 6, { beast: true });
    log('第一阶段：击退 4 名蛮兵与南蛮猛兽（熊/鹰/豹/老虎）。');
  }
  function lv3Stage1() {
    S.sanguoStage = 1;
    spawnWave('hanzhong-archer', ['弓箭兵甲', '弓箭兵乙', '弓箭兵丙'], 2, 5);
    spawnWave('hanhou', ['藤甲兵甲', '藤甲兵乙'], 1, 4, { rattan: true });
    log('第二阶段：突破弓兵与藤甲兵防线。');
    tip('藤甲兵：普攻减半，火属性伤害加倍');
  }
  function lv3Stage2() {
    S.sanguoStage = 2;
    spawnBosses('mengyou', ['孟优'], 4, 18);
    log('第三阶段：蛮王孟优登场！');
    tip('BOSS 孟优出现');
  }
  function lv3Stage3() {
    S.sanguoStage = 3;
    // 第三关全部 BOSS：夏侯惇、张辽、曹彰（降将），一次登场
    spawnBosses('hzboss', ['夏侯惇', '张辽', '曹彰'], 4, 20);
    log('最终阶段：夏侯惇、张辽、曹彰同时杀到，击退全部敌军即可通关。');
    tip('第三关 BOSS 全员登场');
  }

  // ---------- 第 4~8 关：数据驱动阶段 ----------
  function configuredStageCount() {
    var cfg = window.__nzSGStages && window.__nzSGStages.level(level);
    return (cfg && cfg.stages) ? cfg.stages.length : 0;
  }
  function spawnConfiguredStage(idx) {
    var cfg = window.__nzSGStages && window.__nzSGStages.level(level);
    if (!cfg || !cfg.stages || !cfg.stages[idx]) return;
    var stg = cfg.stages[idx];
    S.sanguoStage = idx;
    stg.waves.forEach(function (w, wi) {
      var opts = w.opts || {};
      var before = S.units.length;
      spawnWave(w.tag + wi, w.names, w.arm, w.lv, opts);
      if (opts.boss) {
        if (!S.sanguoBossIds) S.sanguoBossIds = [];
        S.units.slice(before).forEach(function (u) {
          if (S.sanguoBossIds.indexOf(u.id) < 0) S.sanguoBossIds.push(u.id);
          if (!S.sanguoBossId) S.sanguoBossId = u.id;
        });
      }
    });
    log(stg.log);
    if (stg.tip) tip(stg.tip);
    B.ui();
  }

  /* 蝎子：每关随机刷 1 只精英怪小兵（带 sanguoBeast 标记，走专属形象与普攻特效）。
   * 在每关第一阶段生成后调用，用固定 tag 防止重进战斗时重复刷；65% 概率出现。 */
  function maybeSpawnScorpion() {
    if (!S || S.sanguoScorpionDecided) return;
    S.sanguoScorpionDecided = true; // 每关只掷一次骰子，重进不再变
    if (Math.random() >= 0.65) return;
    if (S.units.some(function (u) { return u.sanguoTag === 'scorpion-rand' && alive(u); })) return;
    var m = B.Qe(S);
    var cx = Math.floor(m.width / 2), cy = Math.floor(m.height / 2);
    // 优先放到敌军登场区，被占用则向下/右找一个空格
    var cands = [
      { x: cx + 2, y: cy - 1 }, { x: cx + 2, y: cy }, { x: cx + 2, y: cy + 1 },
      { x: cx + 1, y: cy + 2 }, { x: cx + 2, y: cy + 2 }, { x: cx + 3, y: cy }
    ];
    var cell = null;
    for (var i = 0; i < cands.length; i++) {
      var p = cands[i];
      if (p.x < 0 || p.x >= m.width || p.y < 0 || p.y >= m.height) continue;
      if (!S.units.some(function (u) { return alive(u) && u.x === p.x && u.y === p.y; })) { cell = p; break; }
    }
    if (!cell) cell = freeCell();
    if (!cell) return;
    var u = makeUnit({
      key: 'scorpion-rand', tag: 'scorpion-rand', name: '蝎子', arm: 0, level: 7,
      x: cell.x, y: cell.y, side: 'red', beast: true
    });
    if (u) { S.units.push(u); log('草丛里窜出一只毒蝎！'); }
  }

  function onNewDay(st) {
    if (!started || st !== S) return;
    if (level === 1) {
      if (st.sanguoStage === 0 && !redAlive()) stage1();
      else if (st.sanguoStage === 1 && !redAlive()) stage2();
      else if (st.sanguoStage === 2 && !redAlive()) stage3();
    } else if (level === 2) {
      if (st.sanguoStage === 0 && !redAlive()) lv2Stage1();
      else if (st.sanguoStage === 1 && !redAlive()) lv2Stage2();
    } else if (level === 3) {
      if (st.sanguoStage === 0 && !redAlive()) lv3Stage1();
      else if (st.sanguoStage === 1 && !redAlive()) lv3Stage2();
      else if (st.sanguoStage === 2 && !redAlive()) lv3Stage3();
    } else {
      // 第 4~8 关：清场推进到下一阶段
      var cnt = configuredStageCount();
      if (cnt && !redAlive() && st.sanguoStage < cnt - 1) spawnConfiguredStage(st.sanguoStage + 1);
    }
    // BOSS 战：小兵全灭但 BOSS 仍存活时，补刷 3 个随机兵种小兵
    maybeRespawnBossMinions(st);
    // 魅惑/隐身回合结算
    st.units.forEach(function (u) {
      if (u.sanguoConfuseUntil && st.round >= u.sanguoConfuseUntil) {
        if (u.state === 1) u.state = 0;
        delete u.sanguoConfuseUntil;
      }
      // 爆气超必杀控制到期清除（避免与撞击/魅惑的 state 混淆，仅在到达到期回合时清除）
      if (u.sanguoCtrlUntil && st.round >= u.sanguoCtrlUntil) {
        u.state = 0;
        delete u.sanguoCtrlUntil;
      }
      if (u.sanguoRootedUntil && st.round >= u.sanguoRootedUntil) {
        delete u.sanguoRooted; delete u.sanguoRootedUntil;
      }
      // 灼烧：每回合按标记掉血（持续 2 回合），致死同样结算 BOSS 掉落
      if (u.sanguoBurnUntil && alive(u)) {
        if (st.round >= u.sanguoBurnUntil) {
          delete u.sanguoBurnUntil;
          delete u.sanguoBurnDmg;
        } else {
          var burn = Math.max(1, u.sanguoBurnDmg || 1);
          u.hp = Math.max(0, u.hp - burn);
          log((u.sourceName || u.name) + ' 受到灼烧，损失 ' + burn + ' 兵力。');
          if (!alive(u)) {
            // 状态伤害绕过 afterHit，需兜底结算掉落与胜负
            if (u.sanguoBoss) resolveBossDeath(st);
            if ((u.sourceName || u.name) === '阿斗' || u.sanguoEscort || u.sanguoFreed) {
              st.resultReason = '阿斗阵亡，护送失败！';
            }
          }
        }
      }
      // 鱼鬣衣隐身持续 3 回合：pi() 在回合切换时清除 concealed，
      // 未到期则续上（标记保持），到期则连同标记一起清除。
      if (u.sanguoInvisible) {
        if (st.round >= u.sanguoInvisibleUntil) {
          delete u.concealed;
          delete u.sanguoInvisible;
          delete u.sanguoInvisibleUntil;
        } else {
          u.concealed = true;
        }
      }
    });
    // 人遁书火柱：每回合结束时，对以火柱为中心的九宫格范围内敌军造成其自身总血量 10% 伤害。
    // onNewDay 在 round++ 之后调用，放置当回合不结算；每经过一个新回合结算一次，共 3 次。
    if (st.sanguoFires && st.sanguoFires.length) {
      var fireChanged = false;
      st.sanguoFires.forEach(function (f) {
        // 新回合先结算伤害，再递减剩余回合
        st.units.forEach(function (u) {
          if (!alive(u) || u.side !== 'red') return;
          if (Math.abs(u.x - f.x) > 1 || Math.abs(u.y - f.y) > 1) return;
          var fm = Math.max(1, Math.round((u.max || u.hp || 1) * 0.1));
          u.hp = Math.max(0, u.hp - fm);
          log((u.sourceName || u.name) + ' 被火柱灼烧，损失 ' + fm + ' 兵力。');
          if (!alive(u)) {
            // 状态伤害绕过 afterHit，需兜底结算掉落与胜负
            if (u.sanguoBoss) resolveBossDeath(st);
            if ((u.sourceName || u.name) === '阿斗' || u.sanguoEscort || u.sanguoFreed) {
              st.resultReason = '阿斗阵亡，护送失败！';
            }
          }
        });
        f.left -= 1;
        if (f.left <= 0) fireChanged = true;
      });
      st.sanguoFires = st.sanguoFires.filter(function (f) { return f.left > 0; });
      refreshFireLayer();
      if (fireChanged) log('火柱燃尽熄灭。');
    }
    B.ui();
  }

  // ---------- 属性与伤害 ----------
  function attackerElement(attacker, skillId) {
    // 超必杀/爆气超必杀：优先取技能自身的属性定义（决定属性克制与火攻藤甲）
    if (window.__nzSGSkills && window.__nzSGSkills.elOf) {
      var sel = window.__nzSGSkills.elOf(skillId);
      if (sel) return sel;
    }
    if (skillId && SKILL_ELEMENT[skillId]) return SKILL_ELEMENT[skillId];
    if (attacker && attacker.sanguoWeapon && ITEMS[attacker.sanguoWeapon]) return ITEMS[attacker.sanguoWeapon].el;
    if (attacker && attacker.sanguoHero) {
      // 武将固有属性（对应原作招式）；按姓名判断，跨时期稳定
      var an = attacker.sourceName || attacker.name;
      if (an === '关羽') return 'fire';
      if (an === '诸葛亮') return 'ice';
      if (an === '马超') return 'explosion';
    }
    return null;
  }
  /* 三国战纪独立伤害机制（仅 sanguoStage1 生效，已在 app.js 的 di() 中按模式分流）：
   * 完全抛弃原作的兵力/攻防/武力/当前血量计算——伤害只由「攻击者类型 + 目标类型 + 是否技能」
   * 决定，按【目标最大血量】的固定比例结算。因此：
   *   - 武将血条掉多少都不影响其输出；
   *   - BOSS 血量无论多少，4 名武将平A 约 10 回合即可击杀，不会打不动或秒杀；
   *   - 技能靠怒气积攒、不频繁，故伤害明显高于平A。
   * 保留藤甲兵（普攻减半/火攻加倍）与属性克制两种本关特色。 */
  function damage(st, a, d, dmg, skillId) {
    if (!started || st !== S) return dmg;
    // 阿斗（护送目标/归顺后）：小孩不会武艺，任何攻击固定 1 点伤害
    var fromAdou = !!(a && ((a.sourceName || a.name) === '阿斗' || a.sanguoEscort || a.sanguoFreed || a.sanguoAdou));
    if (fromAdou) return 1;
    // 圣水机关兽：技能无效（0 伤害）；普通攻击固定 1 点，恰好 4 下破坏。
    if (d.sanguoMechanism) {
      return (skillId === null || skillId === undefined) ? 1 : 0;
    }
    var isSkill = skillId !== null && skillId !== undefined;
    var fromHero = !!(a && a.sanguoHero);
    var fromBoss = !!(a && a.sanguoBoss);
    var toBoss = !!d.sanguoBoss;
    var targetMax = d.max || d.hp || 1;
    var rate;
    if (fromHero) {
      if (toBoss) rate = isSkill ? 0.15 : 0.06;   // 武将→BOSS：伤害翻倍（原 0.075/0.03）
      else rate = isSkill ? 0.72 : 0.32;            // 武将→小兵：伤害翻倍（原 0.36/0.16）
    } else if (fromBoss) {
      rate = isSkill ? 0.10 : 0.05;                 // BOSS→武将：约 20 下打残，不会秒杀
    } else if (a && a.sanguoBeast) {
      rate = isSkill ? 0.09 : 0.05;                 // 南蛮动物小兵(精英)→武将：明显强于普通小兵
    } else {
      rate = isSkill ? 0.04 : 0.02;                 // 小兵→武将：降低约 43%，不再痛
    }
    // 撞击(900)：主要用于眩晕与触发掉落，伤害压到极低
    if (skillId === 900) rate = 0.01;
    // 超必杀 / 爆气超必杀：按目标最大血量比例的单体高伤，爆气超杀为普通超杀 2 倍。
    // 伤害数值为初版自定义，后续可按平衡调整；特效图后续接入（见 sanguo-skills.js 的 fx 占位）。
    var SG = window.__nzSGSkills;
    var kind = SG && SG.kindOf ? SG.kindOf(skillId) : null;
    if (fromHero && kind === 'super') rate = 0.40;
    else if (fromHero && kind === 'burstSuper') rate = 0.80;
    // BOSS 主动技：按目标最大血量比例的中等伤害（比平A略高，但不秒杀）
    else if (fromBoss && kind === 'boss') rate = 0.12;
    // 等级增伤：仅玩家武将随等级提升伤害（每级 +5%，1级=1.0 / 20级=1.95）。
    // 普攻与技能同等受益；敌军等级固定，不参与该系数。
    var lvMul = fromHero ? (1 + (Math.max(1, a.level || 1) - 1) * 0.05) : 1;
    var v = targetMax * rate * lvMul;
    var el = attackerElement(a, skillId);
    // 藤甲兵：物理普攻减半、火攻加倍（技能中的属性攻同样按属性结算）
    if (d.sanguoRattan) {
      if (el === 'fire') v = v * 2;
      else if (!isSkill) v = v * 0.5;
    }
    // 属性克制：普通敌军按固定表；BOSS 按配置的属性弱点（火/冰/雷/爆）加成
    // 早期关卡 BOSS 无弱点配置则保持无克制，维持原有平衡。
    var weak = d.sanguoWeakness;
    if (weak && el === weak) v = v * 2;
    if (el === 'explosion') v = v * 1.35;
    // 史实彩蛋：定军山黄忠阵斩夏侯渊——黄忠对夏侯渊造成的一切伤害翻倍
    if (a && d && (a.sourceName || a.name) === '黄忠' && (d.sourceName || d.name) === '夏侯渊') v = v * 2;
    // 张陵剑专属伤害倍率：仅当我方武将装备张陵剑、且目标为 BOSS 时按目标名字分组生效。
    // 拉高组 ×2（张辽/孙姬/吕蒙）；压低组 ×0.5（曹操/越吉/魏延/许褚）；其余 BOSS 维持原伤害。
    // 放在爆属性加成之后，因此倍率直接作用于「当前张陵剑伤害」。
    if (fromHero && toBoss && a && a.sanguoWeapon === 'zhangling') {
      var zn = d.sourceName || d.name || '';
      if (zn === '张辽' || zn === '孙姬' || zn === '吕蒙') v = v * 2;
      else if (zn === '曹操' || zn === '越吉' || zn === '魏延' || zn === '许褚') v = v * 0.5;
    }
    return Math.max(1, Math.round(v));
  }

  /* 第三关多 BOSS 掉落：每个 BOSS 独立结算一次，避免单boss幂等标记导致漏掉。 */
  function resolveLevel3Bosses(st) {
    if (!started || st !== S || !st.sanguoBossIds) return;
    var rewards = { '孟优': 'doll', '夏侯惇': 'yitian', '张辽': 'qinggang', '曹彰': 'sleeve' };
    if (!st.sanguoResolvedBosses) st.sanguoResolvedBosses = {};
    var changed = false;
    var got = [];
    st.sanguoBossIds.forEach(function (id) {
      var u = byId(id);
      if (!u || alive(u) || st.sanguoResolvedBosses[id]) return;
      st.sanguoResolvedBosses[id] = true;
      var nm = u.sourceName || u.name;
      var key = rewards[nm];
      if (key) {
        if (!st.sanguoItems) st.sanguoItems = [];
        st.sanguoItems.push(key);
        log(nm + '掉落【' + ITEMS[key].name + '】！');
        got.push(key);
      }
      changed = true;
    });
    if (changed) { if (got.length) dropDialog(got); B.ui(); }
  }

  /* 第 4~8 关多 BOSS 掉落：按统一配置的 drops 数组逐个结算（幂等）。 */
  function resolveConfiguredBosses(st) {
    if (!started || st !== S || !st.sanguoBossIds) return;
    var CFG = window.__nzSGStages;
    if (!CFG || !CFG.boss) return;
    if (!st.sanguoResolvedBosses) st.sanguoResolvedBosses = {};
    var changed = false;
    var got = [];
    st.sanguoBossIds.forEach(function (id) {
      var u = byId(id);
      if (!u || alive(u) || st.sanguoResolvedBosses[id]) return;
      st.sanguoResolvedBosses[id] = true;
      var nm = u.sourceName || u.name;
      // 魏延死亡音效：resolveConfiguredBosses 按 id 幂等，每场只播一次，尊重音效开关
      if (nm === '魏延') {
        try {
          if (localStorage.getItem('sanguo-sound-effects-enabled') !== 'off') {
            var __wyDeathAudio = new Audio(new URL('./assets/sfx/boss-weiyen-death-v1.mp3', document.baseURI).href);
            __wyDeathAudio.volume = 0.85;
            var __wyDeathPlay = __wyDeathAudio.play();
            if (__wyDeathPlay && __wyDeathPlay.catch) __wyDeathPlay.catch(function () {});
          }
        } catch (e) {}
      }
      var bcfg = CFG.boss(nm);
      if (bcfg && bcfg.drops && !u.sanguoNoDrop) {
        if (!st.sanguoItems) st.sanguoItems = [];
        bcfg.drops.forEach(function (key) {
          if (ITEMS[key]) {
            st.sanguoItems.push(key);
            log(nm + '掉落【' + ITEMS[key].name + '】！');
            got.push(key);
          }
        });
      }
      changed = true;
    });
    if (changed) { if (got.length) dropDialog(got); B.ui(); }
  }

  /* 圣水机关兽掉落：两台全部破坏后掉落【张陵剑】（幂等）。
   * 由 afterHit 与 checkVictory 共同调用，覆盖普攻击杀与状态/兜底致死路径。 */
  function resolveMechanismDrop(st) {
    if (!started || st !== S) return;
    if (st.sanguoMechResolved || !st.sanguoMechIds || st.sanguoMechIds.length !== 2) return;
    var mechs = st.sanguoMechIds.map(function (id) { return byId(id); }).filter(Boolean);
    if (mechs.length !== 2) return;
    if (mechs.some(function (u) { return alive(u); })) return;
    st.sanguoMechResolved = true;
    if (!st.sanguoItems) st.sanguoItems = [];
    st.sanguoItems.push('zhangling');
    log('两台圣水机关兽已破坏，掉落【张陵剑】！');
    dropDialog(['zhangling']);
    B.ui();
  }

  /* BOSS 死亡结算（幂等）：鱼鬣衣掉落 + 阿斗归顺 + 城池生成。
   * 之前只在 afterHit 里处理，石阵等状态跳伤害不经过该钩子，会导致孙姬死后不掉鱼鬣衣；
   * 这里抽成独立函数，并额外在 checkVictory 中调用，覆盖所有致死路径。 */
  function resolveBossDeath(st) {
    if (!started || st !== S) return;
    if (level === 3) { resolveLevel3Bosses(st); return; }
    if (level >= 4) { resolveConfiguredBosses(st); return; }
    if (st.sanguoBossResolved) return;
    // 关键：BOSS 只有在第三阶段才生成。若 sanguoBossId 尚未设置（还在打小兵），
    // byId(undefined) 返回空，旧逻辑会误判为“BOSS 已死”并提前掉落鱼鬣衣/放阿斗/生城池。
    // 必须确认 BOSS 确实生成过、且确实已阵亡，才结算掉落。
    if (!st.sanguoBossId) return;
    var boss = byId(st.sanguoBossId);
    if (!boss) return;               // BOSS 单位不存在（尚未生成）→ 不结算
    if (alive(boss)) return;         // BOSS 仍存活 → 不结算
    st.sanguoBossResolved = true;

    // 孙姬死亡音效：resolveBossDeath 自带幂等标记，每场战斗只播一次，尊重音效开关
    if ((boss.sourceName || boss.name) === '孙姬') {
      try {
        if (localStorage.getItem('sanguo-sound-effects-enabled') !== 'off') {
          var __sjDeathAudio = new Audio(new URL('./assets/sfx/boss-sunji-death-v1.mp3', document.baseURI).href);
          __sjDeathAudio.volume = 0.85;
          var __sjDeathPlay = __sjDeathAudio.play();
          if (__sjDeathPlay && __sjDeathPlay.catch) __sjDeathPlay.catch(function () {});
        }
      } catch (e) {}
    }

    if (!st.sanguoItems) st.sanguoItems = [];
    if (level === 2) {
      // 第二关：夏侯渊掉落爆属性武器【太阿剑】，通关后剩余道具继承到后续关卡
      st.sanguoItems.push('taia');
      log('夏侯渊掉落【太阿剑】！');
      dropDialog(['taia']);
      // 击杀后嘲讽已按用户要求去掉（含黄忠击杀夏侯渊台词）
      B.ui();
      return;
    }
    var got = [];
    if (st.sanguoItems.indexOf('cloak') < 0) {
      st.sanguoItems.push('cloak');
      log('孙姬掉落【鱼鬣衣】！');
      got.push('cloak');
    }
    // 孙姬额外掉落：招安状 / 鸡腿 / 人遁书 / 饭团（幂等，随 resolveBossDeath 只结算一次）
    ['zhaonan', 'jitui', 'rendun', 'fantuan'].forEach(function (key) {
      if (st.sanguoItems.indexOf(key) < 0) {
        st.sanguoItems.push(key);
        log('孙姬掉落【' + ITEMS[key].name + '】！');
        got.push(key);
      }
    });
    var adou = byId(st.sanguoAdouId);
    if (adou && alive(adou)) {
      adou.side = 'blue';
      adou.sanguoEscort = false;
      adou.sanguoFreed = true;
      log('阿斗已归顺我军！');
    }
    // 击败 BOSS 后，在阿斗身旁生成城池格（护送终点）。
    if (adou && !st.sanguoCity) {
      var c = freeCell([
        { x: adou.x + 1, y: adou.y },
        { x: adou.x - 1, y: adou.y },
        { x: adou.x, y: adou.y - 1 },
        { x: adou.x, y: adou.y + 1 },
        { x: adou.x + 1, y: adou.y - 1 },
        { x: adou.x - 1, y: adou.y + 1 }
      ]);
      if (c && st.drillMap && st.drillMap.tiles && st.drillMap.tiles[c.y]) {
        st.drillMap.tiles[c.y][c.x] = 3; // 3=city，勿改为 5(森林)
        st.sanguoCity = { x: c.x, y: c.y };
        if (B.redrawTerrain) B.redrawTerrain();
        log('我方城池已在阿斗身旁显现！');
      }
    }
    if (got.length) dropDialog(got);
    B.ui();
  }

  // 战纪专用加经验（复刻 app.js 原生 ga 的升级规则：满100升1级、上限20、升级按等级重算血量）。
  // 原生 ga 只在按兵力结算时给少量经验，战纪血条制下伤害数值小、升级过慢，故在这里按命中/击杀补给。
  function grantExp(u, amount) {
    if (!u || !u.sanguoHero || !alive(u) || u.level >= 20 || !(amount > 0)) return;
    var old = u.level;
    u.exp = (u.exp || 0) + Math.ceil(amount);
    while (u.exp >= 100 && u.level < 20) { u.exp -= 100; u.level++; }
    if (u.level >= 20) u.exp = 0;
    if (u.level > old) {
      var ratio = alive(u) ? u.hp / (u.max || 1) : 0;
      u.max = B.maxTroops(u);          // 升级提升血量上限（按等级成长）
      u.hp = Math.max(1, Math.round(u.max * ratio)); // 按比例补当前血，不回满
      u.mp = B.maxMp(u);
      log((u.sourceName || u.name) + ' 升至 ' + u.level + ' 级，伤害提升！');
    }
  }

  /* 爆气超必杀命中的属性控制（仅敌我敌对、目标存活时施加）：
   *   爆 → 眩晕(state=1)   冰 → 冰冻定身(state=3)
   *   雷 → 沉默/禁咒(state=2) 火 → 灼烧(标记，onNewDay 每回合掉血)
   * 持续时间按回合记录，onNewDay 统一到期清除。 */
  function applyControl(st, a, d, skillId) {
    var SG = window.__nzSGSkills;
    if (!SG || !a || !d || !alive(d) || d.side === a.side) return;
    if (d.sanguoMechanism) return; // 机关不受控制类状态影响，保持永久定身
    var kind = SG.kindOf(skillId);
    // 玩家武将：爆气超杀带控制；BOSS：专属主动技带控制（作用于我方武将）
    var fromHeroCtrl = a.sanguoHero && kind === 'burstSuper';
    var fromBossCtrl = a.sanguoBoss && kind === 'boss';
    if (!fromHeroCtrl && !fromBossCtrl) return;
    var ctrl = SG.ctrlOf(skillId);
    if (!ctrl) return;
    if (ctrl === 'burn') {
      d.sanguoBurnUntil = st.round + 2;       // 未来 2 回合持续掉血
      d.sanguoBurnDmg = Math.max(1, Math.round((d.max || d.hp || 1) * 0.12));
      log((d.sourceName || d.name) + ' 被「' + (SG.def(skillId) || {}).name + '」点燃，陷入灼烧！');
    } else if (ctrl === 'stun') {
      d.state = 1; d.sanguoCtrlUntil = st.round + 1;
      log((d.sourceName || d.name) + ' 被眩晕！');
    } else if (ctrl === 'freeze') {
      d.state = 3; d.sanguoCtrlUntil = st.round + 1;
      log((d.sourceName || d.name) + ' 被冰冻定身！');
    } else if (ctrl === 'silence') {
      d.state = 2; d.sanguoCtrlUntil = st.round + 1;
      log((d.sourceName || d.name) + ' 被沉默，无法施展计谋！');
    } else if (ctrl === 'root') {
      d.state = 3; d.sanguoCtrlUntil = st.round + 1;
      d.sanguoRooted = true; d.sanguoRootedUntil = st.round + 1;
      log((d.sourceName || d.name) + ' 被追击定身，无法移动且无法释放技能！');
    }
    // 特效图后续接入：SG.def(skillId).fx
  }

  function afterHit(st, a, d, skillId, isCounter, dmg) {
    if (!started || st !== S || dmg <= 0) return;
    // 机关兽喷火反击事件：不再触发新的反击，避免递归。
    if (skillId === 990) return;
    resolveMechanismDrop(st);
    applyControl(st, a, d, skillId);
    /* 圣水机关兽被普攻命中 → 直线喷火反击：
     * 向同一行/同一列、距离 <=3 格内的我方武将各造成一次直接伤害，
     * 并 emit 以机关兽为 source 的事件，触发 battle-skill-fx.js 的喷火特效。 */
    if (d && d.sanguoMechanism && alive(d) && a && a.side !== d.side &&
        (skillId === null || skillId === undefined) && !isCounter) {
      try {
        var __mech = d;
        var __snap = function (u) { return { id: u.id, name: u.name, x: u.x, y: u.y, side: u.side }; };
        var __victims = st.units.filter(function (u) {
          if (!alive(u) || u.side === __mech.side) return false;
          var md = Math.abs(u.x - __mech.x) + Math.abs(u.y - __mech.y);
          return md > 0 && md <= 3 && (u.x === __mech.x || u.y === __mech.y);
        });
        __victims.forEach(function (v) {
          var vmax = v.max || v.hp || 1;
          var dmg2 = Math.max(1, Math.round(vmax * 0.05));
          v.hp = Math.max(0, v.hp - dmg2);
          var snapT = __snap(v);
          B.emit(st, { kind: 'hit', source: __snap(__mech), target: snapT,
                       amount: dmg2, skillId: 990, dmgColor: '#ff8a3d' });
          log('圣水机关兽喷火反击 ' + (v.sourceName || v.name) + '！');
        });
        B.ui();
      } catch (e) {}
    }
    /* 孙姬·连斩(978)：第一段已由 app.js 结算并飘字（暖橙），这里补第二段同档普攻伤害。
       第二段事件带 dmgColor + comboSeg=2，渲染层据此用青蓝色显示且不重复播放 GIF。 */
    if (skillId === 978 && a && d && alive(d) && !isCounter) {
      try {
        var n2 = window.SanguoStory.damage(st, a, d, 0, null);
        n2 = Math.max(1, Math.min(d.hp, Math.round(n2)));
        d.hp = Math.max(0, d.hp - n2);
        var snap2 = function (u) { return { id: u.id, name: u.name, x: u.x, y: u.y, side: u.side }; };
        B.emit(st, { kind: 'hit', source: snap2(a), target: snap2(d),
                     amount: n2, skillId: 978, comboSeg: 2,
                     dmgColor: '#8fe9ff', killed: !alive(d) });
        log((d.sourceName || d.name) + ' 受到连斩第二段伤害 ' + n2 + '。');
      } catch (e) {}
    }
    // 怒气：普攻命中/受击各自积攒（约 3 次攒满 1 点；满 3 点不再增长）
    var GAIN = 0.34;
    if (skillId === null || skillId === undefined) {
      if (a.sanguoHero) rageAdd(a, GAIN);
    }
    if (d.sanguoHero) rageAdd(d, GAIN);
    // 经验/升级：武将每次有效命中给 22 点，击杀额外给 28 点（约 4-5 次命中升 1 级）
    if (a && a.sanguoHero) {
      var isKill = !alive(d);
      grantExp(a, 22 + (isKill ? 28 : 0));
    }
    // 撞击 BOSS 计数（眩晕与击退；第三关改用 BOSS 专属掉落，不再刷傀儡娃娃）
    if (skillId === 900 && d.sanguoBoss && alive(d)) {
      st.sanguoBashHits = (st.sanguoBashHits || 0) + 1;
      // 位移：向攻击者反方向退一格（若可达）
      var dx = Math.sign(d.x - a.x), dy = Math.sign(d.y - a.y);
      var nx = d.x + dx, ny = d.y + dy;
      var m = B.Qe(st);
      if (nx >= 0 && ny >= 0 && nx < m.width && ny < m.height &&
          !st.units.some(function (u) { return alive(u) && u !== d && u.x === nx && u.y === ny; })) {
        d.x = nx; d.y = ny;
      }
      d.state = 1;
      d.sanguoConfuseUntil = st.round + 1;
      log('撞击' + (d.sourceName || d.name || st.sanguoBossName || 'BOSS') + '！');
      if (level !== 3 && st.sanguoBashHits >= 2) {
        if (!st.sanguoItems) st.sanguoItems = [];
        st.sanguoItems.push('doll');
        log((st.sanguoBossName || '孙姬') + '掉落【傀儡娃娃】！');
        dropDialog(['doll']);
      }
    }
    // 击杀普通小兵：消耗每关配额掉落火焰弹/烟雾弹（我方武将击杀、敌方非BOSS/机关/护送单位）
    if (a && a.sanguoHero && d && d.side === 'red' && !alive(d) &&
        !d.sanguoBoss && !d.sanguoMechanism && !d.sanguoEscort) {
      dropMinionConsumable(st);
    }
    // 击杀 BOSS：统一走 resolveBossDeath，确保任何致死路径都能拿到掉落
    if (d.sanguoBoss && !alive(d)) resolveBossDeath(st);
    B.ui();
  }

  function skillBlocked(st, u, skillId) {
    if (!started || st !== S) return null;
    if (u && u.sanguoRootedUntil && st.round < u.sanguoRootedUntil) return '定身中，无法释放技能';
    if (!u.sanguoHero) return null;
    if (rageGet(u) < 1) return '怒气不足（需 1 点，普攻命中或受击可积累）';
    return null;
  }
  /* 技能目标拦截：圣水机关兽免疫技能，只能用普通攻击破坏。
   * app.js 的 je() 在校验技能目标时调用本钩子，返回非空字符串即拒绝施放。 */
  function skillTargetBlocked(st, caster, skillId, target) {
    if (!started || st !== S) return null;
    var t = target && target.id ? byId(target.id) : null;
    if (!t && target && Number.isInteger(target.x) && Number.isInteger(target.y)) {
      t = st.units.find(function (u) { return alive(u) && u.sanguoMechanism && u.x === target.x && u.y === target.y; });
    }
    if (t && t.sanguoMechanism) return '机关兽免疫技能，只能用普通攻击破坏';
    return null;
  }
  function onCast(st, u, skillId) {
    if (!started || st !== S) return;
    var SG = window.__nzSGSkills;
    // 爆气：消耗 1 怒气，进入爆气状态（超必杀升级为爆气超必杀），并返还一次行动力。
    // 该钩子在 app.js 的 Et(e,i)（置 acted=true）之后触发，故此处重置 acted 即为额外行动。
    if (SG && SG.isBurstSkill(skillId)) {
      if (u.sanguoHero) {
        rageSet(u, rageGet(u) - 1);
        u.sanguoBurst = true;
        u.acted = false;
        u.moved = false;
        u.reactivatedRound = st.round; // 与游戏"再次行动"同款标记，避免被判为已行动
        log((u.sourceName || u.name) + ' 爆气！获得额外行动，超必杀升级为爆气超必杀。');
      }
      B.ui();
      return;
    }
    // 每次释放技能固定消耗 1 点怒气（计谋点不再参与）
    if (u.sanguoHero) rageSet(u, rageGet(u) - 1);
    B.ui();
  }
  // 供 app.js 的武将面板显示当前怒气点数
  function rageOf(u) { return u ? rageGet(u) : 0; }

  /* 通关记录：写入 localStorage，由下一页的选关界面读取。
   * 只保存已通关关卡编号与「仍未使用」的道具，用掉的道具不会继承。 */
  function recordClear(st) {
    if (!started || st !== S || st.winner !== 'blue') return;
    // 通关音效：每关只播一次，尊重音效开关（checkVictory 每次攻击都可能调用，需去重）
    if (!st.sanguoClearSfxPlayed) {
      st.sanguoClearSfxPlayed = true;
      try {
        if (localStorage.getItem('sanguo-sound-effects-enabled') !== 'off') {
          var __clearAudio = new Audio(new URL('./assets/sfx/stage-clear-v1.mp3', document.baseURI).href);
          __clearAudio.volume = 0.85;
          var __clearPlay = __clearAudio.play();
          if (__clearPlay && __clearPlay.catch) __clearPlay.catch(function () {});
        }
      } catch (e) {}
    }
    try {
      var key = 'sanguo-pixel-story-progress-v1';
      var p = JSON.parse(localStorage.getItem(key) || '{}');
      if (!p || !Array.isArray(p.cleared)) p = { cleared: [] };
      if (p.cleared.indexOf(level) < 0) p.cleared.push(level);
      p.cleared.sort(function (a, b) { return a - b; });
      p.items = (st.sanguoItems || []).slice();
      localStorage.setItem(key, JSON.stringify(p));
    } catch (e) { /* 存储不可用不影响战斗结算 */ }
  }

  /* 是否还有尚未推进的后续阶段。
   * 阶段推进发生在 onNewDay（下一回合开始），而胜负判定 Oa→checkVictory 在每次攻击后立即触发；
   * 若不检查这一点，清光当前阶段的敌人就会被误判为通关，BOSS 还没生成战斗就结束了。
   * 第二关起 BOSS 都在最后一阶段，因此清完前置小兵时不能再判通关。
   * 第一关胜利条件是护送阿斗入城，不依赖 !redAlive()，故不受影响。 */
  function hasPendingStage(st) {
    var lv = (st && st.sanguoLevel) || level;
    var sx = st ? st.sanguoStage : 0;
    if (sx === undefined || sx === null) return false;
    if (lv === 2) return sx < 2;   // 0 刀盾兵 → 1 弓兵藤甲 → 2 BOSS 夏侯渊
    if (lv === 3) return sx < 3;   // 0 蛮兵 → 1 弓兵藤甲 → 2 孟优 → 3 夏侯惇/张辽/曹彰
    if (lv >= 4) {
      var cfg = window.__nzSGStages && window.__nzSGStages.level(lv);
      var cnt = (cfg && cfg.stages) ? cfg.stages.length : 0;
      return cnt > 0 && sx < cnt - 1;
    }
    return false;
  }

  function checkVictory(st) {
    if (!started || st !== S) return;
    // 兜底：状态伤害等绕过 afterHit 的致死路径，也必须结算 BOSS / 机关兽掉落
    resolveBossDeath(st);
    resolveMechanismDrop(st);
    if (!blueAlive()) { st.winner = 'red'; st.resultReason = '我军全灭，闯关失败。'; B.log(st, st.resultReason); return; }

    if (level >= 4) {
      // 第 4~8 关：清场即通关（阶段由 onNewDay 推进，胜利只看是否还有敌军）
      // 若当前清掉的只是前置波次、后面还有阶段（含 BOSS），则不判通关，留给 onNewDay 推进登场。
      if (!redAlive() && !hasPendingStage(st)) {
        var cfg = window.__nzSGStages && window.__nzSGStages.level(level);
        var lvName = cfg ? cfg.name : ('第' + level + '关');
        st.winner = 'blue';
        st.resultReason = '';
        recordClear(st);
      }
      return;
    }
    if (level === 3) {
      // 第三关：孟优、夏侯惇、张辽、曹彰全部击退后通关
      if (!redAlive() && !hasPendingStage(st)) {
        st.winner = 'blue';
        st.resultReason = '';
        recordClear(st);
      }
      return;
    }
    if (level === 2) {
      // 第二关：消灭全部敌军（夏侯渊为最后一批）即通关
      if (!redAlive() && !hasPendingStage(st)) {
        st.winner = 'blue';
        st.resultReason = '';
        recordClear(st);
      }
      return;
    }

    var adou = byId(st.sanguoAdouId);
    // 阿斗（护送目标）阵亡 → 玩家失败；归顺前是敌方、归顺后是我方，任一阶段死亡都判负
    if (adou && !alive(adou)) {
      st.winner = 'red';
      st.resultReason = '阿斗阵亡，护送失败！';
      B.log(st, st.resultReason);
      tip('阿斗阵亡，闯关失败');
      return;
    }
    if (adou && alive(adou) && adou.side === 'blue' && adou.sanguoFreed && st.sanguoCity &&
        adou.x === st.sanguoCity.x && adou.y === st.sanguoCity.y) {
      st.winner = 'blue';
      st.resultReason = '';
      recordClear(st);
    }
  }

  // ---------- 道具 ----------
  // 统计背包中某道具的持有数量（同类道具可重复存入数组）
  function itemCount(k) {
    var arr = (S && S.sanguoItems) || [];
    var n = 0;
    for (var i = 0; i < arr.length; i++) { if (arr[i] === k) n++; }
    return n;
  }

  // 渲染背包菜单：按实际持有数量显示 ×N；数量为 0 的道具不列出
  function renderItemMenu() {
    var st = S;
    if (itemMenu) { itemMenu.remove(); itemMenu = null; }
    itemMenu = document.createElement('div');
    itemMenu.className = 'sanguo-item-menu';
    var owned = Object.keys(ITEMS).filter(function (k) {
      return itemCount(k) > 0;
    });
    if (!owned.length) {
      var empty = document.createElement('div');
      empty.className = 'sanguo-item-empty';
      empty.textContent = '背包空空';
      itemMenu.append(empty);
    }
    owned.forEach(function (k) {
      var it = ITEMS[k];
      var b = document.createElement('button');
      b.type = 'button';
      if (it.icon) {
        var img = document.createElement('img');
        img.className = 'sanguo-item-icon';
        img.alt = '';
        img.src = new URL('./' + it.icon, document.baseURI).href;
        b.appendChild(img);
      }
      var label = document.createElement('span');
      label.textContent = it.name + ' ×' + itemCount(k);
      b.appendChild(label);
      b.title = it.desc;
      b.onclick = function () { useItem(k); };
      itemMenu.append(b);
    });
    (hud.root || document.querySelector('.battle-game') || document.body).append(itemMenu);
  }

  function openItemMenu() {
    // 指定目标道具（鱼鬣衣/鸡腿/人遁书）模式下点背包 = 取消指定
    if (pendingItem) {
      var cancelName = { cloak: '鱼鬣衣', jitui: '鸡腿', rendun: '人遁书', fantuan: '饭团' }[pendingItem] || '道具';
      pendingItem = null;
      tip('已取消' + cancelName + '指定');
      return;
    }
    if (itemMenu) { itemMenu.remove(); itemMenu = null; return; }
    renderItemMenu();
  }

  function useItem(k) {
    var st = S;
    var sel = B && B.selected && B.selected();
    var user = sel && byId(sel);
    if (!user || !alive(user) || user.side !== 'blue') { tip('请先选中一名我方武将'); return; }
    var it = ITEMS[k];
    var idx = (st.sanguoItems || []).indexOf(k);
    if (idx < 0) return;
    if (it.el) {
      user.sanguoWeapon = k;
      log(user.name + ' 装备【' + it.name + '】，获得' + it.el + '属性。');
      tip('已装备 ' + it.name);
    } else if (k === 'cloak') {
      // 鱼鬣衣进入「指定友方单位」模式：点击战场上的我方武将对其隐身。
      // 不在这里直接消耗，等 __nzTileTap 捕获到目标格子后由 applyCloakTo 结算。
      pendingItem = 'cloak';
      tip('鱼鬣衣：请点击一名我方武将使其隐身');
      if (itemMenu) { itemMenu.remove(); itemMenu = null; }
      return; // 不消耗道具、不关闭菜单流程
    } else if (k === 'jitui') {
      // 鸡腿：指定我方单个武将，恢复 1/3 最大兵力
      pendingItem = 'jitui';
      tip('鸡腿：请点击一名我方武将恢复兵力');
      if (itemMenu) { itemMenu.remove(); itemMenu = null; }
      return;
    } else if (k === 'fantuan') {
      // 饭团：指定我方单个武将，恢复 1/4 最大兵力
      pendingItem = 'fantuan';
      tip('饭团：请点击一名我方武将恢复兵力');
      if (itemMenu) { itemMenu.remove(); itemMenu = null; }
      return;
    } else if (k === 'rendun') {
      // 人遁书：指定我方单个武将，在其位置生成火柱 3 回合
      pendingItem = 'rendun';
      tip('人遁书：请点击一名我方武将放置火柱');
      if (itemMenu) { itemMenu.remove(); itemMenu = null; }
      return;
    } else if (k === 'zhaonan') {
      // 招安状：全场敌军（含 BOSS 与小兵）下回合起无法行动、不攻击不放技能，原地待命。
      // 复用 state=1：原生 AI 的 C0/vt 会把 state∈{1,6} 的单位排除出行动序列。
      // until=round+2 使其覆盖「下一回合」整回合，到再下一回合开始才清除。
      st.units.forEach(function (u) {
        if (u.side === 'red' && alive(u)) {
          u.state = 1;
          u.sanguoConfuseUntil = st.round + 2;
        }
      });
      log('使用【招安状】，全场敌军下回合无法行动，原地待命。');
      tip('招安状：敌军下回合无法行动');
    } else if (k === 'doll') {
      st.units.forEach(function (u) {
        if (u.side === 'red' && alive(u)) {
          u.state = 1;
          u.sanguoConfuseUntil = st.round + 1;
        }
      });
      log('使用【傀儡娃娃】，全场敌军魅惑 1 回合。');
      tip('敌军魅惑 1 回合');
    } else if (k === 'sleeve') {
      // 直线穿透：对同排最近一名敌军造成伤害
      var target = st.units.filter(function (u) { return u.side === 'red' && alive(u) && u.y === user.y; })
        .sort(function (a, b) { return Math.abs(a.x - user.x) - Math.abs(b.x - user.x); })[0];
      if (!target) { tip('本排没有敌军'); return; }
      var dmg = Math.max(1, Math.floor(B.we(user) / 6));
      target.hp -= dmg;
      log(user.name + ' 使用【袖箭】，命中 ' + target.name + '，造成 ' + dmg + ' 伤害。');
      if (!alive(target)) log(target.name + ' 败退。');
    } else if (k === 'huoyandan') {
      // 火焰弹：对全场敌军造成一次火属性伤害
      var dmg = Math.max(8, Math.round(B.we(user) / 3));
      var victims = st.units.filter(function (u) { return u.side === 'red' && alive(u); });
      victims.forEach(function (u) {
        var un = u.sourceName || u.name;
        u.hp -= dmg;
        log(user.name + ' 使用【火焰弹】，' + un + ' 受到 ' + dmg + ' 火焰伤害。');
        if (!alive(u)) {
          log(un + ' 败退。');
          if (u.sanguoBoss) resolveBossDeath(st);
          else if (!u.sanguoMechanism && !u.sanguoEscort) dropMinionConsumable(st);
        }
      });
      tip('火焰弹：全场敌军火焰伤害');
    } else if (k === 'yanwudan') {
      // 烟雾弹：全场敌军下回合无法行动（沿用原生 state=1 排除机制）
      st.units.forEach(function (u) {
        if (u.side === 'red' && alive(u)) {
          u.state = 1;
          u.sanguoConfuseUntil = st.round + 2;
        }
      });
      log(user.name + ' 使用【烟雾弹】，全场敌军下回合无法行动。');
      tip('烟雾弹：全场敌军下回合无法行动');
    }
    st.sanguoItems.splice(idx, 1);
    // 立刻刷新背包，使数量减 1；减到 0 的道具自动不再显示
    if (itemMenu) renderItemMenu();
    B.ui();
  }

  /* 指定目标道具统一落点：鱼鬣衣 / 鸡腿 / 人遁书。
   * 点击格子上的我方武将后按 pendingItem 分支结算，返回 true 表示已消费点击。 */
  function applyItemTo(x, y) {
    var kind = pendingItem;
    if (kind !== 'cloak' && kind !== 'jitui' && kind !== 'rendun' && kind !== 'fantuan') return false;
    var st = S;
    var target = st.units.find(function (u) {
      return alive(u) && u.side === 'blue' && u.x === x && u.y === y && u.sanguoHero;
    });
    if (!target) {
      tip('请点击一名我方武将，或点背包取消');
      return false; // 透传给底层地图逻辑，避免卡住玩家操作
    }
    var idx = (st.sanguoItems || []).indexOf(kind);
    if (idx < 0) { pendingItem = null; return true; }
    var nm = target.sourceName || target.name;
    if (kind === 'cloak') {
      // conceal 用游戏原生 concealed（敌军普攻/技能的 ce() 会拦截），
      // 额外打 sanguoInvisible 标记，使隐身无视“贴邻暴露”，真正无法被锁定。
      target.concealed = true;
      target.sanguoInvisible = true;
      target.sanguoInvisibleUntil = st.round + 3; // 持续 3 回合
      log(nm + ' 披上【鱼鬣衣】隐身 3 回合，敌军无法攻击或施法。');
      tip(nm + ' 已隐身');
    } else if (kind === 'jitui') {
      var heal = Math.max(1, Math.round((target.max || target.hp || 1) / 3));
      target.hp = Math.min(target.max || target.hp, (target.hp || 0) + heal);
      log(nm + ' 食用【鸡腿】，恢复 ' + heal + ' 兵力。');
      tip(nm + ' 恢复 ' + heal + ' 兵力');
    } else if (kind === 'fantuan') {
      var heal = Math.max(1, Math.round((target.max || target.hp || 1) / 4));
      target.hp = Math.min(target.max || target.hp, (target.hp || 0) + heal);
      log(nm + ' 食用【饭团】，恢复 ' + heal + ' 兵力。');
      tip(nm + ' 恢复 ' + heal + ' 兵力');
    } else if (kind === 'rendun') {
      if (!st.sanguoFires) st.sanguoFires = [];
      // 同一格已有火柱则刷新持续回合，不叠加
      var existing = st.sanguoFires.find(function (f) { return f.x === x && f.y === y; });
      if (existing) existing.left = 3;
      else st.sanguoFires.push({ x: x, y: y, left: 3 });
      log(nm + ' 使用【人遁书】，原地燃起火柱（持续 3 回合）。');
      tip(nm + ' 已生成火柱');
      refreshFireLayer();
    }
    st.sanguoItems.splice(idx, 1);
    pendingItem = null;
    if (itemMenu) { itemMenu.remove(); itemMenu = null; }
    B.ui();
    return true;
  }

  // ---------- HUD ----------
  // 我方最多 4 名武将，固定四角：左上/右上/左下/右下
  var CORNERS = ['tl', 'tr', 'bl', 'br'];
  function buildHud() {
    var root = document.querySelector('.battle-game') || document.body;
    hud.root = document.createElement('div');
    // 关键: 根容器必须铺满战场, 否则四角卡片相对一个零尺寸容器定位会全部重叠在左上角
    hud.root.className = 'sanguo-hud-root';
    root.appendChild(hud.root);

    // 我方武将（按部署顺序），最多 4 名；优先带标记的，不足则用我方非护送单位补齐
    var heroes = S.units.filter(function (u) { return u.sanguoHero && u.side === 'blue'; });
    if (heroes.length < 4) {
      S.units.forEach(function (u) {
        if (heroes.length >= 4) return;
        if (u.side !== 'blue' || u.sanguoEscort || !u.name) return;
        if (heroes.indexOf(u) < 0) heroes.push(u);
      });
    }
    heroes = heroes.slice(0, 4);
    hud.cards = [];
    heroes.forEach(function (u, idx) {
      var card = document.createElement('div');
      card.className = 'sg-hero-card sg-corner-' + CORNERS[idx];

      var head = document.createElement('div');
      head.className = 'sg-hero-head';
      // 血条左侧改为武将头像（替代原文字姓名）；取头像统一走 __nzOfficerPortrait，关羽自动用专属头像
      var avatar = document.createElement('span');
      avatar.className = 'sg-hero-avatar';
      var name = u.sourceName || u.name;
      avatar.title = name;
      var img = document.createElement('img');
      img.alt = '';
      img.onerror = function () {
        if (img.parentNode) img.parentNode.replaceChild(document.createTextNode(name.charAt(0)), img);
      };
      try {
        if (typeof window.__nzOfficerPortrait === 'function') {
          var src = window.__nzOfficerPortrait({ name: name });
          if (src) img.src = src;
          else avatar.appendChild(document.createTextNode(name.charAt(0)));
        } else avatar.appendChild(document.createTextNode(name.charAt(0)));
      } catch (e) { avatar.appendChild(document.createTextNode(name.charAt(0))); }
      if (img.src) avatar.appendChild(img);

      // 血条 + 怒气槽装在同一个纵向容器里，宽度天然一致；怒气槽紧贴血条下方
      var bars = document.createElement('div');
      bars.className = 'sg-hero-bars';

      var hpTrack = document.createElement('div');
      hpTrack.className = 'sg-hero-hp-track';
      var hpFill = document.createElement('i');
      hpTrack.appendChild(hpFill);

      var rageTrack = document.createElement('div');
      rageTrack.className = 'sg-hero-rage-track';
      var rageFill = document.createElement('i');
      rageTrack.appendChild(rageFill);

      bars.append(hpTrack, rageTrack);

      var dots = document.createElement('span');
      dots.className = 'sg-hero-dots';
      var dotsArr = [];
      for (var i = 0; i < (S.sanguoRageMax || 3); i++) {
        var dot = document.createElement('i');
        dotsArr.push(dot);
        dots.appendChild(dot);
      }

      // 一行：头像 + (血条/怒气槽) + 怒气点
      head.append(avatar, bars, dots);
      card.append(head);
      hud.root.appendChild(card);
      hud.cards.push({ unit: u, card: card, avatarEl: avatar, hpFill: hpFill, rageTrack: rageTrack, rageFill: rageFill, dots: dotsArr });
    });

    // 背包按钮：并入底部按钮行(.map-actions)。横屏下 battle-bar.js 会把整块
    // .map-actions 搬进 .nz-battle-bar，背包按钮随之与 2×/自动回合/结束回合同行。
    hud.itemBtn = document.createElement('button');
    hud.itemBtn.type = 'button';
    hud.itemBtn.className = 'sanguo-item-btn';
    hud.itemBtn.textContent = '背包';
    hud.itemBtn.onclick = openItemMenu;
    // 放到速率按钮（2×）左侧：插到 #autoSpeed 之前，横屏竖屏都保持这个顺序
    var speedBtn = document.querySelector('.battle-game #autoSpeed');
    if (speedBtn && speedBtn.parentNode) speedBtn.parentNode.insertBefore(hud.itemBtn, speedBtn);
    else {
      var actionsRow = document.querySelector('.battle-game .map-actions');
      if (actionsRow) actionsRow.appendChild(hud.itemBtn);
      else root.appendChild(hud.itemBtn);
    }

    // BOSS 血条（保留）：名字前加 BOSS 头像，取图统一走 __nzOfficerPortrait（BOSS 名已在 guanyu.js 映射）
    hud.boss = document.createElement('div');
    hud.boss.className = 'sanguo-hud sanguo-bossbar';
    hud.bossAvatar = document.createElement('span');
    hud.bossAvatar.className = 'sanguo-boss-avatar';
    hud.bossAvatar.title = '';
    hud.bossName = document.createElement('span');
    hud.bossName.className = 'sanguo-boss-name';
    hud.bossTrack = document.createElement('div');
    hud.bossTrack.className = 'sanguo-boss-track';
    hud.bossFill = document.createElement('div');
    hud.bossFill.className = 'sanguo-boss-fill';
    hud.bossTrack.append(hud.bossFill);
    hud.boss.append(hud.bossAvatar, hud.bossName, hud.bossTrack);
    hud.boss.hidden = true;
    root.append(hud.boss);

    hud.tip = document.createElement('div');
    hud.tip.className = 'sanguo-hud sanguo-tip';
    hud.tip.hidden = true;
    root.append(hud.tip);
  }

  function refresh(st) {
    if (!started || st !== S) return;
    // 每个武将独立血条 + 怒气条 + 怒气点
    (hud.cards || []).forEach(function (c) {
      var u = c.unit;
      var hp = Math.max(0, Math.min(100, (u.hp || 0) / (u.max || 1) * 100));
      c.hpFill.style.width = hp + '%';
      var prog = rageProgGet(u);
      c.rageFill.style.width = Math.round(prog * 100) + '%';
      var pts = rageGet(u);
      c.dots.forEach(function (d, i) { d.classList.toggle('on', i < pts); });
      // 爆气：怒气槽同步蓝色燃烧光效（显示锁定状态，怒气不再增长）
      var bursting = !!u.sanguoBurst;
      c.card.classList.toggle('sanguo-burst', bursting);
      if (c.rageTrack) c.rageTrack.classList.toggle('burst', bursting);
      // 阵亡武将整卡变灰
      c.card.classList.toggle('dead', !alive(u));
      // 鱼鬣衣隐身标识
      var invis = !!(u.concealed && u.sanguoInvisible);
      c.card.classList.toggle('cloaked', invis);
      if (c.avatarEl) c.avatarEl.title = (u.sourceName || u.name) + (invis ? '（隐身中：敌军无法攻击或施法）' : '');
    });
    var boss = null;
    if (st.sanguoBossIds && st.sanguoBossIds.length) {
      for (var bi = 0; bi < st.sanguoBossIds.length; bi++) {
        var candidate = byId(st.sanguoBossIds[bi]);
        if (candidate && alive(candidate)) { boss = candidate; break; }
      }
    } else boss = byId(st.sanguoBossId);
    if (boss && alive(boss)) {
      hud.boss.hidden = false;
      var bossName = boss.sourceName || boss.name || st.sanguoBossName ||
        (level === 1 ? '孙姬' : level === 2 ? '夏侯渊' : 'BOSS');
      hud.bossName.textContent = bossName; // 用户要求：去掉“第几关 BOSS”字眼
      hud.bossFill.style.width = Math.max(0, Math.min(100, boss.hp / boss.max * 100)) + '%';
      // BOSS 头像：按名字缓存，仅切换 BOSS 时重建，避免每帧重建图片
      if (hud.bossAvatar && hud.bossAvatarName !== bossName) {
        hud.bossAvatarName = bossName;
        hud.bossAvatar.title = bossName;
        hud.bossAvatar.replaceChildren();
        var bimg = document.createElement('img');
        bimg.alt = '';
        bimg.onerror = function () {
          if (bimg.parentNode) bimg.parentNode.replaceChild(document.createTextNode(bossName.charAt(0)), bimg);
        };
        var bsrc = '';
        try {
          if (typeof window.__nzOfficerPortrait === 'function') {
            bsrc = window.__nzOfficerPortrait({ name: bossName }) || '';
          }
        } catch (e) {}
        if (bsrc) { bimg.src = bsrc; hud.bossAvatar.appendChild(bimg); }
        else hud.bossAvatar.appendChild(document.createTextNode(bossName.charAt(0)));
      }
    } else hud.boss.hidden = true;
  }

  /* ---------- 通关后直接进入下一关 ----------
     战斗页没有战略地图 bridge，故从当前 handoff 里读回完整 wrap，
     用本关我方武将单位（重置为满状态）构造下一关战斗 state 并跳转。 */
  function readHandoffWrap() {
    var hid = null;
    try { hid = new URLSearchParams(location.search).get('handoff'); } catch (e) {}
    var wrap = null;
    if (hid) {
      try { wrap = JSON.parse(localStorage.getItem('sanguo-pixel-battle-handoff-' + hid)); } catch (e) {}
    }
    if (!wrap) {
      try { wrap = JSON.parse(sessionStorage.getItem('sanguo-pixel-battle-handoff')); } catch (e) {}
    }
    return wrap;
  }
  function stageCount() {
    var CFG = window.__nzSGStages;
    return (CFG && CFG.LEVELS && CFG.LEVELS.length) || 8;
  }
  function hasNextStage() {
    var lv = (started && S && S.sanguoLevel) || 0;
    return lv > 0 && lv < stageCount();
  }
  function nextStage() {
    if (!started || !S || S.winner !== 'blue') return false;
    var next = (S.sanguoLevel || 1) + 1;
    if (next > stageCount()) return false;
    var wrap = readHandoffWrap();
    if (!wrap || !wrap.drill) return false;
    var CFG = window.__nzSGStages;

    // 下一关地图配置（沿用 menu.start 的构造规则）
    var lvCfg = CFG ? CFG.level(next) : null;
    var mapKind = lvCfg ? lvCfg.map : 'plain';
    var map = {
      key: 'sanguo-stage-' + next + '-map',
      name: lvCfg ? lvCfg.name : ('第' + next + '关'),
      theme: (lvCfg && lvCfg.theme) || 'classic',
      width: 16, height: 10, tiles: [], blue: [], red: []
    };
    if (CFG && CFG.tiles && mapKind && mapKind !== 'plain') {
      map.tiles = CFG.tiles(mapKind);
    } else {
      for (var y = 0; y < map.height; y++) {
        var row = [];
        for (var x = 0; x < map.width; x++) row.push(1);
        map.tiles.push(row);
      }
    }
    [3, 4, 5, 6].forEach(function (yy) { map.blue.push({ x: 5, y: yy }); });

    // 我方武将：从本关单位克隆，重置血量/位置/状态，继承等级与属性成长
    var heroes = S.units.filter(function (u) { return u.sanguoHero && u.side === 'blue'; });
    var units = heroes.map(function (u, i) {
      var n = JSON.parse(JSON.stringify(u));
      var pos = map.blue[i % map.blue.length];
      n.x = pos.x; n.y = pos.y;
      n.max = B.maxTroops(n);
      n.hp = n.max;
      try { n.mp = B.maxMp(n); } catch (e) {}
      n.state = 0;
      n.acted = false; n.moved = false; n.exp = 0;
      ['concealed','sanguoInvisible','sanguoInvisibleUntil','sanguoBurst',
       'sanguoWeapon','sanguoConfuseUntil','sanguoCtrlUntil','sanguoRooted','sanguoRootedUntil','reactivatedRound',
       'moveOrigin','guarded','engaged','weaponAidRound','weaponVictoryRound','weaponRallyRound']
        .forEach(function (k) { delete n[k]; });
      return n;
    });
    if (!units.length) return false;

    // 继承通关写入的剩余道具
    var items = [];
    try {
      var p = JSON.parse(localStorage.getItem('sanguo-pixel-story-progress-v1') || '{}');
      if (p && Array.isArray(p.items)) items = p.items.slice();
    } catch (e) {}

    var warId = 'sanguo-story-' + Date.now();
    var battle = {
      mode: 'drill',
      drillMap: JSON.parse(JSON.stringify(map)),
      periodId: wrap.drill.battle.periodId || S.periodId,
      version: 2,
      rulesVersion: 'bbk-20260223',
      campaignWarId: warId,
      round: 1,
      side: 'blue',
      winner: null,
      resultReason: '',
      seed: wrap.drill.battle.seed || S.seed || 1,
      weather: 1,
      food: { blue: 65535, red: 65535 },
      attacker: 'blue',
      leader: units[0].id,
      units: units,
      log: ['三国战纪 · ' + map.name + '：开始闯关！'],
      sanguoStage1: true,
      sanguoLevel: next,
      sanguoStage: 0,
      __nzAlwaysSunny: true,
      sanguoItems: items,
      sanguoRageMax: 3,
      sanguoBashHits: 0
    };
    wrap.drill = {
      id: warId,
      stageId: map.key,
      name: '三国战纪',
      officerIds: units.map(function (u) { return u.sourceId; }),
      rewards: { force: 0, iq: 0 },
      battle: battle
    };
    wrap.war = null;

    var handoff = warId + '-' + Date.now();
    try {
      localStorage.setItem('sanguo-pixel-battle-handoff-' + handoff, JSON.stringify(wrap));
      sessionStorage.setItem('sanguo-pixel-battle-handoff', JSON.stringify(wrap));
    } catch (e) { return false; }
    location.replace('battle.html?campaign=1&handoff=' + encodeURIComponent(handoff) + '&drill=1');
    return true;
  }

  // ---------- 启动 ----------
  function boot() {
    var st = B.getState();
    if (!st || !st.sanguoStage1) return;
    S = st;
    level = S.sanguoLevel || 1;
    started = true;
    // 三国战纪：技能 100% 成功（mi() 命中率函数识别该标志直接返回 100）
    st.__nzSkillAlways = true;

    // 注册撞击技能 900（若尚不存在）
    if (!B.te.skills.some(function (s) { return s.id === 900; })) {
      var range = [
        [0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],
        [0,0,0,0,1,0,0,0,0],[0,0,0,1,2,1,0,0,0],[0,0,0,0,1,0,0,0,0],
        [0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0]
      ];
      B.te.skills.push({
        id: 900, name: '撞击', officerSkill: true,
        description: '撞击相邻敌军，造成普攻伤害并使其眩晕，用于触发掉落。',
        range: range,
        effect: { aim: 0, state: 1, power: 400, destroy: 0, useMp: 0,
          weather: [100,100,100,100,100],
          eland: [100,100,100,100,100,100,100,0],
          oland: [100,100,100,100,100,100,100,0],
          earm: [100,100,100,100,100,100] }
      });
    }
    // 注册超必杀 / 爆气超必杀 / 爆气技能到技能表（供 app.js 的 X(id) 查定义）
    if (window.__nzSGSkills && window.__nzSGSkills.registerSkills) {
      window.__nzSGSkills.registerSkills(B);
    }
    if (!S.sanguoItems) S.sanguoItems = [];
    if (!S.sanguoRage) S.sanguoRage = {};
    if (!S.sanguoRageProg) S.sanguoRageProg = {};
    if (!S.sanguoBashHits) S.sanguoBashHits = 0;
    // 击杀小兵掉落：火焰弹 / 烟雾弹每关各随机 1~2 个配额
    S.sanguoConsumableQuota = {
      huoyandan: 1 + Math.floor(Math.random() * 2),
      yanwudan:  1 + Math.floor(Math.random() * 2)
    };
    S.sanguoFires = [];   // 人遁书火柱：每场战斗独立，重开/换关清空
    refreshFireLayer();
    // 道具掉落弹窗：重开/换关时清空队列并关闭残留弹窗
    dropQueue = [];
    clearTimeout(dropFlushTimer);
    if (dropDlg && dropDlg.open) { try { dropDlg.close(); } catch (e) {} }
    buildHud();
    if (S.sanguoStage === 0) {
      if (level === 1) {
        if (!S.units.some(function (u) { return u.sanguoTag === 'archer0'; })) stage0();
      } else if (level === 2) {
        if (!S.units.some(function (u) { return u.sanguoTag === 'blade0'; })) lv2Stage0();
      } else if (level === 3) {
        if (!S.units.some(function (u) { return u.sanguoTag === 'mangbing0'; })) lv3Stage0();
      } else {
        // 第 4~8 关：按配置生成第一阶段
        var firstTag = 'w00'; // spawnConfiguredStage 用 tag+wi，首波 tag=stage0.waves[0].tag+'0'
        var cfg0 = window.__nzSGStages && window.__nzSGStages.level(level);
        var ftag = (cfg0 && cfg0.stages && cfg0.stages[0]) ? (cfg0.stages[0].waves[0].tag + '0') : firstTag;
        if (!S.units.some(function (u) { return u.sanguoTag === ftag; })) spawnConfiguredStage(0);
      }
    }
    // 蝎子：每关随机刷一只（放在第一阶段生成之后、刷新之前）
    maybeSpawnScorpion();
    refresh(S);
    var cfgName = window.__nzSGStages && window.__nzSGStages.level(level);
    var levelName = level === 1 ? '截江救阿斗' : level === 2 ? '定军斩夏侯' :
      level === 3 ? '威震汉中地' : (cfgName ? cfgName.name : ('第' + level + '关'));
    // 顶部横栏显示当前关卡名称（仅三国战纪模式；元素在普通模式默认隐藏）
    var stageLabel = document.getElementById('sanguoStageLabel');
    if (stageLabel) {
      stageLabel.textContent = levelName;
      stageLabel.hidden = false;
      // 移到 body 下：父级 .heading-group 带 transform，会干扰固定定位，
      // 移出后关卡名称才能稳定显示在屏幕顶部正中。
      if (stageLabel.parentNode !== document.body) document.body.appendChild(stageLabel);
    }
    log('三国战纪 · ' + levelName + '：开始闯关！');
  }

  window.SanguoStory = {
    damage: damage,
    afterHit: afterHit,
    skillBlocked: skillBlocked,
    skillTargetBlocked: skillTargetBlocked,
    onCast: onCast,
    rageOf: rageOf,
    onNewDay: onNewDay,
    checkVictory: checkVictory,
    refresh: refresh,
    onTileClick: applyItemTo,  // 返回 true 表示已消费点击（鱼鬣衣/鸡腿/人遁书指定）
    hasNextStage: hasNextStage,
    nextStage: nextStage
  };

  // app.js 以 defer 加载，本脚本排在其后；等战斗初始化就绪再启动
  function wait() {
    try {
      if (window.__sanguoBattle && window.__sanguoBattle.getState()) boot();
      else setTimeout(wait, 60);
    } catch (e) { /* 战斗尚未就绪时继续等待，不影响常规战斗 */ }
  }
  setTimeout(wait, 80);
})();

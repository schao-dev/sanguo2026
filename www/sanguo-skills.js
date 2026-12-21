/* 三国战纪 · 全武将「爆气 / 超必杀 / 爆气超必杀」技能系统
 * 参考《三国战纪全武将超必杀与爆气超必杀一览》：
 *   - 普通超必杀：消耗 1 怒气，单体高伤，带属性
 *   - 爆气：消耗 1 怒气，自身进入爆气状态并获得额外行动力
 *   - 爆气超必杀：爆气后由普通超必杀替换而来，2 倍伤害 + 属性控制
 * 仅三国战纪模式（sanguoStage1）生效；技能特效图后续接入，本文件只保留 fx 字段占位。
 */
(function () {
  'use strict';

  // 属性：fire=火 ice=冰 thunder=雷 explosion=爆
  // 控制：爆→眩晕(state1) 冰→冰冻定身(state3) 火→灼烧(持续掉血) 雷→沉默(state2)
  // skill id 采用 901 起，避开已有撞击 900。
  var BURST_ID = 901; // 公共「爆气」技能

  // 每名武将：super=普通超必杀，burstSuper=爆气超必杀（可多个属性，文档里马超有冰/爆两版）
  var HEROES = {
    '诸葛亮': {
      // 全屏技能：对所有存活敌方造成伤害并施加各自控制
      super: { id: 910, name: '雷霆万钧·雷', el: 'thunder', ctrl: 'silence', fullscreen: true },
      burstSuper: [{ id: 930, name: '呼风唤雨·冰', el: 'ice', ctrl: 'freeze', fullscreen: true }]
    },
    '关羽': {
      super: { id: 911, name: '狂龙出海·火', el: 'fire', ctrl: 'burn', line: true },
      burstSuper: [{ id: 931, name: '亢龙有悔·火', el: 'fire', ctrl: 'burn', line: true }]
    },
    '张飞': {
      super: { id: 912, name: '夜叉探海·爆', el: 'explosion', ctrl: 'stun', sgSquare: true },
      burstSuper: [{ id: 932, name: '天崩地裂·爆', el: 'explosion', ctrl: 'stun', sgSquare: true }]
    },
    '赵云': {
      super: { id: 913, name: '哪吒转轮·火', el: 'fire', ctrl: 'burn', line: true },
      burstSuper: [{ id: 933, name: '倒转昆仑·火', el: 'fire', ctrl: 'burn', line: true }]
    },
    '马超': {
      super: { id: 914, name: '野火燎原·火', el: 'fire', ctrl: 'burn', sgSquare: true },
      burstSuper: [{ id: 934, name: '藏伏奔原·冰', el: 'ice', ctrl: 'freeze', sgSquare: true },
                   { id: 935, name: '藏伏奔原·爆', el: 'explosion', ctrl: 'stun', sgSquare: true }]
    },
    '黄忠': {
      super: { id: 915, name: '百步穿杨·冰', el: 'ice', ctrl: 'freeze', line: true },
      burstSuper: [{ id: 936, name: '李广射虎·爆', el: 'explosion', ctrl: 'stun', line: true }]
    },
    '张辽': {
      super: { id: 916, name: '翻雷滚天·雷', el: 'thunder', ctrl: 'silence', line: true },
      burstSuper: [{ id: 937, name: '风卷残云·雷', el: 'thunder', ctrl: 'silence', line: true }]
    },
    '貂蝉': {
      super: { id: 917, name: '飞燕回廊·冰', el: 'ice', ctrl: 'freeze', line: true },
      burstSuper: [{ id: 938, name: '飞燕回廊·爆', el: 'explosion', ctrl: 'stun', line: true }]
    }
  };

  // BOSS 技能（950~969）：参考《三国战纪初代全设定移植文档》各 BOSS 主动技。
  // kind:'boss' 走 BOSS→武将伤害档；ctrl 沿用 爆→眩晕/冰→冰冻/雷→沉默/火→灼烧。
  var BOSS_SKILLS = {
    950: { name: '螺旋飞升', el: 'explosion', ctrl: 'stun' },  // 吕蒙 无敌突进
    951: { name: '连舞', el: 'explosion', ctrl: 'stun' },      // 貂蝉 连续4段
    952: { name: '南蛮压杀', el: 'explosion', ctrl: 'stun' },  // 沙摩柯 骑兵特攻
    953: { name: '跳跃斩', el: 'thunder', ctrl: 'silence' },   // 陆逊 跳跃突袭
    954: { name: '天雷', el: 'thunder', ctrl: 'silence' },     // 左慈 大范围法术
    955: { name: '火雨', el: 'fire', ctrl: 'burn' },           // 左慈 大范围法术
    956: { name: '方天画戟·横扫', el: 'fire', ctrl: 'burn' },  // 吕布 扇形高伤
    957: { name: '无双乱舞', el: 'explosion', ctrl: 'stun' },  // 吕布 多段回血
    958: { name: '泰山压顶', el: 'explosion', ctrl: 'stun' },  // 许褚 范围+击退
    959: { name: '火鞭横扫', el: 'fire', ctrl: 'burn' },       // 黄盖 扇形灼烧
    960: { name: '贯日', el: 'fire', ctrl: 'burn' },           // 黄盖 直线火冲锋
    961: { name: '狮子吼', el: 'explosion', ctrl: 'stun' },    // 孟获 士气压制
    962: { name: '重骑践踏', el: 'thunder', ctrl: 'silence' }, // 越吉 重骑兵
    963: { name: '雷霆出击', el: 'thunder', ctrl: 'silence' }, // 魏延 召唤豹协同
    964: { name: '落雷术', el: 'thunder', ctrl: 'silence' },   // 司马懿 直线电法
    965: { name: '落石', el: 'explosion', ctrl: 'stun' },      // 司马懿 区域落石
    966: { name: '幻术', el: 'ice', ctrl: 'freeze' },          // 曹丕 法术
    967: { name: '六面斩', el: 'explosion', ctrl: 'stun' },    // 曹操 全屏必杀
    968: { name: '八面斩', el: 'explosion', ctrl: 'stun' },    // 曹操 多段（分身简化版）
    969: { name: '奸雄', el: 'ice', ctrl: 'freeze' },          // 曹操 回血阶段（冰克制）
    970: { name: '钻地突袭', el: 'explosion', ctrl: 'stun' },  // 通宵虫 直线冲撞击退
    971: { name: '鬼火咒', el: 'fire', ctrl: 'burn' },          // 南方小鬼 范围灼烧
    /* 第9关妖物专属技（972~977）：贴合钻地/鬼火设定，属性与控制沿用既有体系 */
    972: { name: '虫潮啃噬', el: 'explosion', ctrl: 'stun',
           desc: 'BOSS主动技 · 引爆虫群四面啃咬，爆属性震晕全场' },      // 通宵虫 虫群眩晕
    973: { name: '腐蚀黏液', el: 'fire', ctrl: 'burn',
           desc: 'BOSS主动技 · 喷出腐蚀黏液，灼烧目标持续掉血' },        // 通宵虫 灼烧（弱火双刃）
    974: { name: '鬼影迷踪', el: 'ice', ctrl: 'freeze',
           desc: 'BOSS主动技 · 鬼影闪现冰封对手，定身一回合' },          // 南方小鬼 冰冻定身
    975: { name: '摄魂尖啸', el: 'thunder', ctrl: 'silence',
           desc: 'BOSS主动技 · 尖啸震慑经脉，令武将沉默无法施计' },      // 南方小鬼 沉默（弱雷双刃）
    976: { name: '群魔乱舞', el: 'explosion', ctrl: 'stun',
           desc: 'BOSS主动技 · 与同伙共鸣的狂乱冲撞，震晕一片' },        // 两妖共鸣 大范围眩晕
    977: { name: '幽冥鬼火', el: 'fire', ctrl: 'burn',
           desc: 'BOSS主动技 · 幽冥冷火附体，灼烧且难以扑灭' },          // 南方小鬼 强化鬼火
    /* 孙姬专属（978/979）：
       978 连斩 —— 两段普攻档伤害，两个伤害数字用不同颜色显示；
       979 追击 —— 直线攻击，命中武将定身且无法释放技能（root）。 */
    978: { name: '连斩', el: 'explosion', ctrl: null,
           desc: 'BOSS主动技 · 两段普攻连斩，双色伤害数字' },
    979: { name: '追击', el: 'thunder', ctrl: 'root', line: true,
           desc: 'BOSS主动技 · 直线突进，命中武将定身且无法释放技能' }
  };

  // skill id -> 定义（含 fx 占位，后续接特效图）
  var BY_ID = {};
  function reg(skill) { BY_ID[skill.id] = skill; }
  reg({ id: BURST_ID, name: '爆气', kind: 'burst', el: null, ctrl: null,
        desc: '消耗 1 怒气，进入爆气状态并获得额外行动，超必杀升级为爆气超必杀', fx: null });
  Object.keys(HEROES).forEach(function (nm) {
    var h = HEROES[nm];
    var s = h.super;
    reg({ id: s.id, name: s.name, kind: 'super', el: s.el, ctrl: s.ctrl, hero: nm,
          fullscreen: !!s.fullscreen, line: !!s.line, sgSquare: !!s.sgSquare, fx: null });
    h.burstSuper.forEach(function (b) {
      reg({ id: b.id, name: b.name, kind: 'burstSuper', el: b.el, ctrl: b.ctrl, hero: nm,
            fullscreen: !!b.fullscreen, line: !!b.line, sgSquare: !!b.sgSquare, fx: null });
    });
  });
  Object.keys(BOSS_SKILLS).forEach(function (k) {
    var s = BOSS_SKILLS[k];
    reg({ id: Number(k), name: s.name, kind: 'boss', el: s.el, ctrl: s.ctrl, desc: s.desc, fx: null, line: !!s.line });
  });

  function def(id) { return BY_ID[id] || null; }
  function nameOf(u) { return u && (u.sourceName || u.name); }
  function heroCfg(u) { return HEROES[nameOf(u)] || null; }
  /* 从 window.__nzSGStages 取 BOSS 的技能 id 列表（BOSS 不通过怒气系统，直接抽选）。 */
  function bossSkillIds(u) {
    var nm = nameOf(u);
    var cfg = window.__nzSGStages && window.__nzSGStages.boss
      ? window.__nzSGStages.boss(nm) : null;
    return (cfg && cfg.skills) ? cfg.skills.slice() : [];
  }
  function randomBossSkill(u) {
    var ids = bossSkillIds(u);
    if (!ids.length) return null;
    return ids[Math.floor(Math.random() * ids.length)];
  }
  function isSG() {
    try {
      var B = window.__sanguoBattle;
      var st = B && B.getState && B.getState();
      return !!(st && st.sanguoStage1);
    } catch (e) { return false; }
  }

  /* 输出给 app.js Le() 的技能列表：超必杀(普通/爆气) + 爆气 + 撞击(900)。
   * 爆气状态由 unit.sanguoBurst 决定；爆气后超必杀换成爆气超必杀。 */
  function skillList(u) {
    if (!isSG() || !u) return null;
    // 孙姬：两个专属技同时可用，由战斗 AI 按目标/距离选用
    if (u.sanguoBoss && nameOf(u) === '孙姬') return [978, 979];
    if (!u.sanguoHero || u.side !== 'blue') return null;
    var h = heroCfg(u);
    if (!h) return null;
    var list = [BURST_ID, 900];
    if (u.sanguoBurst) {
      h.burstSuper.forEach(function (b) { list.push(b.id); });
    } else {
      list.push(h.super.id);
    }
    return list;
  }

  /* 注册所有技能对象到 B.te.skills（供 X(id) 查名字/range/effect）。
   * 伤害真正结算在 SanguoStory.damage()，这里只补定义，effect.power 为占位。 */
  function registerSkills(B) {
    if (!B || !B.te || !B.te.skills) return;
    var range = [
      [0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],
      [0,0,0,0,1,0,0,0,0],[0,0,0,1,2,1,0,0,0],[0,0,0,0,1,0,0,0,0],
      [0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0]
    ];
    var selfRange = [[2]];
    // 直线技能射程：9x9 十字，上下左右各 4 格（供 app.js 的 po() 的 o.line 使用）
    // 中心行与中心列全通，使玩家/AI 可选横向或纵向任意目标，o.line 再沿该方向命中一条线
    var lineRange = [];
    for (var ly = 0; ly < 9; ly++) {
      var row = [0,0,0,0,0,0,0,0,0];
      if (ly === 4) {
        for (var lx = 0; lx < 9; lx++) row[lx] = (lx === 4) ? 2 : 1;
      } else {
        row[4] = 1;
      }
      lineRange.push(row);
    }
    // 九宫格技能射程：以施法者(中心)为基准的 3x3 范围，可选自身周围一格内的目标
    var squareRange = [
      [0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],
      [0,0,0,1,1,1,0,0,0],[0,0,0,1,2,1,0,0,0],[0,0,0,1,1,1,0,0,0],
      [0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0]
    ];
    // 全屏技能射程：31x31 全 1，覆盖整个战场（16x10），保证可选任意敌人为目标
    var fullRange = [];
    for (var fr = 0; fr < 31; fr++) { fullRange.push([1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]); }
    Object.keys(BY_ID).forEach(function (k) {
      var s = BY_ID[k];
      if (B.te.skills.some(function (x) { return x.id === s.id; })) return;
      var isBurst = s.kind === 'burst';
      var full = !!s.fullscreen;
      B.te.skills.push({
        id: s.id,
        name: s.name,
        description: s.desc || (s.kind === 'super' ? '普通超必杀 · ' + s.el :
          s.kind === 'burstSuper' ? '爆气超必杀 · ' + s.el :
          s.kind === 'boss' ? 'BOSS 主动技 · ' + s.el : s.name),
        officerSkill: true,
        line: !!s.line,
        sgSquare: !!s.sgSquare,
        sgFullscreen: full,
        selfTarget: isBurst,
        target: isBurst ? 'self' : undefined,
        range: isBurst ? selfRange : (full ? fullRange : (s.sgSquare ? squareRange : (s.line ? lineRange : range))),
        effect: {
          aim: 0, state: 0, power: 100, destroy: 0, useMp: 0,
          weather: [100,100,100,100,100],
          eland: [100,100,100,100,100,100,100,0],
          oland: [100,100,100,100,100,100,100,0],
          earm: [100,100,100,100,100,100]
        }
      });
    });
  }

  window.__nzSGSkills = {
    BURST_ID: BURST_ID,
    HEROES: HEROES,
    def: def,
    skillList: skillList,
    registerSkills: registerSkills,
    isBurstSkill: function (id) { return id === BURST_ID; },
    kindOf: function (id) { var d = def(id); return d ? d.kind : null; },
    elOf: function (id) { var d = def(id); return d ? d.el : null; },
    ctrlOf: function (id) { var d = def(id); return d ? d.ctrl : null; },
    bossSkillIds: bossSkillIds,
    randomBossSkill: randomBossSkill
  };
})();

/* 三国战纪 · 玩家武将 + 敌方BOSS 专属形象（战场两帧 + 头像）
 * 仅在三国战纪内生效；玩家武将(己方 blue)与孙姬BOSS(敌方 red)走专属图，其它走原逻辑。
 * 战场图两帧（body/body1）对应游戏自带的行走帧 Fo(0/1)，
 * 有行动力(acted=false)时两帧交替 → 动作切换；行动后固定站姿。
 * 支持：诸葛亮、关羽、张飞、赵云、马超、黄忠、张辽、貂蝉、孙姬(敌方BOSS)。
 *
 * 注意：为兼容 app.js / battle-bar.js / battle-fx.js 里已有的钩子调用，
 * 全局对象名仍沿用 window.__nzSGGuanyu。
 */
(function () {
  'use strict';

  var VER = 'gy33';
  var HEROES = {
    '\u8BF8\u845B\u4EAE': 'zhugeliang', // 诸葛亮
    '\u5173\u7FBD':       'guanyu',     // 关羽
    '\u5F20\u98DE':       'zhangfei',   // 张飞
    '\u8D75\u4E91':       'zhaoyun',    // 赵云
    '\u9A6C\u8D85':       'machao',     // 马超
    '\u9EC4\u5FE0':       'huangzhong', // 黄忠
    '\u5F20\u8FBD':       'zhangliao',  // 张辽
    '\u8C82\u8749':       'diaocan',    // 貂蝉
    '\u963F\u6597':       'adou',       // 阿斗（原刘禅，护送目标）
    '\u5B59\u59EC':       'sunshangxiang', // 孙姬（敌方BOSS，原孙尚香；复用现有 sunshangxiang 图片资源）
    /* 第 4~8 关 BOSS：暂用占位图（复制自现有武将，用户后续替换同名文件即可） */
    '\u5415\u8499':       'lvmeng',     // 吕蒙
    '\u590F\u4FAF\u60C7': 'xiahoudun',  // 夏侯惇（BOSS 专属形象：gif两帧+头像）
    '\u590F\u4FAF\u6E0A': 'xiahouyuan', // 夏侯渊（BOSS 专属形象：gif两帧+头像）
    '\u5F7B\u91CC\u5409': 'cheliji',    // 彻里吉（BOSS 专属形象：gif两帧+头像）
    '\u6C99\u6469\u67EF': 'shamoke',    // 沙摩柯
    '\u9646\u900A':       'luxun',      // 陆逊
    '\u5DE6\u6148':       'zuoci',      // 左慈
    '\u5415\u5E03':       'lvbu',       // 吕布
    '\u8BB8\u891A':       'xuchu',      // 许褚
    '\u9EC4\u76D6':       'huanggai',   // 黄盖
    '\u5B5F\u83B7':       'menghuo',    // 孟获
    '\u8D8A\u5409':       'yueji',      // 越吉
    '\u9B4F\u5EF6':       'weiyan',     // 魏延
    '\u53F8\u9A6C\u61FF': 'simayi',     // 司马懿
    '\u66F9\u5F70':       'caozhang',   // 曹彰（BOSS 专属形象：gif两帧+头像）
    '\u66F9\u4E15':       'caopi',      // 曹丕
    '\u66F9\u64CD':       'caocao',     // 曹操
    '\u66F9\u64CD\u5206\u8EAB': 'caocao', // 曹操分身（复用曹操图）
    /* 第 9 关妖物 BOSS：专属 gif 两帧 + 头像 */
    '\u901A\u5BB5\u866B':       'tongxiaochong',       // 通宵虫
    '\u5357\u65B9\u5C0F\u9B3C': 'nanfangxiaogui',       // 南方小鬼
    /* 南蛮关卡动物小兵：待机两帧 + 普攻特效（孟优/沙摩柯/孟获关） */
    '\u718A':       'bear',     // 熊
    '\u9E70':       'eagle',    // 鹰
    '\u8C79':       'leopard',  // 豹
    '\u8001\u864E': 'tiger',    // 老虎
    '\u8017\u725B': 'yak',      // 耗牛（沙摩柯关）
    '\u874E\u5B50': 'scorpion',  // 蝎子（每关随机刷）
    /* 第一关·圣水机关兽：静止机关，需普攻 4 下破坏 */
    '\u5723\u6C34\u673A\u5173\u517D\u7532': 'mechanism',
    '\u5723\u6C34\u673A\u5173\u517D\u4E59': 'mechanism',
    /* 第一关三波小兵：用户提供的像素图，两帧待机动画 */
    '\u5F13\u7BAD\u5175\u7532': 'soldier-archer',
    '\u5F13\u7BAD\u5175\u4E59': 'soldier-archer',
    '\u5F13\u7BAD\u5175\u4E19': 'soldier-archer',
    '\u5F13\u7BAD\u5175\u4E01': 'soldier-archer',
    '\u6267\u621F\u5175\u7532': 'soldier-spear',
    '\u6267\u621F\u5175\u4E59': 'soldier-spear',
    '\u6267\u621F\u5175\u4E19': 'soldier-spear',
    '\u6267\u621F\u5175\u4E01': 'soldier-spear',
    '\u85E4\u7532\u5175\u7532': 'soldier-rattan',
    '\u85E4\u7532\u5175\u4E59': 'soldier-rattan',
    '\u85E4\u7532\u5175\u4E19': 'soldier-rattan',
    /* 其余普通小兵：改用三国专属小兵像素图，去掉普通模式兵种造型。
       刀盾兵/蛮兵/虎贲(近战) 复用执戟兵图；禁卫(远程) 复用弓箭兵图。 */
    '\u5200\u76FE\u5175\u7532': 'soldier-spear',
    '\u5200\u76FE\u5175\u4E59': 'soldier-spear',
    '\u5200\u76FE\u5175\u4E19': 'soldier-spear',
    '\u5200\u76FE\u5175\u4E01': 'soldier-spear',
    '\u86EE\u5175\u7532': 'soldier-spear',
    '\u86EE\u5175\u4E59': 'soldier-spear',
    '\u86EE\u5175\u4E19': 'soldier-spear',
    '\u86EE\u5175\u4E01': 'soldier-spear',
    '\u864E\u8D32\u7532': 'soldier-spear',
    '\u864E\u8D32\u4E59': 'soldier-spear',
    '\u864E\u8D32\u4E19': 'soldier-spear',
    '\u864E\u8D32\u4E01': 'soldier-spear',
    '\u7981\u536B\u7532': 'soldier-archer',
    '\u7981\u536B\u4E59': 'soldier-archer',
    '\u7981\u536B\u4E19': 'soldier-archer'
  };

  function heroKey(name) {
    return Object.prototype.hasOwnProperty.call(HEROES, name) ? HEROES[name] : null;
  }

  function urlFor(key, kind) {
    return new URL('assets/sanguo-' + key + '-' + kind + '.png?v=' + VER, document.baseURI).href;
  }

  var cache = {}; // key -> { head:Image, body:Image, body1:Image }
  function assetsFor(key) {
    if (!cache[key]) {
      cache[key] = {
        head:  null,
        body:  null,
        body1: null,
        urls: {
          head:  urlFor(key, 'head'),
          body:  urlFor(key, 'body'),
          body1: urlFor(key, 'body1')
        }
      };
    }
    return cache[key];
  }

  function imgFor(key, kind) {
    var a = assetsFor(key);
    if (!a[kind]) {
      var im = new Image();
      im.src = a.urls[kind];
      a[kind] = im;
    }
    return a[kind];
  }

  // 三国战纪内所有玩家武将（去兵种技能/兵种名）
  function isHero(u) { return !!(u && u.sanguoHero && u.side === 'blue'); }
  function nameOf(u) { return u && (u.sourceName || u.name); }
  // 敌方 BOSS：凡是在 HEROES 里配置了专属图的 BOSS 都走专属形象（孙姬 + 第4~8关 BOSS）。
  // 这样不影响 isHero()，也不会改变 app.js 的技能/伤害机制。
  var EXTRA_BOSS_KEYS = {
    diaocan:1, lvmeng:1, shamoke:1, luxun:1, zuoci:1, lvbu:1, xuchu:1,
    huanggai:1, menghuo:1, yueji:1, weiyan:1, simayi:1, caopi:1, caocao:1,
    xiahoudun:1, cheliji:1, xiahouyuan:1, caozhang:1, // 夏侯惇、彻里吉、夏侯渊、曹彰 BOSS 专属形象
    tongxiaochong:1, nanfangxiaogui:1 // 第9关妖物 BOSS：通宵虫、南方小鬼
  };
  function isBossImage(u) {
    if (!(u && u.sanguoBoss && u.side === 'red')) return false;
    var key = heroKey(nameOf(u));
    return key === 'sunshangxiang' || !!(key && EXTRA_BOSS_KEYS[key]);
  }
  // 阿斗（护送目标）：原刘禅，isHero 要求 sanguoHero 不成立，单独按护送标记/别名识别
  function isAdou(u) {
    if (!u) return false;
    var nm = nameOf(u);
    return heroKey(nm) === 'adou' && !!(u.sanguoEscort || u.sanguoFreed || u.sanguoAdou);
  }
  // 南蛮动物小兵：red 方、带 sanguoBeast 标记、名字在 HEROES(熊/鹰/豹/老虎)里
  var BEAST_KEYS = { bear:1, eagle:1, leopard:1, tiger:1, yak:1, scorpion:1 };
  function isBeast(u) {
    if (!(u && u.sanguoBeast && u.side === 'red')) return false;
    var key = heroKey(nameOf(u));
    return !!(key && BEAST_KEYS[key]);
  }
  // 圣水机关兽：第一关第一波的静止机关（red 方，带 sanguoMechanism 标记）
  function isMechanism(u) { return !!(u && u.sanguoMechanism && u.side === 'red'); }
  // 第一关三波小兵：按名字映射专属两帧像素图（只在三国战纪内生效）
  var SOLDIER_KEYS = { 'soldier-archer':1, 'soldier-spear':1, 'soldier-rattan':1 };
  function isCustomSoldier(u) {
    if (!(u && u.side === 'red')) return false;
    var key = heroKey(nameOf(u));
    return !!(key && SOLDIER_KEYS[key]);
  }
  function isImageUnit(u) { return (isHero(u) || isBossImage(u) || isAdou(u) || isBeast(u) || isMechanism(u) || isCustomSoldier(u)) && !!heroKey(nameOf(u)); }
  function isSG() {
    try {
      var B = window.__sanguoBattle;
      var st = B && B.getState && B.getState();
      return !!(st && st.sanguoStage1);
    } catch (e) { return false; }
  }

  /* 战场左右朝向判定（敌我面对面）：
   * 以战场中线为界，左半场的单位面朝右、右半场的单位面朝左，
   * 这样无论我方武将被部署/移动到左边还是右边，双方始终相互面对。
   * 三国战纪固定 16 列，取中线 x=7.5。 */
  function faceLeftOf(u) {
    if (!isSG() || !u || typeof u.x !== 'number') return null;
    // 出手特效播放期间沿用攻击朝向；结束后回到待机朝向（面向最近的存活敌军）
    if (typeof u.__nzFaceLeft === 'boolean' && Date.now() < (u.__nzFaceLeftUntil || 0)) {
      return u.__nzFaceLeft;
    }
    try {
      var st = window.__sanguoBattle.getState();
      var map = st && (st.drillMap || (st.battle && st.battle.drillMap));
      var w = (map && map.width) || 16;
      var mid = (w - 1) / 2;
      var units = st && st.units;
      var best = null, bestD = Infinity;
      if (units && units.length) {
        for (var i = 0; i < units.length; i++) {
          var o = units[i];
          if (!o || o === u || o.side === u.side || !(o.hp > 0)) continue;
          var dx = (o.x || 0) - u.x, dy = (o.y || 0) - (u.y || 0);
          var d = dx * dx + dy * dy;
          if (d < bestD) { bestD = d; best = o; }
        }
      }
      if (best && typeof best.x === 'number') {
        if (best.x === u.x) return u.x > mid; // 同列时按所在半场兜底
        return best.x < u.x;
      }
      // 没有存活敌军时：面朝左 = 位于右半场
      return u.x > mid;
    } catch (e) { return null; }
  }
  window.__nzSGFace = {
    // 该单位是否应面朝左（在右半场）；非三国战纪返回 null 表示不干预
    left: faceLeftOf,
    isSG: isSG
  };

  /* app.js 的 er(canvas,unit,isPortrait,frame) 钩子。
   * 返回 true 表示已自行绘制，app.js 跳过默认 sprite。
   * frame: 游戏行走帧号 0/1（来自 Fo）；acted=true 的单位会被固定传 0。 */
  function draw(canvas, unit, isPortrait, frame) {
    if (!isSG() || !isImageUnit(unit) || !canvas) return false;
    var key = heroKey(nameOf(unit));
    // 头像走 head；战场图按帧选 body0/body1（有行动力时交替）
    var kind = 'body';
    if (isPortrait) kind = 'head';
    else if (frame === 1 && !unit.acted) kind = 'body1';
    var im = imgFor(key, kind);
    if (!im.complete || !im.naturalWidth) return false;
    var ctx = canvas.getContext('2d');
    if (!ctx) return false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    var beast = isBeast(unit);
    var mech = isMechanism(unit);
    var soldier = isCustomSoldier(unit);
    // 面对面：机关兽/小兵素材本身朝左，武将/BOSS素材默认朝右；头像不翻转。
    var flip = false;
    if (!isPortrait) {
      var faceL = faceLeftOf(unit);
      if (mech || soldier) flip = (faceL === false);
      else if (faceL === true) flip = true;
    }
    if (flip) { ctx.save(); ctx.translate(canvas.width, 0); ctx.scale(-1, 1); }
    var dw, dh, dx, dy;
    if (soldier && !isPortrait) {
      // 用户提供的角色图是竖版，按高度铺满格子并保持比例，脚底对齐格子底部。
      var sScale = Math.min(canvas.width / im.naturalWidth, canvas.height / im.naturalHeight);
      dw = Math.round(im.naturalWidth * sScale);
      dh = Math.round(im.naturalHeight * sScale);
      dx = Math.round((canvas.width - dw) / 2);
      dy = canvas.height - dh;
    } else if ((beast || mech) && !isPortrait) {
      // 动物是横向长条，按宽度铺满格子、保持宽高比，避免非等比压扁；脚底对齐到格子下部
      var ratio = im.naturalHeight / im.naturalWidth; // 88/153
      dw = canvas.width;
      dh = Math.round(canvas.width * ratio);
      dx = 0;
      dy = canvas.height - dh - Math.round(canvas.height * 0.16); // 略微上移，给脚底留白
    } else {
      // 整图非等比铺满格子；横向轻微拉伸 12%，修正 153x88→36x42 时横向被过度压缩导致的瘦高感
      var SX = (key === 'adou') ? 1 : 1.12; // 阿斗是竖版小人，不套用横图的横向拉伸
      var scale = (key === 'adou' && !isPortrait) ? 0.62 : 1; // 阿斗是小孩，战场图缩小，脚底对齐
      dw = Math.round(canvas.width * SX * scale);
      dh = Math.round(canvas.height * scale);
      dx = Math.round((canvas.width - dw) / 2);
      dy = canvas.height - dh;
    }
    ctx.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight, dx, dy, dw, dh);
    if (flip) ctx.restore();
    return true;
  }

  function portraitSrcOf(name, original) {
    if (!isSG()) return original;
    var key = heroKey(name);
    return key ? assetsFor(key).urls.head : original;
  }

  /* 武将详情抽屉(unit-drawer.js) / 战斗血条(sanguo-story.js) 通过
   * window.__nzOfficerPortrait({name}) 取头像；包装该钩子覆盖全部 8 名武将。 */
  (function () {
    var orig = window.__nzOfficerPortrait;
    if (typeof orig !== 'function') return;
    window.__nzOfficerPortrait = function (arg) {
      var name = arg && typeof arg === 'object' ? arg.name : arg;
      var custom = portraitSrcOf(name, null);
      if (custom) return custom;
      return orig(arg);
    };
  })();

  // 兼容旧接口：公开对象保留 guanyu 的 headUrl/bodyUrl/body1Url
  var gy = assetsFor('guanyu');
  window.__nzSGGuanyu = {
    draw: draw,
    isHero: isHero,
    isSG: isSG,
    isImageUnit: isImageUnit,
    isBeast: isBeast,
    isCustomSoldier: isCustomSoldier,
    headUrl: gy.urls.head,
    bodyUrl: gy.urls.body,
    body1Url: gy.urls.body1,
    isMechanism: isMechanism,
    portraitSrcOf: portraitSrcOf,
    heroKey: heroKey,
    urlFor: urlFor
  };

  function repaint() {
    try {
      var B = window.__sanguoBattle;
      if (B && B.ui) B.ui();
    } catch (e) {}
  }
  Object.keys(HEROES).forEach(function (name) {
    var key = HEROES[name];
    imgFor(key, 'body').onload = repaint;
    imgFor(key, 'body1').onload = repaint;
    imgFor(key, 'head').onload = repaint;
  });
})();

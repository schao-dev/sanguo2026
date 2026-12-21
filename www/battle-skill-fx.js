/* battle-skill-fx.js -- per-skill cast animations for the battleEffects canvas.
 *
 * The game already fires {kind:'spell'|'hit', skillId, source, target} events
 * into its battleEffects canvas (rendered by class ji.playBatch). We hook the
 * end of the generic effect block and draw a skill-specific animation on top:
 * projectile-in-flight + impact at target. Game rules / balance untouched.
 *
 * API: window.__nzBattleSkillFx.draw(ctx, ev, pMs, tx, ty, sx, sy)
 *   pMs  本批次已过去的毫秒数；模块内部按技能族换算成 0~1 的动画进度
 *   sx,sy caster centre; tx,ty target centre (px, 56/格)
 *
 * v2.2: 火/石/水 三类质感升级（分层火焰+烟+火星 / 多面体岩石+碎石+扬尘 /
 *       水柱+飞溅+涟漪+泡沫），火矢的火焰改到箭头位置。
 */
(function () {
  'use strict';

  // ============ 真实武将图集（骑兵精灵）============
  // 复用游戏自带的 battle-units-v3.png（7列x4行，每格 72x84）。
  // 列0=标准骑兵，行0/2=我方(蓝)，行1/3=敌方(红)。异步加载，未就绪时回退手绘战马。
  var UNIT_SHEET = null, SHEET_TRIED = false;
  function getUnitSheet() {
    if (SHEET_TRIED) return UNIT_SHEET;
    SHEET_TRIED = true;
    try {
      var base = window.__nzHotScriptUrl || (typeof location !== 'undefined' ? location.href : '');
      var url = new URL('./assets/battle-units-v3-guofeng-bluebrown.png', base).href;
      var img = new Image();
      img.onload = function () { if (img.naturalWidth >= 504 && img.naturalHeight >= 168) UNIT_SHEET = img; };
      img.src = url;
    } catch (e) {}
    return null;
  }
  getUnitSheet();

  // ---- 三国战纪·赵云普通超必杀「哪吒转轮」GIF 特效精灵表 ----
  // 39 帧，8列x5行网格，每帧 448x130，整张 3584x650，透明底（由「赵云必杀2.gif」逐帧合成）。
  // 动画顺序：蓝光起手 -> 火焰轮成形旋转 -> 持枪突刺冲出 -> 收势。异步加载，未就绪时回退默认特效。
  var ZHAO_FX = null, ZHAO_TRIED = false;
  function getZhaoFx() {
    if (ZHAO_TRIED) return ZHAO_FX;
    ZHAO_TRIED = true;
    try {
      var base = window.__nzHotScriptUrl || (typeof location !== 'undefined' ? location.href : '');
      var url = new URL('./assets/sanguo-fx-zhaoyun2.png?v=zy2', base).href;
      var img = new Image();
      img.onload = function () { if (img.naturalWidth >= 3584 && img.naturalHeight >= 650) ZHAO_FX = img; };
      img.src = url;
    } catch (e) {}
    return null;
  }
  getZhaoFx();

  // ---- 三国战纪·诸葛亮超必杀 GIF 特效精灵表 ----
  // 雷霆万钧·雷(910)：39帧@70ms，296x212，8列x5行；呼风唤雨·冰(930)：31帧@80ms，448x224，8列x4行。
  var ZL_FX = null, ZL_TRIED = false, ZS_FX = null, ZS_TRIED = false;
  function getZhugeFx(which) {
    if (which === 'thunder') {
      if (ZL_TRIED) return ZL_FX;
      ZL_TRIED = true;
      try {
        var base = window.__nzHotScriptUrl || (typeof location !== 'undefined' ? location.href : '');
        var img = new Image();
        img.onload = function () { if (img.naturalWidth >= 2368 && img.naturalHeight >= 1060) ZL_FX = img; };
        img.src = new URL('./assets/sanguo-fx-zhuge-thunder.png?v=zt1', base).href;
      } catch (e) {}
      return null;
    }
    if (ZS_TRIED) return ZS_FX;
    ZS_TRIED = true;
    try {
      var base2 = window.__nzHotScriptUrl || (typeof location !== 'undefined' ? location.href : '');
      var img2 = new Image();
      img2.onload = function () { if (img2.naturalWidth >= 3584 && img2.naturalHeight >= 896) ZS_FX = img2; };
      img2.src = new URL('./assets/sanguo-fx-zhuge-storm.png?v=zs1', base2).href;
    } catch (e) {}
    return null;
  }
  getZhugeFx('thunder');
  getZhugeFx('storm');

  // ---- 三国战纪·赵云爆气超必杀「倒转昆仑」火焰轮 GIF 精灵表 ----
  // 「赵云必杀.gif」6 帧横向排列，每帧 190x133，整张 1140x133，透明底。
  var DS_FX = null, DS_TRIED = false;
  function getDaoshanFx() {
    if (DS_TRIED) return DS_FX;
    DS_TRIED = true;
    try {
      var base = window.__nzHotScriptUrl || (typeof location !== 'undefined' ? location.href : '');
      var url = new URL('./assets/sanguo-fx-zhaoyun-daoshan.png?v=ds1', base).href;
      var img = new Image();
      img.onload = function () { if (img.naturalWidth >= 1140) DS_FX = img; };
      img.src = url;
    } catch (e) {}
    return null;
  }
  getDaoshanFx();

  // ---- 孙姬专属技能 GIF 精灵表 ----
  // 连斩：30 帧 @90ms，275x139，8 列 -> 2200x556；追击：47 帧 @60ms，350x170，8 列 -> 2800x1020。
  var SJ_COMBO_FX = null, SJ_COMBO_TRIED = false;
  var SJ_DASH_FX = null, SJ_DASH_TRIED = false;
  function getSunjiComboFx() {
    if (SJ_COMBO_TRIED) return SJ_COMBO_FX;
    SJ_COMBO_TRIED = true;
    try {
      var sb = window.__nzHotScriptUrl || (typeof location !== 'undefined' ? location.href : '');
      var si = new Image();
      si.onload = function () { if (si.naturalWidth >= 2200 && si.naturalHeight >= 556) SJ_COMBO_FX = si; };
      si.src = new URL('./assets/sanguo-fx-sunji-combo.png?v=sjc1', sb).href;
    } catch (e) {}
    return null;
  }
  function getSunjiDashFx() {
    if (SJ_DASH_TRIED) return SJ_DASH_FX;
    SJ_DASH_TRIED = true;
    try {
      var sb2 = window.__nzHotScriptUrl || (typeof location !== 'undefined' ? location.href : '');
      var si2 = new Image();
      si2.onload = function () { if (si2.naturalWidth >= 2800 && si2.naturalHeight >= 1020) SJ_DASH_FX = si2; };
      si2.src = new URL('./assets/sanguo-fx-sunji-pursuit.png?v=sjd1', sb2).href;
    } catch (e) {}
    return null;
  }
  getSunjiComboFx();
  getSunjiDashFx();

  // ---- 三国战纪·武将/Boss 普攻 GIF 特效精灵表（18 角色）----
  // 由 output/gen_normal_attack_sprites.py 生成：GIF 逐帧保留透明底、网格排布（最多 8 列）。
  // 帧时长按原 GIF 还原；超过 1300ms 的动画等比压缩，以适配游戏 1450ms 普攻批次窗口。
  // 普攻事件 skillId 为 null，按攻击者姓名识别；播放时循环，尾段淡出。
  var NORMAL_ATK_FX = {
    '张辽': { key:'zhangliao', fw:135, fh:108, frames:4, cols:4, ms:[80,80,80,80], total:320, ax:56, ay:106 },
    '魏延': { key:'weiyan', fw:302, fh:118, frames:6, cols:6, ms:[100,100,100,100,100,100], total:600, ax:91, ay:112 },
    '马超': { key:'machao', fw:185, fh:81, frames:7, cols:7, ms:[120,120,120,120,120,120,120], total:840, ax:110, ay:79 },
    '左慈': { key:'zuoci', fw:409, fh:223, frames:46, cols:8, ms:[28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28], total:1288, ax:122, ay:202 },
    '彻里吉': { key:'cheliji', fw:282, fh:155, frames:12, cols:8, ms:[100,100,100,60,100,100,100,100,100,60,100,100], total:1120, ax:115, ay:142 },
    '许褚': { key:'xuchu', fw:300, fh:117, frames:9, cols:8, ms:[100,100,100,100,100,100,100,100,100], total:900, ax:184, ay:117 },
    '沙摩柯': { key:'shamoke', fw:346, fh:169, frames:10, cols:8, ms:[100,100,100,100,100,100,100,100,100,100], total:1000, ax:181, ay:162 },
    '黄盖': { key:'huanggai', fw:376, fh:178, frames:13, cols:8, ms:[60,60,60,60,60,60,60,60,60,60,60,60,60], total:780, ax:132, ay:155 },
    '赵云': { key:'zhaoyun', fw:204, fh:133, frames:8, cols:8, ms:[130,80,60,60,80,120,80,80], total:690, ax:106, ay:133 },
    '孙姬': { key:'sunji', fw:215, fh:102, frames:11, cols:8, ms:[100,100,100,100,100,100,100,100,100,100,100], total:1100, ax:121, ay:98 },
    '孟获': { key:'menghuo', fw:335, fh:106, frames:5, cols:5, ms:[100,100,100,100,100], total:500, ax:113, ay:102 },
    '黄忠': { key:'huangzhong', fw:144, fh:101, frames:6, cols:6, ms:[100,100,100,100,100,100], total:600, ax:70, ay:93 },
    '陆逊': { key:'luxun', fw:257, fh:156, frames:13, cols:8, ms:[100,100,100,100,100,100,100,100,100,100,100,100,100], total:1300, ax:149, ay:130 },
    '貂蝉': { key:'diaochan', fw:154, fh:108, frames:10, cols:8, ms:[60,60,60,60,60,60,60,60,60,60], total:600, ax:72, ay:108 },
    '夏侯惇': { key:'xiahoudun', fw:245, fh:107, frames:4, cols:4, ms:[100,100,100,100], total:400, ax:93, ay:102 },
    '司马懿': { key:'simayi', fw:207, fh:126, frames:12, cols:8, ms:[60,60,60,60,60,60,60,60,60,60,60,60], total:720, ax:96, ay:120 },
    '吕布': { key:'lvbu', fw:209, fh:128, frames:5, cols:5, ms:[100,100,100,100,100], total:500, ax:132, ay:124 },
    '关羽': { key:'guan', fw:293, fh:145, frames:12, cols:8, ms:[150,90,70,70,70,70,80,70,70,70,100,100], total:1010, ax:97, ay:145 },
    // ---- 新增：用户提供的武将/Boss 攻击特效 ----
    '曹彰': { key:'caozhang', fw:392, fh:208, frames:18, cols:18, ms:[70,70,70,70,70,70,70,70,70,70,70,70,70,70,70,70,70,70], total:1260, ax:103, ay:206 },
    '夏侯渊': { key:'xiahouyuan', fw:245, fh:107, frames:4, cols:4, ms:[100,100,100,100], total:400, ax:121, ay:101 },
    '张飞': { key:'zhangfei', fw:289, fh:160, frames:20, cols:20, ms:[70,70,70,70,70,70,70,70,70,70,70,70,70,70,70,70,70,70,70,70], total:1400, ax:97, ay:159 },
    '曹操': { key:'caocao', fw:335, fh:182, frames:6, cols:6, ms:[100,100,100,100,100,100], total:600, ax:84, ay:174 },
    '诸葛亮': { key:'zhugeliang', fw:192, fh:83, frames:5, cols:5, ms:[80,80,80,80,80], total:400, ax:72, ay:82 },
    '吕蒙': { key:'lvmeng', fw:201, fh:116, frames:4, cols:4, ms:[100,100,100,100], total:400, ax:73, ay:115 },
    '曹操分身': { key:'caocao', fw:335, fh:182, frames:6, cols:6, ms:[100,100,100,100,100,100], total:600, ax:84, ay:174 },  // 复用曹操
    // 无 GIF 素材的 Boss：按武将 body 图简易合成的攻击动画
    '孟优': { key:'mengyou', fw:200, fh:110, frames:6, cols:6, ms:[90,90,110,110,90,90], total:580, ax:100, ay:96 },
    '越吉': { key:'yueji', fw:200, fh:110, frames:6, cols:6, ms:[90,90,110,110,90,90], total:580, ax:100, ay:96 },
    '通宵虫': { key:'tongxiaochong', fw:200, fh:110, frames:6, cols:6, ms:[90,90,110,110,90,90], total:580, ax:100, ay:96 },
    '南方小鬼': { key:'nanfangxiaogui', fw:200, fh:110, frames:6, cols:6, ms:[90,90,110,110,90,90], total:580, ax:100, ay:96 },
  };
  var NATK_IMG = {}, NATK_TRIED = {};
  function getNormalAtkFx(name) {
    var cfg = NORMAL_ATK_FX[name];
    if (!cfg) return null;
    if (NATK_TRIED[name]) return NATK_IMG[name];
    NATK_TRIED[name] = true;
    try {
      var base = window.__nzHotScriptUrl || (typeof location !== 'undefined' ? location.href : '');
      var url = new URL('./assets/sanguo-fx-atk-' + cfg.key + '.png?v=na1', base).href;
      var img = new Image();
      img.onload = function () {
        if (img.naturalWidth >= cfg.cols * cfg.fw &&
            img.naturalHeight >= Math.ceil(cfg.frames / cfg.cols) * cfg.fh) {
          NATK_IMG[name] = { img: img, cfg: cfg };
        }
      };
      img.src = url;
    } catch (e) {}
    return null;
  }

  // ---- 三国战纪·南蛮动物小兵普攻 GIF 特效精灵表 ----
  // 熊/鹰/豹/老虎 攻击 GIF 全帧横排，透明底；按攻击者姓名识别，在其站位播放扑击动画。
  // 生成脚本 gen_beast_sprites.py；帧参数：帧宽/帧高/帧数/每帧ms。
  var BEAST_FX_CONF = {
    '\u718A':     { key:'bear',    fw:186, fh:128, frames:12, ms:100 }, // 熊
    '\u9E70':     { key:'eagle',   fw:197, fh:128, frames:16, ms:80  }, // 鹰
    '\u8C79':     { key:'leopard', fw:227, fh:128, frames:14, ms:100 }, // 豹
    '\u8001\u864E': { key:'tiger', fw:426, fh:128, frames:14, ms:200 }, // 老虎
    '\u8017\u725B': { key:'yak',      fw:297, fh:134, frames:6, ms:100 }, // 耗牛（甩角顶撞）
    '\u874E\u5B50': { key:'scorpion', fw:89,  fh:49,  frames:4, ms:120 }  // 蝎子（翘尾蓄毒）
  };
  // ---- 三国战纪·圣水机关兽直线喷火特效 ----
  // 参考街机原作机关兽：从口中向一条直线喷出扇形烈焰。素材为透明底精灵表。
  var MECH_FIRE = null, MECH_FIRE_TRIED = false;
  function getMechFire() {
    if (MECH_FIRE_TRIED) return MECH_FIRE;
    MECH_FIRE_TRIED = true;
    try {
      var base = window.__nzHotScriptUrl || (typeof location !== 'undefined' ? location.href : '');
      var img = new Image();
      img.onload = function () {
        if (img.naturalWidth >= 300 && img.naturalHeight >= 100) MECH_FIRE = img;
      };
      img.src = new URL('./assets/sanguo-fx-mechanism-fire.png?v=mech1', base).href;
    } catch (e) {}
    return null;
  }
  getMechFire();

  var BEAST_FX = {}, BEAST_FX_TRIED = {};
  function getBeastFx(name) {
    var cfg = BEAST_FX_CONF[name];
    if (!cfg) return null;
    if (BEAST_FX_TRIED[name]) return BEAST_FX[name];
    BEAST_FX_TRIED[name] = true;
    try {
      var base = window.__nzHotScriptUrl || (typeof location !== 'undefined' ? location.href : '');
      var url = new URL('./assets/sanguo-fx-' + cfg.key + '-normal.png?v=' + cfg.key + '1', base).href;
      var img = new Image();
      img.onload = function () {
        if (img.naturalWidth >= cfg.fw * cfg.frames && img.naturalHeight >= cfg.fh) {
          BEAST_FX[name] = { img: img, cfg: cfg };
        }
      };
      img.src = url;
    } catch (e) {}
    return null;
  }

  // ---- 三国战纪·马超三个超必杀 GIF 特效精灵表 ----
  // 野火燎原·火(914)：34帧@70ms，320x208，8列x5行；
  // 藏伏奔原·冰(934)：27帧@60~80ms，448x216，8列x4行；
  // 藏伏奔原·爆(935)：35帧@70ms，448x224，8列x5行。
  var MC_YE_FX=null, MC_YE_TRIED=false, MC_BI_FX=null, MC_BI_TRIED=false, MC_BA_FX=null, MC_BA_TRIED=false;
  function getMachaoFx(which) {
    var slot = which==='yehuo' ? 'ye' : (which==='bing' ? 'bi' : 'ba');
    if (slot==='ye') { if (MC_YE_TRIED) return MC_YE_FX; MC_YE_TRIED=true; }
    else if (slot==='bi') { if (MC_BI_TRIED) return MC_BI_FX; MC_BI_TRIED=true; }
    else { if (MC_BA_TRIED) return MC_BA_FX; MC_BA_TRIED=true; }
    try {
      var base = window.__nzHotScriptUrl || (typeof location !== 'undefined' ? location.href : '');
      var cfg = slot==='ye' ? {u:'sanguo-fx-machao-yehuo.png?v=mc1', w:2560, h:1040, set:function(v){MC_YE_FX=v;}}
        : slot==='bi' ? {u:'sanguo-fx-machao-bing.png?v=mc1', w:3584, h:864, set:function(v){MC_BI_FX=v;}}
        : {u:'sanguo-fx-machao-bao.png?v=mc1', w:3584, h:1120, set:function(v){MC_BA_FX=v;}};
      var img = new Image();
      img.onload = function () { if (img.naturalWidth>=cfg.w && img.naturalHeight>=cfg.h) cfg.set(img); };
      img.src = new URL('./assets/'+cfg.u, base).href;
    } catch (e) {}
    return null;
  }
  getMachaoFx('yehuo');
  getMachaoFx('bing');
  getMachaoFx('bao');

  // ---- 三国战纪·关羽两个超必杀 GIF 特效精灵表 ----
  // 狂龙出海·火(911)：37帧@60~120ms，361x224，8列x5行；
  // 亢龙有悔·火(931)：42帧@60~80ms，360x224，8列x6行。
  var GY_KL_FX=null, GY_KL_TRIED=false, GY_KAN_FX=null, GY_KAN_TRIED=false;
  function getGuanyuFx(which) {
    var isKL = which==='kuanglong';
    if (isKL) { if (GY_KL_TRIED) return GY_KL_FX; GY_KL_TRIED=true; }
    else { if (GY_KAN_TRIED) return GY_KAN_FX; GY_KAN_TRIED=true; }
    try {
      var base = window.__nzHotScriptUrl || (typeof location !== 'undefined' ? location.href : '');
      var cfg = isKL
        ? {u:'sanguo-fx-guan-kuanglong.png?v=gy1', w:2888, h:1120, set:function(v){GY_KL_FX=v;}}
        : {u:'sanguo-fx-guan-kanglong.png?v=gy1', w:2880, h:1344, set:function(v){GY_KAN_FX=v;}};
      var img = new Image();
      img.onload = function () { if (img.naturalWidth>=cfg.w && img.naturalHeight>=cfg.h) cfg.set(img); };
      img.src = new URL('./assets/'+cfg.u, base).href;
    } catch (e) {}
    return null;
  }
  getGuanyuFx('kuanglong');
  getGuanyuFx('kanglong');

  // ---- 三国战纪·黄忠两个超必杀 GIF 特效精灵表 ----
  // 百步穿杨·冰(915)：25帧@80ms，441x166，8列x4行；
  // 李广射虎·爆(936)：34帧@70ms，448x209，8列x5行。
  var HZ_BB_FX=null, HZ_BB_TRIED=false, HZ_LG_FX=null, HZ_LG_TRIED=false;
  function getHuangzhongFx(which) {
    var isBB = which==='baibu';
    if (isBB) { if (HZ_BB_TRIED) return HZ_BB_FX; HZ_BB_TRIED=true; }
    else { if (HZ_LG_TRIED) return HZ_LG_FX; HZ_LG_TRIED=true; }
    try {
      var base = window.__nzHotScriptUrl || (typeof location !== 'undefined' ? location.href : '');
      var cfg = isBB
        ? {u:'sanguo-fx-huangzhong-baibu.png?v=hz1', w:3528, h:664, set:function(v){HZ_BB_FX=v;}}
        : {u:'sanguo-fx-huangzhong-liguang.png?v=hz1', w:3584, h:1045, set:function(v){HZ_LG_FX=v;}};
      var img = new Image();
      img.onload = function () { if (img.naturalWidth>=cfg.w && img.naturalHeight>=cfg.h) cfg.set(img); };
      img.src = new URL('./assets/'+cfg.u, base).href;
    } catch (e) {}
    return null;
  }
  getHuangzhongFx('baibu');
  getHuangzhongFx('liguang');

  // ---- 三国战纪·张飞两个超必杀 GIF 特效精灵表 ----
  // 夜叉探海·爆(912)：35帧@70ms，425x217，8列x5行；
  // 天崩地裂·爆(932)：37帧@70ms，448x221，8列x5行。
  var ZF_YC_FX=null, ZF_YC_TRIED=false, ZF_TB_FX=null, ZF_TB_TRIED=false;
  function getZhangfeiFx(which) {
    var isYC = which==='yicha';
    if (isYC) { if (ZF_YC_TRIED) return ZF_YC_FX; ZF_YC_TRIED=true; }
    else { if (ZF_TB_TRIED) return ZF_TB_FX; ZF_TB_TRIED=true; }
    try {
      var base = window.__nzHotScriptUrl || (typeof location !== 'undefined' ? location.href : '');
      var cfg = isYC
        ? {u:'sanguo-fx-zhangfei-yicha.png?v=zf1', w:3400, h:1085, set:function(v){ZF_YC_FX=v;}}
        : {u:'sanguo-fx-zhangfei-tianbeng.png?v=zf1', w:3584, h:1105, set:function(v){ZF_TB_FX=v;}};
      var img = new Image();
      img.onload = function () { if (img.naturalWidth>=cfg.w && img.naturalHeight>=cfg.h) cfg.set(img); };
      img.src = new URL('./assets/'+cfg.u, base).href;
    } catch (e) {}
    return null;
  }
  getZhangfeiFx('yicha');
  getZhangfeiFx('tianbeng');

  // ---- 三国战纪·貂蝉/张辽四个超必杀 GIF 特效精灵表 ----
  // 貂蝉 飞燕回廊·冰(917)：26帧@80ms，235x151，8列x4行；飞燕回廊·爆(938)：33帧@60ms，279x169，8列x5行。
  // 张辽 翻雷滚天·雷(916)：58帧@60ms，448x168，8列x8行；风卷残云·雷(937)：27帧@80ms，448x209，8列x4行。
  var DC_FB_FX=null,DC_FB_TRIED=false, DC_FB2_FX=null,DC_FB2_TRIED=false;
  var ZL_FL_FX=null,ZL_FL_TRIED=false, ZL_FJ_FX=null,ZL_FJ_TRIED=false;
  function getDiaoChanFx(which) {
    var isBing = which==='bing';
    if (isBing) { if (DC_FB_TRIED) return DC_FB_FX; DC_FB_TRIED=true; }
    else { if (DC_FB2_TRIED) return DC_FB2_FX; DC_FB2_TRIED=true; }
    try {
      var base = window.__nzHotScriptUrl || (typeof location !== 'undefined' ? location.href : '');
      var cfg = isBing
        ? {u:'sanguo-fx-diaohan-feiyian-bing.png?v=dc1', w:1880, h:604, set:function(v){DC_FB_FX=v;}}
        : {u:'sanguo-fx-diaohan-feiyian-bao.png?v=dc1', w:2232, h:845, set:function(v){DC_FB2_FX=v;}};
      var img = new Image();
      img.onload = function () { if (img.naturalWidth>=cfg.w && img.naturalHeight>=cfg.h) cfg.set(img); };
      img.src = new URL('./assets/'+cfg.u, base).href;
    } catch (e) {}
    return null;
  }
  getDiaoChanFx('bing');
  getDiaoChanFx('bao');
  function getZhangLiaoFx(which) {
    var isFan = which==='fanlei';
    if (isFan) { if (ZL_FL_TRIED) return ZL_FL_FX; ZL_FL_TRIED=true; }
    else { if (ZL_FJ_TRIED) return ZL_FJ_FX; ZL_FJ_TRIED=true; }
    try {
      var base = window.__nzHotScriptUrl || (typeof location !== 'undefined' ? location.href : '');
      var cfg = isFan
        ? {u:'sanguo-fx-zhangliao-fanlei.png?v=zl1', w:3584, h:1344, set:function(v){ZL_FL_FX=v;}}
        : {u:'sanguo-fx-zhangliao-fengjuan.png?v=zl1', w:3584, h:836, set:function(v){ZL_FJ_FX=v;}};
      var img = new Image();
      img.onload = function () { if (img.naturalWidth>=cfg.w && img.naturalHeight>=cfg.h) cfg.set(img); };
      img.src = new URL('./assets/'+cfg.u, base).href;
    } catch (e) {}
    return null;
  }
  getZhangLiaoFx('fanlei');
  getZhangLiaoFx('fengjuan');

  // 用真实兵种精灵绘制冲锋坐骑：按施法者兵种选列（骑兵=0，极兵=4），行按阵营；
  // 朝向 = 精灵该行默认朝向 与 目标方位(dir) 共同决定（两军精灵是镜像的）。
  // 返回 true 表示已用精灵绘制，false 表示图集尚未就绪（调用方回退手绘）。
  function spriteHorse(ctx, x, y, dir, t, side, scale, arm) {
    var img = getUnitSheet();
    if (!img) return false;
    // 施法者为极兵(armType=4)时用极兵自己的兵种图(col 4)，其余兵种仍用骑兵(col 0)
    var col = (arm === 4 || arm === '4') ? 4 : 0;
    var row = side === 'red' ? 1 : 0;      // 行0=蓝方, 行1=红方（未行动的正常姿态）
    var cw = 72, ch = 84;
    var sc = scale || 1;
    var bob = Math.abs(Math.sin(t * 13)) * 1.8;   // 轻微奔跑颠簸
    // 图集是两军镜像站位：蓝方行(row0/2)马头默认朝右，红方行(row1/3)马头默认朝左。
    // 马头最终应朝向目标：wantLeft = 目标在施法者左侧。
    // 精灵自身已朝左时无需翻转；朝右时需要翻转。故翻转 = wantLeft XOR 精灵默认朝左。
    var spriteDefaultLeft = (row === 1 || row === 3);
    var wantLeft = Math.cos(dir) < 0;
    var faceLeft = (wantLeft !== spriteDefaultLeft);
    ctx.save();
    ctx.translate(x, y + 2 - bob);
    ctx.scale(faceLeft ? -sc : sc, sc);
    // 图集每格 72x84，武将位于格内偏下；缩放后以脚点为锚，整体上移让脚落在 y
    ctx.drawImage(img, col * cw, row * ch, cw, ch, -cw / 2, -ch * 0.86, cw, ch);
    ctx.restore();
    return true;
  }

  // skill id -> effect family. Skills share the family when they mean the same thing.
  var FAMILY = {
    978: 'sunjiCombo', 979: 'sunjiDash', /* 孙姬 连斩 / 追击 */
    990: 'mechanism', /* 圣水机关兽喷火反击 */
    1: 'trample', 2: 'charge', 3: 'charge', 4: 'raid', 5: 'fireball', 6: 'log', 7: 'rock',
    8: 'rally', 9: 'arrow', 10: 'arrows', 11: 'firearrow', 12: 'water', 13: 'ram',
    14: 'seal', 15: 'bind', 16: 'confuse', 17: 'heal', 18: 'fireblast', /* 烈火(玄兵基础技) */ 19: 'tsunami',
    20: 'gate', 21: 'vanish', 22: 'weather', 23: 'stone', 24: 'trap', 25: 'music',
    26: 'sneak', 27: 'siege', 28: 'dash', 29: 'heal', 30: 'scout',
    /* ---- 第五时期计谋（T0，id 31~73）逐个配专属动画 ----
       之前只有 31/32 指向占位的 transform，其余 26 个完全没有动画。 */
    31: 'heal',      /* 仁德  恢复友军兵力+计谋点+属性 */
    32: 'arrow',     /* 借箭  伤害敌军，自身恢复 */
    33: 'rock',      /* 威震  震地伤害并降属性 */
    34: 'seal',      /* 破军  伤害并禁咒 */
    35: 'charge',    /* 冲阵  贯穿冲锋 */
    36: 'siege',     /* 破敌  溅射围攻 */
    37: 'arrows',    /* 扫射  范围箭雨+定身 */
    38: 'transform', /* 麒麟  恢复计谋点，可再行动 */
    40: 'heal',      /* 护驾  自身恢复+属性 */
    44: 'bind',      /* 夺锐  伤害并定身 */
    45: 'rally',     /* 驰援  自身与友军恢复+属性 */
    46: 'ram',       /* 掷戟  重击并自陷定身 */
    47: 'siege',     /* 击溃  八邻格多目标伤害+混乱 */
    48: 'ram',       /* 陷阵  八邻格多目标伤害+定身 */
    50: 'rally',     /* 献计  恢复友军计谋点 */
    51: 'bind',      /* 诡谋  八邻格伤害+定身 */
    52: 'arrow',     /* 神机  单箭，可追加一次 */
    53: 'transform', /* 制衡  平分兵力与计谋点 */
    54: 'fireblast',  /* 业火  飞行火球，范围伤害+混乱 */
    55: 'arrows',    /* 连矢  连珠箭 */
    56: 'arrow',     /* 锦帆  远程单箭 */
    58: 'fireblast',     /* 烈火(第五时期计谋) */
    59: 'bind',      /* 苦肉  自损换伤害+定身 */
    60: 'weather',   /* 天灾  天象降属性+混乱 */
    62: 'siege',     /* 无双  八邻格多目标伤害 */
    63: 'heal',      /* 青囊  恢复友军兵力 */
    64: 'confuse',   /* 闭月  伤害+混乱 */
    71: 'rally',     /* 群雄  伤害并召唤己方追加普攻 */
    72: 'heal',      /* 圣仁  恢复多名友军 */
    73: 'heal',      /* 缓济  持续恢复标记 */
    /* ---- 三国战纪武将超必杀 ---- */
    913: 'zhaoyunWheel', /* 赵云 哪吒转轮·火：GIF 火焰轮特效 */
    933: 'zhaoyunDaoshan', /* 赵云 倒转昆仑·火：GIF 火焰轮特效 */
    910: 'zhugeThunder', /* 诸葛亮 雷霆万钧·雷：GIF 雷霆特效 */
    930: 'zhugeStorm',   /* 诸葛亮 呼风唤雨·冰：GIF 水浪特效 */
    /* ---- 三国战纪武将超必杀（马超） ---- */
    914: 'machaoYehuo',  /* 马超 野火燎原·火：GIF 火焰特效 */
    934: 'machaoBing',   /* 马超 藏伏奔原·冰：GIF 冰鸟特效 */
    935: 'machaoBao',    /* 马超 藏伏奔原·爆：GIF 爆炎龙特效 */
    /* ---- 三国战纪武将超必杀（关羽） ---- */
    911: 'guanyuKuanglong', /* 关羽 狂龙出海·火：GIF 火焰龙特效 */
    931: 'guanyuKanglong',  /* 关羽 亢龙有悔·火：GIF 火焰龙特效 */
    /* ---- 三国战纪武将超必杀（黄忠） ---- */
    915: 'huangzhongBaibu',  /* 黄忠 百步穿杨·冰：GIF 射箭冰爆特效 */
    936: 'huangzhongLiguang', /* 黄忠 李广射虎·爆：GIF 射箭爆裂特效 */
    /* ---- 三国战纪武将超必杀（张飞） ---- */
    912: 'zhangfeiYicha',    /* 张飞 夜叉探海·爆：GIF 火焰旋风特效 */
    932: 'zhangfeiTianbeng', /* 张飞 天崩地裂·爆：GIF 火焰爆发特效 */
    /* ---- 三国战纪武将超必杀（貂蝉/张辽） ---- */
    917: 'diaochanFeiyanBing', /* 貂蝉 飞燕回廊·冰：GIF 冰旋风特效 */
    938: 'diaochanFeiyanBao',  /* 貂蝉 飞燕回廊·爆：GIF 火旋风特效 */
    916: 'zhangliaoFanlei',    /* 张辽 翻雷滚天·雷：GIF 雷轮特效 */
    937: 'zhangliaoFengjuan'   /* 张辽 风卷残云·雷：GIF 龙卷风特效 */
  };
  // families that travel from caster to target
  var TRAVEL = { trample: 1, charge: 1, raid: 1, dash: 1, fireball: 1, firearrow: 1, fireblast: 1,
    arrow: 1, arrows: 1, log: 1, rock: 1, ram: 1, siege: 1 };

  function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rgba(c, a) { return 'rgba(' + c + ',' + a.toFixed(3) + ')'; }

  // caster -> target position at progress p, with a slight arc for thrown objects
  function flight(sx, sy, tx, ty, p, arc) {
    var e = ease(clamp(p, 0, 1));
    return { x: lerp(sx, tx, e), y: lerp(sy, ty, e) - (arc || 0) * Math.sin(Math.PI * e) };
  }

  function star(ctx, x, y, r, points, rot) {
    ctx.beginPath();
    for (var i = 0; i < points * 2; i++) {
      var rad = i % 2 ? r * .45 : r;
      var a = rot + i * Math.PI / points;
      var px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function poly(ctx, pts) {
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]); else ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.closePath();
  }

  // ======================= FIRE ============================================
  // 分层火焰：外层热辉光 -> 主体渐变火球 -> 上升火舌 -> 高温白芯 ->
  // 飞散火星 -> 顶部烟柱。火舌只向上（真实火焰向上烧）。
  function flame(ctx, x, y, r, t, o) {
    o = o || {};
    var smoke = o.smoke === undefined ? 1 : o.smoke;
    var embers = o.embers === undefined ? 4 : o.embers;
    var rise = o.rise === undefined ? 1 : o.rise;

    // 1) 热辉光（照亮周围）
    var gg = ctx.createRadialGradient(x, y, r * .2, x, y, r * 2.2);
    gg.addColorStop(0, 'rgba(255,176,64,.40)');
    gg.addColorStop(.42, 'rgba(255,122,30,.15)');
    gg.addColorStop(1, 'rgba(255,92,20,0)');
    ctx.fillStyle = gg;
    ctx.beginPath(); ctx.arc(x, y, r * 2.2, 0, 6.283); ctx.fill();

    // 2) 烟（向上飘的灰褐色团）
    if (smoke) {
      for (var s = 0; s < 3; s++) {
        var sp = (t * .55 + s * .33) % 1;
        var sxp = x + Math.sin(t * 1.5 + s * 2.1) * r * .55 + sp * r * .8;
        var syp = y - r * .7 - sp * r * 3.2 * rise;
        var sr = r * (.45 + sp * 1.05);
        var sg = ctx.createRadialGradient(sxp, syp, 0, sxp, syp, sr);
        sg.addColorStop(0, rgba('86,76,68', .26 * (1 - sp)));
        sg.addColorStop(.6, rgba('62,56,50', .14 * (1 - sp)));
        sg.addColorStop(1, 'rgba(52,46,42,0)');
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(sxp, syp, sr, 0, 6.283); ctx.fill();
      }
    }

    // 3) 主体火球：饱满的水滴形（下圆上收，但不做成尖顶蘑菇）
    var g = ctx.createRadialGradient(x, y - r * .16, r * .08, x, y, r * 1.18);
    g.addColorStop(0, '#fffdf2');
    g.addColorStop(.2, '#ffe589');
    g.addColorStop(.44, '#ffa021');
    g.addColorStop(.68, '#ea5510');
    g.addColorStop(1, 'rgba(148,26,4,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - r * .96, y + r * .26);
    ctx.quadraticCurveTo(x - r * 1.02, y - r * .42, x - r * .44, y - r * .78);
    ctx.quadraticCurveTo(x - r * .16, y - r * .98, x, y - r * .96);
    ctx.quadraticCurveTo(x + r * .16, y - r * .98, x + r * .44, y - r * .78);
    ctx.quadraticCurveTo(x + r * 1.02, y - r * .42, x + r * .96, y + r * .26);
    ctx.quadraticCurveTo(x, y + r * 1.0, x - r * .96, y + r * .26);
    ctx.closePath(); ctx.fill();

    // 4) 向上窜的火舌（细长、摆动）
    var n = 6;
    for (var i = 0; i < n; i++) {
      var ph = t * 6.5 + i * 1.05;
      var tw = r * (.16 + .07 * Math.sin(ph * 1.7));
      var th = r * (1.0 + .55 * Math.sin(ph)) * rise;
      var bx = x + (i - (n - 1) / 2) * r * .3 + Math.sin(ph) * r * .1;
      var by = y - r * .46;
      ctx.fillStyle = i % 2 ? rgba('255,168,40', .82) : rgba('255,214,110', .8);
      ctx.beginPath();
      ctx.moveTo(bx - tw, by);
      ctx.quadraticCurveTo(bx - tw * .8, by - th * .55, bx + Math.sin(ph * 2) * r * .1, by - th);
      ctx.quadraticCurveTo(bx + tw * .8, by - th * .55, bx + tw, by);
      ctx.closePath(); ctx.fill();
    }

    // 5) 高温白芯
    ctx.fillStyle = 'rgba(255,255,242,.82)';
    ctx.beginPath(); ctx.ellipse(x, y + r * .04, r * .3, r * .4, 0, 0, 6.283); ctx.fill();

    // 6) 飞散的火星（带余晖、向上飘）
    if (embers) {
      for (var e = 0; e < embers; e++) {
        var ep = (t * .85 + e * .27) % 1;
        var ex = x + (Math.sin(e * 3.7) * .55 + (e - (embers - 1) / 2) * .42) * r * 1.25
               + Math.sin(t * 2 + e) * r * .28;
        var ey = y - r * .35 - ep * r * 3.4 * rise;
        ctx.fillStyle = rgba('255,' + Math.round(196 - 96 * ep) + ',80', .85 * (1 - ep));
        ctx.beginPath(); ctx.arc(ex, ey, 1.5 * (1 - ep * .45) + .4, 0, 6.283); ctx.fill();
      }
    }
  }

  // ===================== 烈火 / 业火专用：逼真翻滚火团 =====================
  // r=基准半径；t=绝对时间(秒)；o={seed, ground, embers}
  // 层次：热辉光 -> 上翻浓烟 -> 多股翻滚火舌 -> 饱满中层火 -> 白热芯
  //       -> 飞散火星 -> 贴地蔓延的火带（砸地后）
  function infernoFlame(ctx, x, y, r, t, o) {
    o = o || {};
    var seed = o.seed || 0;
    var embers = o.embers === undefined ? 12 : o.embers;

    // 1) 大范围热辉光（照亮周围）
    var gg = ctx.createRadialGradient(x, y, r * .15, x, y, r * 2.6);
    gg.addColorStop(0, 'rgba(255,196,86,.46)');
    gg.addColorStop(.34, 'rgba(255,124,28,.24)');
    gg.addColorStop(.68, 'rgba(224,62,12,.09)');
    gg.addColorStop(1, 'rgba(180,32,0,0)');
    ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, 6.283); ctx.fill();

    // 2) 向上翻滚的浓烟
    for (var s = 0; s < 4; s++) {
      var sp = (t * .5 + s * .25 + seed * .13) % 1;
      var sx = x + Math.sin(t * 1.3 + s * 2.3 + seed) * r * .7 + sp * r * .55;
      var sy = y - r * .75 - sp * r * 3.7;
      var sr = r * (.5 + sp * 1.25);
      var sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
      sg.addColorStop(0, rgba('92,82,72', .30 * (1 - sp)));
      sg.addColorStop(.55, rgba('62,56,50', .15 * (1 - sp)));
      sg.addColorStop(1, 'rgba(45,40,36,0)');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, 6.283); ctx.fill();
    }

    // 3) 翻滚火舌：底部宽、顶端收尖，双频扰动模拟真实火焰腾跃
    var tongues = 9;
    for (var i = 0; i < tongues; i++) {
      var ph = t * 7 + i * .9 + seed;
      var wob = Math.sin(ph) * .55 + Math.sin(ph * 1.7 + 1.3) * .3;
      var span = i / (tongues - 1) - .5;
      var bx = x + span * r * 1.75 + wob * r * .22;
      var by = y + r * .22;
      var tw = r * (.30 - Math.abs(span) * .12) * (.9 + .15 * Math.sin(ph * 1.3));
      var th = r * (1.45 + .7 * Math.sin(ph));
      var tipx = bx + wob * r * .38;
      var tg = ctx.createLinearGradient(bx, by, tipx, by - th);
      tg.addColorStop(0, 'rgba(255,158,34,.95)');
      tg.addColorStop(.45, 'rgba(255,96,20,.82)');
      tg.addColorStop(1, 'rgba(190,32,6,0)');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(bx - tw, by);
      ctx.quadraticCurveTo(bx - tw * .9, by - th * .5, tipx, by - th);
      ctx.quadraticCurveTo(bx + tw * .9, by - th * .5, bx + tw, by);
      ctx.closePath(); ctx.fill();
    }

    // 4) 饱满中层火球（白 -> 黄 -> 橙 -> 红）
    var mg = ctx.createRadialGradient(x, y - r * .15, r * .05, x, y, r * 1.2);
    mg.addColorStop(0, '#fffdf0');
    mg.addColorStop(.18, '#ffe07a');
    mg.addColorStop(.42, '#ff9a20');
    mg.addColorStop(.7, '#e8470c');
    mg.addColorStop(1, 'rgba(150,26,4,0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.moveTo(x - r, y + r * .25);
    ctx.quadraticCurveTo(x - r * 1.05, y - r * .45, x - r * .42, y - r * .85);
    ctx.quadraticCurveTo(x - r * .14, y - r * 1.05, x, y - r * 1.02);
    ctx.quadraticCurveTo(x + r * .14, y - r * 1.05, x + r * .42, y - r * .85);
    ctx.quadraticCurveTo(x + r * 1.05, y - r * .45, x + r, y + r * .25);
    ctx.quadraticCurveTo(x, y + r * 1.05, x - r, y + r * .25);
    ctx.closePath(); ctx.fill();

    // 5) 白热核心（径向柔化，避免硬白球感）
    var hc = ctx.createRadialGradient(x, y + r * .06, 0, x, y + r * .06, r * .5);
    hc.addColorStop(0, 'rgba(255,255,246,.92)');
    hc.addColorStop(.42, 'rgba(255,242,186,.6)');
    hc.addColorStop(1, 'rgba(255,196,72,0)');
    ctx.fillStyle = hc;
    ctx.beginPath(); ctx.ellipse(x, y + r * .05, r * .5, r * .56, 0, 0, 6.283); ctx.fill();

    // 6) 飞散火星（越飘越暗）
    for (var e = 0; e < embers; e++) {
      var ep = (t * 1.1 + e * .137 + seed * .21) % 1;
      var ang = e * 2.4 + seed;
      var ex = x + Math.cos(ang) * r * (.6 + ep * 2.2) + Math.sin(t * 2 + e) * r * .3;
      var ey = y - r * .3 - ep * r * 3.8;
      ctx.fillStyle = rgba('255,' + Math.round(214 - 124 * ep) + ',84', .9 * (1 - ep));
      ctx.beginPath(); ctx.arc(ex, ey, (1.9 - ep * 1.1) + .4, 0, 6.283); ctx.fill();
    }

    // 7) 贴地火带：砸地后沿地面向两侧蔓延
    if (o.ground) {
      for (var g2 = 0; g2 < 6; g2++) {
        var gp = (t * .9 + g2 * .17) % 1;
        var dir = g2 % 2 ? 1 : -1;
        var fx = x + dir * gp * r * 2.3;
        var fy = y + r * .38 + Math.sin(t * 3 + g2) * r * .08;
        var fr = r * (.42 - gp * .3);
        if (fr <= 0) continue;
        var fg2 = ctx.createRadialGradient(fx, fy, 0, fx, fy, fr);
        fg2.addColorStop(0, 'rgba(255,206,96,.78)');
        fg2.addColorStop(.5, 'rgba(255,112,26,.46)');
        fg2.addColorStop(1, 'rgba(200,52,10,0)');
        ctx.fillStyle = fg2;
        ctx.beginPath(); ctx.ellipse(fx, fy, fr * 1.45, fr * .7, 0, 0, 6.283); ctx.fill();
      }
    }
  }

  // 火焰飞行拖尾：沿运动方向撒落一串逐渐变小变暗的火舌
  function flameTrail(ctx, x, y, dir, len, t) {
    for (var i = 0; i < 6; i++) {
      var f = i / 6;
      var px = x - Math.cos(dir) * len * f;
      var py = y - Math.sin(dir) * len * f - f * 3;
      var rr = (5.5 - f * 4.2) * (1 + .12 * Math.sin(t * 12 + i));
      if (rr <= .4) continue;
      var gg = ctx.createRadialGradient(px, py, 0, px, py, rr);
      gg.addColorStop(0, rgba('255,236,168', .8 * (1 - f)));
      gg.addColorStop(.45, rgba('255,146,32', .55 * (1 - f)));
      gg.addColorStop(1, 'rgba(200,50,10,0)');
      ctx.fillStyle = gg;
      ctx.beginPath(); ctx.arc(px, py, rr, 0, 6.283); ctx.fill();
    }
  }

  // 燃烧的箭头头部：紧贴箭尖的火焰 + 朝后拖出的火舌（不是大火球）
  function burningHead(ctx, t) {
    // 核心光团
    var g = ctx.createRadialGradient(0, 0, .5, 0, 0, 9);
    g.addColorStop(0, 'rgba(255,252,224,.98)');
    g.addColorStop(.22, 'rgba(255,206,86,.92)');
    g.addColorStop(.48, 'rgba(255,132,26,.72)');
    g.addColorStop(.78, 'rgba(214,64,12,.34)');
    g.addColorStop(1, 'rgba(160,34,6,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 9, 0, 6.283); ctx.fill();

    // 朝后（-x 方向）拖出的火舌
    for (var i = 0; i < 4; i++) {
      var ph = t * 7 + i * 1.4;
      var len = 5.5 + 3.2 * Math.sin(ph);
      var wob = Math.sin(ph * 1.3) * 1.6;
      var wid = 2.5 - i * .35;
      ctx.fillStyle = i % 2 ? 'rgba(255,168,42,.8)' : 'rgba(255,222,132,.78)';
      ctx.beginPath();
      ctx.moveTo(-2 + i * .5, -wid);
      ctx.quadraticCurveTo(-2 - len * .6, wob - wid * .5, -2 - len, wob);
      ctx.quadraticCurveTo(-2 - len * .6, wob + wid * .5, -2 + i * .5, wid);
      ctx.closePath(); ctx.fill();
    }
    // 飘散的火星
    for (var e = 0; e < 3; e++) {
      var ep = (t * .9 + e * .33) % 1;
      ctx.fillStyle = rgba('255,' + Math.round(190 - 90 * ep) + ',70', .8 * (1 - ep));
      ctx.beginPath();
      ctx.arc(-3 - ep * 9 + Math.sin(t * 5 + e) * 2, Math.sin(t * 4 + e * 2) * 3.4, 1.3 * (1 - ep * .5) + .3, 0, 6.283);
      ctx.fill();
    }
  }

  // 箭矢。fire=true 时火焰在**箭头**位置（尖端），箭杆后段保持干净。
  function arrow(ctx, x, y, dir, fire, t, thin) {
    var a = dir, len = 13;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    if (thin) ctx.scale(.7, .7);   /* 飞矢：细箭 */

    // 杆
    ctx.strokeStyle = fire ? '#f0cf88' : '#e8e2cc'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(len - 3, 0); ctx.stroke();
    // 杆高光
    ctx.strokeStyle = fire ? 'rgba(255,246,206,.5)' : 'rgba(255,255,255,.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-len + 1, -1); ctx.lineTo(len - 4, -1); ctx.stroke();

    // 尾羽（着火时为烧焦的褐色，避免尾部长得像有火）
    ctx.fillStyle = fire ? '#6b4a30' : '#cfc9b6';
    ctx.beginPath();
    ctx.moveTo(-len, 0); ctx.lineTo(-len + 5, -3); ctx.lineTo(-len + 3.4, 0); ctx.lineTo(-len + 5, 3);
    ctx.closePath(); ctx.fill();
    if (fire) {
      ctx.strokeStyle = 'rgba(30,20,14,.55)'; ctx.lineWidth = .9; ctx.stroke();
    }

    // 箭头（金属，着火时炽热）
    var hg = ctx.createLinearGradient(len - 4, 0, len + 5, 0);
    if (fire) { hg.addColorStop(0, '#fff6cd'); hg.addColorStop(.5, '#ffb545'); hg.addColorStop(1, '#ff6712'); }
    else { hg.addColorStop(0, '#fdfaf0'); hg.addColorStop(1, '#c5bfac'); }
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(len + 5, 0); ctx.lineTo(len - 3, -3.4); ctx.lineTo(len - 3, 3.4);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = fire ? 'rgba(255,240,196,.85)' : 'rgba(110,102,88,.85)';
    ctx.lineWidth = 1; ctx.stroke();

    if (fire) {
      // 火焰完全集中在**箭头**上（尖端），箭杆后段保持干净
      ctx.save();
      ctx.translate(len + 3.4, 0);
      burningHead(ctx, t);
      ctx.restore();
      // 炽热的箭头从火里透出来，保持箭矢轮廓可辨
      ctx.save();
      ctx.translate(len + 3.4, 0);
      var hg2 = ctx.createLinearGradient(-4.5, 0, 4.5, 0);
      hg2.addColorStop(0, 'rgba(255,180,60,.0)');
      hg2.addColorStop(.4, 'rgba(255,240,178,.96)');
      hg2.addColorStop(1, '#fffef2');
      ctx.fillStyle = hg2;
      ctx.beginPath();
      ctx.moveTo(5, 0); ctx.lineTo(-3.6, -3.1); ctx.lineTo(-3.6, 3.1);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,244,.95)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // ======================= STONE ===========================================
  // 多面体岩石：受光面渐变 + 暗面碎块 + 斑点 + 棱边高光
  function boulder(ctx, x, y, r, rot, seed) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    var n = 9, pts = [];
    for (var i = 0; i < n; i++) {
      var a = i / n * 6.283;
      var rr = r * (.76 + .26 * Math.sin(seed * 3.1 + i * 2.73));
      pts.push([Math.cos(a) * rr, Math.sin(a) * rr * .86]);
    }
    // 主体：左上受光
    var g = ctx.createLinearGradient(-r, -r, r, r);
    g.addColorStop(0, '#d6d3c4');
    g.addColorStop(.38, '#a9a798');
    g.addColorStop(.74, '#7d7c72');
    g.addColorStop(1, '#575750');
    ctx.fillStyle = g;
    poly(ctx, pts); ctx.fill();

    // 暗面碎块（立体感）
    ctx.fillStyle = 'rgba(58,58,52,.5)';
    poly(ctx, [pts[4], pts[5], pts[6], [pts[6][0] * .35, pts[6][1] * .35]]); ctx.fill();
    ctx.fillStyle = 'rgba(70,70,62,.34)';
    poly(ctx, [pts[7], pts[8], [pts[8][0] * .3, pts[8][1] * .3], [pts[7][0] * .4, pts[7][1] * .4]]); ctx.fill();

    // 受光高光面
    ctx.fillStyle = 'rgba(240,238,226,.42)';
    poly(ctx, [pts[0], pts[1], [pts[1][0] * .45, pts[1][1] * .45], [pts[0][0] * .45, pts[0][1] * .45]]); ctx.fill();

    // 裂纹
    ctx.strokeStyle = 'rgba(44,44,40,.55)'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pts[2][0] * .7, pts[2][1] * .7);
    ctx.lineTo(pts[3][0] * .3, pts[3][1] * .3);
    ctx.lineTo(pts[4][0] * .5, pts[4][1] * .5);
    ctx.stroke();

    // 斑点
    ctx.fillStyle = 'rgba(58,56,50,.45)';
    for (var d = 0; d < 4; d++) {
      var da = d * 1.9 + seed;
      ctx.beginPath();
      ctx.arc(Math.cos(da) * r * .5, Math.sin(da) * r * .4, r * .09, 0, 6.283);
      ctx.fill();
    }
    // 轮廓
    ctx.strokeStyle = 'rgba(36,36,32,.85)'; ctx.lineWidth = 1.6;
    poly(ctx, pts); ctx.stroke();
    ctx.restore();
  }

  // 碎石块（小块，飞溅用）
  function chip(ctx, x, y, r, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = '#8a887c'; ctx.strokeStyle = 'rgba(40,40,36,.7)'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-r, -r * .5); ctx.lineTo(r * .8, -r * .8);
    ctx.lineTo(r, r * .6); ctx.lineTo(-r * .6, r * .7);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // 扬尘（落地/撞击的灰黄尘团）
  function dust(ctx, x, y, k, r, seed) {
    for (var i = 0; i < 8; i++) {
      var a = Math.PI + (i / 7) * Math.PI;         // 向上半圆扩散
      var d = r * (.35 + k * .95) * (.6 + ((i * 13) % 7) / 10);
      var px = x + Math.cos(a) * d;
      var py = y + Math.sin(a) * d * .55 - k * r * .28;
      var rr = r * (.32 + k * .55) * (.7 + ((i * 7) % 5) / 9);
      var g = ctx.createRadialGradient(px, py, 0, px, py, rr);
      g.addColorStop(0, rgba('204,186,146', .62 * (1 - k * .6)));
      g.addColorStop(.55, rgba('176,158,122', .34 * (1 - k * .6)));
      g.addColorStop(1, 'rgba(150,134,104,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(px, py, rr, 0, 6.283); ctx.fill();
    }
  }

  // 落石飞行时的尘迹
  function dustTrail(ctx, x, y, dir, t) {
    for (var i = 0; i < 4; i++) {
      var f = i / 4;
      var px = x - Math.cos(dir) * (4 + f * 16);
      var py = y - Math.sin(dir) * (4 + f * 16) + f * 4;
      var rr = 3.4 - f * 1.6;
      if (rr <= .3) continue;
      ctx.fillStyle = rgba('168,152,120', .34 * (1 - f));
      ctx.beginPath(); ctx.arc(px, py, rr, 0, 6.283); ctx.fill();
    }
  }

  // ======================= WATER ==========================================
  // 水/浪的冲高曲线：迅速冲起，再缓慢回落（末端仍保留水势，不会塌成 0）
  function surge(k) {
    var rise = Math.min(1, k * 3.2);
    var decay = 1 - .52 * k;
    return rise * decay;
  }

  // 落水：地面涟漪 + 上涌水柱 + 飞溅水珠 + 浪尖白沫
  function splash(ctx, x, y, k, t, scale) {
    var s = scale || 1;
    var swell = surge(k);                                // 先涨后落，末端仍有水势
    var fade = 1 - k * .35;

    // 地面涟漪（扁椭圆）
    for (var i = 0; i < 3; i++) {
      var rr = k * (30 + i * 13) * s;
      ctx.strokeStyle = rgba('158,226,255', (.5 - i * .14) * fade);
      ctx.lineWidth = (2.4 - i * .6) * s;
      ctx.beginPath();
      ctx.ellipse(x, y + 2, rr, rr * .34, 0, 0, 6.283);
      ctx.stroke();
    }

    // 水柱
    if (swell > .02) {
      var h = swell * 40 * s;
      var wid = (16 - swell * 5) * s;
      var g = ctx.createLinearGradient(x, y, x, y - h);
      g.addColorStop(0, rgba('52,138,198', .85 * fade));
      g.addColorStop(.4, rgba('96,196,242', .9 * fade));
      g.addColorStop(.82, rgba('178,232,255', .92 * fade));
      g.addColorStop(1, rgba('228,250,255', .95 * fade));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - wid, y + 2);
      ctx.quadraticCurveTo(x - wid * .86, y - h * .55, x - wid * .44, y - h);
      ctx.quadraticCurveTo(x, y - h * 1.14, x + wid * .44, y - h);
      ctx.quadraticCurveTo(x + wid * .86, y - h * .55, x + wid, y + 2);
      ctx.closePath(); ctx.fill();

      // 浪尖白沫
      ctx.fillStyle = rgba('255,255,255', .85 * fade);
      ctx.beginPath();
      ctx.ellipse(x, y - h, wid * .52, wid * .21, 0, 0, 6.283);
      ctx.fill();
      ctx.fillStyle = rgba('238,250,255', .6 * fade);
      for (var fm = 0; fm < 5; fm++) {
        var fa = -Math.PI + fm * .62;
        ctx.beginPath();
        ctx.arc(x + Math.cos(fa) * wid * .48, y - h + Math.sin(fa) * wid * .19, wid * .15, 0, 6.283);
        ctx.fill();
      }
      // 水柱内部高光（体积感）
      ctx.fillStyle = rgba('236,250,255', .3 * fade);
      ctx.beginPath();
      ctx.ellipse(x - wid * .3, y - h * .45, wid * .18, h * .32, .12, 0, 6.283);
      ctx.fill();
    }

    // 飞溅水珠（带重力）
    for (var d = 0; d < 10; d++) {
      var ang = -Math.PI / 2 + (d - 4.5) * .28;
      var spd = .55 + ((d * 37) % 10) / 16;
      var dist = Math.min(1, k * 1.15) * 54 * s * spd;
      var dx = x + Math.cos(ang) * dist;
      var dy = y + Math.sin(ang) * dist + 46 * k * k * s * spd;
      if (dy > y + 4) continue;
      var rr = (3.1 - d * .12) * s;
      ctx.fillStyle = rgba('176,232,255', .9 * fade);
      ctx.beginPath(); ctx.ellipse(dx, dy, rr * .68, rr, 0, 0, 6.283); ctx.fill();
      ctx.fillStyle = rgba('255,255,255', .8 * fade);
      ctx.beginPath(); ctx.arc(dx - rr * .26, dy - rr * .3, rr * .36, 0, 6.283); ctx.fill();
    }
  }

  // 海啸：带卷曲浪头的大浪
  function crest(ctx, x, y, k, t) {
    var swell = surge(k);
    var fade = 1 - k * .3;
    var h = swell * 56;
    var w = 28;
    // 浪体
    var g = ctx.createLinearGradient(x, y, x, y - h);
    g.addColorStop(0, rgba('38,120,180', .85 * fade));
    g.addColorStop(.5, rgba('80,180,228', .88 * fade));
    g.addColorStop(1, rgba('200,242,255', .92 * fade));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - w, y + 3);
    ctx.quadraticCurveTo(x - w * .8, y - h * .62, x - w * .3, y - h);
    ctx.quadraticCurveTo(x + w * .25, y - h * 1.24, x + w * .72, y - h * .82);   // 卷曲的浪头
    ctx.quadraticCurveTo(x + w * .95, y - h * .5, x + w * .55, y - h * .48);
    ctx.quadraticCurveTo(x + w * .2, y - h * .5, x + w * .3, y - h * .2);
    ctx.quadraticCurveTo(x + w * .6, y - h * .02, x + w, y + 3);
    ctx.closePath(); ctx.fill();
    // 浪头白沫
    ctx.fillStyle = rgba('255,255,255', .85 * fade);
    ctx.beginPath();
    ctx.ellipse(x + w * .3, y - h * .95, w * .42, w * .2, -.35, 0, 6.283);
    ctx.fill();
    for (var i = 0; i < 6; i++) {
      var a = -Math.PI * .95 + i * .34;
      ctx.beginPath();
      ctx.arc(x + w * .3 + Math.cos(a) * w * .42, y - h * .95 + Math.sin(a) * w * .18, w * .13, 0, 6.283);
      ctx.fill();
    }
    // 泡沫飘散
    ctx.fillStyle = rgba('240,252,255', .6 * fade);
    for (var b = 0; b < 6; b++) {
      var ba = b * 1.05;
      var bd = k * 44 + ((b * 17) % 9) * 3;
      ctx.beginPath();
      ctx.arc(x + Math.cos(ba) * bd * .9, y - h * .8 - Math.sin(ba) * bd * .45, 1.8, 0, 6.283);
      ctx.fill();
    }
  }

  // ---- impact bursts -----------------------------------------------------
  function burst(ctx, x, y, k, colors, r) {
    for (var i = 0; i < 10; i++) {
      var a = i * .628 + k, rr = r * (.3 + k);
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * rr, y + Math.sin(a) * rr, (1 - k) * 4 + 1, 0, 6.283);
      ctx.fill();
    }
  }

  // ---- main dispatch -----------------------------------------------------
  // 各技能族的动画窗口(ms)：app.js 传入的是"本批次已过去的毫秒数"，这里换算成 0~1。
  // 践踏只演"冲过来→抬蹄→砸地→尘土消散"，不再播放踩扁特效，窗口缩短到 1200ms；
  // 冲锋类也要看得清马群，给 1000ms；其余技能沿用原来的 480ms 节奏。
  var WINDOW = { sunjiCombo: 3000, sunjiDash: 3000, trample: 1200, charge: 1000, raid: 1000, dash: 1000, arrow: 300, fireblast: 900, zhaoyunWheel: 3000,
    zhaoyunDaoshan: 3000, zhugeThunder: 3000, zhugeStorm: 3000,
    machaoYehuo: 3000, machaoBing: 3000, machaoBao: 3000,
    guanyuKuanglong: 3000, guanyuKanglong: 3000,
    huangzhongBaibu: 3000, huangzhongLiguang: 3000,
    zhangfeiYicha: 3000, zhangfeiTianbeng: 3000,
    diaochanFeiyanBing: 3000, diaochanFeiyanBao: 3000, zhangliaoFanlei: 3000, zhangliaoFengjuan: 3000 };
  var WINDOW_DEFAULT = 480;

  /* ===== 出手朝向：按攻击/技能瞬间的敌我位置决定左右 =====
   * sx,sy = 攻击者站位；tx,ty = 目标站位（由 app.js 调用时传入）。
   * 目标在攻击者右侧(dx>0)：特效应朝右；在左侧(dx<0)：应朝左。
   * 正上/正下(同一列，|dx|<=半格)：不判断，保持素材默认朝向（朝向无所谓）。
   * 素材默认朝向不统一，用两张表标注；缺省按"朝右"处理。 */
  var ATK_FACE_DEFAULT = 'R';
  var NORMAL_FACE_L = {  // 默认朝左的普攻素材（其余默认朝右；正面/法术类按朝右处理，镜像差异极小）
    '魏延':1,'彻里吉':1,'沙摩柯':1,'黄盖':1,'赵云':1,
    '孙姬':1,'司马懿':1,'吕布':1,
    // 新增：夏侯渊/张飞/曹操/吕蒙(含分身)默认朝左；曹彰/诸葛亮朝右
    '夏侯渊':1,'张飞':1,'曹操':1,'吕蒙':1,'曹操分身':1
  };
  var BEAST_FACE_L = {};  // 动物扑击素材全部默认朝右
  var ULT_FACE_L = {};    // 超必杀素材基本默认朝右（狂龙出海等）
  function wantFaceLeft(sx, tx) {
    if (typeof sx !== 'number' || typeof tx !== 'number') return null;
    var dx = tx - sx;
    if (Math.abs(dx) <= 28) return null; // 正上/正下(半格内)：不判，保持默认
    return dx < 0;                        // 目标在左 → 朝左
  }
  function flipFor(wantLeft, defaultLeft) {
    if (wantLeft === null || wantLeft === undefined) return false; // 不判 → 不翻，保持默认
    return wantLeft !== !!defaultLeft; // 期望朝向 ≠ 默认朝向 → 翻转
  }
  // 以锚点(anchorX)为轴做水平镜像，保证锚点对准的格心不漂移
  function withFace(ctx, wantLeft, defaultLeft, anchorX, fn) {
    if (flipFor(wantLeft, defaultLeft)) {
      // 关于 anchorX 做水平镜像：x -> 2*anchorX - x。
      // 之前 translate(anchorX) 相当于关于 anchorX/2 镜像，会把特效甩到画布最左侧(x≈0)。
      ctx.save(); ctx.translate(anchorX * 2, 0); ctx.scale(-1, 1);
      fn(); ctx.restore();
    } else fn();
  }
  window.__nzFxFace = { wantFaceLeft: wantFaceLeft, flipFor: flipFor };

  function draw(ctx, ev, pMs, tx, ty, sx, sy) {
    // 出手瞬间记录朝向到攻击者，供单位 sprite 读取，保证 sprite 与特效朝向一致。
    // 正上/正下(wantFaceLeft 返回 null)时不记录，保持上次朝向——朝向无所谓。
    if (ev && ev.source && typeof sx === 'number' && typeof tx === 'number') {
      var _wl = wantFaceLeft(sx, tx);
      if (_wl !== null) {
        ev.source.__nzFaceLeft = _wl;
        // 只在出手特效播放期间锁定朝向；动画结束后由 __nzSGFace.left 回到“面向敌军”的待机朝向
        ev.source.__nzFaceLeftUntil = Date.now() + 500;
      }
    }
    // 三国战纪·圣水机关兽普攻：沿直线向目标喷火（素材宽端在施法者、尖端在目标）。
    if (ev && ev.kind === 'hit' && (ev.skillId === null || ev.skillId === undefined || ev.skillId === 990) &&
        ev.source && /^圣水机关兽/.test(ev.source.name)) {
      var mf = getMechFire();
      if (mf && typeof sx === 'number' && typeof tx === 'number') {
        var p = clamp((pMs || 0) / 720, 0, 1);
        var grow = clamp(p / 0.16, 0, 1);
        var alpha = p > 0.72 ? Math.max(0, 1 - (p - 0.72) / 0.28) : 1;
        var dx = tx - sx, dy = ty - sy;
        var len = Math.sqrt(dx * dx + dy * dy) * grow;
        var fw = len, fh = fw * (mf.naturalHeight / mf.naturalWidth);
        var flick = Math.sin((pMs || 0) / 38) * Math.min(3, fh * 0.12);
        ctx.save();
        ctx.globalAlpha *= alpha;
        ctx.translate(sx, sy);
        ctx.rotate(Math.atan2(dy, dx));
        ctx.drawImage(mf, 0, -fh / 2 + flick, fw, fh);
        ctx.restore();
      }
      return;
    }
    // 三国战纪·武将/Boss 普攻 GIF 特效：普攻事件无 skillId，按攻击者姓名播放对应攻击动画。
    if (ev && ev.kind === 'hit' && (ev.skillId === null || ev.skillId === undefined) &&
        ev.source && NORMAL_ATK_FX[ev.source.name]) {
      var na = getNormalAtkFx(ev.source.name);
      if (na) {
        var nc = na.cfg;
        var nm = Math.max(0, pMs || 0) % nc.total;
        var nacc = 0, nfi = 0;
        for (var nk = 0; nk < nc.frames; nk++) { nacc += nc.ms[nk]; if (nm < nacc) { nfi = nk; break; } nfi = nk; }
        var nfx = (nfi % nc.cols) * nc.fw, nfy = Math.floor(nfi / nc.cols) * nc.fh;
        var nalpha = (pMs || 0) > 1250 ? Math.max(0, 1 - ((pMs || 0) - 1250) / 200) : 1;
        var ndw = nc.fw * 0.46, ndh = nc.fh * 0.46;
        ctx.save();
        ctx.globalAlpha *= nalpha;
        var wl = wantFaceLeft(sx, tx);
        withFace(ctx, wl, NORMAL_FACE_L[ev.source.name], tx, function () {
          ctx.drawImage(na.img, nfx, nfy, nc.fw, nc.fh,
            Math.round(tx - ndw * (nc.ax / nc.fw)), Math.round(ty - ndh * (nc.ay / nc.fh) - 4),
            Math.round(ndw), Math.round(ndh));
        });
        ctx.restore();
      }
      return;
    }
    // 三国战纪·南蛮动物小兵普攻特效：普攻事件无 skillId，按攻击者姓名识别熊/鹰/豹/老虎，
    // 在被攻击目标站位播放扑击 GIF（全帧横排精灵表，保留帧间位移轨迹）。
    if (ev && ev.kind === 'hit' && (ev.skillId === null || ev.skillId === undefined) &&
        ev.source && BEAST_FX_CONF[ev.source.name]) {
      var bx = getBeastFx(ev.source.name);
      if (bx) {
        var bc = bx.cfg;
        var bi = Math.min(bc.frames - 1, Math.floor((pMs || 0) / bc.ms));
        var bsx = bi * bc.fw;
        var bprog = clamp((pMs || 0) / (bc.frames * bc.ms), 0, 1);
        var balpha = bprog > .85 ? Math.max(0, 1 - (bprog - .85) / .15) : 1;
        // 绘制在被攻击目标站位：按原图脚底基准对齐到 target 格心
        var bdw = bc.fw * 0.575, bdh = bc.fh * 0.575;
        ctx.save();
        ctx.globalAlpha *= balpha;
        var bl = wantFaceLeft(sx, tx);
        withFace(ctx, bl, BEAST_FACE_L[ev.source.name], tx, function () {
          ctx.drawImage(bx.img, bsx, 0, bc.fw, bc.fh,
            Math.round(tx - bdw * 0.5), Math.round(ty - bdh * 0.82),
            Math.round(bdw), Math.round(bdh));
        });
        ctx.restore();
      }
      return;
    }
    if (!ev || !ev.skillId) return;
    var fam = FAMILY[ev.skillId];
    if (!fam) return;
    var win = WINDOW[fam] || WINDOW_DEFAULT;
    var p = clamp((pMs || 0) / win, 0, 1);
    var t = performance.now() / 1000;
    var travel = !!TRAVEL[fam];
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';

    if (travel) {
      // in-flight portion: 践踏飞行段占比略小，命中后留给砸地尘土
      var travelEnd = fam === 'trample' ? .26 : .62;
      var fp = clamp(p / travelEnd, 0, 1);
      var pos = flight(sx, sy, tx, ty, fp, (fam === 'rock' || fam === 'log' || fam === 'fireball') ? 26 : (fam === 'fireblast' ? 44 : 12));
      var dir = Math.atan2(ty - sy, tx - sx);
      var alpha = fam === 'trample' ? (p > travelEnd ? Math.max(0, 1 - (p - travelEnd) / .04) : 1)
                                    : (p > .72 ? Math.max(0, 1 - (p - .72) / .28) : 1);
      ctx.globalAlpha = alpha;
      if (fam === 'fireblast') {
        /* 烈火(18/58)/业火(54)：一团逼真火焰抛向敌军。业火54尺寸为烈火两倍 */
        var bigF = ev.skillId === 54, fr = bigF ? 22 : 11, sd = bigF ? 3 : 0;
        flameTrail(ctx, pos.x, pos.y, dir, bigF ? 44 : 26, t);
        infernoFlame(ctx, pos.x, pos.y, fr * (1 + .06 * Math.sin(t * 9)), t,
          { seed: sd, ground: false, embers: bigF ? 16 : 10 });
      } else if (fam === 'fireball') {
        flameTrail(ctx, pos.x, pos.y, dir, 26, t);
        flame(ctx, pos.x, pos.y, 9, t, { embers: 4, smoke: 1, rise: 1 });
      } else if (fam === 'firearrow') {
        /* 火箭：箭身带火，拖出火尾 */
        flameTrail(ctx, pos.x, pos.y, dir, 18, t);
        arrow(ctx, pos.x, pos.y, dir, true, t);
        flame(ctx, pos.x + Math.cos(dir) * 7, pos.y + Math.sin(dir) * 7, 4.5, t, { embers: 3, smoke: 0, rise: 1 });
      } else if (fam === 'arrow') {
        /* 飞矢：单支细箭，快速命中；其余单箭类计谋用常规粗细 */
        arrow(ctx, pos.x, pos.y, dir, false, t, ev.skillId === 9);
      } else if (fam === 'arrows') {
        for (var i = 0; i < 4; i++) {
          var off = (i - 1.5) * 8, pp = clamp((p - i * .06) / .6, 0, 1);
          var q = flight(sx + off, sy - off * .4, tx + off * .5, ty, pp, 18);
          arrow(ctx, q.x, q.y, Math.atan2(ty - (sy - off * .4), tx + off * .5 - (sx + off)), false, t + i);
        }
      } else if (fam === 'trample') {
        /* 践踏：一匹真实骑兵从施法者冲向目标；砸地尘土在命中阶段做 */
        chargeDust(ctx, sx, sy, tx, ty, dir, fp, t, 10);
        if (!spriteHorse(ctx, pos.x, pos.y, dir, t, ev.source && ev.source.side, .78, ev.source && ev.source.arm))
          warhorse(ctx, pos.x, pos.y, dir, t, true);
      } else if (fam === 'charge' || fam === 'raid' || fam === 'dash') {
        /* 冲锋2匹 / 突击3匹并排冲向敌军，用游戏自带的骑兵精灵，后方卷起尘土 */
        var nHorse = ev.skillId === 3 ? 3 : (ev.skillId === 2 ? 2 : (fam === 'charge' ? 2 : 3));
        var spread = nHorse === 3 ? 15 : 16;
        var horseSide = ev.source && ev.source.side;
        for (var h = 0; h < nHorse; h++) {
          var lane = (h - (nHorse - 1) / 2) * spread;
          // 每匹马沿垂直于冲锋方向错开一条"跑道"
          var laneX = -Math.sin(dir) * lane, laneY = Math.cos(dir) * lane;
          var hp = clamp(fp - h * .05, 0, 1);
          var hp0 = flight(sx + laneX, sy + laneY, tx + laneX, ty + laneY, hp, 8);
          chargeDust(ctx, sx + laneX, sy + laneY, tx + laneX, ty + laneY, dir, hp, t, 7);
          if (!spriteHorse(ctx, hp0.x, hp0.y, dir, t + h * .35, horseSide, .72, ev.source && ev.source.arm))
            warhorse(ctx, hp0.x, hp0.y, dir, t + h * .35, true);
        }
      } else if (fam === 'log') {
        log(ctx, pos.x, pos.y, fp * 6);
      } else if (fam === 'rock') {
        dustTrail(ctx, pos.x, pos.y, dir, t);
        boulder(ctx, pos.x, pos.y, 12, fp * 5, ev.skillId);
      } else if (fam === 'ram') {
        ctx.fillStyle = '#7a4a2a'; ctx.strokeStyle = '#3e2414'; ctx.lineWidth = 2;
        ctx.save(); ctx.translate(pos.x, pos.y); ctx.rotate(dir);
        ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -8); ctx.lineTo(-12, 0); ctx.lineTo(-8, 8); ctx.closePath();
        ctx.fill(); ctx.stroke(); ctx.restore();
        splash(ctx, pos.x, pos.y, (t * .6) % 1, t, .55);
      } else if (fam === 'siege') {
        for (var s = 0; s < 3; s++) {
          var ang = dir + (s - 1) * .5, sp = clamp(fp - s * .08, 0, 1);
          var sq = flight(sx, sy, tx, ty, sp, 10);
          arrow(ctx, sq.x + Math.cos(ang) * 6, sq.y + Math.sin(ang) * 6, ang, false, t + s);
        }
      }
      // impact at target after fp reaches 1
      if (fp >= 1) {
        var k = clamp((p - travelEnd) / (1 - travelEnd), 0, 1);
        if (fam === 'trample') {
          /* 践踏命中：马扬起双蹄猛砸地面，卷起尘土与冲击波（不播放踩扁特效） */
          ctx.globalAlpha = 1; // 飞行马已淡出，命中画面需重新置为不透明
          trampleSlam(ctx, tx, ty, dir, k, t, ev.source && ev.source.side, ev.source && ev.source.arm);
        } else if (fam === 'charge' || fam === 'raid' || fam === 'dash') {
          /* 冲锋命中：马群冲过，脚下卷起尘土+冲击波 */
          chargeImpact(ctx, tx, ty, dir, k, t);
        } else if (fam === 'fireblast') {
          /* 火焰砸地：落地闪光 -> 火团翻滚燃烧 -> 地面火带蔓延；业火54为烈火两倍 */
          var bigH = ev.skillId === 54, sdH = bigH ? 3 : 0;
          var rrH = (bigH ? 26 : 13) + k * (bigH ? 20 : 10);
          if (k < .32) {
            var ik = 1 - k / .32;
            var fg = ctx.createRadialGradient(tx, ty, 0, tx, ty, rrH * 1.9);
            fg.addColorStop(0, 'rgba(255,255,235,' + (.85 * ik) + ')');
            fg.addColorStop(.4, 'rgba(255,190,70,' + (.5 * ik) + ')');
            fg.addColorStop(1, 'rgba(255,120,20,0)');
            ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(tx, ty, rrH * 1.9, 0, 6.283); ctx.fill();
            ctx.strokeStyle = 'rgba(255,236,170,' + (.8 * ik) + ')';
            ctx.lineWidth = bigH ? 4 : 2.5;
            ctx.beginPath(); ctx.ellipse(tx, ty + rrH * .25, rrH * (1 + (1 - ik) * 1.4),
              rrH * .4 * (1 + (1 - ik) * 1.4), 0, 0, 6.283); ctx.stroke();
          }
          infernoFlame(ctx, tx, ty, rrH, t, { seed: sdH, ground: true, embers: bigH ? 18 : 11 });
        } else if (fam === 'fireball' || fam === 'firearrow' || fam === 'blaze') {
          /* 火攻命中：只保留火焰燃烧，去掉原先那圈放射状爆炸粒子 */
          flame(ctx, tx, ty, 7 + k * 13, t, { embers: 6, smoke: 1, rise: 1 });
        } else if (fam === 'tsunami') {
          crest(ctx, tx, ty, k, t);
          splash(ctx, tx, ty, k, t, .7);
        } else if (fam === 'water' || fam === 'ram') {
          splash(ctx, tx, ty, k, t, 1);
        } else if (fam === 'rock' || fam === 'stone') {
          dust(ctx, tx, ty, k, 20, ev.skillId);
          // 接触阴影（贴地感）
          ctx.fillStyle = rgba('0,0,0', .28 * (1 - k * .5));
          ctx.beginPath(); ctx.ellipse(tx, ty + 4, 15 - k * 5, 5 - k * 1.6, 0, 0, 6.283); ctx.fill();
          for (var cb = 0; cb < 7; cb++) {
            var ca = cb * .9 + .3, cd = (8 + k * 18);
            var cy = ty - 6 - Math.sin(ca) * (10 + k * 20) + k * k * 34;
            chip(ctx, tx + Math.cos(ca) * cd * .85, cy, 4.2 - k * 1.6, ca + k * 4);
          }
          /* 用户要求：去掉命中后的光圈/放射爆炸粒子 */
        } else if (fam === 'log') {
          dust(ctx, tx, ty, k, 15, ev.skillId);
          /* 用户要求：去掉命中后的光圈/放射爆炸粒子 */
        } else {
          /* 用户要求：其它技能命中后不再画放射状爆炸粒子 */
        }
      }
    } else {
      // self / target-area spells: expanding aura centred on target
      var k2 = clamp(p / .85, 0, 1);
      var a = p > .8 ? Math.max(0, 1 - (p - .8) / .2) : 1;
      ctx.globalAlpha = a;
      if (fam === 'sunjiCombo' || fam === 'sunjiDash') {
        /* 孙姬连斩/追击：GIF 逐帧动画，人物脚底锚点对准目标格。 */
        var isDash = fam === 'sunjiDash';
        var sjImg = isDash ? getSunjiDashFx() : getSunjiComboFx();
        if (sjImg) {
          var SJFR = isDash ? 47 : 30, SJCOL = 8;
          var SJFW = isDash ? 350 : 275, SJFH = isDash ? 170 : 139;
          var SJMS = isDash ? 60 : 90;
          var sjfi = Math.min(SJFR - 1, Math.floor((pMs || 0) / SJMS));
          var sjsx = (sjfi % SJCOL) * SJFW, sjsy = Math.floor(sjfi / SJCOL) * SJFH;
          var sjw = (isDash ? 150 : 130) + p * 10, sjh = sjw * SJFH / SJFW;
          var sjax = isDash ? 201 : 148, sjay = isDash ? 166 : 125;
          withFace(ctx, wantFaceLeft(sx, tx), ULT_FACE_L[fam], tx, function () {
            ctx.drawImage(sjImg, sjsx, sjsy, SJFW, SJFH,
              Math.round(tx - sjw * (sjax / SJFW)), Math.round(ty - sjh * (sjay / SJFH) - 8),
              Math.round(sjw), Math.round(sjh));
          });
        }
      } else if (fam === 'zhaoyunWheel') {
        /* 赵云·哪吒转轮：「赵云必杀2.gif」39 帧完整动画（蓝光起手 -> 火焰轮旋转 -> 持枪突刺 -> 收势）。
           8列x5行网格精灵表，按 62ms/帧顺序播放一次（约 2.4s 播完），末尾由外层 a 淡出。 */
        var zimg = getZhaoFx();
        if (zimg) {
          var ZFR = 39, ZCOL = 8, ZFW = 448, ZFH = 130, ZMS = 62;
          var fi = Math.min(ZFR - 1, Math.floor((pMs || 0) / ZMS));
          var sxz = (fi % ZCOL) * ZFW, syz = Math.floor(fi / ZCOL) * ZFH;
          var zw = 140 + p * 15, zh = zw * ZFH / ZFW;
          // 精灵中人物约在源图 x≈100、y≈72；把该锚点对准目标格，使火焰轮/突刺始终落在目标身上
          withFace(ctx, wantFaceLeft(sx, tx), ULT_FACE_L['zhaoyunWheel'], tx, function () {
            ctx.drawImage(zimg, sxz, syz, ZFW, ZFH,
              Math.round(tx - zw * (100 / ZFW)), Math.round(ty - zh * (72 / ZFH) - 8),
              Math.round(zw), Math.round(zh));
          });
        }
      } else if (fam === 'zhaoyunDaoshan') {
        /* 赵云·倒转昆仑：「赵云必杀.gif」6 帧火焰轮，以目标为中心展开，80ms/帧循环播放，末尾淡出。 */
        var dimg = getDaoshanFx();
        if (dimg) {
          var DFR = 6, DFW = 190, DFH = 133;
          var dfi = Math.floor((pMs || 0) / 80) % DFR;
          var dw2 = 60 + p * 17, dh2 = dw2 * DFH / DFW;
          withFace(ctx, wantFaceLeft(sx, tx), ULT_FACE_L['zhaoyunDaoshan'], tx, function () {
            ctx.drawImage(dimg, dfi * DFW, 0, DFW, DFH,
              Math.round(tx - dw2 / 2), Math.round(ty - dh2 / 2 - 8),
              Math.round(dw2), Math.round(dh2));
          });
        }
      } else if (fam === 'zhugeThunder' || fam === 'zhugeStorm') {
        /* 诸葛亮超必杀：雷霆万钧(910)/呼风唤雨(930) GIF 逐帧动画，人物锚点对准目标。 */
        var isThunder = fam === 'zhugeThunder';
        var gzimg = getZhugeFx(isThunder ? 'thunder' : 'storm');
        if (gzimg) {
          var GFR = isThunder ? 39 : 31, GCOL = 8;
          var GFW = isThunder ? 296 : 448, GFH = isThunder ? 212 : 224;
          var GMS = isThunder ? 70 : 80;
          var gfi = Math.min(GFR - 1, Math.floor((pMs || 0) / GMS));
          var gsx = (gfi % GCOL) * GFW, gsy = Math.floor(gfi / GCOL) * GFH;
          var gzw = isThunder ? (100 + p * 12) : (140 + p * 12);
          var gzh = gzw * GFH / GFW;
          // 源图人物锚点：雷霆万钧约(150,115)，呼风唤雨约(180,115)
          var gax = isThunder ? 150 : 180, gay = 115;
          withFace(ctx, wantFaceLeft(sx, tx), ULT_FACE_L[isThunder ? 'zhugeThunder' : 'zhugeStorm'], tx, function () {
            ctx.drawImage(gzimg, gsx, gsy, GFW, GFH,
              Math.round(tx - gzw * (gax / GFW)), Math.round(ty - gzh * (gay / GFH) - 8),
              Math.round(gzw), Math.round(gzh));
          });
        }
      } else if (fam === 'machaoYehuo' || fam === 'machaoBing' || fam === 'machaoBao') {
        /* 马超超必杀：野火燎原(914)/藏伏奔原·冰(934)/藏伏奔原·爆(935) GIF 逐帧动画，人物锚点对准目标格。 */
        var isYH = fam === 'machaoYehuo', isBI = fam === 'machaoBing';
        var mimg = getMachaoFx(isYH ? 'yehuo' : (isBI ? 'bing' : 'bao'));
        if (mimg) {
          var MFR = isYH ? 34 : (isBI ? 27 : 35), MCOL = 8;
          var MFW = isYH ? 320 : 448, MFH = isYH ? 208 : (isBI ? 216 : 224);
          var MMS = isYH ? 70 : (isBI ? 70 : 70);
          var mfi = Math.min(MFR - 1, Math.floor((pMs || 0) / MMS));
          var msx = (mfi % MCOL) * MFW, msy = Math.floor(mfi / MCOL) * MFH;
          var mzw = isYH ? (130 + p * 12) : (150 + p * 12);
          var mzh = mzw * MFH / MFW;
          // 源图人物脚底锚点：野火燎原约(101,176)，冰约(173,184)，爆约(103,179)
          var max = isYH ? 101 : (isBI ? 173 : 103), may = isYH ? 176 : (isBI ? 184 : 179);
          withFace(ctx, wantFaceLeft(sx, tx), ULT_FACE_L[isYH ? 'machaoYehuo' : (isBI ? 'machaoBing' : 'machaoBao')], tx, function () {
            ctx.drawImage(mimg, msx, msy, MFW, MFH,
              Math.round(tx - mzw * (max / MFW)), Math.round(ty - mzh * (may / MFH) - 8),
              Math.round(mzw), Math.round(mzh));
          });
        }
      } else if (fam === 'guanyuKuanglong' || fam === 'guanyuKanglong') {
        /* 关羽超必杀：狂龙出海(911)/亢龙有悔(931) GIF 逐帧动画，人物脚底锚点对准目标格。 */
        var isKL = fam === 'guanyuKuanglong';
        var gyimg = getGuanyuFx(isKL ? 'kuanglong' : 'kanglong');
        if (gyimg) {
          var GFR = isKL ? 37 : 42, GCOL = 8;
          var GFW = isKL ? 361 : 360, GFH = 224;
          var GMS = 70;
          var gfi = Math.min(GFR - 1, Math.floor((pMs || 0) / GMS));
          var gsx = (gfi % GCOL) * GFW, gsy = Math.floor(gfi / GCOL) * GFH;
          var gzw = 150 + p * 12, gzh = gzw * GFH / GFW;
          // 源图关羽脚底锚点：狂龙出海约(178,203)，亢龙有悔约(177,208)
          var gax = isKL ? 178 : 177, gay = isKL ? 203 : 208;
          withFace(ctx, wantFaceLeft(sx, tx), ULT_FACE_L[isKL ? 'guanyuKuanglong' : 'guanyuKanglong'], tx, function () {
            ctx.drawImage(gyimg, gsx, gsy, GFW, GFH,
              Math.round(tx - gzw * (gax / GFW)), Math.round(ty - gzh * (gay / GFH) - 8),
              Math.round(gzw), Math.round(gzh));
          });
        }
      } else if (fam === 'huangzhongBaibu' || fam === 'huangzhongLiguang') {
        /* 黄忠超必杀：百步穿杨·冰(915)/李广射虎·爆(936) GIF 逐帧动画，人物脚底锚点对准目标格。 */
        var isBB = fam === 'huangzhongBaibu';
        var hzimg = getHuangzhongFx(isBB ? 'baibu' : 'liguang');
        if (hzimg) {
          var HFR = isBB ? 25 : 34, HCOL = 8;
          var HFW = isBB ? 441 : 448, HFH = isBB ? 166 : 209;
          var HMS = isBB ? 80 : 70;
          var hfi = Math.min(HFR - 1, Math.floor((pMs || 0) / HMS));
          var hsx = (hfi % HCOL) * HFW, hsy = Math.floor(hfi / HCOL) * HFH;
          var hzw = 150 + p * 12, hzh = hzw * HFH / HFW;
          // 源图人物脚底锚点：百步穿杨约(64,140)，李广射虎约(63,181)
          var hax = isBB ? 64 : 63, hay = isBB ? 140 : 181;
          withFace(ctx, wantFaceLeft(sx, tx), ULT_FACE_L[isBB ? 'huangzhongBaibu' : 'huangzhongLiguang'], tx, function () {
            ctx.drawImage(hzimg, hsx, hsy, HFW, HFH,
              Math.round(tx - hzw * (hax / HFW)), Math.round(ty - hzh * (hay / HFH) - 8),
              Math.round(hzw), Math.round(hzh));
          });
        }
      } else if (fam === 'zhangfeiYicha' || fam === 'zhangfeiTianbeng') {
        /* 张飞超必杀：夜叉探海·爆(912)/天崩地裂·爆(932) GIF 逐帧动画，人物脚底锚点对准目标格。 */
        var isYC = fam === 'zhangfeiYicha';
        var zfimg = getZhangfeiFx(isYC ? 'yicha' : 'tianbeng');
        if (zfimg) {
          var ZFR = isYC ? 35 : 37, ZCOL = 8;
          var ZFW = isYC ? 425 : 448, ZFH = isYC ? 217 : 221;
          var ZMS = 70;
          var zfi = Math.min(ZFR - 1, Math.floor((pMs || 0) / ZMS));
          var zsx = (zfi % ZCOL) * ZFW, zsy = Math.floor(zfi / ZCOL) * ZFH;
          var zzw = 150 + p * 12, zzh = zzw * ZFH / ZFW;
          // 源图人物脚底锚点：夜叉探海约(128,203)，天崩地裂约(143,207)
          var zax = isYC ? 128 : 143, zay = isYC ? 203 : 207;
          withFace(ctx, wantFaceLeft(sx, tx), ULT_FACE_L[isYC ? 'zhangfeiYicha' : 'zhangfeiTianbeng'], tx, function () {
            ctx.drawImage(zfimg, zsx, zsy, ZFW, ZFH,
              Math.round(tx - zzw * (zax / ZFW)), Math.round(ty - zzh * (zay / ZFH) - 8),
              Math.round(zzw), Math.round(zzh));
          });
        }
      } else if (fam === 'diaochanFeiyanBing' || fam === 'diaochanFeiyanBao' || fam === 'zhangliaoFanlei' || fam === 'zhangliaoFengjuan') {
        /* 貂蝉/张辽超必杀 GIF 逐帧动画，人物脚底锚点对准目标格。 */
        var isDC = fam === 'diaochanFeiyanBing' || fam === 'diaochanFeiyanBao';
        var isBing = fam === 'diaochanFeiyanBing';
        var isFan = fam === 'zhangliaoFanlei';
        var qimg = isDC ? getDiaoChanFx(isBing ? 'bing' : 'bao') : getZhangLiaoFx(isFan ? 'fanlei' : 'fengjuan');
        if (qimg) {
          var QCOL = 8;
          var QFR = isBing ? 26 : (fam === 'diaochanFeiyanBao' ? 33 : (isFan ? 58 : 27));
          var QFW = isDC ? (isBing ? 235 : 279) : 448;
          var QFH = isBing ? 151 : (fam === 'diaochanFeiyanBao' ? 169 : (isFan ? 168 : 209));
          // 翻雷滚天58帧需压缩到50ms才能在3s内播完；其余按原速
          var QMS = isFan ? 50 : (isBing ? 80 : (fam === 'diaochanFeiyanBao' ? 70 : 80));
          var qfi = Math.min(QFR - 1, Math.floor((pMs || 0) / QMS));
          var qsx = (qfi % QCOL) * QFW, qsy = Math.floor(qfi / QCOL) * QFH;
          var qzw = 150 + p * 12, qzh = qzw * QFH / QFW;
          // 源图人物脚底锚点：飞燕冰(117,141)、飞燕爆(155,149)、翻雷(115,138)、风卷(87,172)
          var qax = isDC ? (isBing ? 117 : 155) : (isFan ? 115 : 87);
          var qay = isDC ? (isBing ? 141 : 149) : (isFan ? 138 : 172);
          var qFaceKey = isDC ? 'diaochanFeiyan' : (isFan ? 'zhangliaoFanlei' : 'zhangliaoFengjuan');
          withFace(ctx, wantFaceLeft(sx, tx), ULT_FACE_L[qFaceKey], tx, function () {
            ctx.drawImage(qimg, qsx, qsy, QFW, QFH,
              Math.round(tx - qzw * (qax / QFW)), Math.round(ty - qzh * (qay / QFH) - 8),
              Math.round(qzw), Math.round(qzh));
          });
        }
      } else if (fam === 'heal' || fam === 'rally') {
        var col = fam === 'heal' ? '#b6ff9e' : '#ffe08a';
        ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 3;
        for (var plus = 0; plus < 2; plus++) {
          ctx.globalAlpha = a * (1 - plus * .4);
          ctx.fillRect(tx - 3, ty - 12 - k2 * 8, 6, 26 + k2 * 16);
          ctx.fillRect(tx - 12 - k2 * 8, ty - 3, 26 + k2 * 16, 6);
        }
        ctx.globalAlpha = a;
        for (var sp2 = 0; sp2 < 6; sp2++) {
          var ang2 = sp2 * 1.047 + t, rr2 = k2 * 20;
          ctx.beginPath(); ctx.arc(tx + Math.cos(ang2) * rr2, ty + Math.sin(ang2) * rr2 - k2 * 10, 2, 0, 6.283); ctx.fill();
        }
      } else if (fam === 'blaze') {
        /* 火攻命中：去掉爆炸粒子，只留火焰 */
        flame(ctx, tx, ty, 9 + k2 * 15, t, { embers: 6, smoke: 1, rise: 1 });
      } else if (fam === 'tsunami') {
        crest(ctx, tx, ty, k2, t);
        splash(ctx, tx, ty, k2, t, .8);
      } else if (fam === 'water') {
        splash(ctx, tx, ty, k2, t, 1);
      } else if (fam === 'confuse' || fam === 'seal' || fam === 'bind') {
        var cc = fam === 'seal' ? '#d9a6ff' : fam === 'bind' ? '#ffd27a' : '#c7b3ff';
        ctx.strokeStyle = cc; ctx.lineWidth = 2.5;
        star(ctx, tx, ty, 8 + k2 * 16, fam === 'confuse' ? 7 : 4, t * 2);
        ctx.stroke();
        ctx.beginPath(); ctx.arc(tx, ty, 10 + k2 * 14, 0, 6.283); ctx.stroke();
        if (fam === 'confuse') { ctx.fillStyle = cc; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('?', tx, ty - 18 - k2 * 6); }
      } else if (fam === 'gate' || fam === 'vanish' || fam === 'sneak') {
        ctx.strokeStyle = fam === 'gate' ? '#a6e8ff' : '#cbb8ff'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(tx, ty, 6 + k2 * 18, 0, 6.283); ctx.stroke();
        ctx.globalAlpha = a * (1 - k2);
        ctx.fillStyle = fam === 'gate' ? '#8fdcff' : '#b9a6ff';
        ctx.beginPath(); ctx.arc(tx, ty, 12 + k2 * 8, 0, 6.283); ctx.fill();
      } else if (fam === 'weather') {
        ctx.strokeStyle = '#bfe9ff'; ctx.lineWidth = 2.5;
        for (var w2 = 0; w2 < 3; w2++) { ctx.beginPath(); ctx.arc(tx, ty, 8 + k2 * (10 + w2 * 8), t + w2, t + w2 + 3); ctx.stroke(); }
        ctx.fillStyle = '#fff1b0'; star(ctx, tx, ty, 7, 6, t * 3); ctx.fill();
      } else if (fam === 'stone' || fam === 'trap') {
        for (var rk = 0; rk < 4; rk++) {
          var ra = rk * 1.571 + .4;
          boulder(ctx, tx + Math.cos(ra) * (8 + k2 * 15), ty + Math.sin(ra) * (7 + k2 * 11) + k2 * 4, 8 + (1 - k2) * 4, ra, rk + 3);
        }
        dust(ctx, tx, ty + 4, k2, 15, rk + 3);
      } else if (fam === 'music') {
        ctx.fillStyle = '#ffd6f2'; ctx.font = 'bold 18px serif'; ctx.textAlign = 'center';
        for (var m2 = 0; m2 < 3; m2++) { ctx.globalAlpha = a * (1 - m2 * .25); ctx.fillText('♪', tx - 12 + m2 * 12, ty - k2 * 16 - m2 * 5); }
      } else if (fam === 'scout') {
        ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(tx, ty, 10 + k2 * 12, 0, 6.283); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(tx - 16, ty); ctx.quadraticCurveTo(tx, ty - 14, tx + 16, ty); ctx.quadraticCurveTo(tx, ty + 14, tx - 16, ty); ctx.stroke();
        ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(tx, ty, 3.5, 0, 6.283); ctx.fill();
      } else if (fam === 'transform') {
        var tg = ctx.createLinearGradient(tx, ty + 20, tx, ty - 24 - k2 * 10);
        tg.addColorStop(0, 'rgba(166,232,255,0)'); tg.addColorStop(1, 'rgba(166,232,255,.9)');
        ctx.fillStyle = tg; ctx.globalAlpha = a * .85;
        ctx.fillRect(tx - 10 - k2 * 6, ty - 26 - k2 * 10, 20 + k2 * 12, 46 + k2 * 16);
      } else {
        star(ctx, tx, ty, 8 + k2 * 14, 5, t * 2); ctx.strokeStyle = '#fff0b8'; ctx.lineWidth = 2.5; ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 装甲战马：侧视奔腾 + 金属面甲/红缨 + 鳞甲马衣 + 金边铆钉，头朝飞行方向(+x)
  // armored=true 时披甲（冲锋用）；鬃尾、四蹄随节奏摆动
  function warhorse(ctx, x, y, dir, t, armored) {
    ctx.save(); ctx.translate(x, y);
    // 手绘马默认头朝右(+x)。目标在左时水平镜像而非旋转180°（否则马会倒立）；
    // 仅保留俯仰小倾角，保证任何站位下四蹄朝下、马头朝目标。
    var mh = Math.cos(dir) < 0;
    var tilt = Math.atan2(Math.sin(dir), Math.abs(Math.cos(dir)));
    ctx.scale(mh ? -1 : 1, 1); ctx.rotate(mh ? -tilt : tilt);
    var gal = Math.sin(t * 15);
    var bob = Math.abs(Math.sin(t * 15)) * 2.2;
    ctx.translate(0, -bob);
    ctx.fillStyle = 'rgba(0,0,0,.3)';
    ctx.beginPath(); ctx.ellipse(-2, 8 + bob, 15, 3.5, 0, 0, 6.283); ctx.fill();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    function leg(lx, phase, back) {
      var sw = Math.sin(t * 15 + phase) * 6;
      ctx.strokeStyle = back ? '#33200f' : '#4a2f19';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(lx, 2); ctx.lineTo(lx - 2 + sw * .5, 7);
      ctx.lineTo(lx - 4 + sw, 12 - Math.max(0, sw) * .5); ctx.stroke();
      if (armored) { // 小腿护甲
        ctx.strokeStyle = 'rgba(150,160,170,.75)'; ctx.lineWidth = 3.8;
        ctx.beginPath(); ctx.moveTo(lx - 2.6 + sw * .7, 8); ctx.lineTo(lx - 4 + sw, 11.5 - Math.max(0, sw) * .5); ctx.stroke();
      }
      ctx.fillStyle = '#1c110a';
      ctx.beginPath(); ctx.ellipse(lx - 4 + sw, 12 - Math.max(0, sw) * .5, 2.9, 2, 0, 0, 6.283); ctx.fill();
    }
    leg(-8, Math.PI, true); leg(-5, 0.2, true);
    leg(7, 0.4, false); leg(10, Math.PI + .4, false);

    // 马尾
    ctx.strokeStyle = '#2a1a0f'; ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.moveTo(-13, -3); ctx.quadraticCurveTo(-20, -5 + gal * 2, -26, -1 + gal * 3); ctx.stroke();
    ctx.lineWidth = 2.4; ctx.strokeStyle = '#3d2717';
    ctx.beginPath(); ctx.moveTo(-14, -2); ctx.quadraticCurveTo(-21, -1 + gal * 2, -27, 3 + gal * 3); ctx.stroke();

    // 马身
    var bg = ctx.createLinearGradient(0, -10, 0, 5);
    bg.addColorStop(0, '#6b4426'); bg.addColorStop(.55, '#4a2d18'); bg.addColorStop(1, '#2e1c0e');
    ctx.fillStyle = bg; ctx.strokeStyle = '#201309'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(0, -2, 13, 6.8, 0, 0, 6.283); ctx.fill(); ctx.stroke();

    // 装甲马衣：覆盖背脊的金属鳞甲
    if (armored) {
      var ag = ctx.createLinearGradient(0, -10, 0, 1);
      ag.addColorStop(0, '#c9d3db'); ag.addColorStop(.45, '#8e9ba8'); ag.addColorStop(1, '#4c5865');
      ctx.fillStyle = ag; ctx.strokeStyle = '#28323c'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-11, -6);
      ctx.bezierCurveTo(-8, -10.5, 0, -11, 8, -8);
      ctx.lineTo(9.5, -4);
      ctx.bezierCurveTo(2, -6.8, -6, -6.8, -12, -3);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // 鳞片分缝
      ctx.strokeStyle = 'rgba(40,55,68,.65)'; ctx.lineWidth = .8;
      for (var s = 0; s < 3; s++) {
        ctx.beginPath(); ctx.moveTo(-9 + s * 5, -8 + s * .2);
        ctx.quadraticCurveTo(-6 + s * 5, -4.5 + s * .2, -9 + s * 5 + 1, -3 + s * .2); ctx.stroke();
      }
      // 金边 + 铆钉
      ctx.strokeStyle = '#d8b455'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-11, -6); ctx.bezierCurveTo(-8, -10.5, 0, -11, 8, -8); ctx.stroke();
      ctx.fillStyle = '#f2d98a';
      var rivets = [[-10,-5.5],[-5,-8.5],[0,-9],[5,-8],[8,-6]];
      for (var r = 0; r < rivets.length; r++) { ctx.beginPath(); ctx.arc(rivets[r][0], rivets[r][1], .8, 0, 6.283); ctx.fill(); }
      // 绛红鞍鞯
      ctx.fillStyle = '#a8322c'; ctx.strokeStyle = '#5e1613'; ctx.lineWidth = .8;
      ctx.beginPath(); ctx.moveTo(-3, -7); ctx.lineTo(3, -7); ctx.lineTo(4, -3.5); ctx.lineTo(-4, -3.5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#d8b455'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(-3, -7); ctx.quadraticCurveTo(0, -9.5, 3, -7); ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(214,168,110,.28)';
      ctx.beginPath(); ctx.ellipse(-6, -4, 6, 2.6, -.12, 0, 6.283); ctx.fill();
    }

    // 马颈 + 头
    ctx.fillStyle = '#4b2f1a'; ctx.strokeStyle = '#201309';
    ctx.beginPath();
    ctx.moveTo(8, -5); ctx.lineTo(15, -14); ctx.lineTo(21, -16);
    ctx.lineTo(23, -12); ctx.lineTo(18, -10); ctx.lineTo(12, -2);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18, -16); ctx.lineTo(19, -20); ctx.lineTo(21, -16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#33200f';
    ctx.beginPath(); ctx.ellipse(21.5, -13, 2.4, 1.8, 0, 0, 6.283); ctx.fill();

    // 鬃毛
    ctx.strokeStyle = '#24150b'; ctx.lineWidth = 2.4;
    for (var m = 0; m < 5; m++) {
      ctx.beginPath(); ctx.moveTo(9 + m * 1.6, -7 - m * 1.5);
      ctx.quadraticCurveTo(5 - gal * 2, -12 - m * 1.2, 2 + gal * 2.5, -15 - m * .8); ctx.stroke();
    }

    if (armored) {
      // 马面甲（金属面具）+ 中脊金线
      var fg = ctx.createLinearGradient(16, -19, 24, -12);
      fg.addColorStop(0, '#d5dfe6'); fg.addColorStop(1, '#485765');
      ctx.fillStyle = fg; ctx.strokeStyle = '#28323c'; ctx.lineWidth = .9;
      ctx.beginPath(); ctx.moveTo(18, -18); ctx.lineTo(22, -17); ctx.lineTo(24, -13.5);
      ctx.lineTo(21, -12.5); ctx.lineTo(19, -15); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#d8b455'; ctx.lineWidth = .8;
      ctx.beginPath(); ctx.moveTo(19, -18); ctx.lineTo(21, -13); ctx.stroke();
      // 额顶红缨
      ctx.strokeStyle = '#e05545'; ctx.lineWidth = 1.4;
      for (var q = 0; q < 3; q++) {
        ctx.beginPath(); ctx.moveTo(19 + q * .5, -19);
        ctx.quadraticCurveTo(17 - gal * 2 + q, -23 - q, 13 - gal * 3 + q * 1.5, -24 - q * .8); ctx.stroke();
      }
      ctx.fillStyle = '#d8b455'; ctx.beginPath(); ctx.arc(19, -19, 1.4, 0, 6.283); ctx.fill();
      // 胸前护甲 + 红缨球
      ctx.fillStyle = '#8e9ba8'; ctx.beginPath();
      ctx.moveTo(10, -4); ctx.lineTo(13, -8); ctx.lineTo(14, -4); ctx.lineTo(11, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e05545'; ctx.beginPath(); ctx.arc(13, -1, 1.8, 0, 6.283); ctx.fill();
    }

    ctx.fillStyle = '#ffe6b0';
    ctx.beginPath(); ctx.arc(19.5, -14.5, 1, 0, 6.283); ctx.fill();
    ctx.restore();
  }

  // 冲锋尘带：沿冲锋方向在马后方翻滚扬起的尘土
  function chargeDust(ctx, sx, sy, tx, ty, dir, fp, t, count) {
    for (var dd = 0; dd < count; dd++) {
      var bk = clamp(fp - dd * .05, 0, 1);
      var bp = flight(sx, sy, tx, ty, bk, 6);
      var back = dd * 2.8, swirl = Math.sin(t * 7 + dd * 1.3);
      var dx = bp.x - Math.cos(dir) * back + swirl * 3.2;
      var lift = (dd / count) * 12 + Math.abs(swirl) * 3;
      var dy = bp.y - Math.sin(dir) * back - lift + 5 + (dd % 3) * 2;
      var rr = (5 + (dd % 4) * 1.7) * (1 - dd / (count + 6));
      if (rr <= .4) continue;
      var g = ctx.createRadialGradient(dx, dy, 0, dx, dy, rr);
      g.addColorStop(0, rgba('206,190,154', .5 * (1 - dd / (count + 2))));
      g.addColorStop(.55, rgba('178,160,126', .3 * (1 - dd / (count + 2))));
      g.addColorStop(1, 'rgba(150,134,104,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(dx, dy, rr, 0, 6.283); ctx.fill();
    }
  }

  // 践踏砸地：马扬起前双蹄猛砸地面，卷起尘土与冲击波；不绘制被踩扁的敌军
  function trampleSlam(ctx, x, y, dir, k, t, side, arm) {
    ctx.save();

    // 地面阴影
    ctx.fillStyle = 'rgba(0,0,0,.28)';
    ctx.beginPath(); ctx.ellipse(x, y + 8, 16, 4, 0, 0, 6.283); ctx.fill();
    // 冲击波环
    if (k >= .10 && k < .48) {
      var wk = (k - .10) / .38;
      ctx.strokeStyle = rgba('214,196,158', .75 * (1 - wk));
      ctx.lineWidth = 3 * (1 - wk) + .5;
      ctx.beginPath(); ctx.ellipse(x, y + 7, 8 + wk * 28, 3 + wk * 10, 0, 0, 6.283); ctx.stroke();
    }
    // 砸地尘土
    if (k >= .10 && k < .72) {
      var dk = (k - .10) / .62;
      for (var d = 0; d < 9; d++) {
        var a = d * .7 + .3, rad = (6 + dk * 18) * (.6 + (d % 3) * .2);
        var px = x + Math.cos(a) * rad, py = y + 7 - Math.abs(Math.sin(a)) * (7 + dk * 13) + dk * 8;
        ctx.fillStyle = rgba('196,178,142', .45 * (1 - dk));
        ctx.beginPath(); ctx.arc(px, py, (2.6 + (d % 3)) * (1 - dk * .5), 0, 6.283); ctx.fill();
      }
    }

    // ===== 砸地的骑兵（用游戏自带精灵，前倾模拟扬蹄砸下）=====
    ctx.save();
    ctx.globalAlpha = clamp(k / .08, 0, 1);   // 与冲锋而来的战马交叉淡入
    if (!spriteHorse(ctx, x - 2, y - 6, dir, t, side, .92, arm)) {
      // 图集未就绪时的手绘兜底（维持原有观感）
      ctx.translate(x - 4, y - 10);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = '#3a2415'; ctx.lineWidth = 3.6;
      ctx.beginPath(); ctx.moveTo(-9, -3); ctx.lineTo(-10, 5); ctx.lineTo(-12, 11); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-6, -3); ctx.lineTo(-5, 5); ctx.lineTo(-7, 11); ctx.stroke();
      ctx.fillStyle = '#4a2f1a';
      ctx.beginPath(); ctx.ellipse(-2, -8, 12, 6.4, 0, 0, 6.283); ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  }

  // 冲锋命中：马群冲过目标，脚下冲击尘浪
  function chargeImpact(ctx, x, y, dir, k, t) {
    ctx.save();
    var dk = clamp(k / .7, 0, 1);
    for (var d = 0; d < 10; d++) {
      var a = d * .63, rad = (5 + dk * 22) * (.5 + (d % 4) * .18);
      var px = x + Math.cos(a) * rad, py = y + 4 - Math.abs(Math.sin(a)) * (5 + dk * 12) + dk * 6;
      var rr = (2.8 + (d % 3) * 1.4) * (1 - dk * .45);
      ctx.fillStyle = rgba('196,178,142', .5 * (1 - dk));
      ctx.beginPath(); ctx.arc(px, py, rr, 0, 6.283); ctx.fill();
    }
    if (k < .5) {
      var wk = k / .5;
      ctx.strokeStyle = rgba('220,204,168', .6 * (1 - wk)); ctx.lineWidth = 3 * (1 - wk) + .5;
      ctx.beginPath(); ctx.ellipse(x, y + 6, 8 + wk * 24, 3 + wk * 8, 0, 0, 6.283); ctx.stroke();
    }
    ctx.restore();
  }

  function hoof(ctx, x, y, dir, t) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(dir);
    // horse hoof: rounded dark shape + lighter rim
    ctx.fillStyle = '#4a2f1c';
    ctx.beginPath(); ctx.ellipse(0, 0, 8, 6, 0, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#d9b47a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, 8, 6, 0, 0, 6.283); ctx.stroke();
    ctx.fillStyle = '#2b1a10';
    ctx.beginPath(); ctx.ellipse(0, 0, 4.5, 3.4, 0, 0, 6.283); ctx.fill();
    ctx.restore();
  }

  function log(ctx, x, y, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = '#8a5a32'; ctx.strokeStyle = '#4a2e18'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-13, -6, 26, 12, 3) : ctx.rect(-13, -6, 26, 12);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#6b4326'; ctx.lineWidth = 1.4;
    for (var i = -8; i <= 8; i += 5) { ctx.beginPath(); ctx.moveTo(i, -5); ctx.lineTo(i + 2, 5); ctx.stroke(); }
    ctx.restore();
  }

  window.__nzBattleSkillFx = { draw: draw, FAMILY: FAMILY };
})();

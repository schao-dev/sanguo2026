/* battle-bar.js
   Battle page, short landscape only.

   * zooms `.map-scroll` with CSS `zoom` so the 56px tile grid keeps its aspect ratio and the
     map becomes draggable in both directions (the zoom goes on the scroll container so the
     game's own `clientWidth` / `scrollLeft` / `scrollTo()` maths stays in one coordinate space);
   * builds ONE single-row strip along the bottom: officer name + 武/智/攻/防/兵 | terrain
     read-out | the game's own command buttons;
   * builds a small centred read-out under the info bar with 兵种 / 步数 / 行动 / 计谋点.

   Terrain data comes from `window.__nzTerrainInfo(x, y)`, which app.js exposes from inside its
   own closure (it needs the battle state, the tile grid and the rule tables).  The tile click
   itself is reported through `window.__nzTileTap(x, y)`, called by the game's own handler, so
   no game logic is touched.

   Diagnostics are written to <html data-nz-bar="...">. */
(function () {
  'use strict';
  var MQ = '(orientation: landscape)';
  var TILE = 56;          // the game's own tile size in CSS px
  var ROWS = 10;          // show at least this many rows
  var BAR_H = 30;         // bottom strip
  var root = document.documentElement;
  var bar = null, unitBox = null, terrainBox = null, actionsBox = null, topUnit = null;
  var avatarEl = null, nameEl = null, avatarSig = '';
  var summary = null, summaryHome = null, summaryNext = null;
  var actions = null, actionsHome = null, actionsNext = null;
  var probe = null, pending = 0, active = false;
  var unitSig = null, terrainSig = null, probeSig = null, fitKey = null, topSig = null;

  function mq() {
    try { return !!(window.matchMedia && window.matchMedia(MQ).matches); } catch (e) { return false; }
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }
  function txt(id) {
    var n = document.getElementById(id);
    return n ? n.textContent.replace(/\s+/g, ' ').trim() : '';
  }
  function pct(mul) {
    var p = Math.round((mul - 1) * 100);
    return (p > 0 ? '+' : '') + p + '%';
  }
  function abbr(name) { return name ? String(name).charAt(0) : '?'; }
  function item(label, value, pri) {
    var s = el('span', 'nz-t-item');
    s.appendChild(el('i', null, label));
    s.appendChild(el('b', null, value));
    if (pri) s.setAttribute('data-pri', String(pri));
    return s;
  }
  function slice(list) { return Array.prototype.slice.call(list || []); }

  // ---- zoom capability probe ------------------------------------------------
  // CSS `zoom` is non-standard: several WebView builds accept the property but
  // do not render it.  Detect that by measuring a 100px probe at zoom 0.5.
  var _nzZoomOK = null;
  function zoomWorks() {
    if (_nzZoomOK !== null) return _nzZoomOK;
    try {
      var d = document.createElement('div');
      d.style.cssText = 'position:absolute;left:-9999px;top:0;width:100px;height:10px;zoom:0.5';
      (document.body || document.documentElement).appendChild(d);
      var w = d.getBoundingClientRect().width;
      if (d.parentNode) d.parentNode.removeChild(d);
      _nzZoomOK = Math.abs(w - 50) < 2;   // 100 * 0.5 => 50 if zoom is honoured
    } catch (e) { _nzZoomOK = false; }
    return _nzZoomOK;
  }
  function applyScale(el, s) {
    if (zoomWorks()) {
      el.style.zoom = String(s);
      el.style.transform = '';
      el.style.transformOrigin = '';
    } else {
      el.style.zoom = '';
      el.style.transformOrigin = '0 0';
      el.style.transform = 'scale(' + s + ')';
    }
  }
  function clearScale(el) {
    el.style.zoom = '';
    el.style.transform = '';
    el.style.transformOrigin = '';
  }

  // ------------------------------------------------------------------ map zoom
  function clearMap(ms) {
    if (!ms) return;
    clearScale(ms);
    ms.style.width = '';
    ms.style.height = '';
    root.style.removeProperty('--nz-bs');
  }

  function fitMap() {
    var area = document.querySelector('.battle-game .battle-area');
    var ms = area ? area.querySelector('.map-scroll') : null;
    if (!area || !ms) return null;
    if (!mq()) { clearMap(ms); return null; }
    var availW = area.clientWidth, availH = area.clientHeight - BAR_H;
    if (!(availW > 0 && availH > 0)) return null;
    var s = availH / (ROWS * TILE);
    s = Math.max(0.5, Math.min(1, s));
    s = Math.round(s * 1000) / 1000;
    applyScale(ms, s);
    ms.style.width = (availW / s) + 'px';
    ms.style.height = (availH / s) + 'px';
    root.style.setProperty('--nz-bs', String(s));
    return { s: s, tile: Math.round(TILE * s) };
  }

  // ------------------------------------------------------------------ build / teardown
  function build() {
    var host = document.querySelector('.battle-game .battle-area');
    var heading = document.querySelector('.battle-game .map-heading');
    if (!host || bar) return;
    summary = document.querySelector('.battle-game .command-dock .selection-summary');
    if (summary) { summaryHome = summary.parentNode; summaryNext = summary.nextSibling; }
    actions = document.querySelector('.battle-game .command-dock .map-actions');
    if (actions) { actionsHome = actions.parentNode; actionsNext = actions.nextSibling; }

    topUnit = el('div', 'nz-top-unit');
    topUnit.hidden = true;
    if (heading) heading.appendChild(topUnit); else host.appendChild(topUnit);

    bar = el('div', 'nz-battle-bar');
    unitBox = el('div', 'nz-bar-unit');
    terrainBox = el('div', 'nz-bar-terrain');
    terrainBox.setAttribute('role', 'status');
    actionsBox = el('div', 'nz-bar-actions');
    bar.appendChild(unitBox);
    bar.appendChild(terrainBox);
    bar.appendChild(actionsBox);
    if (summary) unitBox.appendChild(summary);
    if (actions) actionsBox.appendChild(actions);
    host.appendChild(bar);
    active = true;
    unitSig = terrainSig = probeSig = fitKey = topSig = null;
  }

  function teardown() {
    if (!bar) return;
    try {
      if (summary && summaryHome) summaryHome.insertBefore(summary, summaryNext || null);
    } catch (e) {}
    try {
      if (actions && actionsHome) actionsHome.insertBefore(actions, actionsNext || null);
    } catch (e) {}
    if (bar.parentNode) bar.parentNode.removeChild(bar);
    if (topUnit && topUnit.parentNode) topUnit.parentNode.removeChild(topUnit);
    bar = unitBox = terrainBox = actionsBox = topUnit = null;
    avatarEl = nameEl = null;
    avatarSig = '';
    active = false;
    unitSig = terrainSig = probeSig = fitKey = topSig = null;
    clearProbe();
  }

  // ------------------------------------------------------------------ officer segments
  var PORTRAIT_IDS = {"\u4E01\u5949":"dingfeng","\u4E25\u756F":"yanjun","\u4E25\u7EB2":"yangang","\u4E25\u989C":"yanyan","\u4E50\u8FDB":"yuejin","\u4E54\u7441":"qiaomao","\u4E8E\u5409":"yuji","\u4E8E\u7981":"147","\u4F0A\u7C4D":"yiji","\u4F55\u664F":"heyan","\u4FAF\u6210":"houcheng","\u4FAF\u9009":"houxuan","\u4FDE\u6D89":"yushe","\u5168\u742E":"quancong","\u516C\u5B59\u5EA6":"gongsundu","\u516C\u5B59\u5EB7":"gongsunkang","\u516C\u5B59\u606D":"gongsungong","\u516C\u5B59\u6E0A":"gongsunyuan","\u516C\u5B59\u74D2":"gongsunzan","\u516C\u5B59\u8D8A":"gongsunyue","\u5173\u5174":"guanxing","\u5173\u5E73":"guanping","\u5173\u7EAF":"guanchun","\u5173\u7FBD":"89","\u5173\u94F6\u5C4F":"guanyinping","\u5178\u6EE1":"dianman","\u5178\u97E6":"87","\u51CC\u64CD":"lingcao","\u51CC\u7EDF":"lingtong","\u5211\u9053\u8363":"xingdaorong","\u5218\u5907":"13","\u5218\u5C01":"liufeng","\u5218\u5CB1":"liudai","\u5218\u5EA6":"liudu","\u5218\u6654":"liuye","\u5218\u7109":"liuyan","\u5218\u7426":"liuqi","\u5218\u742E":"liucong","\u5218\u748B":"liuzhang","\u5218\u7985":"liuchan","\u5218\u7E47":"liuyao","\u5218\u8868":"liubiao","\u5218\u8D24":"liuxian","\u534E\u4F57":"184","\u534E\u6B46":"huaxin","\u534E\u96C4":"huaxiong","\u5357\u534E\u8001\u4ED9":"nanhualaoxian","\u5357\u65B9\u5C0F\u9B3C":"nanfangxiaogui","\u535A\u58EB\u4EC1":"boshiren","\u5362\u690D":"luzhi","\u53F8\u9A6C\u5E08":"simashi","\u53F8\u9A6C\u5FBD":"simahui","\u53F8\u9A6C\u61FF":"249","\u53F8\u9A6C\u662D":"simazhao","\u53F8\u9A6C\u708E":"simayan","\u5411\u6717":"xianglang","\u5415\u5CB1":"lvdai","\u5415\u5E03":"20","\u5415\u65F7":"lvkuang","\u5415\u73B2\u7EEE":"lvlingqi","\u5415\u7FD4":"lvxiang","\u5415\u8303":"lvfan","\u5415\u8499":"lvmeng","\u5434\u5170":"wulan","\u5434\u56FD\u592A":"wuguotai","\u5434\u61FF":"wuyi","\u5434\u73ED":"wuban","\u5468\u4ED3":"zhoucang","\u5468\u6CF0":"zhoutai","\u5468\u745C":"194","\u590F\u4FAF\u5C1A":"xiahoushang","\u590F\u4FAF\u5FB7":"xiahoude","\u590F\u4FAF\u6069":"xiahouen","\u590F\u4FAF\u60C7":"xiahoudun","\u590F\u4FAF\u6E0A":"xiahouyuan","\u590F\u4FAF\u9738":"xiahouba","\u5927\u4E54":"daqiao","\u592A\u53F2\u6148":"73","\u59DC\u7EF4":"jiangwei","\u5B54\u878D":"kongrong","\u5B59\u4E7E":"sunqian","\u5B59\u575A":"sunjian","\u5B59\u5C1A\u9999":"sunshangxiang","\u5B59\u6743":"55","\u5B59\u6D69":"sunhao","\u5B59\u7B56":"sunce","\u5B5F\u4F18":"mengyou","\u5B5F\u83B7":"menghuo","\u5B5F\u8FBE":"mengda","\u5BA1\u914D":"shenpei","\u5C0F\u4E54":"xiaoqiao","\u5D14\u7430":"cuiyan","\u5DE6\u6148":"zuoci","\u5DE9\u5FD7":"gongzhi","\u5E26\u6765\u6D1E\u4E3B":"dailaidongzhu","\u5E9E\u4EEA":"pangyi","\u5E9E\u5FB7":"pangde","\u5E9E\u7EDF":"pangtong","\u5ED6\u5316":"liaohua","\u5F20\u4EF2\u666F":"zhangzhongjing","\u5F20\u4EFB":"zhangren","\u5F20\u4F11":"zhangxiu2","\u5F20\u5141":"zhangyun","\u5F20\u5357":"zhangnan","\u5F20\u536B":"zhangwei","\u5F20\u5B9D":"zhangbao2","\u5F20\u5DB7":"zhangyi","\u5F20\u6625\u534E":"zhangchunhua","\u5F20\u662D":"zhangzhao","\u5F20\u6768":"zhangyang","\u5F20\u677E":"zhangsong","\u5F20\u6881":"zhangliang","\u5F20\u6A2A":"zhangheng","\u5F20\u6E29":"zhangwen","\u5F20\u71D5":"zhangyan","\u5F20\u7EAE":"zhanghong","\u5F20\u7EE3":"zhangxiu","\u5F20\u7FFC":"zhangyi2","\u5F20\u82DE":"zhangbao","\u5F20\u89D2":"zhangjiao","\u5F20\u8D85":"zhangchao","\u5F20\u8FBD":"22","\u5F20\u9088":"zhangmiao","\u5F20\u90C3":"zhanghe","\u5F20\u98DE":"90","\u5F20\u9C81":"zhanglu","\u5F90\u5EB6":"xushu","\u5F90\u6643":"xuhuang","\u5F90\u76DB":"xusheng","\u5F90\u8363":"xurong","\u5FD9\u7259\u957F":"mangyazhang","\u6210\u5B9C":"chengyi","\u6587\u4E11":"wenchou","\u6587\u8058":"wenpin","\u6587\u94A6":"wenqin","\u65B9\u60A6":"fangyue","\u66F9\u4E15":"caopi","\u66F9\u4EC1":"caoren","\u66F9\u4F11":"caoxiu","\u66F9\u53E1":"caorui","\u66F9\u5F70":"caozhang","\u66F9\u6027":"caoxing","\u66F9\u64CD":"1","\u66F9\u690D":"caozhi","\u66F9\u6D2A":"caohong","\u66F9\u771F":"caozhen","\u66F9\u8C79":"caobao","\u6731\u6853":"zhuhuan","\u6731\u6CBB":"zhuzhi","\u6731\u7136":"zhuran","\u6731\u8912":"zhubao","\u6735\u601D\u5927\u738B":"duosidawang","\u674E\u4E25":"liyan","\u674E\u5095":"lijue","\u674E\u5112":"liru","\u674E\u5178":"lidian","\u674E\u582A":"likan","\u674E\u6062":"lihui","\u674E\u8083":"lisu","\u6768\u4EEA":"yangyi","\u6768\u4EFB":"yangren","\u6768\u4FEE":"yangxiu","\u6768\u6000":"yanghuai","\u6768\u677E":"yangsong","\u6768\u79CB":"yangqiu","\u6768\u9F84":"yangling","\u6881\u5174":"liangxing","\u6B66\u5B89\u56FD":"wuanguo","\u6BCB\u4E18\u4FED":"wuqiujian","\u6BDB\u73A0":"maojie","\u6C99\u6469\u67EF":"shamoke","\u6CAE\u6388":"jushou","\u6CD5\u6B63":"fazheng","\u6CE0\u82DE":"lingbao","\u6DF3\u4E8E\u743C":"chunyuqiong","\u6EE1\u5BA0":"manchong","\u6F58\u51E4":"panfeng","\u6F58\u6D5A":"panjun","\u6F58\u748B":"panzhang","\u725B\u8F85":"niufu","\u725B\u91D1":"niujin","\u738B\u4FEE":"wangxiu","\u738B\u5141":"wangyun","\u738B\u5143\u59EC":"wangyuanji","\u738B\u5321":"wangkuang","\u738B\u53CC":"wangshuang","\u738B\u5A01":"wangwei","\u738B\u5E73":"wangping","\u738B\u5F02":"wangyi","\u738B\u5FE0":"wangzhong","\u738B\u6717":"wanglang","\u738B\u752B":"wangfu","\u738B\u7CB2":"wangcan","\u738B\u7D2F":"wanglei","\u738B\u95E8":"wangmen","\u7504\u59EC":"zhenji","\u7518\u5B81":"96","\u7530\u4E30":"tianfeng","\u7530\u6977":"tiankai","\u7956\u8302":"zumao","\u795D\u878D\u592B\u4EBA":"zhurongfuren","\u7A0B\u6631":"chengyu","\u7A0B\u666E":"chengpu","\u7A0B\u94F6":"chengyin","\u7A46\u987A":"mushun","\u7B80\u96CD":"jianyong","\u7BA1\u4EA5":"guanhai","\u7BA1\u8F82":"guanlu","\u7CDC\u7AFA":"mizhu","\u7CDC\u82B3":"mifang","\u7EAA\u7075":"jiling","\u7F8A\u795C":"yanghu","\u803F\u6B66":"gengwu","\u80E1\u73ED":"huban","\u80E1\u8F66\u513F":"hucheer","\u81E7\u9738":"zangba","\u8340\u5F67":"xunyu","\u8340\u6538":"xunyou","\u8340\u8C0C":"xunchen","\u8463\u5141":"dongyun","\u8463\u5353":"dongzhuo","\u8463\u548C":"donghe","\u8463\u662D":"dongzhao","\u8463\u837C\u90A3":"dongtuna","\u8463\u88AD":"dongxi","\u848B\u5E72":"jianggan","\u848B\u742C":"jiangwan","\u848B\u94A6":"jiangqin","\u84AF\u826F":"kuailiang","\u84AF\u8D8A":"kuaiyue","\u8521\u4E2D":"caizhong","\u8521\u548C":"caihe","\u8521\u6587\u59EC":"caiyan","\u8521\u7441":"caimao","\u865E\u7FFB":"yufan","\u8881\u5C1A":"yuanshang","\u8881\u672F":"yuanshu","\u8881\u7199":"yuanxi","\u8881\u7ECD":"2","\u8881\u8C2D":"yuantan","\u8881\u9057":"yuanyi","\u8BB8\u6538":"xuyou","\u8BB8\u891A":"137","\u8BF8\u845B\u4EAE":"157","\u8BF8\u845B\u5747":"zhugejun","\u8BF8\u845B\u606A":"zhugeke","\u8BF8\u845B\u8C28":"zhugejin","\u8C82\u8749":"308","\u8D39\u794E":"feiyi","\u8D3E\u534E":"jiahua","\u8D3E\u8BE9":"jiaxu","\u8D75\u4E91":"166","\u8D75\u7D2F":"zhaolei","\u8D75\u8303":"zhaofan","\u8F66\u80C4":"chezhou","\u8F9B\u5BAA\u82F1":"xinxianying","\u8F9B\u6BD7":"xinpi","\u8F9B\u8BC4":"xinping","\u901A\u5BB5\u866B":"tongxiaochong","\u9022\u7EAA":"fengji","\u9093\u827E":"dengai","\u9093\u829D":"dengzhi","\u9093\u8D24":"dengxian","\u90DD\u662D":"haozhao","\u90ED\u5609":"126","\u90ED\u56FE":"guotu","\u90ED\u6538\u4E4B":"guoyouzhi","\u90ED\u6C5C":"guosi","\u90ED\u6DEE":"guohuai","\u91D1\u65CB":"jinxuan","\u91D1\u73AF\u4E09\u7ED3":"jinhuansanjie","\u949F\u4F1A":"zhonghui","\u949F\u7E47":"zhongyao","\u960E\u5703":"yanpu","\u961A\u6CFD":"kanze","\u963F\u4F1A\u5583":"ahuinan","\u9646\u6297":"lukang","\u9646\u900A":"luxun","\u9648\u5170":"chenlan","\u9648\u5230":"chendao","\u9648\u572D":"chengui","\u9648\u5BAB":"chengong","\u9648\u5E94":"chenying","\u9648\u5F0F":"chenshi","\u9648\u6B66":"chenwu","\u9648\u7433":"chenlin","\u9648\u767B":"chendeng","\u9648\u7FA4":"chenqun","\u9648\u9707":"chenzhen","\u9676\u8C26":"taoqian","\u96F7\u8584":"leibao","\u96F7\u94DC":"leitong","\u97E9\u5D69":"hansong","\u97E9\u5F53":"handang","\u97E9\u7384":"hanxuan","\u97E9\u9042":"hansui","\u97E9\u99A5":"hanfu","\u987E\u96CD":"guyong","\u989C\u826F":"yanliang","\u9A6C\u4E91\u7984":"mayunlu","\u9A6C\u5CB1":"madai","\u9A6C\u5EF6":"mayan","\u9A6C\u5FE0":"mazhong","\u9A6C\u73A9":"mawan","\u9A6C\u817E":"mateng","\u9A6C\u826F":"maliang","\u9A6C\u8C21":"masu","\u9A6C\u8D85":"57","\u9AD8\u5E72":"gaogan","\u9AD8\u6C9B":"gaopei","\u9AD8\u89C8":"gaolan","\u9AD8\u987A":"gaoshun","\u9B4F\u5EF6":"weiyan","\u9B4F\u7EED":"weixu","\u9C81\u8083":"171","\u9C8D\u9686":"baolong","\u9EC4\u5FE0":"179","\u9EC4\u6708\u82F1":"huangyueying","\u9EC4\u6743":"huangquan","\u9EC4\u76D6":"52","\u9EC4\u7956":"huangzu"};
  function portraitTone(name) {
    var sum = 0;
    for (var i = 0; i < name.length; i++) sum += name.charCodeAt(i);
    return ['wei', 'shu', 'wu', 'qun'][sum % 4];
  }
  function syncAvatar() {
    if (!unitBox) return;
    var name = txt('selectionName');
    if (name === avatarSig) return;
    avatarSig = name;
    if (!avatarEl) {
      avatarEl = el('span', 'nz-officer-avatar');
      unitBox.insertBefore(avatarEl, unitBox.firstChild);
    }
    // 三国战纪：头像右侧显示当前武将/BOSS 名字，点击头像或名字都能打开详情
    if (!nameEl) {
      nameEl = el('span', 'nz-officer-name');
      unitBox.insertBefore(nameEl, avatarEl.nextSibling);
    }
    avatarEl.hidden = !name;
    nameEl.hidden = !name;
    nameEl.textContent = name;
    avatarEl.replaceChildren();
    if (!name) return;
    var id = PORTRAIT_IDS[name];
    if (id !== undefined) {
      var img = el('img');
      img.src = new URL('./assets/officer-portraits/' + id + '.png?v=5-128', document.baseURI).href;
      try { if (window.__nzSGGuanyu) img.src = window.__nzSGGuanyu.portraitSrcOf(name, img.src); } catch (e) {}
      img.alt = '';
      avatarEl.appendChild(img);
    } else {
      avatarEl.textContent = name.charAt(0);
      avatarEl.dataset.tone = portraitTone(name);
    }
  }
  function hasOfficer() {
    var n = document.getElementById('selectionName');
    return !!(n && !n.hidden && n.textContent.trim());
  }

  function syncUnit() {
    if (!unitBox) return;
    var has = hasOfficer();
    var sig = has ? '1' : '0';
    if (sig === unitSig) return;
    unitSig = sig;
    unitBox.classList.toggle('is-empty', !has);
  }

  // 兵种 / 步数 / 行动 / 计谋点 -> the centred read-out under the info bar
  function syncTop() {
    if (!topUnit) return;
    var has = hasOfficer();
    if (!has) {
      if (topSig !== '') { topSig = ''; topUnit.hidden = true; topUnit.replaceChildren(); }
      return;
    }
    var raw = txt('unitKind');
    var kind = raw.split(/\s*\u00B7\s*/)[0] || '';
    var mv = (raw.match(/\d+/) || [''])[0];
    var state = txt('unitState');
    var mp = txt('mpValue').replace(/\s*\/\s*/g, '/');
    var dds = document.querySelectorAll('#selectionStats dd');
    var troops = dds.length > 4 ? dds[4].textContent.trim() : '';
    var sig = [kind, troops, state, mp].join('\u0001');
    if (sig === topSig) return;
    topSig = sig;
    topUnit.hidden = false;
    topUnit.replaceChildren();
    if (kind) topUnit.appendChild(uitem('\u5175\u79CD', kind));
    if (troops) topUnit.appendChild(uitem('\u5175\u529B', troops));
    if (state) topUnit.appendChild(uitem('\u884C\u52A8', state));
    if (mp) topUnit.appendChild(uitem(document.documentElement.classList.contains('sanguo-mode') ? '\u6012\u6C14' : '\u8BA1\u8C0B', mp));
  }
  function uitem(label, value) {
    var s = el('span', 'nz-u-item');
    s.appendChild(el('i', null, label));
    s.appendChild(el('b', null, value));
    return s;
  }

  // ------------------------------------------------------------------ terrain segment
  function buildTerrain(info) {
    terrainBox.replaceChildren();
    if (!info) {
      terrainBox.appendChild(el('span', 'nz-t-empty', '\u70B9\u51FB\u5730\u56FE\u67E5\u770B\u5730\u5F62'));
      return;
    }
    terrainBox.appendChild(el('span', 'nz-t-name', info.name));
    terrainBox.appendChild(item('\u9632\u5FA1', pct(info.def), 0));
    var costs = (info.arms || []).map(function (a) {
      return abbr(a.n) + (a.c === null || a.c === undefined || a.c < 1 ? '\u00D7' : a.c);
    }).join(' ');
    if (costs) terrainBox.appendChild(item('\u79FB\u52A8\u6D88\u8017', costs, 2));
    var armName = info.unit ? info.unit.arm : info.selArm;
    var arm = null;
    if (armName) {
      arm = (info.arms || []).filter(function (a) { return a.n === armName; })[0] || null;
    }
    if (arm) {
      terrainBox.appendChild(item('\u653B\u9632\u4FEE\u6B63',
        abbr(arm.n) + (arm.s > 0 ? '+' : '') + arm.s, 3));
    }
    if (info.unit) {
      var u = el('span', 'nz-t-unit',
        info.unit.name + (info.unit.side === 'red' ? '(\u654C)' : '(\u6211)'));
      u.setAttribute('data-pri', '1');
      terrainBox.appendChild(u);
    }
  }

  // The terrain name and the defence bonus never go; the optional items are dropped one by one
  // (lowest priority first) until the segment stops overflowing.
  function fit(force) {
    if (!terrainBox) return;
    var key = String(terrainSig) + '|' + terrainBox.clientWidth;
    if (!force && key === fitKey) return;
    fitKey = key;
    var pri = slice(terrainBox.querySelectorAll('[data-pri]')).filter(function (n) {
      return n.getAttribute('data-pri') !== '0';
    });
    pri.sort(function (a, b) {
      return (+a.getAttribute('data-pri')) - (+b.getAttribute('data-pri'));
    });
    var i;
    for (i = 0; i < pri.length; i++) pri[i].style.display = '';
    for (i = 0; i < pri.length; i++) {
      if (terrainBox.scrollWidth <= terrainBox.clientWidth + 1) break;
      pri[i].style.display = 'none';
    }
  }

  function renderTerrain(info) {
    if (!terrainBox) return;
    var sig = info ? JSON.stringify(info) : '';
    if (sig !== terrainSig) {
      terrainSig = sig;
      buildTerrain(info);
      fitKey = null;
    }
    fit(false);
  }

  function clearProbe() {
    var all = document.querySelectorAll('#grid .tile.nz-probe');
    for (var i = 0; i < all.length; i++) all[i].classList.remove('nz-probe');
  }
  function markProbe() {
    var sig = probe ? probe.x + ',' + probe.y : '';
    if (sig === probeSig) return;
    probeSig = sig;
    clearProbe();
    if (!probe) return;
    var t = document.querySelector('#grid .tile[data-x="' + probe.x + '"][data-y="' + probe.y + '"]');
    if (t) t.classList.add('nz-probe');
  }

  // ------------------------------------------------------------------ main loop
  function report(mapFit) {
    var out = {
      active: active,
      landscape: mq(),
      bar: !!bar,
      probe: probe,
      map: mapFit,
      unitEmpty: !!(unitBox && unitBox.classList.contains('is-empty')),
      unit: txt('selectionName'),
      top: topUnit && !topUnit.hidden ? topUnit.textContent.replace(/\s+/g, ' ').trim() : '',
      terrain: terrainBox ? terrainBox.textContent.replace(/\s+/g, ' ').trim() : '',
      actions: !!(actionsBox && actionsBox.querySelector('.map-actions')),
      buttons: actionsBox ? slice(actionsBox.querySelectorAll('button')).map(function (b) {
        return b.textContent.trim();
      }) : []
    };
    try { root.setAttribute('data-nz-bar', JSON.stringify(out)); } catch (e) {}
  }

  function sync(mapFit) {
    if (!active) { report(mapFit); return; }
    try { syncUnit(); } catch (e) {}
    try { syncAvatar(); } catch (e) {}
    try { syncTop(); } catch (e) {}
    var info = null;
    if (probe && typeof window.__nzTerrainInfo === 'function') {
      try { info = window.__nzTerrainInfo(probe.x, probe.y); } catch (e) { info = null; }
    }
    try { renderTerrain(info); } catch (e) {}
    try { markProbe(); } catch (e) {}
    report(mapFit);
  }

  function run() {
    var mapFit = null;
    try { mapFit = fitMap(); } catch (e) {}
    if (mq()) { if (!active) build(); } else if (active) { teardown(); }
    sync(mapFit);
  }
  function schedule() {
    if (pending) cancelAnimationFrame(pending);
    pending = requestAnimationFrame(function () { pending = 0; run(); });
  }

  // the game calls this from its own tile click handler
  window.__nzTileTap = function (x, y) {
    probe = { x: Number(x), y: Number(y) };
    schedule();
  };

  function watch() {
    var host = document.querySelector('.battle-game .battle-area') || document.body;
    if (!host || !window.MutationObserver) return;
    try {
      new MutationObserver(schedule).observe(host, {
        subtree: true, childList: true, characterData: true, attributes: true
      });
    } catch (e) {}
  }

  // small hook for the automated tests
  window.__nzBattleBar = { sync: function () { run(); }, refit: function () { fitKey = null; fit(true); } };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { run(); watch(); });
  } else {
    run(); watch();
  }
  window.addEventListener('load', run);
  window.addEventListener('resize', schedule);
  window.addEventListener('orientationchange', schedule);
  [120, 400, 1000, 2200].forEach(function (ms) { setTimeout(run, ms); });
})();

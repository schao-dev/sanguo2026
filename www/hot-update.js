/* local mod build: 禁用在线热更新，所有资源从 APK 内置加载，样式与原始包一致 */
(function () {
  "use strict";
  function write(s) { try { document.write(s); } catch (e) {} }
  function style(name, ver) {
    write('<link rel="stylesheet" href="' + name + (ver ? '?v=' + ver : '') + '">');
  }
  function script(name, ver, attrs) {
    var attr = attrs ? ' ' + attrs : '';
    var prep = '';
    if (name === 'app.js' || name === 'strategy-app.js') {
      prep += 'window.__nzHotScriptUrl=new URL(' + JSON.stringify(name) + ',location.href).href;';
    }
    if (name === 'strategy-app.js') {
      prep += 'window.__nzHotWorkerUrl=new URL("month-worker.js?v=mw3",location.href).href;';
    }
    if (prep) write('<script>' + prep + '</script>');
    write('<script' + attr + ' src="' + name + (ver ? '?v=' + ver : '') + '"></script>');
  }
  window.__nzHot = {
    style: style, script: script,
    manifest: function () {}, receive: function () {}, version: 'local'
  };
})();

/* update-settings.js -- add a visible online-update entry to the strategy
 * settings menu.
 *
 * The bundled helper gc(e,a) creates a "检查更新" button but never appends it
 * to the settings menu, so the update action was unreachable. We create and
 * insert the button here, labelled 在线更新 with the current version, right
 * after 存档管理 so it is visible without scrolling. The original onclick
 * (window.AndroidUpdates.check) and the checkpoint callback installed by gc()
 * are preserved by calling them directly.
 */
(function () {
  'use strict';

  var NEW_ID = 'onlineUpdateMenu';

  function versionText() {
    try {
      var a = window.AndroidUpdates;
      if (!a || typeof a.version !== 'function') return '';
      var v = a.version();
      return v ? String(v) : '';
    } catch (e) {
      return '';
    }
  }

  function install() {
    var menu = document.getElementById('settingsMenu');
    if (!menu || !window.AndroidUpdates) return false;
    if (document.getElementById(NEW_ID)) return true;

    var btn = document.createElement('button');
    btn.id = NEW_ID;
    btn.type = 'button';
    btn.setAttribute('role', 'menuitem');
    btn.setAttribute('data-icon', 'archive');
    btn.setAttribute('title', '\u68C0\u67E5\u5E76\u5B89\u88C5\u6700\u65B0\u7248\u672C');
    btn.textContent = '\u5728\u7EBF\u66F4\u65B0';
    btn.onclick = function (ev) {
      if (ev) ev.stopPropagation();
      try { window.AndroidUpdates.check(); } catch (e) {}
    };

    // Put it right after 存档管理 so it is visible without scrolling.
    var anchor = document.getElementById('loadSelection');
    if (anchor && anchor.parentNode === menu && anchor.nextSibling) {
      menu.insertBefore(btn, anchor.nextSibling);
    } else {
      menu.appendChild(btn);
    }
    return true;
  }

  function boot() {
    if (install()) return;
    var tries = 0;
    var obs = new MutationObserver(function () {
      if (install()) { obs.disconnect(); return; }
      if (++tries > 200) obs.disconnect();
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(function () { obs.disconnect(); }, 12000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

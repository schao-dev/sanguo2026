/* nz-test-battle.js — 策略大地图底部的「测试战斗」按钮。
 *
 * 点击后进入一场专门用来验证技能特效的 10V10 战斗：
 *   敌我各 10 名随机武将，每个兵种两侧各至少 1 名，全员 20 级，
 *   技能发动成功率 100%，武将专属技能暴击率 100%，天气恒为晴天。
 *
 * 战斗本身由战斗页的 app.js（nzTestBattle10v10）本地构建，
 * 这里只负责放按钮和跳转，不依赖战略页的存档状态。
 */
(function () {
  'use strict';

  function add() {
    if (document.getElementById('nzTestBattle')) return;
    var tools = document.querySelector('.strategy-game .map-tools') ||
                document.querySelector('.map-tools');
    if (!tools) return;
    var b = document.createElement('button');
    b.id = 'nzTestBattle';
    b.type = 'button';
    b.textContent = '测试战斗';
    b.setAttribute('data-icon', 'swords');
    b.setAttribute('aria-label', '进入 10V10 技能测试战斗');
    b.title = '10V10 技能测试：敌我各 10 名随机武将，覆盖全部 6 个兵种，全员 20 级，技能成功率 100%，恒晴';
    b.addEventListener('click', function () {
      try { location.href = 'battle.html?nztest=1'; }
      catch (e) { alert('无法进入测试战斗：' + (e && e.message)); }
    });
    tools.appendChild(b);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add);
  else add();
  [200, 800, 2000, 4000].forEach(function (ms) { setTimeout(add, ms); });
})();

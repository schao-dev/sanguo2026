/* 三国战纪 · 全 9 关统一配置（地图场景 / 波次 / BOSS 设定）
 * 由 index.html（选关页）与 battle.html（战斗页）共同加载。
 * 前 3 关保留原有战斗逻辑，本配置只补充地图场景；第 4~9 关的波次/阶段由
 * sanguo-story.js 按本配置数据驱动推进。
 * BOSS 设定参考《三国战纪初代全设定移植文档（SRPG 增强版）》。
 */
(function () {
  'use strict';

  // tile: 1=平原 2=草地 3=城池 4=村庄 5=森林 6/7/8=山地 16+=河流 41=营寨/桥
  function buildTiles(kind) {
    var W = 16, H = 10, g = [], x, y;
    for (y = 0; y < H; y++) { g[y] = []; for (x = 0; x < W; x++) g[y][x] = 1; }
    function block(x0, y0, x1, y1, v) {
      for (var yy = y0; yy <= y1; yy++) for (var xx = x0; xx <= x1; xx++) {
        if (g[yy] && g[yy][xx] !== undefined) g[yy][xx] = v;
      }
    }
    if (kind === 'city') {        // 第4关 荆州城：城池与村庄
      block(12, 0, 14, 1, 3); block(12, 8, 15, 9, 3);
      block(1, 0, 3, 1, 4); block(0, 8, 2, 9, 4);
      block(7, 1, 8, 1, 3); block(7, 8, 8, 8, 3);
    } else if (kind === 'maze') { // 第5关 八阵图：森林迷宫
      block(2, 2, 4, 2, 5); block(2, 7, 4, 7, 5);
      block(7, 1, 7, 3, 5); block(7, 6, 7, 8, 5);
      block(11, 2, 13, 2, 5); block(11, 7, 13, 7, 5);
      block(2, 4, 2, 5, 5); block(13, 4, 13, 5, 5);
    } else if (kind === 'snow') { // 第6关 雪战荆州：雪原山丘
      block(1, 1, 2, 2, 6); block(13, 1, 14, 2, 6);
      block(1, 7, 2, 8, 6); block(13, 7, 14, 8, 6);
      block(7, 0, 8, 0, 6);
    } else if (kind === 'river') {// 第7关 三国归一统：江河与桥
      for (y = 0; y < H; y++) g[y][11] = 16;
      g[4][11] = 1; g[5][11] = 1; g[6][11] = 1; // 桥面可通行
      block(1, 1, 2, 2, 6); block(13, 7, 14, 8, 6);
    } else if (kind === 'arena') {// 第8关 决战：演武场
      block(0, 0, 15, 0, 41); block(0, 9, 15, 9, 41);
      block(0, 0, 0, 9, 41); block(15, 0, 15, 9, 41);
      block(7, 4, 8, 5, 3);
    } else if (kind === 'dark') {  // 第9关 妖洞：山地与森林环绕的幽暗洞窟
      block(1, 1, 3, 2, 6); block(12, 1, 14, 2, 6);
      block(1, 7, 3, 8, 6); block(12, 7, 14, 8, 6);
      block(7, 0, 8, 1, 5); block(7, 8, 8, 9, 5);
      block(0, 4, 1, 5, 8); block(14, 4, 15, 5, 8);
    }
    // 保证我方部署格与敌军登场格始终为平原
    [[5,3],[5,4],[5,5],[5,6],[9,4],[9,5],[9,6],[10,4],[10,5],[10,6]].forEach(function (p) {
      g[p[1]][p[0]] = 1;
    });
    return g;
  }

  function wave(tag, names, arm, lv, opts) {
    var w = { tag: tag, names: names, arm: arm, lv: lv, opts: opts || {} };
    return w;
  }
  function stage(logText, tipText, waves) {
    return { log: logText, tip: tipText || '', waves: waves };
  }

  var LEVELS = [
    { id: 1, name: '截江救阿斗', desc: '依次击败弓兵、执戟兵与藤甲兵，击退孙姬后护送阿斗入城。', theme: 'classic', map: 'plain', legacy: true },
    { id: 2, name: '定军斩夏侯', desc: '突破刀盾兵与弓兵阵地，击败越吉、彻里吉、夏侯渊。', theme: 'sand', map: 'plain', legacy: true },
    { id: 3, name: '威震汉中地', desc: '突破蛮兵与铁板阵，击败孟优、夏侯惇、张辽、曹彰。', theme: 'classic', map: 'plain', legacy: true },
    {
      id: 4, name: '大意失荆州', desc: '荆州城内高机动包围战，击败吕蒙；蜡烛密室暗藏貂蝉。',
      theme: 'classic', map: 'city',
      stages: [
        stage('第一阶段：击退 4 名刀盾兵。', '', [wave('blade', ['刀盾兵甲','刀盾兵乙','刀盾兵丙','刀盾兵丁'], 0, 5)]),
        stage('第二阶段：突破弓兵与藤甲兵防线。', '藤甲兵：普攻减半，火属性伤害加倍', [
          wave('archer', ['弓箭兵甲','弓箭兵乙','弓箭兵丙'], 2, 6),
          wave('rattan', ['藤甲兵甲','藤甲兵乙'], 1, 5, { rattan: true })
        ]),
        stage('最终阶段：吕蒙与密室貂蝉现身！须包围方能破其闪避。', 'BOSS 吕蒙 / 貂蝉登场', [
          wave('boss', ['吕蒙'], 4, 20, { boss: true }),
          wave('hidden', ['貂蝉'], 4, 20, { boss: true })
        ])
      ]
    },
    {
      id: 5, name: '智破八阵图', desc: '森林八阵图，击败沙摩柯、陆逊、左慈；五行幻境暗藏吕布。',
      theme: 'bamboo', map: 'maze',
      stages: [
        stage('第一阶段：击退 4 名蛮兵与南蛮猛兽。', '熊/鹰/豹/老虎/耗牛：精英怪，攻击强于普通小兵', [wave('man', ['蛮兵甲','蛮兵乙','蛮兵丙','蛮兵丁'], 0, 6), wave('beast', ['熊','鹰','豹','老虎','耗牛'], 0, 8, { beast: true })]),
        stage('第二阶段：突破弓兵与藤甲兵防线。', '藤甲兵：普攻减半，火属性伤害加倍', [
          wave('archer', ['弓箭兵甲','弓箭兵乙','弓箭兵丙'], 2, 7),
          wave('rattan', ['藤甲兵甲','藤甲兵乙'], 1, 6, { rattan: true })
        ]),
        stage('第三阶段：蛮王沙摩柯杀到——半血将逃，速战速决！', 'BOSS 沙摩柯出现', [
          wave('boss', ['沙摩柯'], 4, 20, { boss: true })
        ]),
        stage('最终阶段：陆逊、左慈施法，五行幻境中吕布现身！', 'BOSS 陆逊 / 左慈 / 吕布登场', [
          wave('boss', ['陆逊','左慈','吕布'], 4, 20, { boss: true })
        ])
      ]
    },
    {
      id: 6, name: '雪战夺荆州', desc: '雪原行军，击败许褚、黄盖；黄盖苦肉无敌需冰克。',
      theme: 'snow', map: 'snow',
      stages: [
        stage('第一阶段：击退 4 名刀盾兵与南蛮猛兽。', '熊/鹰/豹/老虎：精英怪，攻击强于普通小兵', [wave('blade', ['刀盾兵甲','刀盾兵乙','刀盾兵丙','刀盾兵丁'], 0, 7), wave('beast', ['熊','鹰','豹','老虎'], 0, 9, { beast: true })]),
        stage('第二阶段：突破弓兵与藤甲兵防线。', '藤甲兵：普攻减半，火属性伤害加倍', [
          wave('archer', ['弓箭兵甲','弓箭兵乙','弓箭兵丙','弓箭兵丁'], 2, 8),
          wave('rattan', ['藤甲兵甲','藤甲兵乙'], 1, 7, { rattan: true })
        ]),
        stage('第三阶段：重装许褚挡路——霸体减伤，雷/爆可破。', 'BOSS 许褚出现', [
          wave('boss', ['许褚'], 4, 20, { boss: true })
        ]),
        stage('最终阶段：黄盖苦肉无敌，孟获助阵！以冰克火。', 'BOSS 孟获 / 黄盖登场', [
          wave('boss', ['孟获','黄盖'], 4, 20, { boss: true })
        ])
      ]
    },
    {
      id: 7, name: '三国归一统', desc: '江河拦截战，越吉、魏延、司马懿依次杀到。',
      theme: 'classic', map: 'river',
      stages: [
        stage('第一阶段：击退 4 名刀盾兵。', '', [wave('blade', ['刀盾兵甲','刀盾兵乙','刀盾兵丙','刀盾兵丁'], 0, 8)]),
        stage('第二阶段：突破弓兵防线。', '', [wave('archer', ['弓箭兵甲','弓箭兵乙','弓箭兵丙','弓箭兵丁'], 2, 9)]),
        stage('第三阶段：重骑越吉杀到——越吉免疫击退，弱雷。', 'BOSS 越吉登场', [
          wave('boss', ['越吉'], 4, 20, { boss: true })
        ]),
        stage('最终阶段：魏延限时逃桥，司马懿落石封路！', 'BOSS 魏延 / 司马懿登场', [
          wave('boss', ['魏延','司马懿'], 4, 20, { boss: true })
        ])
      ]
    },
    {
      id: 8, name: '决战', desc: '最终决战——曹操携分身登场，六面斩蓄力需打断。',
      theme: 'arena', map: 'arena',
      stages: [
        stage('第一阶段：击退 4 名虎贲亲兵。', '', [wave('blade', ['虎贲甲','虎贲乙','虎贲丙','虎贲丁'], 0, 9)]),
        stage('第二阶段：突破禁卫与藤甲兵防线。', '藤甲兵：普攻减半，火属性伤害加倍', [
          wave('archer', ['禁卫甲','禁卫乙','禁卫丙'], 2, 10),
          wave('rattan', ['藤甲兵甲','藤甲兵乙'], 1, 9, { rattan: true })
        ]),
        stage('最终阶段：曹操携分身登场！六面斩蓄力需打断，冰可断奸雄回血。', '最终 BOSS 曹操登场', [
          wave('boss', ['曹操分身','曹操分身'], 4, 18, { boss: true, noDrop: true }),
          wave('caocao', ['曹操'], 4, 20, { boss: true })
        ])
      ]
    },
    {
      id: 9, name: '妖洞除魔', desc: '幽暗妖洞，击退通宵虫与南方小鬼；妖物怕火，雷火可破其妖术。',
      theme: 'classic', map: 'dark',
      stages: [
        stage('第一阶段：击退洞中蛮兵与藤甲守卫。', '藤甲兵：普攻减半，火属性伤害加倍', [
          wave('man', ['蛮兵甲','蛮兵乙','蛮兵丙','蛮兵丁'], 0, 10),
          wave('rattan', ['藤甲兵甲','藤甲兵乙'], 1, 9, { rattan: true })
        ]),
        stage('第二阶段：突破弓兵与刀盾兵防线。', '', [
          wave('archer', ['弓箭兵甲','弓箭兵乙','弓箭兵丙'], 2, 11),
          wave('blade', ['刀盾兵甲','刀盾兵乙'], 0, 10)
        ]),
        stage('最终阶段：通宵虫与南方小鬼现身！妖物怕火，雷火可破。', 'BOSS 通宵虫 / 南方小鬼登场', [
          wave('boss', ['通宵虫'], 4, 22, { boss: true }),
          wave('ghost', ['南方小鬼'], 4, 22, { boss: true })
        ])
      ]
    }
  ];

  // BOSS 设定：系别属性 / 特点 / 被克制关系 / 技能 / 掉落
  // attr: 系别 + 属性；traits: 机制特点；weakness: 属性弱点；counter: 被克制与应对提示
  // 掉落 key 见 sanguo-story.js 的 ITEMS
  var BOSSES = {
    '孙姬': {
      skills: [978, 979], drops: ['cloak'], attr: '敏捷 · 弓骑',
      traits: ['高机动远程压制', '冲撞击中 2~3 次可掉落傀儡娃娃', '出身江东，护送战中要阻断其突进路线并保护阿斗'],
      counter: '无特定属性弱点；近身包围并控制其行动，优先保护阿斗。'
    },
    '夏侯渊': {
      skills: [], drops: ['taia'], attr: '物理 · 突袭',
      traits: ['疾行：移动力 +2、先手率 100%', '三连劈 / 气波上挑 / 横扫千军', '黄忠在 3 格内触发法正计谋，防御 -50%'],
      weakness: 'fire', counter: '弱火（雷为次优）；带黄忠触发剧情可大幅削弱其防御。'
    },
    '孟优': {
      skills: [], drops: ['doll'], attr: '物理 · 蛮族肉盾',
      traits: ['迟钝：移动力低、命中率 -20%', '狮子吼：周围 2 格无法行动 1 回合', '随后推小车冲撞'],
      weakness: 'explosion', counter: '爆属性伤害 ×2；优先控住再集火，避免被狮子吼打断阵型。'
    },
    '夏侯惇': {
      skills: [], drops: ['yitian'], attr: '物理 · 滚动压制',
      traits: ['连环滚压：直线 2~3 格穿透并施加压制', '回旋斩：身周 1 格挥砍', '滚动落空后有反击窗口'],
      weakness: 'thunder', counter: '弱雷/火；用障碍物或铁板阻断直线路径，霸体单位顶前排骗招。'
    },
    '张辽': {
      skills: [], drops: ['qinggang'], attr: '物理 · 地形封锁',
      traits: ['铁板机关：每 3 回合降下永久障碍并击退', '风卷残云：范围旋转斩 + 追踪龙卷风', '秦王鞭石：直线伤害并击碎铁板'],
      weakness: 'thunder', counter: '弱雷，出场落地可被天书克制；爆属性技能可清除铁板，优先击杀阻断封锁。'
    },
    '曹彰': {
      skills: [], drops: ['sleeve'], attr: '物理 · 降将',
      traits: ['中等强度物理输出', '满足条件可招降为援军'],
      counter: '无特定属性弱点；满足剧情条件直接招降，省去一场战斗。'
    },
    '吕蒙': {
      skills: [950], drops: ['hammer'], attr: '敏捷 · 刺客',
      traits: ['鬼魅：闪避 +30%，移动无视地形', '螺旋飞升：无敌帧突进攻击', '回马枪：被追击时 50% 反击'],
      counter: '无属性弱点；包围其相邻格可废掉闪避与瞬移，飞盘/张陵剑无视闪避造成固定伤害。'
    },
    '貂蝉': {
      skills: [951], drops: ['cloak'], attr: '法术 · 高闪避',
      traits: ['闭月：受击概率后退 1 格', '连舞：连续 4 次低伤害攻击', '蜡烛密室黑暗地形惩罚命中率'],
      counter: '无特定属性弱点；需近战包围压制闪避，照明/夜战技能可抵消黑暗惩罚。'
    },
    '沙摩柯': {
      skills: [952], drops: ['sleeve'], attr: '物理 · 蛮族',
      traits: ['半血后向地图边缘撤退，抵达即逃跑', '蛮力冲锋，移动力强'],
      weakness: 'ice', counter: '被冰克制；半血前先包围或控住，并在撤退路线上拦截。'
    },
    '陆逊': {
      skills: [953], drops: ['doll'], attr: '物理 · 敏捷跳跃',
      traits: ['跳跃能力强，普通近战难命中', 'HP 降低时优先跳跃拉开距离'],
      counter: '无特定属性弱点；用 AOE 或远程范围攻击覆盖其落点。'
    },
    '左慈': {
      skills: [954, 955], drops: ['doll'], attr: '法术 · 飞行',
      traits: ['腾云：飞行状态，近战无法攻击（需对空标签）', '符箓变羊：单体强控 2 回合', '天雷 / 火雨：大范围法术'],
      weakness: 'fire', counter: '被火克制（伤害 ×2）；弓兵/弩兵/法师默认对空，近战需火箭或飞盘获得对空。'
    },
    '吕布': {
      skills: [956, 957], drops: ['ganjiang', 'heshibi'], attr: '物理 · 隐藏 BOSS',
      traits: ['无双：免疫击退/眩晕/变羊', '每损失 20% HP 隐身 1 回合并背后偷袭', 'HP < 40% 无双乱舞，命中回血 5%'],
      weakness: 'fire', counter: '被火克制；五行幻境每波需在 2 回合内击杀真身，火书/火箭压制最快。'
    },
    '许褚': {
      skills: [958], drops: ['hammer'], attr: '物理 · 重装坦克',
      traits: ['霸体：免疫击退/眩晕，物理减伤 30%', '泰山压顶：落点范围伤害 + 击退', '野蛮冲撞：直线冲锋撞墙眩晕'],
      weakness: 'thunder', counter: '被雷/爆破霸体；毒属性 DoT 可穿透减伤持续掉血，钝器亦有效。'
    },
    '黄盖': {
      skills: [959, 960], drops: ['jiujie'], attr: '火法 · 重装阶段BOSS',
      traits: ['苦肉：每损失 25% HP 获得 1 回合无敌并召唤分身', '火鞭横扫：扇形伤害 + 灼烧', '贯日：直线冲锋击退'],
      weakness: 'ice', counter: '被冰克制；冰冻结可阻止其无敌回合召唤/放 AOE，毒 DoT 可穿透无敌结算。'
    },
    '孟获': {
      skills: [961], drops: ['doll'], attr: '物理 · 蛮族肉盾',
      traits: ['迟钝：移动慢、命中 -20%', '狮子吼：周围单位无法行动 1 回合', '南蛮压杀：对骑兵特攻'],
      weakness: 'explosion', counter: '爆属性伤害 ×2；第 2 关放过王平可跳过本战，但会失去掉落与经验。'
    },
    '越吉': {
      skills: [962], drops: ['qinggang'], attr: '物理 · 重骑',
      traits: ['无法被击退，免疫大部分控制', '第 7 关数值提升的复习型精英'],
      counter: '被雷克制；提前保留雷系资源（黄石公/电剑）专门应对。',
      weakness: 'thunder'
    },
    '魏延': {
      skills: [963], drops: ['taia'], attr: '敏捷 · 限时逃跑',
      traits: ['反骨：超过 8~10 回合炸桥逃跑', '雷霆出击：召唤豹子威胁后排', 'HP < 40% 向桥格撤退'],
      weakness: 'thunder', counter: '被雷/电克制；用单位占据桥格阻挡，爆发速杀，超时则本关判定未击杀。'
    },
    '司马懿': {
      skills: [964, 965], drops: ['taia'], attr: '法术 · 地形控制',
      traits: ['鹰眼：全图视野、法术暴击 +20%', '怀蛇幻影：召唤毒蛇/冰豹', '落石：制造永久障碍并眩晕'],
      weakness: 'ice', counter: '被冰、爆克制；爆属性或太阿剑可清除落石，遁书可绕过封锁。'
    },
    '曹操': {
      skills: [967, 968, 969], drops: ['yitian'], attr: '法术/综合 · 最终 BOSS',
      traits: ['奸雄：HP < 30% 每回合回血 15%，冻结可打断', '闪现：受近战 30% 瞬移', '霸主威压：分身存活时减伤', '六面斩：2 回合蓄力，15% 伤害可打断', '八面斩：HP < 50% 解锁'],
      weakness: 'thunder', counter: '电属性伤害加成；冰属性冻结打断回血（机制克制）。优先清分身降减伤，蓄力期打足 15% 伤害断六面斩。'
    },
    '曹操分身': {
      skills: [968], noDrop: true, attr: '法术 · 分身',
      traits: ['本体减伤来源，每存活 1 个本体减伤 10%', '死亡时对周围 1 格小爆炸', '拥有简化版六面斩'],
      weakness: 'thunder', counter: '优先清除分身以降低本体减伤；冰系控制防止本体回血。'
    },
    '通宵虫': {
      skills: [970, 972, 973, 976], drops: ['taia'], attr: '妖物 · 钻地突袭',
      traits: ['钻地突袭：直线冲撞并击退', '虫潮啃噬：虫群四面啃咬，爆属性震晕', '腐蚀黏液：灼烧持续掉血',
               '群魔乱舞：与南方小鬼共鸣的狂乱冲撞', '虫甲：物理减伤，怕火焚'],
      weakness: 'fire', counter: '被火克制（伤害 ×2）；雷火齐攻破其虫甲，注意其直线冲撞，用壁垒阻挡；冰可冻住虫群。'
    },
    '南方小鬼': {
      skills: [971, 974, 975, 976, 977], drops: ['jiujie'], attr: '妖术 · 鬼火咒',
      traits: ['鬼火咒：范围法术并灼烧', '鬼影迷踪：闪现冰封定身', '摄魂尖啸：雷属性沉默封技',
               '幽冥鬼火：强化版鬼火灼烧', '虚幻身形：闪避较高', '与通宵虫同现时互相掩护'],
      weakness: 'thunder', counter: '被雷克制（伤害 ×2）；用范围雷法压制闪避，优先集火断其鬼火咒；火攻可反制其冰封。'
    }
  };

  // 小兵设定：类别特点 / 应对提示（供战斗页情报抽屉展示，不改变战斗规则）
  // 名称按前缀匹配，末尾甲/乙/丙/丁等 numbering 自动归并到同一类别
  var MINIONS = {
    '藤甲兵': {
      attr: '物理 · 重甲',
      traits: ['普攻伤害减半', '火属性伤害加倍'],
      counter: '用火属性攻击可造成双倍伤害；普通攻击只有一半效果。'
    },
    '弓箭兵': {
      attr: '远程 · 弓兵',
      traits: ['远程压制', '近身薄弱'],
      counter: '远程兵种，优先贴近或借助地形接近后再输出。'
    },
    '刀盾兵': {
      attr: '物理 · 步兵',
      traits: ['常规近战', '攻守均衡'],
      counter: '无特殊属性弱点，正常集火即可。'
    },
    '虎贲': {
      attr: '精锐 · 近卫',
      traits: ['精锐近战', '血量高于普通小兵'],
      counter: '血量较厚但无属性抗性，用技能快速清场。'
    },
    '禁卫': {
      attr: '精锐 · 禁军',
      traits: ['精锐近战', '血量高于普通小兵'],
      counter: '血量较厚但无属性抗性，用技能快速清场。'
    },
    '蛮兵': {
      attr: '蛮族 · 步兵',
      traits: ['蛮力冲锋', '血量略高于普通小兵'],
      counter: '无属性弱点，近战压制即可。'
    },
    '熊': { attr: '南蛮猛兽 · 精英', traits: ['精英怪，攻击强于普通小兵', '血量最厚'], counter: '优先集火，避免被其高攻消耗。' },
    '鹰': { attr: '南蛮猛兽 · 精英', traits: ['精英怪，攻击强于普通小兵', '血量最厚'], counter: '优先集火，避免被其高攻消耗。' },
    '豹': { attr: '南蛮猛兽 · 精英', traits: ['精英怪，攻击强于普通小兵', '血量最厚'], counter: '优先集火，避免被其高攻消耗。' },
    '老虎': { attr: '南蛮猛兽 · 精英', traits: ['精英怪，攻击强于普通小兵', '血量最厚'], counter: '优先集火，避免被其高攻消耗。' },
    '耗牛': { attr: '南蛮猛兽 · 精英', traits: ['精英怪，攻击强于普通小兵', '血量最厚'], counter: '优先集火，避免被其高攻消耗。' },
    '蝎子': { attr: '毒虫 · 精英', traits: ['草丛随机出现', '精英怪，攻击强于普通小兵'], counter: '随机遭遇的精英，发现后优先清除。' },
    '阿斗': {
      attr: '护送 · 孩童',
      traits: ['不会武艺：任何攻击固定 1 点伤害', '归顺后需护送进入城池格'],
      counter: '击败孙姬后归顺我军；护送途中要保护其存活。'
    }
  };
  function level(id) {
    for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i].id === id) return LEVELS[i];
    return null;
  }
  function boss(name) { return BOSSES[name] || null; }
  function minion(name) {
    if (!name) return null;
    var key = String(name).replace(/[甲乙丙丁戊己庚辛壬癸]+$/, '');
    return MINIONS[key] || null;
  }

  window.__nzSGStages = {
    LEVELS: LEVELS,
    BOSSES: BOSSES,
    MINIONS: MINIONS,
    level: level,
    boss: boss,
    minion: minion,
    tiles: buildTiles,
    COUNT: LEVELS.length
  };
})();

来源：https://x3g2.qq.com/cp/a20260710act/index.html
头像原始清单：https://x3g2.qq.com/cp/a20260710act/js/data.js?d=20261124
命名：武将ID.png；保留原始PNG，未裁剪、未缩放。
成功下载24位；暂缺：庞德58、陈宫86、陆逊115、贾诩132、姜维250、张仲景313。
详细武将对应和下载地址见 sources.json。
头像已接入城池情报武将列表和战斗武将详情。
替换现有头像：覆盖对应ID.png，然后执行 npm run build。
新增头像：将文件放在本目录，并在 dist/officer-portraits.mjs 的 portraits 映射中加入“武将名: ID”。
头像加载失败或尚无头像时保留原来的兵种图。

2026-12-06 v2：24张头像由内置image_gen重新绘制，透明底且无边框；魏深蓝、蜀墨绿、吴深红、其他紫色。
原图保存在 docs/portrait-originals-v1。完整提示词模板和生成记录见 docs/portrait-redraw-v2.json。
新尺寸与文件信息见 redraw-manifest.json；sources.json保留原始下载信息。

游戏压缩版：128×128、256色透明PNG，单张不超过20000字节。
高清重绘版保存在 docs/portrait-redraw-v2-hd。压缩记录见 compression-manifest.json。
重新压缩：python scripts/compress-officer-portraits.py，然后 npm run build。
redraw-manifest.json保留重绘时的高清尺寸，当前游戏文件规格以compression-manifest.json为准。

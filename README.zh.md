# Swim Dynasty

[English](README.md) · [游戏设计](docs/design.zh.html) · [试玩测试](docs/PLAYTEST.zh.md)

Swim Dynasty 是一款离线大学游泳经营游戏。你可以为队员编组、安排泳池与陆上训练、推进周回合并设置比赛阵容。

```sh
git clone https://github.com/davidliu-swimdad/swim-dynasty.git
cd swim-dynasty
python3 -m http.server 8000 --bind 127.0.0.1
```

打开 [中文](http://127.0.0.1:8000/) 或 [English](http://127.0.0.1:8000/en.html)。页面顶部可以切换语言，两种语言共用同一个浏览器存档。建议使用新版 Chromium 浏览器，以支持目录导入和 ZIP 解压。克隆完成后，游戏与演示数据可断网运行。

首次试玩使用虚构队伍。要体验 16 校数据，请从[最新 Release](https://github.com/davidliu-swimdad/swim-dynasty/releases/latest) 下载 `swim-dynasty-complete.zip`，打开「训练与比赛 → 数据包」，选择「导入完整离线包」，直接选中这个 ZIP。游戏会校验并导入 16 校及招募数据；再选择学校的「进入该赛季」，从 2026 年 6 月 15 日开档。也可以选择本仓库的 `packs/` 目录，载入虚构演示赛季。

**赛程与可模拟比赛不同。** 完整包包含学校赛程和招募数据；排阵和结算具体比赛还需要匹配的比赛数据。不另导入比赛 ZIP 也能体验：保留或返回内置虚构队伍，打开「比赛 → Demo Invitational」，用「AI 自动排阵」，再推进周回合至可结算。

后续可通过 [GitHub Releases](https://github.com/davidliu-swimdad/swim-dynasty/releases) 更新带版本的离线包。数据采集流程独立运行，仓库提供游戏代码、语言资源、设计和虚构演示数据。

更新中文界面程序后，可以编辑 `tools/english.txt` 并运行 `python3 tools/build_english.py`，生成英文训练页面。

## 招募与存档

主菜单可进入双语招募看板。训练与招募共享日期、教练工时和球队预算；「统一存档」页面可以把游戏进度和已导入的数据一起导出、恢复。导入完整包后，可在招募页面启用对手 AI，让其他学校随周回合推进参与招募。功能范围和假设见[招募说明](docs/RECRUITING.zh.md)。

Release 数据仍在补充：前 300 名候选人每人至少有 3 个可用于 NCAA 模拟的项目，其中部分由米制成绩换算；部分历史成绩、身份、名单和学校资料仍不完整。成绩保留记录日期和已核实的接力第一棒标记；未核实的接力分段不用于个人项目。预算、奖学金、决定和模拟结果都是游戏估算，不代表真实资助或承诺。采集代码和原始快照不进入仓库。

安装 Node.js 后，可运行 `for f in tests/*.test.js; do node "$f" || break; done` 检查游戏规则。让 AI 测试时，可以要求它克隆项目、下载 Release 单包、启动本地网页、导入 ZIP，并在不修改游戏规则的前提下报告可复现的问题。

## 让 AI 代玩，或者亲自执教

Swim Dynasty 也可以借助 Claude Code 或 Codex 等 AI 编程助手来玩。

1. 按照上面的说明将项目 Clone 到本地。
2. 让 AI 编程助手接手项目目录，并提供兼容的赛季数据包（也可以使用虚构演示队伍）。
3. 让 AI 阅读游戏机制，并利用现有模拟功能完成你设定的执教目标。

例如，你可以告诉 AI：

- 「接管斯坦福女队，探索三年内夺得 NCAA 总冠军的策略。」
- 「在控制运动员疲劳的前提下，优化每周训练计划和比赛阵容。」
- 「使用相同的初始数据，对比冲刺型训练和均衡型训练的效果。」

AI 可以阅读源代码、尝试不同训练策略、运行已有模拟并解释结果。建议要求 AI 不修改游戏规则，并说明模拟假设及尚未支持的功能。目前采用外部 AI 编程助手辅助游戏，并非游戏内置 AI 接口；部分长期目标仍依赖后续开发。

当然，你也可以直接在浏览器里亲自执教，运筹帷幄，打造属于自己的游泳王朝。

## 许可证

游戏代码采用 [GNU AGPL v3.0](LICENSE)。离线数据包通过 Release 附件单独分发。

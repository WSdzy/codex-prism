# Codex Prism

Codex Prism 是面向 **Windows 版 Codex Desktop** 的非官方界面适配。它通过本机 DevTools 桥接在运行中的桌面窗口加载主题、动效和用量面板。源代码派生自 [RMvdesi / Obsidian Prism](https://github.com/RMvdesi/obsidian-prism)。

## 功能

| 功能 | 在哪里使用 |
| --- | --- |
| 黑曜、暖碳、冰晶、雪花石主题与强调色 | `Alt+P` 光学工作台。支持跟随 Codex 的深浅模式。 |
| 字符涟漪、天幕和鼠标跟随彩边 | 背景默认仅显示在新建聊天页，可扩展到聊天页或用「背景动效」一键关闭。 |
| 项目概览、热力图、模型用量与配额 | 新建聊天页的输入框上方。可按项目和时间筛选，悬停查看当天 Token 用量。 |
| 剩余上下文、缓存命中率和动态水瓶 | 输入栏展示剩余量与缓存命中率，点击展开水瓶、上下文明细以及 5 小时和 7 天配额。 |
| 平滑光标、弹簧动效和像素萌宠 | `Alt+P` 可独立调整。光标按字号计算，圆角和彩边跟随活动输入框。 |

## 安装和启动

需要 Windows、已安装的 Codex Desktop，以及 **Node.js 22 或更新版本**。项目没有 npm 运行时依赖。使用 Git 克隆，或在 GitHub 的 **Code → Download ZIP** 下载并解压。

```cmd
git clone https://github.com/WSdzy/codex-prism.git
cd codex-prism
npm run daemon
```

首次启动前，先从系统托盘退出普通启动的 Codex，再运行命令。守护进程会打开带本机调试桥的 Codex 并注入界面。默认启动流程遇到冲突的 Codex 进程时，可能结束这些进程。

守护进程运行期间可以最小化终端。关闭主窗口后，如果 Codex 仍驻留在托盘，再打开原窗口即可继续使用。重启电脑后重新运行 `npm run daemon`。`Alt+P` 的改动保存到项目目录的 `config.json`，首次启动使用默认值，也可以从 `config.example.json` 复制一份配置。

## 调试、重载和恢复

| 命令 | 用途 |
| --- | --- |
| `npm run status` | 查看本机桥接和当前遥测状态。 |
| `npm run probe` | 检查当前 Codex 窗口的 DOM 选择器。 |
| `npm run inject` | 向已经提供调试桥的窗口注入一次。 |
| `npm test` | 运行配置、遥测、样式、动效和 Windows 启动行为测试。 |

前端脚本、样式和配置由守护进程热加载。更新守护进程或统计读取代码后，可以在原终端按 `Ctrl+C`，再运行以下命令挂接到仍开着的窗口：

```cmd
npm run daemon -- --no-launch --no-wake
```

恢复原生界面时，先按 `Ctrl+C` 停止守护进程，再运行 `npm run remove`。以后直接启动 Codex 即可。Prism 在运行时注入界面，宿主安装包无需修改。

## 统计口径与兼容性

- 项目概览使用本机的 Codex 会话和归档 JSONL，展示已记录的聊天、Token、模型和缓存统计。模型趋势和日期热力图反映每日 Token 用量。
- 输入栏和水瓶读取最近写入的会话遥测。切换到旧聊天时，数值可能暂时来自另一条聊天。配额与重置时间取决于记录中提供的字段。
- Codex Desktop 更新后可能调整界面结构。组件挂载异常时，先运行 `npm run probe`；分享诊断时请删去其中的本机路径。
- Windows 标题栏的最小化、最大化与关闭按钮由 Codex 原生外观控制。如需在深色下使用白色图标，可在 Codex 的「设置 → 外观」选择深色主题。

## 源码结构

- `bin/` 提供 Node.js 命令行入口。
- `src/daemon/` 和 `src/cdp/` 负责桥接、运行时挂载及配置同步。
- `src/runtime/` 提供注入到桌面渲染器的 JavaScript 和 CSS。
- `src/telemetry/` 提供只读会话遥测与项目聚合。
- `test/` 提供 Node.js 测试。首发改动摘要见 [发布说明](./RELEASE_NOTES.md)。

## 许可与归属

Codex Prism 按 **GPL-3.0-only** 发布。原项目为 **Obsidian Prism**，作者为 **RMvdesi**。上游项目的界面设计、动效和水瓶实现经过修改，以适配 Codex Desktop 的输入框、聊天布局和本地会话格式。

[上游项目 RMvdesi/obsidian-prism](https://github.com/RMvdesi/obsidian-prism) · [作者 RMvdesi](https://github.com/RMvdesi) · [LICENSE](./LICENSE) · [NOTICE](./NOTICE) · [第三方许可](./THIRD_PARTY_NOTICES.md)

Codex Prism 是独立适配项目。OpenAI、Google 和 Obsidian Prism 作者均未为其背书。

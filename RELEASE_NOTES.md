# Codex Prism v0.2.0 发布说明

Codex Prism 将 RMvdesi 的 Obsidian Prism 主题和动效适配到 Windows 版 Codex Desktop。

## 本版内容

- 新建聊天页加入项目概览、按日 Token 热力图、模型堆叠图和模型配额。支持项目与日期筛选，并可悬停查询每日明细。
- 输入栏展示剩余上下文和缓存命中率，展开后显示大尺寸水瓶、缓存明细、剩余配额与重置时间。
- 提供四套主题、鼠标跟随彩边、可关闭的涟漪与天幕、平滑输入光标和像素萌宠。
- 通过本机调试桥加载，支持前端热更新、`Alt+P` 设置持久化、兼容性探针和恢复原生界面。

## 开始使用

需要 Windows、Codex Desktop 和 Node.js 22 或更新版本。从仓库克隆或下载源码，在项目目录运行 `npm run daemon`。启动、重启和移除步骤见 [README](./README.md)。

统计来自本地会话日志。水瓶读取最近写入的会话；模型和配额字段以本机记录为准。

## 致谢

基于 RMvdesi 的 Obsidian Prism，按 GPL-3.0-only 发布。 [上游源码](https://github.com/RMvdesi/obsidian-prism) · [归属声明](./NOTICE) · [第三方许可](./THIRD_PARTY_NOTICES.md)

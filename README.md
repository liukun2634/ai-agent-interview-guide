# AI Agent 工程面试指南

面向 AI 应用工程师、Agent 架构师与后端转型开发者的开源面试知识库——从运行时循环、MCP 工具协议、上下文与记忆架构，到多 Agent 编排、离线评测、安全护栏与生产可观测性，系统化梳理高频工程考点与实战追问。

- **在线阅读**：https://liukun2634.github.io/ai-agent-interview-guide/
- **考点检索台**：https://liukun2634.github.io/ai-agent-interview-guide/priority-index/

## 核心特性

- **8 大 AI Agent 工程知识域**：覆盖 Runtime 执行循环、Tools & MCP、Context & Memory、Planning & Multi-Agent、Eval & Post-Training、Safety & Security、Observability & Ops 与 System Design，配以原创明暗自适应 SVG 架构图与取舍矩阵。
- **14 道高频实战真题**：涵盖概念辨析、编码手撕、故障排查与系统设计四类题型，每题提供 **30 秒定调 → 3 分钟深度展开 → 生产边界与反例** 阶梯答法、平庸 vs 高分回答对照，以及多轮条件变化追问链。
- **生产案例与故障复盘库**：围绕真实生产级 Agent 系统展开端到端架构拆解与 Trace 时间线剖析，并收录 `PM-01` 至 `PM-06` 典型线上故障解剖。
- **P0 / P1 / P2 优先级分级与自测体验**：
  - 支持全局 **「仅看 P0」** 冲刺模式，在 7 天突击期自动收敛非核心展开块；
  - 真题页支持 **「自测遮罩模式」** 与本地掌握进度记录，可先独立作答再逐段揭晓；
  - 内置站内全文搜索（`Cmd/Ctrl + K`）与多维考点筛选台。

## 本地运行

需要 Node.js 22+（推荐 Node.js 24 LTS）：

```bash
git clone https://github.com/liukun2634/ai-agent-interview-guide.git
cd ai-agent-interview-guide
npm install
npm run dev
```

构建与完整校验：

```bash
npm run verify
npm run preview
```

## 参与贡献

欢迎补充新考点、修正技术细节或优化架构图，详情请参阅 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 开源许可

本项目采用双许可证发布：

- **代码与站点工程**：[MIT License](LICENSE)
- **原创文章、面试题解、案例与 SVG 图表**：[CC BY-SA 4.0](LICENSE-CONTENT)

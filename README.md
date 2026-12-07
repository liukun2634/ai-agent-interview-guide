# AI Agent 工程面试指南（L4–L6）

不堆砌 2023 过时框架调包与概念八股，专注 **无框架裸写 Runtime（TS + Python）**、**KV Cache 经济学**、**MCP / CodeAct 与无凭证沙箱安全**、**`pass^k` 离线评测与排障**，以及 **45 分钟 L4–L6 端到端系统设计白板**。

- **在线阅读**：https://liukun2634.github.io/ai-agent-interview-guide/
- **全站目录检索台（44 篇）**：https://liukun2634.github.io/ai-agent-interview-guide/explorer/
- **备考路线与考前速查**：[备考路线](https://liukun2634.github.io/ai-agent-interview-guide/guides/roadmap/) · [高频指标与公式速查](https://liukun2634.github.io/ai-agent-interview-guide/guides/cheat-sheet/)

## 八大工程域闭环全景

```mermaid
flowchart LR
  subgraph EXEC["执行面 · Execution Plane"]
    D1["01 运行时与循环<br/>Harness / Durable / Thinking"] --> D2["02 工具、CodeAct 与 MCP<br/>渐进披露 / 沙箱 / Gateway"]
    D2 --> D3["03 上下文与记忆<br/>KV Cache / 压缩 / Files-as-Memory"]
    D3 --> D4["04 规划与多智能体<br/>外部验证 / 隔离拓扑 / Handoff"]
    D4 --> D1
  end

  subgraph GOV["保障面 · Assurance & Architecture Plane"]
    D5["05 评测与后训练<br/>Trajectory / pass^k / Judge 校准"]
    D6["06 安全、护栏与 HITL<br/>致命三角 / Policy-as-Code / DLP"]
    D7["07 可观测与成本<br/>OTel GenAI / 延迟 / 三重熔断"]
    D8["08 系统设计白板<br/>6 层骨架 / L4-L6 评分矩阵"]
  end

  EXEC <--> GOV
```

## 20 道高频实战真题速查

每题均提供 **面试官评估信号卡（或 L4–L6 职级评分矩阵）**、**30 秒定调 → 3 分钟深度展开 → 生产边界** 阶梯答法、平庸 vs 高分回答对照、4 轮条件变化追问链，并支持站内 **自测遮罩模式**。

### 概念与原理辨析（7 题）

| 编号 | 高频面试真题 | 职级 | 核心考点 |
| :--- | :--- | :--- | :--- |
| Q01 | [什么时候不该用 Agent，而该用确定性 Workflow？](https://liukun2634.github.io/ai-agent-interview-guide/questions/conceptual/q01-workflow-vs-agent/) | L4–L6 | 最小自主权、误差复利、状态机包裹微代理 |
| Q02 | [上下文越来越长怎么治理？为什么加个时间戳会让成本翻几倍？](https://liukun2634.github.io/ai-agent-interview-guide/questions/conceptual/q02-context-kv-cache/) | L4–L6 | Prefix KV Cache、平方级 Prefill 税、滞回压缩 |
| Q03 | [工具从 5 个涨到 100 个怎么设计？MCP 什么时候反而是负优化？](https://liukun2634.github.io/ai-agent-interview-guide/questions/conceptual/q03-mcp-vs-cli-codeact/) | L5–L6 | 渐进披露、CodeAct vs CLI、Tool Poisoning |
| Q04 | [离线评测 90% 通过率的 Agent 为什么上线就崩？](https://liukun2634.github.io/ai-agent-interview-guide/questions/conceptual/q04-eval-pass-at-k/) | L5–L6 | `pass@k` vs `pass^k`、轨迹断言、Judge 校准 |
| Q05 | [单 Agent 和多 Agent 怎么选？怎么避免信息损耗与成本爆炸？](https://liukun2634.github.io/ai-agent-interview-guide/questions/conceptual/q05-multi-agent-vs-single/) | L5–L6 | 上下文隔离、Artifact Handoff、Subagent vs A2A |
| Q15 | [推理模型（Reasoning/Thinking）接入 Agent 怎么用才不翻车？Strict JSON Schema 有什么隐形税？](https://liukun2634.github.io/ai-agent-interview-guide/questions/conceptual/q15-reasoning-models-and-schema-tax/) | L4–L6 | Interleaved Thinking 签名透传、受限解码降智税 |
| Q16 | [Agentic Search 会取代传统 RAG 吗？Agent 长期记忆怎么设计才不变成垃圾场？](https://liukun2634.github.io/ai-agent-interview-guide/questions/conceptual/q16-agentic-search-vs-rag-and-memory/) | L4–L6 | 四轴检索边界、写入门控、Supersede 与防投毒 |

### 编码手撕：无框架 TypeScript + Python 双语实现（5 题）

| 编号 | 手写工程题 | 职级 | 零框架核心原语 |
| :--- | :--- | :--- | :--- |
| Q06 | [手写带预算熔断、超时重试与并发工具调度的 Agent Loop](https://liukun2634.github.io/ai-agent-interview-guide/questions/coding/q06-bare-metal-agent-loop/) | L4–L5 | 读写并发隔离、取消传播、带纪元 Doom-Loop、原子回合提交 |
| Q07 | [手写保护 KV Cache 前缀且保持工具配对完整的上下文压缩器](https://liukun2634.github.io/ai-agent-interview-guide/questions/coding/q07-context-compactor/) | L5–L6 | 入窗前落盘、原子组切分、跨多轮 Artifact 继承、有界兜底 |
| Q08 | [手写可断点恢复、支持幂等工具重放的 Checkpointing 执行器](https://liukun2634.github.io/ai-agent-interview-guide/questions/coding/q08-idempotent-checkpoint-runner/) | L5–L6 | Write-Ahead INTENT、确定性错误 vs 未知对账、CAS 防脑裂、HITL |
| Q17 | [手写流式 SSE 增量拼接、并行 Tool Call 分片重组与截断容错解析器](https://liukun2634.github.io/ai-agent-interview-guide/questions/coding/q17-streaming-tool-call-assembler/) | L4–L5 | 增量 UTF-8 拆帧、交错 index 重组、`length` 截断拒发、只读早派发 |
| Q18 | [手写带 RBAC 主体注入、Schema 哈希钉扎与双向 PII 脱敏的 MCP Gateway 中间件](https://liukun2634.github.io/ai-agent-interview-guide/questions/coding/q18-mcp-policy-and-dlp-gateway/) | L5–L6 | 防 BOLA 递归拦截、SHA-256 锁文件、Sink 白名单双向 PII 保险库 |

### 线上排障与性能调优（4 题）

| 编号 | 真实线上事故排障题 | 职级 | 排障指纹与定位工具 |
| :--- | :--- | :--- | :--- |
| Q09 | [线上 Agent 突发死循环工具调用与账单暴涨，如何定位与止血？](https://liukun2634.github.io/ai-agent-interview-guide/questions/debugging/q09-tool-loop-and-cost-spike/) | L4–L6 | OTel 四因定界、PM-01 叠加 PM-02 平方账单止血 |
| Q10 | [隐藏恶意文本诱导 Agent 外泄内部数据，如何做架构级根治？](https://liukun2634.github.io/ai-agent-interview-guide/questions/debugging/q10-prompt-injection-exfiltration/) | L5–L6 | 打破致命三角、Dual-LLM 隔离、CSP 封堵 Markdown 外链 |
| Q11 | [升级模型或改一条 Prompt 后线上成功率波动且难复现，怎么排查？](https://liukun2634.github.io/ai-agent-interview-guide/questions/debugging/q11-flaky-agent-regression/) | L5–L6 | `pass^5` 成对检验、Tool VCR 录播、Trajectory Diff |
| Q19 | [长程 Agent 跑满 25 轮后违背初始红线、反复重复动作，如何定位丢包？](https://liukun2634.github.io/ai-agent-interview-guide/questions/debugging/q19-long-session-constraint-drift/) | L5–L6 | 二分约束审计、代码路径护栏、Pinned Invariants + 状态账本 |

### 端到端系统设计白板（4 题，附 L4–L6 评分矩阵）

| 编号 | 45 分钟系统设计真题 | 职级 | 关键架构模块 |
| :--- | :--- | :--- | :--- |
| Q12 | [设计千人研发团队的异步仓库级 Coding Agent 平台](https://liukun2634.github.io/ai-agent-interview-guide/questions/system-design/q12-enterprise-coding-agent/) | L5–L6 | Firecracker CoW 预热池、Git Worktree、净室无密钥发 PR |
| Q13 | [设计可读写工单与退款的高安全客服 Agent（含 HITL 与审计）](https://liukun2634.github.io/ai-agent-interview-guide/questions/system-design/q13-enterprise-support-agent/) | L5–L6 | Policy-as-Code 状态机、ETag 防漂移 HITL、幂等退款、WORM 审计 |
| Q14 | [设计支持长程异步执行与证据可溯源的 Deep Research 平台](https://liukun2634.github.io/ai-agent-interview-guide/questions/system-design/q14-deep-research-platform/) | L5–L6 | 隔离并行 Subagents、哈希证据池与声明核验、断点续传 SSE |
| Q20 | [设计支持百级企业系统与多租户隔离的企业级 MCP Gateway 与无凭证沙箱控制面](https://liukun2634.github.io/ai-agent-interview-guide/questions/system-design/q20-enterprise-mcp-gateway/) | L5–L6 | OAuth 2.1 OBO、Stateless 扩容、RBAC Tool Search、vsock 凭据代理 |

## 8 大核心知识域图谱（18 篇）

| 域 | 知识专题 | 解决的核心工程问题 |
| :--- | :--- | :--- |
| 01 | [Agent 运行时与执行循环](https://liukun2634.github.io/ai-agent-interview-guide/knowledge/01-runtime/agent-loop/) · [持久执行](https://liukun2634.github.io/ai-agent-interview-guide/knowledge/01-runtime/durable-execution/) · [结构化控制](https://liukun2634.github.io/ai-agent-interview-guide/knowledge/01-runtime/structured-output-and-control/) | 终止边界、跨崩溃幂等续跑、Interleaved Thinking 与受限解码 |
| 02 | [工具与 CodeAct](https://liukun2634.github.io/ai-agent-interview-guide/knowledge/02-tools-mcp/tool-calling-and-codeact/) · [MCP 安全](https://liukun2634.github.io/ai-agent-interview-guide/knowledge/02-tools-mcp/mcp-architecture-and-security/) · [执行沙箱](https://liukun2634.github.io/ai-agent-interview-guide/knowledge/02-tools-mcp/execution-sandbox/) | 百级工具渐进披露、OAuth 2.1 OBO、MicroVM 隔离与防 SSRF |
| 03 | [上下文工程](https://liukun2634.github.io/ai-agent-interview-guide/knowledge/03-context-memory/context-engineering/) · [文件记忆](https://liukun2634.github.io/ai-agent-interview-guide/knowledge/03-context-memory/files-and-memory-systems/) · [Agentic RAG](https://liukun2634.github.io/ai-agent-interview-guide/knowledge/03-context-memory/agentic-rag/) | KV Cache 前缀纪律、原子压缩、Files-as-Memory 与混合检索 |
| 04 | [规划与反思](https://liukun2634.github.io/ai-agent-interview-guide/knowledge/04-planning-multi-agent/planning-and-reflection/) · [多智能体拓扑](https://liukun2634.github.io/ai-agent-interview-guide/knowledge/04-planning-multi-agent/multi-agent-topologies/) | 外部验证器闭环、上下文隔离拆分、Handoff 丢包与写冲突治理 |
| 05 | [Agent 评测体系](https://liukun2634.github.io/ai-agent-interview-guide/knowledge/05-eval-posttraining/agent-evaluation/) · [数据飞轮与后训练](https://liukun2634.github.io/ai-agent-interview-guide/knowledge/05-eval-posttraining/data-flywheel-and-posttraining/) | Trajectory 判分、`pass^k` 门禁、Judge 校准与 SFT/RFT/RL 边界 |
| 06 | [间接注入与致命三角](https://liukun2634.github.io/ai-agent-interview-guide/knowledge/06-safety-security/prompt-injection-trifecta/) · [护栏与 HITL](https://liukun2634.github.io/ai-agent-interview-guide/knowledge/06-safety-security/guardrails-and-hitl/) | 控制/数据隔离、Policy-as-Code、分级审批与防状态漂移 |
| 07 | [OTel 可观测性](https://liukun2634.github.io/ai-agent-interview-guide/knowledge/07-observability-ops/observability-and-tracing/) · [延迟、成本与高可用](https://liukun2634.github.io/ai-agent-interview-guide/knowledge/07-observability-ops/latency-cost-reliability/) | GenAI 语义追踪、Token/TTFT 建模、模型路由与三重硬熔断 |
| 08 | [端到端系统设计白板手册](https://liukun2634.github.io/ai-agent-interview-guide/knowledge/08-system-design/agent-system-design-playbook/) | 45 分钟 6 层标准架构骨架、容量估算与 L4/L5/L6 分层标准 |

## 生产案例与 `PM-01 ~ PM-08` 事故复盘索引

- **端到端生产案例库**：[Coding Agent 仓库级编码平台](https://liukun2634.github.io/ai-agent-interview-guide/cases/coding-agent/) · [Deep Research 长程多源调研](https://liukun2634.github.io/ai-agent-interview-guide/cases/deep-research-agent/) · [Computer-Use 视觉 GUI 代理](https://liukun2634.github.io/ai-agent-interview-guide/cases/computer-use-agent/)
- **生产事故复盘陈列馆**：
  [PM-01 死循环重试风暴](https://liukun2634.github.io/ai-agent-interview-guide/cases/postmortems/#pm-01) · [PM-02 KV Cache 静默击穿](https://liukun2634.github.io/ai-agent-interview-guide/cases/postmortems/#pm-02) · [PM-03 致命三角数据外泄](https://liukun2634.github.io/ai-agent-interview-guide/cases/postmortems/#pm-03) · [PM-04 MCP Schema 膨胀误调](https://liukun2634.github.io/ai-agent-interview-guide/cases/postmortems/#pm-04) · [PM-05 多 Agent 传话丢包](https://liukun2634.github.io/ai-agent-interview-guide/cases/postmortems/#pm-05) · [PM-06 未校准 Judge 放行回归](https://liukun2634.github.io/ai-agent-interview-guide/cases/postmortems/#pm-06) · [PM-07 沙箱 IMDS 与密钥外泄](https://liukun2634.github.io/ai-agent-interview-guide/cases/postmortems/#pm-07) · [PM-08 压缩抹除约束与 400 死锁](https://liukun2634.github.io/ai-agent-interview-guide/cases/postmortems/#pm-08)

## 本地运行与校验

需要 Node.js 22+（推荐 Node.js 24 LTS）：

```bash
git clone https://github.com/liukun2634/ai-agent-interview-guide.git
cd ai-agent-interview-guide
npm install
npm run dev
```

执行完整校验（类型检查、交叉引用、KaTeX 公式、静态构建、Pagefind 索引与全站链接锚点检查）：

```bash
npm run verify
npm run preview
```

## 参与贡献与开源许可

欢迎提交新考点、修正代码边界或补充线上复盘，详情请参阅 [CONTRIBUTING.md](CONTRIBUTING.md)。

- **代码与站点工程**：[MIT License](LICENSE)
- **原创文章、面试题解、案例与 SVG 图表**：[CC BY-SA 4.0](LICENSE-CONTENT)

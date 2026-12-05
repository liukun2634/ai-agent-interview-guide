# Contributing to AI Agent 工程面试指南

欢迎提交 Issue 和 Pull Request，一起完善面向一线工程实践的 AI Agent 面试知识库。

## 内容组织结构

本项目基于 Astro + MDX 构建，内容按以下四个集合组织：

- `src/content/guides/` — 备考路线与速查手册（如 7 天 P0 突击、30 天系统进阶、考前速查）
- `src/content/knowledge/` — 8 大核心知识域（`01-runtime` 至 `08-system-design`）
- `src/content/questions/` — 14 道高频实战真题，按题型分为 `conceptual`、`coding`、`debugging`、`system-design`
- `src/content/cases/` — 生产级架构拆解案例与故障复盘库（`PM-01` ~ `PM-06`）
- `src/components/diagrams/` — 原创静态 SVG 架构图组件

每篇内容通过 frontmatter 声明优先级（`P0` / `P1` / `P2`）、所属域、标签以及关联知识/真题/案例索引，确保整站交叉引用和优先级筛选一致。

## 本地开发与校验

确保已安装 Node.js 22+（推荐 Node.js 24 LTS）：

```bash
npm install
npm run dev
```

提交 PR 前，请运行完整校验，确保类型检查、内容引用校验、数学公式编译、静态构建与链接检查全部通过：

```bash
npm run verify
```

如需运行端到端冒烟测试：

```bash
npm run test:e2e
```

## 图表规范

为保证明暗主题一致、无障碍可读及构建零外部依赖，架构图须遵循以下约定：

1. 所有图表均为纯原生 SVG 组件，存放在 `src/components/diagrams/`。
2. 根 `<svg>` 必须显式声明 `viewBox`，严禁使用 `<foreignObject>`。
3. 颜色统一使用 `src/styles/global.css` 中定义的 System B 图表 CSS 变量（如 `--diag-control-stroke`、`--diag-data-fill`、`--diag-edge` 等），以自动适配亮色与暗色主题。
4. 在 MDX 中使用 `<DiagramFrame>` 包裹图表并提供清晰的 `title` 与 `caption`。

## 版权与署名要求

- **双许可约定**：本仓库的站点代码采用 [MIT License](LICENSE)，原创文字内容与 SVG 架构图采用 [CC BY-SA 4.0](LICENSE-CONTENT)。向本仓库提交 PR 即表示你同意按相应许可证发布你的贡献。
- **原创与引用**：请仅提交你拥有合法权利发布的原创内容、代码示例或图表。引用外部论文、协议规范、开源项目数据或基准指标时，请注明准确来源、版本或快照日期，不直接搬运受版权保护的第三方图文。
- **商标与示例数据**：文中提及的产品或开源框架名称仅作技术说明之用；所有生产案例与日志示例请保持脱敏与抽象，不要包含任何公司内部专有信息或个人隐私数据。

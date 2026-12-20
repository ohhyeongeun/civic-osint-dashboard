[한국어](README.md) | [English](README.en.md) | [简体中文](README.zh.md)

# 民间信息汇总仪表盘（Civic OSINT Dashboard）

一个**无外部 CDN 依赖（Zero-Dependency / Offline-Resilient）的静态 Web 应用**，可对基于市民举报的地区、网络与安全议题进行自动去标识化（PII Masking），并经多来源交叉验证后进行可视化。

## 主要功能

1. **公开汇总仪表盘（Public Aggregated Dashboard）**
   - 按地区（`서울` 首尔、`대전` 大田、`부산` 釜山、`경기` 京畿、`인천` 仁川、`대구` 大邱、`광주` 光州、`기타` 其他）· 类别（`인프라·교통` 基础设施·交通、`사이버·통신` 网络·通信、`재난·안전` 灾害·安全、`기타` 其他）· 验证状态（`교차 검증 완료` 交叉验证完成、`검증 중` 验证中）进行筛选，并支持关键词搜索
   - 无需外部图表库，使用内联 SVG 实现的各地区汇总议题·累计举报分布图表
   - AI 交叉分析摘要及去标识化单条举报详情模态框（支持 `Escape` 关闭·焦点恢复）
   - 浏览器 `localStorage` 自动保存、示例数据初始化、当前仪表盘快照 **JSON 导出**

2. **举报上传与实时 PII 自动掩码（Submit Report）**
   - 在举报**标题和正文两者**中实时检测并去标识化移动电话·固定电话（包括 `050x`、`080`、`070`，含数字边界验证）、电子邮件地址、居民登记号码（本国人·外国人 `[1-8]`）模式
   - 应用基于偏移量的分词处理，使用户输入的字面字符串 `[연락처 비식별화]`（“[联系方式已去标识化]”）不会被误检为实际掩码标签（`.pii-tag`）
   - 对所有动态输出应用 HTML 转义和安全的 DOM API，阻断存储型/DOM XSS

3. **验证队列（Verification Queue）**
   - 对已接收的举报按地区·类别·关键词计算相似度分数，推荐与现有议题合并
   - **批准并合并到现有议题**（累计不足 3 条时保持验证进行中的表述，3 条及以上时提升为交叉验证完成）、**发布为新议题**、**驳回**工作流，以及无冲突的单调递增 ID（`ISS-*`、`RAW-*`）管理

## 目录结构

```text
.
├── index.html                   # 应用语义标记与 ARIA 无障碍的仪表盘
├── styles.css                   # 无外部 CDN 依赖的独立 CSS
├── src/
│   ├── engine.js                # UMD/CJS 纯业务逻辑（PII 掩码、相似度、状态转换、筛选）
│   └── app.js                   # UI 渲染、SVG 图表、本地存储、JSON 导出、无障碍事件
├── assets/
│   ├── logo-emblem.png          # 机构徽标标志
│   └── hero-topo.jpg            # 地形网格横幅背景图片
├── test.cjs                     # Node.js 基本 assert 单元·安全·结构测试
└── .github/workflows/ci-pages.yml
```

## 本地运行与测试

```bash
# 运行单元测试（使用 Node.js 内置 assert，无需另行安装软件包）
node test.cjs
```

由于仅由静态 HTML/CSS/JS 构成，可用本地静态服务器（例如 `npx serve .` 或 `python -m http.server`）打开 `index.html`，或直接部署到 GitHub Pages。

## 许可证

[MIT License](./LICENSE)

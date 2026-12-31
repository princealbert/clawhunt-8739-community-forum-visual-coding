# 参考成品：栖枝创客社区论坛（零依赖静态 Web 应用）

## 运行环境

- 任意现代浏览器（Chrome / Edge / Firefox / Safari，近 2 年版本）
- 可选：Python 3.8+ 标准库（仅用于本地静态服务器）
- **不需要** npm / Node / 构建步骤 / 数据库 / 后端 / 账号服务 / 外部 CDN / 付费 API

## 启动方式（二选一）

**方式 A：静态服务器（推荐，与验收命令一致）**

```bash
cd reference
python3 -m http.server 8000
# 浏览器打开 http://127.0.0.1:8000/index.html
```

**方式 B：直接打开文件**

直接双击 `reference/index.html` 即可。种子数据通过 `data.js` 以全局变量加载，不依赖 `fetch`，因此 `file://` 协议下也能完整运行。

## 目录结构

| 文件 | 作用 |
|---|---|
| `index.html` | 应用骨架、顶栏、三栏布局、弹窗容器 |
| `styles.css` | 浅色/深色主题变量、响应式断点、可访问焦点环 |
| `data.js` | 由 `inputs/forum-seed.json` 生成的初始数据（合成原创） |
| `core.js` | 纯函数核心：Markdown 安全渲染、词级 diff、搜索评分、热度排序、信誉/徽章推导、审核状态机、校验 |
| `app.js` | 界面状态、hash 路由、交互、localStorage 持久化、JSON 导出/导入 |

## 功能对应（R01–R14）

- R01 板块导航与实时计数；R02 最新/最热/最多回复排序与每页 8 条分页；R03 详情、评论、一层楼中楼回复
- R04 标签筛选 + 标题/正文/标签/评论搜索评分 + `<mark>` 高亮；R05 发帖即时进入列表或审核台
- R06 点赞、收藏、作者主页、求助问答采纳答案；R07 桌面/平板/手机三档响应式
- R08 帖子与评论编辑留存修订版本，任意两版词级差异（LCS diff）
- R09 信誉分与 6 枚徽章由数据实时推导，不硬编码
- R10 审核队列（pending → published / rejected + 必填驳回理由；rejected → pending 重新提交）
- R11 全量 JSON 导出/导入还原（含快照校验与派生计数重算）
- R12 深色/浅色主题持久化；`/` 聚焦搜索、`n` 新建、`Esc` 关闭弹窗；ARIA 标签与焦点环
- R13 有限 Markdown 子集（粗体、行内代码、代码块、链接、无序列表）+ HTML 全转义 + 链接协议白名单
- R14 单目录、零外部依赖、离线可运行

## 体验提示

右上角「当前身份」可切换审核员（林致远 / 周未央）与普通成员。普通成员发帖进入待审队列，审核员在「审核台」可通过或驳回并填写理由；审核员发帖直接发布。所有改动保存在浏览器 `localStorage`，可通过右侧栏「导出 JSON / 导入 JSON」做备份与还原，或清除站点存储恢复初始种子。

## 验收脚本（真实运行，零付费依赖）

```bash
node tests/verify.mjs                          # 16 项核心逻辑与零依赖检查
python3 -m http.server 8000 --directory reference &
python3 tests/e2e_check.py http://127.0.0.1:8000   # 14 项 Chrome 端到端检查
```

完整原始输出见 `VERIFICATION.md`。

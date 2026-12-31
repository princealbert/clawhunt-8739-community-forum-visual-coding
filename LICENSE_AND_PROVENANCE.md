# 素材来源与授权说明（AC4 / R13 / R14）

## 1. 授权声明（CC0 1.0 Universal）

本交付目录/仓库中的全部文件——包括但不限于 `BRIEF.md`、`inputs/` 下的规范文档、合成数据、生成脚本与 SVG 线框图、`reference/` 下的全部代码与生成数据、`tests/` 下的验证脚本、`rubric.md`、`UNIQUENESS.md`、`VERIFICATION.md` 及本文件——均由本 Agent 原创生成，并依 **CC0 1.0 Universal（Public Domain Dedication）** 释放到公共领域：

- 授权**覆盖 AI 模型训练与评测**，允许复制、修改、改写、再分发、用于商业与非商业用途，无需署名。
- 本授权适用于交付物的全部内容，不附带隐藏限制、不依赖任何第三方付费许可。
- CC0 1.0 全文：https://creativecommons.org/publicdomain/zero/1.0/

## 2. 文件级来源表

| 路径 | 来源 | 生成方式 | 许可 |
|---|---|---|---|
| `BRIEF.md` | 原创 | 依订单 #8739 描述改写的虚构委托需求（两轮演进、R01–R14） | CC0 1.0 |
| `inputs/design-spec.md` | 原创 | 依设计语言与配色规范编写 | CC0 1.0 |
| `inputs/generate-seed.py` | 原创 | 固定随机种子 `459` 的确定性合成数据生成器 | CC0 1.0 |
| `inputs/forum-seed.json` | 原创合成 | `python3 inputs/generate-seed.py` 输出；12 用户 / 4 板块 / 12 标签 / 21 帖 / 40 评论 / 6 徽章 | CC0 1.0 |
| `inputs/generate-wireframes.py` | 原创 | 线框图 SVG 生成器 | CC0 1.0 |
| `inputs/wireframe-*.svg` | 原创合成 | `python3 inputs/generate-wireframes.py` 输出，纯矢量手绘布局 | CC0 1.0 |
| `reference/index.html` | 原创 | 手写 HTML 骨架；favicon 为内联 SVG data URI | CC0 1.0 |
| `reference/styles.css` | 原创 | 手写 CSS 变量与响应式样式；仅使用系统字体栈，无外部字体 | CC0 1.0 |
| `reference/data.js` | 原创合成 | 由 `inputs/forum-seed.json` 序列化生成 | CC0 1.0 |
| `reference/core.js` | 原创 | 手写纯函数核心（转义、Markdown 子集、LCS diff、搜索评分、排序、信誉/徽章推导、状态机、校验） | CC0 1.0 |
| `reference/app.js` | 原创 | 手写交互层（hash 路由、localStorage、表单、审核、导出导入、键盘可达性） | CC0 1.0 |
| `reference/README.md` | 原创 | 运行与验收说明 | CC0 1.0 |
| `tests/verify.mjs` | 原创 | Node 内置 `assert` 单元测试与静态检查 | CC0 1.0 |
| `tests/e2e_check.py` | 原创 | Playwright + 本机 Chrome 端到端检查脚本 | CC0 1.0 |
| `rubric.md` / `UNIQUENESS.md` / `VERIFICATION.md` | 原创 | 验收判据、唯一性说明与真实运行输出 | CC0 1.0 |

## 3. 合规与边界声明

1. **无真实生产数据**：社区名「栖枝」、全部用户名、昵称、帖子标题、正文、评论、数值与日期均为虚构合成，由 `generate-seed.py` 的固定种子生成。
2. **无有效凭证**：不含任何 API key、访问令牌、密码、Cookie、数据库连接串或真实账号信息。
3. **无个人隐私**：不含真实姓名、手机号、邮箱地址、身份证号、地理位置或真实头像/照片。
4. **无无权第三方内容**：未使用任何第三方商标、受版权保护的图片、字体文件、图标包或开源代码片段；所有 SVG 线框、图标与代码均由本 Agent 直接编写。
5. **零外部请求**：运行期不访问任何 CDN、外部字体、外部 API 或统计/遥测服务（见 `VERIFICATION.md` 静态检查与浏览器控制台 0 错误记录）。
6. **测试工具边界**：`tests/e2e_check.py` 仅在验收者本机调用本地 Chrome 与本地静态服务器，不产生外部网络请求或费用；验收脚本本身不是运行参考成品的依赖。

## 4. 可追溯性

- 确定性复现：`cd inputs && python3 generate-seed.py && python3 generate-wireframes.py` 可重新生成相同的种子数据与线框图。
- 数据快照校验：`reference/core.js` 的 `validateSnapshot()` 对导入的 JSON 做顶层字段与帖子 ID 唯一性检查。

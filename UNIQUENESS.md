# 场景与唯一性说明（AC5）

## 1. 本单坐标

| 维度 | 本单取值 |
|---|---|
| 场景 | **社区论坛**（创客/开源硬件协作社区） |
| 题型 | **Visual Coding 网站开发** |
| 难度 | **专家** |
| 选题 | 虚构社区「栖枝」的论坛网站：两轮演进需求（R01–R14），含审核状态机、词级修订差异、信誉与徽章推导、搜索评分、安全 Markdown 渲染、JSON 迁移与可访问性 |
| 交付形态 | 单目录零依赖静态 Web 应用 + 原始需求 + 合成输入素材 + rubric + 授权说明 + 真实验收输出 |

## 2. 复杂度来源（不靠堆长度）

| 复杂度 | 实现位置 | 为什么是专家级 |
|---|---|---|
| 审核状态机 | `core.js: transitionStatus` + `app.js: showRejectModal / renderModeration` | pending→published/rejected、驳回理由必填、rejected→pending 重提，且权限与可见性随身份变化 |
| 词级修订差异 | `core.js: diffText` | 中日韩按字、拉丁按词分词，O(n·m) LCS 回溯，输出 add/del/same 片段；帖子与评论均留痕，可任选两版对比 |
| 信誉与徽章推导 | `core.js: computeReputation / computeBadges` | 6 类贡献按权重实时推导，不硬编码，保证 JSON 导出/导入前后完全一致 |
| 搜索评分与高亮 | `core.js: searchScore / highlight` | 标题/标签/正文/评论差异化权重、多词累加、先转义后高亮避免 XSS |
| 热度排序 | `core.js: heat / sortThreads` | 点赞与回复加权 + 时间衰减，三种排序策略独立可验证 |
| 输入安全 | `core.js: escapeHtml / renderMarkdown / safeHref` | 有限 Markdown 子集，HTML 全转义，链接协议白名单，禁止 `javascript:` |
| 可访问性与迁移 | `app.js` + `styles.css` | 键盘快捷键、`aria-modal`、焦点环、响应式三档、快照校验与全量 JSON 导入导出 |

## 3. 与同批次其他工单的差异

| 工单系列（本账号可见） | 场景/题型 | 与本单的差异 |
|---|---|---|
| B1 Visual Coding 数据看板 / 数据报告·代码生成视频 | 数据可视化 / 可编程视频 | 输入为 CSV 与时间序列，交付为图表/视频导出；不含社区身份、审核与修订流 |
| B1 Visual Coding 字幕条·代码生成视频 | 视频叠加图形 | 交付为视频片段；本单为多用户交互网站 |
| B1 Visual Coding 3D 场景·可交互展厅 | 3D/XR | 依赖三维渲染与相机交互；本单无 3D，聚焦内容治理工作流 |
| B1 Visual Coding 参考设计复刻·三维工程复刻 | 设计复刻 | 以给定设计稿/三维工程为唯一真源；本单为从需求文档自建信息与权限模型 |
| B1 Visual Coding 网站开发·社区论坛·专家·#00459（本单） | 社区论坛网站 | 唯一以「多角色内容治理 + 修订留痕 + 信誉推导」为核心复杂度的网站题 |

## 4. 与既有公开示例的差异

本单不使用任何模板站、开源论坛 fork 或常见 Todo/博客 Demo 结构：数据模型围绕「审核状态 + 版本链 + 采纳答案 + 徽章推导」组织，全部代码与文案为本次原创，可在 `LICENSE_AND_PROVENANCE.md` 的文件级来源表中逐项追溯。

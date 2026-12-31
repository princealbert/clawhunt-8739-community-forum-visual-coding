#!/usr/bin/env python3
"""Generate original SVG wireframes for the Qizhi forum task pack."""
from pathlib import Path

OUT = Path(__file__).resolve().parent
BG = "#f6f8fb"
SURFACE = "#ffffff"
BORDER = "#cbd5e1"
TEXT = "#334155"
MUTED = "#94a3b8"
BRAND = "#0f766e"
SOFT = "#ccfbf1"

def frame(title, body):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600" viewBox="0 0 960 600" font-family="-apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif">
  <rect width="960" height="600" fill="{BG}"/>
  <rect x="0" y="0" width="960" height="56" fill="{SURFACE}"/>
  <line x1="0" y1="56" x2="960" y2="56" stroke="{BORDER}"/>
  <rect x="20" y="16" width="150" height="24" rx="6" fill="{SOFT}"/>
  <text x="32" y="33" font-size="13" fill="{BRAND}" font-weight="bold">栖枝 · 创客社区</text>
  <text x="470" y="33" font-size="12" fill="{MUTED}">搜索标题 / 正文 / 标签  [/]</text>
  <rect x="450" y="12" width="280" height="32" rx="8" fill="{BG}" stroke="{BORDER}"/>
  <rect x="748" y="16" width="70" height="24" rx="6" fill="{BRAND}"/>
  <text x="760" y="33" font-size="12" fill="#ffffff">发起话题</text>
  <rect x="830" y="16" width="50" height="24" rx="6" fill="{BG}" stroke="{BORDER}"/>
  <text x="842" y="33" font-size="12" fill="{TEXT}">审核台</text>
  <text x="20" y="82" font-size="14" font-weight="bold" fill="{TEXT}">{title}</text>
  {body}
</svg>
'''

home = frame("首页 · 板块与话题列表", f'''
  <rect x="20" y="96" width="200" height="480" rx="12" fill="{SURFACE}" stroke="{BORDER}"/>
  <text x="36" y="124" font-size="12" font-weight="bold" fill="{MUTED}">板块</text>
  {''.join(f'<rect x="32" y="{138+i*44}" width="176" height="34" rx="8" fill="{SOFT if i==0 else BG}"/><text x="44" y="{160+i*44}" font-size="13" fill="{BRAND if i==0 else TEXT}">{n}  ·  {c}</text>' for i,(n,c) in enumerate([("项目展示","19"),("求助问答","18"),("组件评测","16"),("活动公告","15")]))}
  <rect x="236" y="96" width="490" height="44" rx="10" fill="{SURFACE}" stroke="{BORDER}"/>
  <text x="252" y="123" font-size="12" fill="{TEXT}">标签筛选：[ESP32] [低功耗] [PCB]    排序：最新 | 最热 | 最多回复</text>
  {''.join(f'<rect x="236" y="{152+i*70}" width="490" height="60" rx="10" fill="{SURFACE}" stroke="{BORDER}"/><rect x="250" y="{166+i*70}" width="60" height="18" rx="4" fill="{SOFT}"/><text x="258" y="{179+i*70}" font-size="10" fill="{BRAND}">板块标签</text><text x="322" y="{179+i*70}" font-size="13" font-weight="bold" fill="{TEXT}">话题标题（一行摘要）</text><text x="250" y="{198+i*70}" font-size="11" fill="{MUTED}">作者 · 发布时间 · 回复 3 · 赞 7 · 标签 ×2</text>' for i in range(6))}
  <rect x="740" y="96" width="200" height="220" rx="12" fill="{SURFACE}" stroke="{BORDER}"/>
  <text x="756" y="124" font-size="12" font-weight="bold" fill="{TEXT}">社区热度</text>
  <text x="756" y="154" font-size="11" fill="{MUTED}">本周通过审核  17 帖</text>
  <text x="756" y="180" font-size="11" fill="{MUTED}">待审队列  2 帖</text>
  <text x="756" y="206" font-size="11" fill="{MUTED}">活跃贡献者  12 人</text>
  <rect x="740" y="332" width="200" height="244" rx="12" fill="{SURFACE}" stroke="{BORDER}"/>
  <text x="756" y="360" font-size="12" font-weight="bold" fill="{TEXT}">数据备份</text>
  <rect x="756" y="378" width="168" height="28" rx="6" fill="{SOFT}"/>
  <text x="778" y="396" font-size="11" fill="{BRAND}">导出 JSON</text>
  <rect x="756" y="416" width="168" height="28" rx="6" fill="{BG}" stroke="{BORDER}"/>
  <text x="778" y="434" font-size="11" fill="{TEXT}">导入 JSON</text>
  <text x="756" y="470" font-size="10" fill="{MUTED}">主题：浅色 / 深色</text>
''')

thread = frame("帖子详情 · 修订历史与评论", f'''
  <rect x="20" y="96" width="700" height="220" rx="12" fill="{SURFACE}" stroke="{BORDER}"/>
  <text x="40" y="126" font-size="16" font-weight="bold" fill="{TEXT}">话题标题（原始需求第 1 轮）</text>
  <text x="40" y="150" font-size="11" fill="{MUTED}">作者 · 板块 · 时间 · 赞 7 · 收藏 3 · [查看修订历史 v2]</text>
  <text x="40" y="184" font-size="12" fill="{TEXT}">正文支持粗体、行内代码、代码块、链接与无序列表；HTML 一律转义。</text>
  <rect x="40" y="210" width="660" height="80" rx="8" fill="{BG}" stroke="{BORDER}"/>
  <text x="54" y="236" font-size="11" fill="{MUTED}">修订历史面板：v1 ↔ v2 词级差异（+ 新增 / - 删除）</text>
  <rect x="20" y="330" width="700" height="246" rx="12" fill="{SURFACE}" stroke="{BORDER}"/>
  <text x="40" y="358" font-size="13" font-weight="bold" fill="{TEXT}">评论 3 条</text>
  {''.join(f'<rect x="40" y="{374+i*62}" width="660" height="52" rx="8" fill="{BG}"/><text x="54" y="{396+i*62}" font-size="11" fill="{TEXT}">评论作者 · 时间 · 赞 2 · [编辑] [回复] {"[已采纳]" if i==0 else ""}</text><text x="54" y="{414+i*62}" font-size="11" fill="{MUTED}">评论正文 / 楼中楼回复</text>' for i in range(3))}
  <rect x="736" y="96" width="204" height="480" rx="12" fill="{SURFACE}" stroke="{BORDER}"/>
  <text x="752" y="124" font-size="12" font-weight="bold" fill="{TEXT}">作者卡片</text>
  <text x="752" y="152" font-size="11" fill="{MUTED}">信誉分（推导） · 徽章列表</text>
  <text x="752" y="186" font-size="11" fill="{MUTED}">发帖数 / 获赞 / 被采纳</text>
''')

moderation = frame("审核队列 · 通过 / 驳回", f'''
  <rect x="20" y="96" width="920" height="48" rx="10" fill="{SURFACE}" stroke="{BORDER}"/>
  <text x="40" y="125" font-size="12" fill="{TEXT}">待审 2  ·  已通过 19  ·  已驳回 1       仅审核员可见</text>
  {''.join(f'<rect x="20" y="{160+i*170}" width="920" height="150" rx="12" fill="{SURFACE}" stroke="{BORDER}"/><text x="40" y="{188+i*170}" font-size="14" font-weight="bold" fill="{TEXT}">待审话题标题 {i+1}</text><text x="40" y="{210+i*170}" font-size="11" fill="{MUTED}">作者 · 板块 · 提交时间 · 标签</text><text x="40" y="{234+i*170}" font-size="12" fill="{TEXT}">正文摘要（审核员可展开完整内容）</text><rect x="40" y="{256+i*170}" width="120" height="32" rx="6" fill="{BRAND}"/><text x="62" y="{277+i*170}" font-size="12" fill="#ffffff">通过</text><rect x="174" y="{256+i*170}" width="330" height="32" rx="6" fill="{BG}" stroke="{BORDER}"/><text x="186" y="{277+i*170}" font-size="11" fill="{MUTED}">驳回理由（必填）</text><rect x="516" y="{256+i*170}" width="90" height="32" rx="6" fill="#fef2f2" stroke="#fca5a5"/><text x="538" y="{277+i*170}" font-size="12" fill="#b91c1c">驳回</text>' for i in range(2))}
''')

for name, svg in [("wireframe-home.svg", home), ("wireframe-thread.svg", thread), ("wireframe-moderation.svg", moderation)]:
    (OUT / name).write_text(svg, encoding="utf-8")
    print("wrote", name)

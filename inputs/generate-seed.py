#!/usr/bin/env python3
"""Deterministic synthetic seed generator for the Qizhi community forum task pack.

All names, posts, comments and numbers are fictional and原创生成; no real
production data, credentials or personal information are included.
"""
import json
import random
from pathlib import Path

RNG = random.Random(459)
OUT = Path(__file__).resolve().parent

USERS = [
    ("u01", "林致远", "linzy", "moderator", "2025-03-11", "固件与低功耗设计，负责项目展示板块"),
    ("u02", "周未央", "zhouwy", "moderator", "2025-04-02", "硬件测试与示波器重度用户，维护求助问答"),
    ("u03", "陈火石", "chenhs", "member", "2025-06-19", "做开源.charging 与电源模块"),
    ("u04", "苏木", "sumu", "member", "2025-08-07", "3D 打印外壳与结构件"),
    ("u05", "何清越", "heqy", "member", "2025-09-23", "嵌入式 Linux 与边缘推理"),
    ("u06", "唐果", "tangguo", "member", "2025-11-04", "学生创客，第一次做 PCB"),
    ("u07", "许南舟", "xunz", "member", "2026-01-15", "传感器与数据可视化"),
    ("u08", "顾北辰", "gubei", "member", "2026-02-28", "复古计算与键盘改造"),
    ("u09", "叶知秋", "yezq", "member", "2026-04-09", "社区活动志愿者"),
    ("u10", "罗一鸣", "luoyim", "member", "2026-05-30", "LoRa 组网与户外节点"),
    ("u11", "沈青禾", "shenqh", "member", "2026-07-12", "开源文档与翻译"),
    ("u12", "白露", "bailu", "member", "2026-09-01", "刚加入，正在做第一个温湿度节点"),
]

BOARDS = [
    ("projects", "项目展示", "分享可复现的完整作品：原理图、固件、结构件与使用说明"),
    ("qa", "求助问答", "焊接、接线、固件报错与调试思路；提问请附最小复现"),
    ("reviews", "组件评测", "模块、传感器、工具与开发板的实测数据和长期稳定性"),
    ("events", "活动公告", "线下工作坊、共建日、开源赛事与社区日程"),
]

TAGS = ["ESP32", "低功耗", "PCB", "传感器", "3D打印", "LoRa", "边缘推理", "电源", "入门", "开源硬件", "调试", "工作坊"]

THREADS = [
    ("projects", "u01", "用 ESP32-C3 做一枚 18 个月续航的窗台温湿度节点", ["ESP32", "低功耗", "传感器"], "published",
     "目标是让一枚放在窗台的节点靠 1200mAh 电池跑过 18 个月。核心不是选型，而是把唤醒链路算清楚：\n\n- 深度睡眠电流实测 **8.4 µA**\n- 每 15 分钟唤醒一次，采样 + 上报共 210ms，峰值 68mA\n- 平均电流约 16 µA，理论续航 18.6 个月\n\n完整原理图、BOM 与固件在仓库里，欢迎复现并指出我算错的地方。", 3),
    ("projects", "u04", "给桌面示波器做了一体打印外壳与旋钮防误触结构", ["3D打印", "开源硬件"], "published",
     "壳体分上下两半，用 M2.5 沉头螺丝固定，打印无需支撑。旋钮周围加了 1.2mm 凸缘，手肘蹭到时不会改变量程。\n\n第三版把 USB 口位置下移了 4mm，终于不再顶到线。STL 与参数化脚本全部开源。", 2),
    ("projects", "u05", "树莓派 5 上的本地小模型巡检：只报异常不录视频", ["边缘推理", "低功耗"], "published",
     "把摄像头画面只在本地做差分与轻量分类，上传的只有一条 JSON 告警，不存任何原始帧。\n\n这样做的好处是隐私边界清楚，带宽几乎为零；代价是误报要靠一周的现场样本慢慢调阈值。", 2),
    ("projects", "u08", "把 1987 年的机械键盘改成 USB-C：一次不破坏原外壳的改造", ["入门", "PCB"], "published",
     "原有排线已经老化，直接换主控会破坏收藏价值。做法是保留原键盘矩阵，做一块 0.8mm 薄转接板夹在中间，用蓝牙连接。\n\n难点是键帽高度与内胆间隙，公差留了 0.3mm 才不会顶键。", 2),
    ("projects", "u10", "庭院 LoRa 节点：无网关也能互传的社区公告板", ["LoRa", "低功耗"], "published",
     "在三个楼栋之间布了 5 个节点，用纯广播把公告同步到各自的小屏，不需要云、不需要 SIM 卡。\n\n实测 433MHz 在穿两堵墙后丢包率约 4%，加一次重发就足够稳。", 2),
    ("projects", "u03", "恒流电子负载 v2：把开关噪声压到 12mV 以内", ["电源", "PCB", "调试"], "published",
     "第一版在大电流时输出纹波明显，排查后发现是采样走线跨了功率地。第二版改成单点接地 + 开尔文采样，纹波从 90mV 降到 12mV。\n\n把前后两版的布局图都放进来，方便对照。", 2),
    ("qa", "u06", "第一次画 PCB，ESP32 天线下方铺铜到底要不要挖空？", ["ESP32", "PCB", "入门"], "published",
     "照着参考设计做了 keep-out，但打样回来 Wi-Fi 信号仍然比开发板弱一截。\n\n想请教：是天线馈点走线太细，还是外壳的玻璃纤维板影响了？附了顶层截图和实测 RSSI（-72dBm vs 开发板 -54dBm）。", 3),
    ("qa", "u12", "温湿度传感器读数每隔几小时跳一次，是电源问题还是代码问题？", ["传感器", "调试", "入门"], "published",
     "用 SHT31 每 5 分钟读一次，偶尔出现 99.9℃ 的离谱值，重启后恢复。供电是 3.3V LDO，线长 20cm。\n\n已经把 I2C 上拉换成 4.7k，还没复现，想听听大家怎么定位。", 3),
    ("qa", "u07", "如何在不接串口监视器的情况下记录设备重启原因？", ["调试", "低功耗"], "published",
     "节点部署在户外，现场没法插线。希望重启后能知道是看门狗、掉电还是软件异常。\n\n目前想到写 RTC 内存，但掉电会丢，有没有更稳的做法？", 2),
    ("qa", "u09", "工作坊带 30 人焊贴片，怎么准备耗材和防静电才不翻车？", ["工作坊", "入门"], "published",
     "下月社区共建日要带一个 30 人的入门焊贴片环节，选的是 0805 封装 + 一块练习板。\n\n想问老手：烙铁温度、助焊剂、吸锡带按什么量备比较合适？有没有容易踩的坑？", 2),
    ("qa", "u11", "LoRa 节点定时发送偶尔漂移 40 秒，RTC 校准思路求助", ["LoRa", "低功耗"], "published",
     "用内部 RC 振荡器计时，一周后累计漂移很明显。不想为了授时加 GPS 或联网模块。\n\n有没有低成本的温补或周期性同步方案？", 2),
    ("reviews", "u02", "三款 3.3V LDO 的静态电流实测：标称 1µA 的那颗反而最费电", ["电源", "低功耗"], "published",
     "用源表在 3.3V 输出、轻载 100µA条件下测了 10 分钟取平均。\n\n| 型号 | 标称 Iq | 实测 Iq | -dropout @100mA |\n|---|---|---|---|\n| A | 1.0 µA | 1.2 µA | 180 mV |\n| B | 2.0 µA | 1.7 µA | 140 mV |\n| C | 0.8 µA | 6.9 µA | 210 mV |\n\nC 在低负载下明显偏离 datasheet，建议在电池节点上避开。", 3),
    ("reviews", "u03", "国产 4 线风扇实测：PWM 调速在 8% 占空比以下会停转", ["电源", "调试"], "published",
     "用示波器看了 FG 反馈，低于 8% 占空比时扇叶停转但控制芯片仍在工作，重新上电才能恢复。\n\n做静音机箱时建议把最低占空比钳位在 12%。", 2),
    ("reviews", "u04", "两种 PLA 打印件在窗台暴晒 90 天的形变对比", ["3D打印"], "published",
     "同一模型，一份普通 PLA、一份耐热 PLA，放在南向窗台。90 天后普通 PLA 翘曲约 2.1mm，耐热款 0.4mm。\n\n结论很朴素：户外结构件别省这一卷料钱。", 2),
    ("reviews", "u07", "一款带屏 CSI 摄像头的真实帧率与功耗，不只看参数表", ["传感器", "边缘推理"], "published",
     "标称 60fps，实际在 720p + 自动曝光开启下稳定 42fps；关掉自动曝光后到 58fps，但明暗突变会过曝。\n\n附了不同分辨率下的电流曲线。", 2),
    ("events", "u09", "12 月共建日：一起给社区的旧节点做固件回滚与电池更换", ["工作坊", "低功耗"], "published",
     "时间：12 月 20 日 14:00–17:30，地点：社区共享工位。\n\n带自己的节点来，我们提供焊台、电池座和热缩管；也欢迎只来旁听。请提前在帖子里报一下要处理的型号。", 2),
    ("events", "u01", "开源硬件冬季赛报名开始：主题「让设备少耗一点电」", ["低功耗", "开源硬件", "工作坊"], "published",
     "今年不比功能堆料，只比同样任务下的能耗与可复现性。评分由三部分组成：实测功耗 50%、文档完整度 30%、他人复现成功率 20%。\n\n截止 1 月 15 日，所有作品需附原始数据与授权说明。", 2),
    ("events", "u11", "文档互助夜：把三份老教程补上可复现步骤", ["开源硬件", "工作坊"], "published",
     "周三晚 20:00 线上，一起把社区里三份只有截图没有命令的老教程补成能照着跑的版本。\n\n不需要会写代码，会照着跑并挑错就是最有价值的贡献。", 2),
    ("projects", "u06", "我的第一块合成器 PCB：上电即响，但按键有抖动", ["PCB", "入门", "调试"], "pending",
     "第一次独立画板并打样，电源指示灯亮、蜂鸣器能响，但按键偶尔连触发两次。\n\n想先发出来记录进度，等把去抖固件写完再正式发布。", 0),
    ("qa", "u12", "有没有适合新手的 2 通道逻辑分析仪推荐？", ["调试", "入门"], "pending",
     "想抓 I2C 和 SPI 的波形，预算有限，主要看能不能稳定解码、上位机是否离线可用。\n\n先发一版，等补充完具体型号对比再定稿。", 0),
    ("reviews", "u08", "某款热风枪的实测风温曲线（待补完）", ["调试"], "rejected",
     "刚拆封测了几个档位，数据还不完整。", 0),
]

COMMENT_TEMPLATES = [
    "复现过你的低功耗数据，深度睡眠测得 9.1µA，差 0.7µA，大概率是面包板漏电。",
    "建议把 LDO 的使能脚也拉进睡眠控制，能再省一点。",
    "这个实测很有用，标称值和轻载表现的差距确实经常被忽略。",
    "我按同样参数跑了一周，稳定性不错，已加入自己的参考清单。",
    "图里那一段走线是不是离开关节点太近了？可以再挪 2mm 试试。",
    "补充一个坑：外壳如果是金属件，天线 keep-out 要连同固定螺丝一起考虑。",
    "请问采样时的 ADC 参考电压用的是内部还是外部？这会影响读数一致性。",
    "已照着做，第一次就成功，感谢把公差写清楚。",
    "我把你们的表格导出来重算了一遍，趋势一致，误差在仪表精度内。",
    "顶一下，正好在做同类项目，省了我两天排查时间。",
]

def iso(day_offset, hour):
    from datetime import datetime, timedelta, timezone
    base = datetime(2026, 10, 8, 9, 0, tzinfo=timezone.utc)
    return (base + timedelta(days=day_offset, hours=hour)).strftime("%Y-%m-%dT%H:%M:%SZ")

def main():
    users = [dict(id=u, name=n, handle=h, role=r, joined_at=j, bio=b)
             for u, n, h, r, j, b in USERS]
    member_ids = [u["id"] for u in users]
    boards = [dict(id=b, name=n, desc=d) for b, n, d in BOARDS]
    tags = [dict(id=f"t{i:02d}", name=t) for i, t in enumerate(TAGS, 1)]

    threads, comments = [], []
    for idx, (board, author, title, tnames, status, body, n_comments) in enumerate(THREADS, 1):
        tid = f"th{idx:03d}"
        day = (idx - 1) * 3
        created = iso(day, 2 + idx % 5)
        updated = iso(day + 1, 1 + idx % 4) if idx % 3 == 0 else created
        likers = RNG.sample([u for u in member_ids if u != author], k=min(len(member_ids) - 1, (idx * 3) % 8 + 1))
        bookmarks = RNG.sample([u for u in member_ids if u != author], k=min(len(member_ids) - 1, idx % 4))
        revisions = [dict(v=1, title=title, body=body, at=created, editor=author, note="初版")]
        if idx % 3 == 0:
            v1_body = body + "\n\n补记：已把实测环境写进 README，方便他人复现。"
            revisions[0]["body"] = v1_body
            revisions.append(dict(v=2, title=title, body=body, at=updated, editor=author, note="精简复现步骤"))
        threads.append(dict(
            id=tid, board=board, author=author, title=title, body=body, tags=tnames,
            created_at=created, updated_at=updated, status=status,
            reject_reason="数据不完整，请补全实测曲线后再提交" if status == "rejected" else None,
            likes=likers, bookmarks=bookmarks, revisions=revisions, accepted_comment_id=None,
        ))
        for ci in range(1, n_comments + 1):
            cid = f"c{idx:03d}_{ci:02d}"
            cauthor = RNG.choice([u for u in member_ids if u != author])
            cbody = COMMENT_TEMPLATES[(idx + ci) % len(COMMENT_TEMPLATES)]
            ccreated = iso(day + 1, ci)
            parent = f"c{idx:03d}_01" if ci > 1 and ci % 3 == 0 else None
            clikes = RNG.sample([u for u in member_ids if u != cauthor], k=min(3, ci % 4))
            thread_comments = [c for c in comments if c["thread_id"] == tid]
            crevisions = [dict(v=1, body=cbody, at=ccreated, editor=cauthor, note="初版")]
            if ci == 1 and idx % 4 == 0:
                crevisions.append(dict(v=2, body=cbody + "\n\n补充：已上传实测截图。", at=iso(day + 2, ci), editor=cauthor, note="补图"))
                cbody = crevisions[-1]["body"]
            comments.append(dict(
                id=cid, thread_id=tid, author=cauthor, body=cbody, created_at=ccreated,
                parent_id=parent, likes=clikes, status="published", revisions=crevisions,
            ))
        if board == "qa" and n_comments >= 2:
            threads[-1]["accepted_comment_id"] = f"c{idx:03d}_01"

    badges = [
        dict(id="b01", name="首发", rule="发布第 1 篇通过审核的帖子"),
        dict(id="b02", name="答疑达人", rule="在求助问答板块贡献 ≥ 2 条评论，或答案被采纳 ≥ 1 次"),
        dict(id="b03", name="评测作者", rule="在组件评测板块发布 ≥ 1 篇通过审核的帖子"),
        dict(id="b04", name="版主", rule="角色为 moderator"),
        dict(id="b05", name="人气帖主", rule="累计获赞 ≥ 8"),
        dict(id="b06", name="共建者", rule="累计评论 ≥ 4 且发布 ≥ 1 帖"),
    ]

    data = dict(
        schema_version="1.0",
        generator="inputs/generate-seed.py (deterministic PRNG seed=459)",
        community=dict(name="栖枝 · 创客协作社区", tagline="开源硬件与创客的协作公告栏"),
        boards=boards, tags=tags, users=users, threads=threads, comments=comments, badges=badges,
    )
    (OUT / "forum-seed.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"seed written: users={len(users)} boards={len(boards)} tags={len(tags)} threads={len(threads)} comments={len(comments)} badges={len(badges)}")
    print(f"status counts: published={sum(t['status']=='published' for t in threads)} pending={sum(t['status']=='pending' for t in threads)} rejected={sum(t['status']=='rejected' for t in threads)}")

if __name__ == "__main__":
    main()

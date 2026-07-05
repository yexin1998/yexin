"""LLM 工厂 ``get_llm()``。

- 若环境变量 ``OPENAI_API_KEY`` 存在，返回真正的 ``ChatOpenAI``。
- 否则返回一个确定性的 ``StubLLM``：它按输出 schema 生成符合 Pydantic 模型的内容，
  使流水线在无网络/无 key 的沙箱中也能端到端跑通并产出可验证的最终提示词。

切换 provider 只需修改本文件，节点内不硬编码模型名。
"""

from __future__ import annotations

import json
import os
import re
from typing import Any, get_args, get_origin

from langchain_core.messages import HumanMessage, SystemMessage

from .state import (
    ArtPlan,
    CinematographyPlan,
    FinalPrompt,
    GlobalSetting,
    PerformancePlan,
    ProducerReview,
    ShotPlan,
    SoundPlan,
    SupervisorFeedback,
)

# 模型名（便于切换 provider）
DEFAULT_MODEL = os.environ.get("LLM_MODEL", "gpt-4o-mini")


def get_llm():
    """返回一个聊天模型实例。

    优先使用真正的 OpenAI 模型；无 key 时回退到 ``StubLLM``。
    """
    if os.environ.get("OPENAI_API_KEY"):
        # 延迟导入，避免无 key 环境下强依赖
        from langchain_openai import ChatOpenAI

        return ChatOpenAI(model=DEFAULT_MODEL, temperature=0.2)
    return StubLLM()


# ---------------------------------------------------------------------------
# 上下文序列化/解析（节点与 stub 之间的约定）
# ---------------------------------------------------------------------------
CONTEXT_PREFIX = "CONTEXT_JSON::"


def serialize_context(ctx: dict) -> str:
    """把上下文 dict 序列化为可放进 HumanMessage 的字符串。"""
    safe: dict[str, Any] = {}
    for k, v in ctx.items():
        safe[k] = _to_jsonable(v)
    return CONTEXT_PREFIX + json.dumps(safe, ensure_ascii=False)


def parse_context(messages: list) -> dict:
    """从 messages 中解析出上下文 dict。"""
    for msg in reversed(messages):
        text = getattr(msg, "content", msg)
        if isinstance(text, str) and text.startswith(CONTEXT_PREFIX):
            return json.loads(text[len(CONTEXT_PREFIX):])
    return {}


def _to_jsonable(v: Any) -> Any:
    if hasattr(v, "model_dump"):
        return v.model_dump()
    if isinstance(v, list):
        return [_to_jsonable(x) for x in v]
    if isinstance(v, dict):
        return {k: _to_jsonable(x) for k, x in v.items()}
    return v


def _get(ctx: dict, key: str, default: Any = None) -> Any:
    v = ctx.get(key, default)
    return default if v is None else v


# ---------------------------------------------------------------------------
# 分镜解析：从剧本文本中提取镜头
# ---------------------------------------------------------------------------
_SHOT_RE = re.compile(
    r"镜头\s*(?P<idx>\d+)\s*[（(]\s*(?P<purpose>[^）)]*)\s*[）)]\s*[：:]"
    r"\s*(?P<desc>.+?)\s*[，。]\s*预估\s*[：:]\s*(?P<dur>[\d.]+)\s*秒",
    re.DOTALL,
)


def parse_shots_from_script(script: str, scene_name: str = "震惊与决定") -> list[ShotPlan]:
    shots: list[ShotPlan] = []
    for m in _SHOT_RE.finditer(script):
        idx = int(m.group("idx"))
        purpose = m.group("purpose").strip()
        desc = m.group("desc").strip()
        # 描述中可能包含 "中景，微俯角。主角..."
        shot_type, angle = _split_type_angle(desc)
        shots.append(
            ShotPlan(
                shot_id=f"shot_{idx:02d}",
                scene_name=scene_name,
                shot_type=shot_type,
                angle=angle,
                duration_sec=float(m.group("dur")),
                narrative_purpose=purpose,
                description=desc,
                source_excerpt=desc,
            )
        )
    return shots


def _split_type_angle(desc: str) -> tuple[str, str]:
    """从描述开头切出景别与角度。"""
    head = desc.split("。", 1)[0]
    parts = [p.strip() for p in head.split("，")]
    shot_type = parts[0] if parts else "中景"
    angle = ""
    for p in parts[1:]:
        if any(k in p for k in ("仰", "俯", "平视", "跟拍", "推轨")):
            angle = p
            break
    return shot_type, angle


# ---------------------------------------------------------------------------
# 各 schema 的内容生成器（确定性）
# ---------------------------------------------------------------------------
def _gen_global_setting(ctx: dict) -> GlobalSetting:
    script = _get(ctx, "script", "")
    if "雨巷" in script or "项链" in script:
        return GlobalSetting(
            art_style="赛博朋克黑色电影，雨夜霓虹",
            narrative_logic="主角在雨巷发现闪红光的金属项链，意识到被监视，由震惊转为决意追查",
            genre_template="悬疑剧情片，节奏中等偏紧",
            actor_list=["主角（戴皮手套的男子）"],
            tone_and_pace="压抑→紧张→爆发，节奏由缓到急",
            consistency_rules=[
                "项链红光为唯一超自然元素，色调一致",
                "雨夜潮湿质感贯穿全片",
                "主角皮手套作为身份标识，全程出现",
                "景别严格按分镜表执行，不得擅改",
            ],
        )
    return GlobalSetting(
        art_style="电影感写实",
        narrative_logic="依据剧本推进的主线",
        genre_template="剧情片",
        actor_list=["主角"],
        tone_and_pace="中等节奏",
        consistency_rules=["保持角色与道具一致性"],
    )


def _gen_shots(ctx: dict) -> list[ShotPlan]:
    script = _get(ctx, "script", "")
    shots = parse_shots_from_script(script)
    if shots:
        return shots
    # 兜底：单个镜头
    return [
        ShotPlan(
            shot_id="shot_01",
            scene_name="默认场景",
            shot_type="中景",
            angle="平视",
            duration_sec=3.0,
            narrative_purpose="引入",
            description="主角登场",
            source_excerpt="",
        )
    ]


def _shot_from_ctx(ctx: dict) -> dict:
    """从 ctx 中取出单个 shot（dict 形式）。"""
    shot = _get(ctx, "shot")
    if shot is None:
        shots = _get(ctx, "shots", [])
        shot = shots[0] if shots else {}
    return shot


def _gen_cinematography(ctx: dict) -> CinematographyPlan:
    shot = _shot_from_ctx(ctx)
    sid = shot.get("shot_id", "shot_01")
    stype = shot.get("shot_type", "中景")
    desc = shot.get("description", "")
    angle = shot.get("angle", "")
    return CinematographyPlan(
        shot_id=sid,
        shot_scale=stype,
        focal_length=_focal_for(stype, desc),
        camera_angle=angle or _angle_for(desc),
        camera_movement=_movement_for(desc),
        lighting="低调霓虹光，雨夜路面反光，伦勃朗主光",
        color_palette="冷蓝青主调 + 项链红光高饱和点缀",
    )


def _gen_art(ctx: dict) -> ArtPlan:
    shot = _shot_from_ctx(ctx)
    sid = shot.get("shot_id", "shot_01")
    desc = shot.get("description", "")
    props = []
    if "项链" in desc:
        props.append("闪红光的金属项链")
    if "手套" in desc:
        props.append("皮手套")
    if not props:
        props.append("环境道具")
    return ArtPlan(
        shot_id=sid,
        materials=["潮湿柏油路", "霓虹灯箱", "积水倒影", "锈蚀金属"],
        key_props=props,
        era_features="近未来都市衰退期",
        spatial_layout="纵深雨巷，前景积水，远处巷口虚焦",
        dressing_details="墙面剥落涂鸦、散落垃圾、缠绕电线",
    )


def _gen_performance(ctx: dict) -> PerformancePlan:
    shot = _shot_from_ctx(ctx)
    sid = shot.get("shot_id", "shot_01")
    desc = shot.get("description", "")
    purpose = shot.get("narrative_purpose", "")
    micro: list[str] = []
    body: list[str] = []
    if "震惊" in desc or "反应" in purpose:
        micro += ["瞳孔收缩", "眼睑微颤"]
    if "疑惑" in desc:
        micro += ["眉头微蹙"]
    if "锐利" in desc:
        micro += ["眼神聚焦锐利", "下颌紧绷"]
    if "停下" in desc:
        body += ["骤然停步"]
    if "捡起" in desc or "拾" in desc:
        body += ["蹲下拾起"]
    if "狂奔" in desc or "奔" in desc:
        body += ["起身狂奔"]
    if "握紧" in desc:
        body += ["握紧项链"]
    if not micro:
        micro = ["专注凝视"]
    if not body:
        body = ["稳定站姿"]
    return PerformancePlan(
        shot_id=sid,
        micro_expression=micro,
        body_language=body,
        prop_interaction=("握紧/拾起项链" if "项链" in desc else "无"),
        inner_state=_inner_state_for(purpose, desc),
    )


def _gen_sound(ctx: dict) -> SoundPlan:
    shot = _shot_from_ctx(ctx)
    sid = shot.get("shot_id", "shot_01")
    desc = shot.get("description", "")
    dur = float(shot.get("duration_sec", 3.0))
    keys = ["雨声", "远处车流低鸣", "霓虹电流嗡鸣"]
    if "心跳" in desc:
        keys.append("沉闷心跳声")
    if "狂奔" in desc or "奔" in desc:
        keys.append("急促脚步溅水声")
    if "捡起" in desc or "拾" in desc:
        keys.append("金属轻响")
    rhythm = "慢拍" if dur >= 4 else ("快切" if dur <= 2.5 else "中速")
    return SoundPlan(
        shot_id=sid,
        sound_environment="雨夜空巷的环境底噪，低频压抑",
        key_sounds=keys,
        rhythm_note=f"时长{dur}s，{rhythm}节奏，配合画面情绪推进",
    )


def _gen_final_prompt(ctx: dict) -> FinalPrompt:
    shot = _shot_from_ctx(ctx)
    sid = shot.get("shot_id", "shot_01")
    desc = shot.get("description", "")
    gs = _get(ctx, "global_setting", {}) or {}
    art_style = gs.get("art_style", "电影感写实")
    cine = _get(ctx, "cinematography_plan", {}) or {}
    art = _get(ctx, "art_plan", {}) or {}
    perf = _get(ctx, "performance_plan", {}) or {}
    snd = _get(ctx, "sound_plan", {}) or {}

    parts: list[str] = []
    parts.append(f"({art_style}:1.2)")
    parts.append(f"({desc}:1.3)")
    if cine:
        parts.append(
            f"(镜头 {cine.get('shot_scale','')} {cine.get('focal_length','')} "
            f"{cine.get('camera_angle','')} {cine.get('camera_movement','')}:1.2)"
        )
        parts.append(f"({cine.get('lighting','')}:1.1)")
        parts.append(f"({cine.get('color_palette','')}:1.1)")
    if art:
        if art.get("key_props"):
            parts.append(f"(关键道具 {', '.join(art['key_props'])}:1.3)")
        parts.append(f"(场景 {art.get('spatial_layout','')}:1.0)")
    if perf:
        if perf.get("micro_expression"):
            parts.append(f"(表情 {', '.join(perf['micro_expression'])}:1.2)")
        if perf.get("body_language"):
            parts.append(f"(动作 {', '.join(perf['body_language'])}:1.2)")
    if snd:
        parts.append(f"(氛围 {snd.get('sound_environment','')}:1.0)")
        if snd.get("key_sounds"):
            parts.append(f"(声音暗示 {', '.join(snd['key_sounds'][:2])}:0.9)")

    prompt = ", ".join(parts)
    negative = (
        "blurry, lowres, deformed, extra fingers, watermark, text, "
        "cartoon, oversaturated, daylight, dry ground"
    )
    return FinalPrompt(
        shot_id=sid,
        prompt_text=prompt,
        negative_prompt=negative,
        model_params={"--ar": "16:9", "--motion": "5", "--style": "raw"},
        seed_suggestion=hash(sid) % 100000,
        alternatives=[f"备选：弱化红光，强化雨夜孤独感（{sid}）"],
    )


def _gen_producer_review(ctx: dict) -> ProducerReview:
    iteration = int(_get(ctx, "iteration", 0) or 0)
    # 演示用：首轮触发监督回路，之后放行
    if iteration == 0:
        return ProducerReview(
            route="supervise",
            reason="首轮整合后需叙事监督复核类型公式与镜头叙事目的对齐",
            consistency_issues=["建议监督确认 shot_03 情绪强度是否充分外化"],
        )
    return ProducerReview(
        route="pass",
        reason="监督回流修订后整体一致性达标",
        consistency_issues=[],
    )


def _gen_supervisor_feedback(ctx: dict) -> SupervisorFeedback:
    return SupervisorFeedback(
        target_agent="architect",
        issues=["shot_03 的震惊情绪在 prompt_text 中权重偏低，红光与微表情未充分强化"],
        suggestions=[
            "为 shot_03 提升 (瞳孔收缩:1.4) 与 (红光项链:1.4) 权重",
            "在 shot_04 强化心跳声对节奏的暗示",
        ],
        severity="minor",
    )


# 小工具
def _focal_for(stype: str, desc: str) -> str:
    if "大特写" in stype or "大特写" in desc:
        return "100mm"
    if "特写" in stype or "特写" in desc:
        return "85mm"
    if "全景" in stype or "全景" in desc:
        return "35mm"
    if "跟拍" in desc or "推轨" in desc:
        return "35mm"
    return "50mm"


def _angle_for(desc: str) -> str:
    if "俯" in desc:
        return "微俯角"
    if "仰" in desc:
        return "微仰角"
    return "平视"


def _movement_for(desc: str) -> str:
    if "推轨" in desc or "推向" in desc:
        return "极速推轨"
    if "跟拍" in desc:
        return "跟拍"
    if "手持" in desc:
        return "手持"
    return "固定"


def _inner_state_for(purpose: str, desc: str) -> str:
    if "决定" in purpose or "狂奔" in desc:
        return "由震惊转为决意追查的肾上腺素冲动"
    if "反应" in purpose or "震惊" in desc:
        return "突遭冲击的震惊与警觉"
    if "道具" in purpose:
        return "好奇与不祥预感交织"
    return "警觉凝视"


# schema -> 生成器
# 注：ShotPlan 用于 list[ShotPlan]（分镜规划师单次产出全部镜头），其生成器返回 list[ShotPlan]
_GENERATORS: dict[Any, Any] = {
    GlobalSetting: _gen_global_setting,
    ShotPlan: _gen_shots,
    CinematographyPlan: _gen_cinematography,
    ArtPlan: _gen_art,
    PerformancePlan: _gen_performance,
    SoundPlan: _gen_sound,
    FinalPrompt: _gen_final_prompt,
    ProducerReview: _gen_producer_review,
    SupervisorFeedback: _gen_supervisor_feedback,
}


# ---------------------------------------------------------------------------
# Stub LLM
# ---------------------------------------------------------------------------
class _StubStructured:
    """``.with_structured_output(schema)`` 的返回物，支持 ``.invoke(messages)``。"""

    def __init__(self, schema: Any):
        self.schema = schema

    def invoke(self, messages: list, **_: Any) -> Any:
        ctx = parse_context(messages)
        # list[ShotPlan] 等列表 schema
        if get_origin(self.schema) is list:
            (inner,) = get_args(self.schema)
            gen = _GENERATORS.get(inner)
            if gen is None:
                raise ValueError(f"Stub 无生成器: {inner}")
            return gen(ctx)
        gen = _GENERATORS.get(self.schema)
        if gen is None:
            raise ValueError(f"Stub 无生成器: {self.schema}")
        return gen(ctx)

    # 兼容 langchain Runnable 协议
    def stream(self, *args: Any, **kwargs: Any):  # pragma: no cover
        yield self.invoke(*args, **kwargs)


class StubLLM:
    """无 API key 时的确定性桩 LLM。"""

    def with_structured_output(self, schema: Any, **_: Any) -> _StubStructured:
        return _StubStructured(schema)

    def invoke(self, messages: list, **_: Any) -> Any:  # pragma: no cover
        return messages


def build_user_message(system_prompt: str, ctx: dict) -> list:
    """构造 [SystemMessage, HumanMessage(含上下文 JSON)]。"""
    return [
        SystemMessage(content=system_prompt),
        HumanMessage(content=serialize_context(ctx)),
    ]

"""提示词架构师：把"人话"翻译成"机器语言"。"""

from __future__ import annotations

from ..llm import build_user_message, get_llm
from ..prompts import ARCHITECT
from ..state import FinalPrompt, PipelineState
from .common import log_node, project_context


def architect_node(state: PipelineState) -> dict:
    """阶段④：逐镜头拼接上下文，产出 FinalPrompt。"""
    iteration = int(state.get("iteration", 0) or 0)
    log_node("architect", iteration=iteration)
    llm = get_llm().with_structured_output(FinalPrompt)
    ctx_base = project_context(
        state,
        [
            "global_setting",
            "shots",
            "cinematography_plans",
            "art_plans",
            "performance_plans",
            "sound_plans",
        ],
    )
    gs = ctx_base.get("global_setting")
    shots = ctx_base.get("shots", []) or []
    cine = ctx_base.get("cinematography_plans", {}) or {}
    art = ctx_base.get("art_plans", {}) or {}
    perf = ctx_base.get("performance_plans", {}) or {}
    snd = ctx_base.get("sound_plans", {}) or {}

    out: dict[str, FinalPrompt] = {}
    for shot in shots:
        sid = shot.shot_id
        log_node("architect", shot_id=sid, iteration=iteration)
        ctx = {
            "global_setting": gs,
            "shots": shots,
            "shot": shot,
            "cinematography_plan": cine.get(sid),
            "art_plan": art.get(sid),
            "performance_plan": perf.get(sid),
            "sound_plan": snd.get(sid),
        }
        fp: FinalPrompt = llm.invoke(build_user_message(ARCHITECT, ctx))
        out[sid] = fp
    print(f"[node] architect done: {len(out)} final prompts", flush=True)
    return {"final_prompts": out}

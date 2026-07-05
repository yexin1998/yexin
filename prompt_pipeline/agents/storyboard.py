"""分镜规划师：单次调用产出全部 shots。"""

from __future__ import annotations

from typing import List

from ..llm import build_user_message, get_llm
from ..prompts import STORYBOARD
from ..state import PipelineState, ShotPlan
from .common import log_node, project_context


def storyboard_node(state: PipelineState) -> dict:
    """阶段②：依据 global_setting + script，一次性输出全部镜头分镜表。"""
    iteration = int(state.get("iteration", 0) or 0)
    log_node("storyboard", iteration=iteration)
    ctx = project_context(state, ["global_setting", "script"])
    llm = get_llm().with_structured_output(List[ShotPlan])
    shots: list[ShotPlan] = llm.invoke(build_user_message(STORYBOARD, ctx))
    print(f"[node] storyboard done: {len(shots)} shots", flush=True)
    return {"shots": list(shots)}

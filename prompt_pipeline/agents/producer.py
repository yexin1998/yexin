"""制片 Agent：顶层编排者。

拆成两个 node：
- ``producer_setup``（阶段①）：与导演共同确定 GlobalSetting。
- ``producer_review``（阶段⑤）：评估整合后的全部工件，决定 route。
"""

from __future__ import annotations

from ..llm import build_user_message, get_llm
from ..prompts import PRODUCER_REVIEW, PRODUCER_SETUP
from ..state import GlobalSetting, PipelineState, ProducerReview
from .common import log_node, project_context


def producer_setup_node(state: PipelineState) -> dict:
    """阶段①：依据剧本与导演要求产出 GlobalSetting。"""
    log_node("producer_setup")
    llm = get_llm().with_structured_output(GlobalSetting)
    ctx = {
        "script": state.get("script", ""),
        "director_brief": state.get("director_brief", ""),
        "director_messages": state.get("director_messages", []),
    }
    gs: GlobalSetting = llm.invoke(build_user_message(PRODUCER_SETUP, ctx))
    print(f"[node] producer_setup done: art_style={gs.art_style!r}", flush=True)
    return {"global_setting": gs}


def producer_review_node(state: PipelineState) -> dict:
    """阶段⑤：全局一致性校验，输出 route。"""
    iteration = int(state.get("iteration", 0) or 0)
    log_node("producer_review", iteration=iteration)
    llm = get_llm().with_structured_output(ProducerReview)
    ctx = project_context(
        state,
        [
            "global_setting",
            "shots",
            "cinematography_plans",
            "art_plans",
            "performance_plans",
            "sound_plans",
            "final_prompts",
        ],
    )
    ctx["iteration"] = iteration
    review: ProducerReview = llm.invoke(build_user_message(PRODUCER_REVIEW, ctx))
    print(
        f"[node] producer_review done: route={review.route!r} reason={review.reason!r}",
        flush=True,
    )
    return {"route": review.route}

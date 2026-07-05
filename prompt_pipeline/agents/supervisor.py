"""叙事监督（条件介入）：读取全部工件，给具体 Agent 提建议。"""

from __future__ import annotations

from ..llm import build_user_message, get_llm
from ..prompts import SUPERVISOR
from ..state import PipelineState, SupervisorFeedback
from .common import log_node, project_context


def supervisor_node(state: PipelineState) -> dict:
    iteration = int(state.get("iteration", 0) or 0)
    log_node("supervisor", iteration=iteration)
    llm = get_llm().with_structured_output(SupervisorFeedback)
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
    fb: SupervisorFeedback = llm.invoke(build_user_message(SUPERVISOR, ctx))
    print(
        f"[node] supervisor done: target={fb.target_agent!r} severity={fb.severity!r}",
        flush=True,
    )
    return {"supervisor_feedback": fb}

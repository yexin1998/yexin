"""修改分发器：自增 iteration，并清空 supervisor_feedback 以便下一轮重新评估。

仅做状态变更与日志，不调用 LLM。后续由条件边按 ``supervisor_feedback.target_agent``
回流到对应 Agent。
"""

from __future__ import annotations

from ..state import PipelineState
from .common import log_node

# 回路最大轮次（spec §5.2）
MAX_ITERATIONS = 3


def revise_dispatcher_node(state: PipelineState) -> dict:
    iteration = int(state.get("iteration", 0) or 0) + 1
    log_node("revise_dispatcher", iteration=iteration)
    fb = state.get("supervisor_feedback")
    print(
        f"[node] revise_dispatcher -> iteration={iteration} "
        f"(target={fb.target_agent if fb else None})",
        flush=True,
    )
    # 注意：保留 supervisor_feedback，因为后续 route_revise 需要读取 target_agent
    # 来决定回流到哪个 Agent。下一轮 supervisor 会覆盖它。
    return {"iteration": iteration}

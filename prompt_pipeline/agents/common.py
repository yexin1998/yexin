"""Agent 节点共享工具：上下文投影、日志、通用节点工厂。"""

from __future__ import annotations

import time
from typing import Any, Callable

from ..llm import build_user_message, get_llm
from ..state import PipelineState

# 各 Agent 只读所需字段（spec §7）
READ_MAP: dict[str, list[str]] = {
    "storyboard": ["global_setting", "script"],
    "cinematography": ["global_setting", "shots"],
    "art": ["global_setting", "shots"],
    "performance": ["global_setting", "shots"],
    "sound": ["global_setting", "shots"],
    "architect": [
        "global_setting",
        "shots",
        "cinematography_plans",
        "art_plans",
        "performance_plans",
        "sound_plans",
    ],
    "supervisor": [
        "global_setting",
        "shots",
        "cinematography_plans",
        "art_plans",
        "performance_plans",
        "sound_plans",
        "final_prompts",
    ],
    "producer_review": [
        "global_setting",
        "shots",
        "cinematography_plans",
        "art_plans",
        "performance_plans",
        "sound_plans",
        "final_prompts",
    ],
}


def project_context(state: PipelineState, read_fields: list[str]) -> dict:
    """只投影需要的字段，避免把整个 State 塞进上下文。"""
    return {k: state.get(k) for k in read_fields if k in state}


def log_node(node_name: str, *, shot_id: str | None = None, iteration: int | None = None) -> None:
    ts = time.strftime("%Y-%m-%d %H:%M:%S", time.localtime()) + f".{int((time.time() % 1) * 1000):03d}"
    extra = []
    if shot_id:
        extra.append(f"shot={shot_id}")
    if iteration is not None:
        extra.append(f"iter={iteration}")
    suffix = (" " + " ".join(extra)) if extra else ""
    print(f"[{ts}] >> ENTER {node_name}{suffix}", flush=True)


def make_per_shot_agent_node(
    node_name: str,
    system_prompt: str,
    output_model: type,
    read_fields: list[str],
    plan_field: str,
) -> Callable[[PipelineState], dict]:
    """构造"逐镜头"专家节点：遍历 shots，逐镜头调用 LLM，按 shot_id 写入 dict。

    Args:
        plan_field: 写回的 State 字段名（如 ``cinematography_plans``）。
    """

    def node(state: PipelineState) -> dict:
        iteration = int(state.get("iteration", 0) or 0)
        log_node(node_name, iteration=iteration)
        llm = get_llm().with_structured_output(output_model)
        ctx_base = project_context(state, read_fields)
        gs = ctx_base.get("global_setting")
        shots = ctx_base.get("shots", []) or []
        out: dict[str, Any] = {}
        for shot in shots:
            sid = shot.shot_id
            log_node(node_name, shot_id=sid, iteration=iteration)
            ctx = {
                "global_setting": gs,
                "shots": shots,
                "shot": shot,
            }
            result = llm.invoke(build_user_message(system_prompt, ctx))
            out[sid] = result
        print(f"[node] {node_name} done: {len(out)} plans", flush=True)
        return {plan_field: out}

    return node


__all__ = ["READ_MAP", "project_context", "log_node", "make_per_shot_agent_node"]

"""StateGraph 组装：节点注册、边、条件路由、HITL interrupt_before、checkpointer。

时序（spec §2.1）：
  ① producer_setup
  [G1 闸门]
  ② storyboard
  ③ 并行扇出: cinematography / art / performance / sound
  ④ architect (barrier 汇合)
  ⑤ producer_review
     └─ route="supervise" -> [G2 闸门] supervisor
                                  └─ director_approved is False & iteration<MAX
                                     -> revise_dispatcher -> 被点名 Agent -> architect -> producer_review
                                  └─ 否则 -> END
        route="pass" -> END
"""

from __future__ import annotations

from typing import Optional

import logging
import warnings

from langgraph.checkpoint.memory import MemorySaver
from langgraph.graph import END, START, StateGraph

from .agents import (
    architect_node,
    art_node,
    cinematography_node,
    performance_node,
    producer_review_node,
    producer_setup_node,
    revise_dispatcher_node,
    sound_node,
    storyboard_node,
    supervisor_node,
)
from .agents.dispatcher import MAX_ITERATIONS
from .state import PipelineState

# 抑制 checkpointer 反序列化 Pydantic 模型时的告警（无功能影响）
warnings.filterwarnings(
    "ignore",
    message=r".*Deserializing unregistered type.*",
)


class _UnregisteredTypeFilter(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:  # noqa: D401
        msg = record.getMessage()
        return "Deserializing unregistered type" not in msg


logging.getLogger().addFilter(_UnregisteredTypeFilter())


def _make_checkpointer() -> MemorySaver:
    """构造 MemorySaver（HITL resume 依赖）。"""
    return MemorySaver()

# 可被点名为回流目标的 Agent
REVISE_TARGETS = ["cinematography", "art", "performance", "sound", "architect"]


def route_after_review(state: PipelineState) -> str:
    """producer_review 之后的路由。"""
    route = state.get("route", "pass")
    if route == "supervise":
        return "supervisor"
    return "end"


def route_after_supervisor(state: PipelineState) -> str:
    """supervisor 之后的路由：导演在 G2 闸门决定是否回流修改。"""
    # 回路防死循环
    iteration = int(state.get("iteration", 0) or 0)
    if iteration >= MAX_ITERATIONS:
        return "end"
    fb = state.get("supervisor_feedback")
    if fb is None:
        return "end"
    approved = state.get("director_approved")
    return "revise" if approved is False else "end"


def route_revise(state: PipelineState) -> str:
    """revise_dispatcher 之后：回到被点名的 Agent。"""
    fb = state.get("supervisor_feedback")
    if fb is None:
        return "end"
    target = fb.target_agent
    if target not in REVISE_TARGETS:
        return "end"
    return target


def build_graph(checkpointer=None, interrupts: Optional[list[str]] = None):
    """组装并编译图。

    Args:
        checkpointer: HITL resume 依赖；默认 MemorySaver。
        interrupts: ``interrupt_before`` 的节点列表；默认为 G1/G2 两个闸门。
    """
    if checkpointer is None:
        checkpointer = _make_checkpointer()
    if interrupts is None:
        interrupts = ["storyboard", "supervisor"]

    graph = StateGraph(PipelineState)

    # ---- 注册节点 ----
    graph.add_node("producer_setup", producer_setup_node)
    graph.add_node("storyboard", storyboard_node)
    graph.add_node("cinematography", cinematography_node)
    graph.add_node("art", art_node)
    graph.add_node("performance", performance_node)
    graph.add_node("sound", sound_node)
    graph.add_node("architect", architect_node)
    graph.add_node("producer_review", producer_review_node)
    graph.add_node("supervisor", supervisor_node)
    graph.add_node("revise_dispatcher", revise_dispatcher_node)

    # ---- ① → ② ----
    graph.add_edge(START, "producer_setup")
    graph.add_edge("producer_setup", "storyboard")

    # ---- ② → ③ 并行扇出 ----
    graph.add_edge("storyboard", "cinematography")
    graph.add_edge("storyboard", "art")
    graph.add_edge("storyboard", "performance")
    graph.add_edge("storyboard", "sound")

    # ---- ③ → ④ 汇合（LangGraph 自动 barrier） ----
    graph.add_edge("cinematography", "architect")
    graph.add_edge("art", "architect")
    graph.add_edge("performance", "architect")
    graph.add_edge("sound", "architect")

    # ---- ④ → ⑤ ----
    graph.add_edge("architect", "producer_review")

    # ---- ⑤ 条件路由 ----
    graph.add_conditional_edges(
        "producer_review",
        route_after_review,
        {"supervisor": "supervisor", "end": END},
    )

    # ---- 监督后路由 ----
    graph.add_conditional_edges(
        "supervisor",
        route_after_supervisor,
        {"revise": "revise_dispatcher", "end": END},
    )

    # ---- 修改分发器：回到被点名 Agent ----
    graph.add_conditional_edges(
        "revise_dispatcher",
        route_revise,
        {name: name for name in REVISE_TARGETS} | {"end": END},
    )

    # 修改后重新进入 architect → producer_review（形成回路）
    # （各专家已有 edge 到 architect；architect 自身有 edge 到 producer_review）

    compiled = graph.compile(
        interrupt_before=interrupts,
        checkpointer=checkpointer,
    )
    return compiled


def get_compiled_graph():
    """默认编译入口（使用 MemorySaver + G1/G2 闸门）。"""
    return build_graph()

"""端到端流水线测试：HITL 闸门、条件路由、监督回路、回路上限。"""

from __future__ import annotations

import pytest

from prompt_pipeline.agents.dispatcher import MAX_ITERATIONS
from prompt_pipeline.example_script import EXAMPLE_SCRIPT
from prompt_pipeline.graph import (
    build_graph,
    route_after_review,
    route_after_supervisor,
    route_revise,
)
from prompt_pipeline.main import make_initial_state
from prompt_pipeline.state import SupervisorFeedback


def _drain(stream) -> None:
    for _ in stream:
        pass


def run_full_pipeline(director_revise: bool = True):
    """驱动整图（含 G1/G2 闸门），返回最终 state values。"""
    app = build_graph(interrupts=["storyboard", "supervisor"])
    config = {"configurable": {"thread_id": "test-001"}}
    state = make_initial_state()
    assert state["script"] == EXAMPLE_SCRIPT

    # ① producer_setup -> 暂停于 storyboard (G1)
    _drain(app.stream(state, config, stream_mode="values"))
    cur = app.get_state(config)
    assert "storyboard" in cur.next  # G1 闸门
    app.update_state(config, {"director_messages": ["G1通过"]})

    # ② ③ ④ storyboard -> 并行 -> architect
    _drain(app.stream(None, config, stream_mode="values"))
    cur = app.get_state(config)

    # ⑤ producer_review -> 可能暂停于 supervisor (G2)
    if not cur.next:
        _drain(app.stream(None, config, stream_mode="values"))
        cur = app.get_state(config)

    if "supervisor" in (cur.next or ()):
        app.update_state(config, {"director_approved": False if director_revise else True})

    # 推进到结束（含可能的 revise 回路）
    _drain(app.stream(None, config, stream_mode="values"))
    cur = app.get_state(config)
    if cur.next:  # 兜底再推一次
        _drain(app.stream(None, config, stream_mode="values"))
        cur = app.get_state(config)

    return app, cur


# ---------------------------------------------------------------------------
# 路由纯函数
# ---------------------------------------------------------------------------
def test_route_after_review():
    assert route_after_review({"route": "supervise"}) == "supervisor"
    assert route_after_review({"route": "pass"}) == "end"
    assert route_after_review({}) == "end"  # 默认 pass


def test_route_after_supervisor_revise_when_not_approved():
    state = {
        "iteration": 0,
        "supervisor_feedback": SupervisorFeedback(
            target_agent="architect", issues=["i"], suggestions=["s"]
        ),
        "director_approved": False,
    }
    assert route_after_supervisor(state) == "revise"


def test_route_after_supervisor_end_when_approved():
    state = {
        "iteration": 0,
        "supervisor_feedback": SupervisorFeedback(
            target_agent="architect", issues=["i"], suggestions=["s"]
        ),
        "director_approved": True,
    }
    assert route_after_supervisor(state) == "end"


def test_route_after_supervisor_end_when_no_feedback():
    assert route_after_supervisor({"iteration": 0, "supervisor_feedback": None}) == "end"


def test_route_after_supervisor_enforces_max_iterations():
    """回路超过 MAX_ITERATIONS 强制结束，不死循环。"""
    state = {
        "iteration": MAX_ITERATIONS,
        "supervisor_feedback": SupervisorFeedback(
            target_agent="architect", issues=["i"], suggestions=["s"]
        ),
        "director_approved": False,  # 即便导演要求改，也强制结束
    }
    assert route_after_supervisor(state) == "end"
    assert MAX_ITERATIONS == 3


def test_route_revise_dispatches_to_target():
    fb = SupervisorFeedback(target_agent="cinematography", issues=[], suggestions=[])
    assert route_revise({"supervisor_feedback": fb}) == "cinematography"
    fb2 = SupervisorFeedback(target_agent="architect", issues=[], suggestions=[])
    assert route_revise({"supervisor_feedback": fb2}) == "architect"


def test_route_revise_invalid_target_ends():
    fb = SupervisorFeedback(target_agent="unknown_agent", issues=[], suggestions=[])
    assert route_revise({"supervisor_feedback": fb}) == "end"
    assert route_revise({"supervisor_feedback": None}) == "end"


# ---------------------------------------------------------------------------
# 端到端
# ---------------------------------------------------------------------------
def test_pipeline_produces_5_final_prompts():
    _, cur = run_full_pipeline(director_revise=True)
    fps = cur.values.get("final_prompts", {})
    assert len(fps) == 5
    sids = {f"shot_{i:02d}" for i in range(1, 6)}
    assert set(fps.keys()) == sids
    for fp in fps.values():
        assert fp.prompt_text
        assert fp.negative_prompt
        assert "--ar" in fp.model_params


def test_pipeline_supervise_path_triggers_supervisor_and_revise():
    """director_revise=True 时：supervise 触发 supervisor，回流修改后结束。"""
    _, cur = run_full_pipeline(director_revise=True)
    # 应经历过 revise（iteration>=1），且最终 route=pass（stub 第二轮放行）
    assert cur.values.get("iteration", 0) >= 1
    assert cur.values.get("route") == "pass"
    # 结束（next 为空）
    assert cur.next == ()


def test_pipeline_approve_path_ends_without_revise():
    """director_revise=False 时：supervisor 后直接结束，不回流。"""
    app, cur = run_full_pipeline(director_revise=False)
    assert cur.next == ()
    # 没有进入 revise 回路
    assert cur.values.get("iteration", 0) == 0


def test_pipeline_g1_gate_pauses_before_storyboard():
    """G1 闸门在 storyboard 之前暂停。"""
    app = build_graph(interrupts=["storyboard", "supervisor"])
    config = {"configurable": {"thread_id": "g1-test"}}
    _drain(app.stream(make_initial_state(), config, stream_mode="values"))
    cur = app.get_state(config)
    assert "storyboard" in cur.next
    # 且 global_setting 已产出
    assert cur.values.get("global_setting") is not None


def test_pipeline_update_state_injects_director_message():
    """通过 update_state 注入导演批注后可恢复执行。"""
    app = build_graph(interrupts=["storyboard", "supervisor"])
    config = {"configurable": {"thread_id": "inject-test"}}
    _drain(app.stream(make_initial_state(), config, stream_mode="values"))
    app.update_state(config, {"director_messages": ["导演批注X"]})
    cur = app.get_state(config)
    assert "导演批注X" in cur.values.get("director_messages", [])


def test_pipeline_no_hitl_runs_to_end():
    """关闭闸门时，整图可一气跑完（producer_review 首轮 supervise 仍会进入 supervisor
    但因无 interrupt 不会暂停；director_approved 默认 None -> end）。"""
    app = build_graph(interrupts=[])
    config = {"configurable": {"thread_id": "nohitl-test"}}
    _drain(app.stream(make_initial_state(), config, stream_mode="values"))
    cur = app.get_state(config)
    assert cur.next == ()
    fps = cur.values.get("final_prompts", {})
    assert len(fps) == 5

"""入口：加载示例剧本，运行 compiled graph，处理 HITL 闸门，输出最终提示词。

用法：
    python -m prompt_pipeline.main            # 默认端到端演示（G1/G2 闸门自动处理）
    python -m prompt_pipeline.main --no-hitl  # 跳过闸门，直接跑完（用于快速冒烟）
"""

from __future__ import annotations

import argparse
import sys

from .example_script import DIRECTOR_BRIEF, EXAMPLE_SCRIPT
from .graph import build_graph
from .state import PipelineState


def make_initial_state() -> PipelineState:
    return {
        "script": EXAMPLE_SCRIPT,
        "director_brief": DIRECTOR_BRIEF,
        "global_setting": None,  # type: ignore[typeddict-item]
        "shots": [],
        "cinematography_plans": {},
        "art_plans": {},
        "performance_plans": {},
        "sound_plans": {},
        "final_prompts": {},
        "supervisor_feedback": None,
        "route": "pass",
        "iteration": 0,
        "director_approved": None,
        "director_messages": [],
    }


def _print_header(title: str) -> None:
    print("\n" + "=" * 70)
    print(title)
    print("=" * 70)


def _print_global_setting(state: dict) -> None:
    gs = state.get("global_setting")
    if gs is None:
        print("(global_setting 尚未产出)")
        return
    print(f"  art_style        : {gs.art_style}")
    print(f"  narrative_logic  : {gs.narrative_logic}")
    print(f"  genre_template   : {gs.genre_template}")
    print(f"  actor_list       : {gs.actor_list}")
    print(f"  tone_and_pace    : {gs.tone_and_pace}")
    print(f"  consistency_rules: {gs.consistency_rules}")


def _print_shots(state: dict) -> None:
    shots = state.get("shots", []) or []
    print(f"  共 {len(shots)} 个镜头:")
    for s in shots:
        print(
            f"    - {s.shot_id} [{s.shot_type}/{s.angle or '-'}] {s.duration_sec}s "
            f"| {s.narrative_purpose} | {s.description[:50]}"
        )


def _print_final_prompts(state: dict) -> None:
    fps = state.get("final_prompts", {}) or {}
    print(f"  共 {len(fps)} 条最终提示词:")
    for sid, fp in fps.items():
        print(f"\n  --- {sid} ---")
        print(f"  prompt_text  : {fp.prompt_text}")
        print(f"  negative     : {fp.negative_prompt}")
        print(f"  model_params : {fp.model_params}")
        print(f"  seed         : {fp.seed_suggestion}")
        print(f"  alternatives : {fp.alternatives}")


def _drain(stream) -> None:
    """消费 stream 到本次暂停/结束。"""
    for _event in stream:
        pass


def run_pipeline(hitl: bool = True, director_revise: bool = True) -> dict:
    """运行完整流水线，返回最终 state。

    Args:
        hitl: 是否启用 G1/G2 闸门。
        director_revise: 在 G2 闸门是否要求回流修改（演示 supervise→revise 回路）。
    """
    interrupts = ["storyboard", "supervisor"] if hitl else []
    app = build_graph(interrupts=interrupts)
    config = {"configurable": {"thread_id": "session-001"}}
    state = make_initial_state()

    _print_header("阶段① producer_setup → G1 闸门")
    _drain(app.stream(state, config, stream_mode="values"))
    cur = app.get_state(config)
    _print_global_setting(cur.values)

    if "storyboard" in (cur.next or ()):
        print("\n[G1 闸门] 暂停于 storyboard 之前。导演审核全局设定...")
        app.update_state(
            config,
            {"director_messages": ["G1通过：全局设定符合预期，可开始分镜"]},
        )
        print("[G1 闸门] 注入导演批注，恢复执行。\n")

    _print_header("阶段②③④ storyboard → 并行专家 → architect")
    _drain(app.stream(None, config, stream_mode="values"))
    cur = app.get_state(config)
    _print_shots(cur.values)

    # 此时可能直接进入 producer_review → supervisor(G2 闸门)，也可能直接 END（无 hitl 且 route=pass）
    # 继续推进直到再次暂停或结束
    _print_header("阶段⑤ producer_review → (可能) G2 闸门")
    # 若上一段已在 producer_review 后暂停于 supervisor，则 next 含 supervisor
    if not (cur.next or ()):
        # 没有暂停，可能已结束或需继续
        _drain(app.stream(None, config, stream_mode="values"))
        cur = app.get_state(config)

    if "supervisor" in (cur.next or ()):
        route = cur.values.get("route")
        print(f"\n[G2 闸门] 暂停于 supervisor 之前。producer_review.route={route!r}")
        if director_revise:
            print("[G2 闸门] 导演要求回流修改 -> director_approved=False")
            app.update_state(config, {"director_approved": False})
        else:
            print("[G2 闸门] 导演认可 -> director_approved=True")
            app.update_state(config, {"director_approved": True})
        print("[G2 闸门] 恢复执行（supervisor → 路由决策）。\n")

    # 推进到结束（revise 回路后 producer_review 会再跑一次；stub 第二轮 route=pass -> END）
    _drain(app.stream(None, config, stream_mode="values"))
    cur = app.get_state(config)

    # 若仍有残留暂停（理论上 demo 不会），再推一次
    if cur.next:
        _drain(app.stream(None, config, stream_mode="values"))
        cur = app.get_state(config)

    _print_header("最终产物 FinalPrompts")
    _print_final_prompts(cur.values)

    print(f"\n[done] iteration={cur.values.get('iteration')} route={cur.values.get('route')}")
    return cur.values


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="电影级提示词工程流水线")
    parser.add_argument("--no-hitl", action="store_true", help="跳过 G1/G2 闸门")
    parser.add_argument(
        "--approve",
        action="store_true",
        help="G2 闸门直接认可（不触发回流修改）",
    )
    args = parser.parse_args(argv)

    run_pipeline(hitl=not args.no_hitl, director_revise=not args.approve)
    return 0


if __name__ == "__main__":
    sys.exit(main())

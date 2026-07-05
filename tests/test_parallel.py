"""并行扇出与合并 reducer 测试。"""

from __future__ import annotations

from prompt_pipeline.agents.cinematography import cinematography_node
from prompt_pipeline.agents.art import art_node
from prompt_pipeline.agents.performance import performance_node
from prompt_pipeline.agents.sound import sound_node
from prompt_pipeline.llm import parse_shots_from_script
from prompt_pipeline.state import (
    GlobalSetting,
    PipelineState,
)


def _make_state(shots_count: int = 5) -> PipelineState:
    script = (
        "场景：震惊与决定\n"
        "镜头1（定场/引入）：中景，微俯角。主角走过雨巷，停下脚步。预估：4秒。\n"
        "镜头2（关键道具）：特写。主角从积水中捡起一条闪着红光的金属项链。预估：3秒。\n"
        "镜头3（角色反应）：大特写。主角的眼睛，瞳孔收缩，表情震惊。预估：2.5秒。\n"
        "镜头4（心理外化）：极速推轨镜头，从主角背后推向巷口。预估：2秒。\n"
        "镜头5（决定行动）：中景，跟拍。主角握紧项链，向巷口狂奔。预估：5秒。\n"
    )
    shots = parse_shots_from_script(script)
    shots = shots[:shots_count]
    gs = GlobalSetting(
        art_style="赛博朋克黑色电影，雨夜霓虹",
        narrative_logic="主线",
        genre_template="悬疑剧情片",
        actor_list=["主角"],
        tone_and_pace="紧张",
        consistency_rules=["项链红光一致"],
    )
    return {
        "script": script,
        "director_brief": "",
        "global_setting": gs,
        "shots": shots,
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


def test_each_expert_writes_all_shots():
    """每个专家对全部镜头产出 plan，按 shot_id 索引，无丢失。"""
    state = _make_state(5)
    sids = [s.shot_id for s in state["shots"]]
    assert len(sids) == 5

    cine = cinematography_node(state)["cinematography_plans"]
    art = art_node(state)["art_plans"]
    perf = performance_node(state)["performance_plans"]
    snd = sound_node(state)["sound_plans"]

    assert set(cine.keys()) == set(sids)
    assert set(art.keys()) == set(sids)
    assert set(perf.keys()) == set(sids)
    assert set(snd.keys()) == set(sids)


def test_merge_dicts_no_data_loss_under_parallel_writes():
    """模拟并行扇出后 reducer 合并四个专家的 dict，验证 4 镜头全写满。"""
    state = _make_state(4)
    sids = {s.shot_id for s in state["shots"]}
    assert len(sids) == 4

    cine = cinematography_node(state)["cinematography_plans"]
    art = art_node(state)["art_plans"]
    perf = performance_node(state)["performance_plans"]
    snd = sound_node(state)["sound_plans"]

    # 模拟 merge_dicts reducer 顺序合并（langgraph 在 super-step 内对各 channel 写入）
    merged_cine = state["cinematography_plans"]
    for k, v in cine.items():
        merged_cine = {**merged_cine, k: v}  # 等价于 merge_dicts 逐 key
    assert set(merged_cine.keys()) == sids

    # 直接用 merge_dicts 模拟多次写入
    from prompt_pipeline.state import merge_dicts

    acc = {}
    acc = merge_dicts(acc, cine)
    acc = merge_dicts(acc, art)  # 不同 channel，仅作合并行为演示
    # cine 与 art key 相同（都是 shot_id），right 覆盖 left —— 验证 reducer 行为可预测
    assert set(acc.keys()) == sids

    # 四个专家 dict 都写满
    for d in (cine, art, perf, snd):
        assert len(d) == 4
        assert set(d.keys()) == sids


def test_expert_plans_consistency_with_shots():
    """专家产出的 plan.shot_id 与 shots 一一对应。"""
    state = _make_state(5)
    sids = [s.shot_id for s in state["shots"]]
    cine = cinematography_node(state)["cinematography_plans"]
    for sid in sids:
        assert cine[sid].shot_id == sid
        assert cine[sid].shot_scale  # 非空


def test_architect_reads_all_four_plans():
    """architect 能读到四个 plans 并产出每个镜头的 FinalPrompt。"""
    from prompt_pipeline.agents.architect import architect_node

    state = _make_state(5)
    state["cinematography_plans"] = cinematography_node(state)["cinematography_plans"]
    state["art_plans"] = art_node(state)["art_plans"]
    state["performance_plans"] = performance_node(state)["performance_plans"]
    state["sound_plans"] = sound_node(state)["sound_plans"]

    out = architect_node(state)["final_prompts"]
    assert set(out.keys()) == {s.shot_id for s in state["shots"]}
    for fp in out.values():
        assert fp.prompt_text
        assert fp.negative_prompt
        assert "--ar" in fp.model_params

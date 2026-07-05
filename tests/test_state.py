"""state.py 单测：merge_dicts / schema 校验。"""

from __future__ import annotations

import pytest
from pydantic import ValidationError

from prompt_pipeline.state import (
    ArtPlan,
    CinematographyPlan,
    FinalPrompt,
    GlobalSetting,
    PerformancePlan,
    PipelineState,
    ShotPlan,
    SoundPlan,
    SupervisorFeedback,
    merge_dicts,
)


# ---------------------------------------------------------------------------
# merge_dicts
# ---------------------------------------------------------------------------
def test_merge_dicts_basic():
    assert merge_dicts({"a": 1}, {"b": 2}) == {"a": 1, "b": 2}


def test_merge_dicts_right_overrides_left_on_key_collision():
    assert merge_dicts({"a": 1}, {"a": 99}) == {"a": 99}


def test_merge_dicts_handles_none():
    assert merge_dicts(None, {"a": 1}) == {"a": 1}
    assert merge_dicts({"a": 1}, None) == {"a": 1}
    assert merge_dicts(None, None) == {}


def test_merge_dicts_does_not_mutate_inputs():
    left = {"a": 1}
    right = {"b": 2}
    merged = merge_dicts(left, right)
    merged["c"] = 3
    assert left == {"a": 1}
    assert right == {"b": 2}


def test_merge_dicts_simulates_parallel_writes():
    """模拟 4 个专家并行写入同一 dict channel（按 shot_id 不冲突 key）。"""
    base = {}
    writes = [
        {"shot_01": "cine"},
        {"shot_02": "art"},
        {"shot_03": "perf"},
        {"shot_04": "sound"},
    ]
    acc = base
    for w in writes:
        acc = merge_dicts(acc, w)
    assert acc == {"shot_01": "cine", "shot_02": "art", "shot_03": "perf", "shot_04": "sound"}


# ---------------------------------------------------------------------------
# schema 校验
# ---------------------------------------------------------------------------
def test_global_setting_defaults():
    gs = GlobalSetting(art_style="x", narrative_logic="y", genre_template="z")
    assert gs.actor_list == []
    assert gs.consistency_rules == []
    assert gs.tone_and_pace == ""


def test_shot_plan_requires_required_fields():
    with pytest.raises(ValidationError):
        ShotPlan(shot_id="s1")  # 缺必填字段


def test_final_prompt_optional_fields():
    fp = FinalPrompt(shot_id="s1", prompt_text="hello")
    assert fp.negative_prompt == ""
    assert fp.model_params == {}
    assert fp.seed_suggestion is None
    assert fp.alternatives == []


def test_supervisor_feedback_severity_default():
    fb = SupervisorFeedback(target_agent="architect", issues=["i"], suggestions=["s"])
    assert fb.severity == "minor"


def test_pipeline_state_typeddict_keys():
    # TypedDict 不在运行时强制，但 key 集合应包含所有字段
    keys = set(PipelineState.__annotations__.keys())
    expected = {
        "script",
        "director_brief",
        "global_setting",
        "shots",
        "cinematography_plans",
        "art_plans",
        "performance_plans",
        "sound_plans",
        "final_prompts",
        "supervisor_feedback",
        "route",
        "iteration",
        "director_approved",
        "director_messages",
    }
    assert expected.issubset(keys)


def test_plan_models_roundtrip():
    cp = CinematographyPlan(
        shot_id="s1", shot_scale="特写", focal_length="85mm",
        camera_angle="平视", camera_movement="固定", lighting="霓虹光",
        color_palette="冷蓝",
    )
    d = cp.model_dump()
    again = CinematographyPlan(**d)
    assert again == cp


def test_art_plan_list_fields():
    ap = ArtPlan(
        shot_id="s1", materials=["潮湿柏油"], key_props=["项链"],
        spatial_layout="纵深巷",
    )
    assert ap.materials == ["潮湿柏油"]
    assert ap.era_features == ""

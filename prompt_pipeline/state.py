"""共享黑板 State Schema。

定义所有 Pydantic 模型、顶层 ``PipelineState`` (TypedDict) 以及并行写入所需的
``merge_dicts`` reducer。四个专家 plans 字段使用 ``merge_dicts``，避免并行扇出
阶段被互相覆盖。
"""

from __future__ import annotations

from operator import add
from typing import Annotated, Optional, TypedDict

from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# reducer
# ---------------------------------------------------------------------------
def merge_dicts(left: dict, right: dict) -> dict:
    """合并两个 dict（按 key 覆盖），用于并行写入字段。

    传入 ``None`` 时按空 dict 处理。返回新 dict，不修改入参。
    """
    merged = dict(left or {})
    merged.update(right or {})
    return merged


# ---------------------------------------------------------------------------
# 全局设定
# ---------------------------------------------------------------------------
class GlobalSetting(BaseModel):
    art_style: str = Field(description="美术风格，如赛博朋克黑色电影")
    narrative_logic: str = Field(description="叙事逻辑/主线")
    genre_template: str = Field(description="类型模板参考，如悬疑剧情片")
    actor_list: list[str] = Field(default_factory=list, description="演员名单")
    tone_and_pace: str = Field(default="", description="整体基调与节奏")
    consistency_rules: list[str] = Field(default_factory=list, description="全局一致性约束")


# ---------------------------------------------------------------------------
# 单个分镜
# ---------------------------------------------------------------------------
class ShotPlan(BaseModel):
    shot_id: str = Field(description="镜头编号，如 shot_01")
    scene_name: str = Field(description="所属场景名")
    shot_type: str = Field(description="景别：特写/中景/全景等")
    angle: str = Field(default="", description="拍摄角度")
    duration_sec: float = Field(description="预估时长（秒）")
    narrative_purpose: str = Field(description="该镜头在叙事链条中的功能")
    description: str = Field(description="镜头内容描述")
    source_excerpt: str = Field(default="", description="对应的小说原片段")


# ---------------------------------------------------------------------------
# 各专家工件（按 shot_id 索引）
# ---------------------------------------------------------------------------
class CinematographyPlan(BaseModel):
    shot_id: str
    shot_scale: str = Field(description="景别：特写/全景")
    focal_length: str = Field(description="焦段：24mm/85mm")
    camera_angle: str = Field(description="角度：仰拍/俯拍")
    camera_movement: str = Field(description="运动方式：推轨/手持")
    lighting: str = Field(description="光效：伦勃朗光/霓虹光")
    color_palette: str = Field(description="主色调：冷暖对比/低饱和")


class ArtPlan(BaseModel):
    shot_id: str
    materials: list[str] = Field(description="场景材质，如潮湿柏油路")
    key_props: list[str] = Field(description="关键道具，如复古转盘电话")
    era_features: str = Field(default="", description="时代特征")
    spatial_layout: str = Field(description="空间布局")
    dressing_details: str = Field(default="", description="陈设细节")


class PerformancePlan(BaseModel):
    shot_id: str
    micro_expression: list[str] = Field(description="微表情，如下颌紧绷")
    body_language: list[str] = Field(description="肢体语言，如后退半步")
    prop_interaction: str = Field(default="", description="与道具的互动方式")
    inner_state: str = Field(description="角色此刻内心状态")


class SoundPlan(BaseModel):
    shot_id: str
    sound_environment: str = Field(description="声音环境描述")
    key_sounds: list[str] = Field(description="关键声音元素")
    rhythm_note: str = Field(default="", description="对画面节奏的影响说明")


# ---------------------------------------------------------------------------
# 最终提示词
# ---------------------------------------------------------------------------
class FinalPrompt(BaseModel):
    shot_id: str
    prompt_text: str = Field(description="结构严谨、权重清晰的最终提示词")
    negative_prompt: str = Field(default="", description="负面词")
    model_params: dict = Field(default_factory=dict, description="模型参数，如 --ar 16:9")
    seed_suggestion: Optional[int] = Field(default=None, description="种子建议")
    alternatives: list[str] = Field(default_factory=list, description="备选方案")


# ---------------------------------------------------------------------------
# 监督反馈
# ---------------------------------------------------------------------------
class SupervisorFeedback(BaseModel):
    target_agent: str = Field(description="需要修改的 Agent 标识")
    issues: list[str] = Field(description="发现的问题")
    suggestions: list[str] = Field(description="修改建议")
    severity: str = Field(default="minor", description="minor/major")


# ---------------------------------------------------------------------------
# 制片 review 决策（结构化输出）
# ---------------------------------------------------------------------------
class ProducerReview(BaseModel):
    route: str = Field(description='路由取值: "supervise" | "pass"')
    reason: str = Field(default="", description="决策理由")
    consistency_issues: list[str] = Field(default_factory=list, description="发现的一致性问题")


# ---------------------------------------------------------------------------
# 顶层 State（共享黑板）
# ---------------------------------------------------------------------------
class PipelineState(TypedDict):
    # 输入
    script: str
    director_brief: str

    # 全局设定
    global_setting: GlobalSetting

    # 分镜
    shots: list[ShotPlan]

    # 并行写入字段：用 dict 合并 reducer，按 shot_id 索引
    cinematography_plans: Annotated[dict[str, CinematographyPlan], merge_dicts]
    art_plans: Annotated[dict[str, ArtPlan], merge_dicts]
    performance_plans: Annotated[dict[str, PerformancePlan], merge_dicts]
    sound_plans: Annotated[dict[str, SoundPlan], merge_dicts]

    # 最终提示词
    final_prompts: dict[str, FinalPrompt]

    # 监督反馈
    supervisor_feedback: Optional[SupervisorFeedback]

    # 路由控制
    route: str  # "supervise" | "pass"
    iteration: int
    director_approved: Optional[bool]

    # 导演在各闸门的批注
    director_messages: Annotated[list[str], add]


# 各专家 plans 字段名集合，供测试/工具使用
PARALLEL_PLAN_FIELDS = (
    "cinematography_plans",
    "art_plans",
    "performance_plans",
    "sound_plans",
)

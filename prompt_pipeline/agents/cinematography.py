"""摄影指导：为每个镜头制定视觉方案。"""

from __future__ import annotations

from ..prompts import CINEMATOGRAPHY
from ..state import CinematographyPlan
from .common import make_per_shot_agent_node

cinematography_node = make_per_shot_agent_node(
    node_name="cinematography",
    system_prompt=CINEMATOGRAPHY,
    output_model=CinematographyPlan,
    read_fields=["global_setting", "shots"],
    plan_field="cinematography_plans",
)

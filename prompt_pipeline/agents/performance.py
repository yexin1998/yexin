"""表演指导：把情绪转化为可感知的外部表演。"""

from __future__ import annotations

from ..prompts import PERFORMANCE
from ..state import PerformancePlan
from .common import make_per_shot_agent_node

performance_node = make_per_shot_agent_node(
    node_name="performance",
    system_prompt=PERFORMANCE,
    output_model=PerformancePlan,
    read_fields=["global_setting", "shots"],
    plan_field="performance_plans",
)

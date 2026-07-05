"""美术指导：构建场景物质世界细节。"""

from __future__ import annotations

from ..prompts import ART
from ..state import ArtPlan
from .common import make_per_shot_agent_node

art_node = make_per_shot_agent_node(
    node_name="art",
    system_prompt=ART,
    output_model=ArtPlan,
    read_fields=["global_setting", "shots"],
    plan_field="art_plans",
)

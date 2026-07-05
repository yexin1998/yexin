"""声音设计（后期前置）：为画面预设声音环境。"""

from __future__ import annotations

from ..prompts import SOUND
from ..state import SoundPlan
from .common import make_per_shot_agent_node

sound_node = make_per_shot_agent_node(
    node_name="sound",
    system_prompt=SOUND,
    output_model=SoundPlan,
    read_fields=["global_setting", "shots"],
    plan_field="sound_plans",
)

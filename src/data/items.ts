import type { ItemConfig } from "../types";

// 物品配置
export const ITEMS: ItemConfig[] = [
  // ============ 药材材料 ============
  {
    id: "mat_lingcao",
    name: "灵草",
    type: "material",
    price: 10,
    stackable: true,
    description: "常见灵草，炼丹基础材料。",
  },
  {
    id: "mat_xuezhu",
    name: "血珠草",
    type: "material",
    price: 30,
    stackable: true,
    description: "色赤如血，可入药补气。",
  },
  {
    id: "mat_yincao",
    name: "银蕊草",
    type: "material",
    price: 80,
    stackable: true,
    description: "叶生银纹，筑基期丹药材料。",
  },
  {
    id: "mat_jinsha",
    name: "金砂矿",
    type: "ore",
    price: 200,
    stackable: true,
    description: "蕴含灵气的金砂，炼器与高阶丹药材料。",
  },
  {
    id: "mat_danxin",
    name: "丹心莲",
    type: "material",
    price: 500,
    stackable: true,
    description: "莲心如丹，结丹期与元婴期丹药要材。",
  },
  {
    id: "mat_yaodan",
    name: "妖丹",
    type: "material",
    price: 1000,
    stackable: true,
    description: "妖兽内丹，蕴含精纯灵力，珍稀材料。",
  },
  {
    id: "mat_zhenqi",
    name: "阵旗",
    type: "formation",
    price: 100,
    stackable: true,
    description: "布阵所用之旗，阵法师必备。",
  },
  // ============ 符纸 ============
  {
    id: "mat_fuzhi",
    name: "符纸",
    type: "material",
    price: 20,
    stackable: true,
    description: "绘符载体，符箓师必备。",
  },
  {
    id: "mat_lingmo",
    name: "灵墨",
    type: "material",
    price: 40,
    stackable: true,
    description: "蕴含灵气的墨汁，绘符材料。",
  },
  // ============ 矿石 ============
  {
    id: "mat_xuantie",
    name: "玄铁",
    type: "ore",
    price: 100,
    stackable: true,
    description: "黑色铁矿，炼制法器基础材料。",
  },
];

export const ITEM_MAP: Record<string, ItemConfig> = ITEMS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, ItemConfig>
);

export function getItemName(id: string): string {
  return ITEM_MAP[id]?.name ?? id;
}

export function getItemPrice(id: string): number {
  return ITEM_MAP[id]?.price ?? 0;
}

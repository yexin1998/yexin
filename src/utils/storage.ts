// localStorage 持久化封装
import type { SaveData } from "../types";

const STORAGE_KEY = "cangming_save_v1";
const SAVE_VERSION = 1;

export function saveGame(data: SaveData): boolean {
  try {
    data.version = SAVE_VERSION;
    data.lastSeen = Date.now();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    console.error("存档失败:", e);
    return false;
  }
}

export function loadGame(): SaveData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as SaveData;
    if (!data || !data.player) return null;
    return data;
  } catch (e) {
    console.error("读档失败:", e);
    return null;
  }
}

export function clearSave(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function hasSave(): boolean {
  return localStorage.getItem(STORAGE_KEY) !== null;
}

export { SAVE_VERSION };

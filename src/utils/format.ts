// 格式化工具
export function formatNumber(n: number): string {
  if (n >= 1e8) return (n / 1e8).toFixed(2) + "亿";
  if (n >= 1e4) return (n / 1e4).toFixed(2) + "万";
  if (n >= 1000) return Math.floor(n).toLocaleString("zh-CN");
  return Math.floor(n).toString();
}

export function formatYears(years: number): string {
  if (years >= 100) return `${years.toFixed(0)}年`;
  if (years >= 1) return `${years.toFixed(1)}年`;
  const days = Math.floor(years * 360);
  if (days >= 1) return `${days}日`;
  return "数日";
}

// 游戏日 -> 友好显示
export function formatGameDay(day: number): string {
  const years = Math.floor(day / 360);
  const remainDays = day % 360;
  const months = Math.floor(remainDays / 30);
  const days = remainDays % 30;
  if (years > 0) return `${years}年${months}月${days}日`;
  if (months > 0) return `${months}月${days}日`;
  return `${days}日`;
}

// 现实秒数 -> 友好显示（用于离线时间）
export function formatRealDuration(seconds: number): string {
  if (seconds < 60) return `${Math.floor(seconds)}秒`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}分钟`;
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  return `${hours}小时${mins}分钟`;
}

export function formatPercent(n: number, digits = 0): string {
  return `${(n * 100).toFixed(digits)}%`;
}

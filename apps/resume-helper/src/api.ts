// 生产环境通过 VITE_API_BASE 环境变量指向线上后端域名；
// 开发环境留空，走 Vite 代理（vite.config.ts 里的 server.proxy）
const API_BASE = import.meta.env.VITE_API_BASE ?? "";

export function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

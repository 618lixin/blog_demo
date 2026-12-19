// 部署到子路径（GitHub Pages 项目站点）时，站内根路径统一通过这里拼接 base
const base = import.meta.env.BASE_URL.replace(/\/$/, '');

export function withBase(path: string): string {
  return `${base}${path}`;
}

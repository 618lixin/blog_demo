# WAHAHA.BLOG

一个带有「月之暗面」气质的科幻像素风个人博客，使用 [Astro](https://astro.build) 构建。

## 视觉风格

- **纯黑底 + 单色灰阶**：整站只用黑、白、灰，没有第二种颜色
- **像素字体**：开源的 [Fusion Pixel 12px Monospaced](https://github.com/TakWolf/fusion-pixel-font)，中文与等宽英文共用同一套像素网格
- **实时抖动画布**：首页的月球、星环、星云与流星由 `Canvas` 通过 Bayer 4×4 有序抖动（ordered dithering）实时渲染，约 14 fps
- **CRT 扫描线**：全局一层极淡的扫描线与暗角
- **复古交互**：列表悬停反色、标签筛选、阅读进度条、代码复制按钮、像素箭头光标

## 快速开始

```bash
npm install
npm run dev       # 本地开发 http://localhost:4321/blog_demo/
npm run build     # 构建静态站点到 dist/
npm run preview   # 预览构建结果
```

## 写一篇新文章

在 `src/content/blog/` 下新建 Markdown 文件，例如 `2026-12-25-my-new-post.md`：

```md
---
title: "文章标题"
description: "文章摘要，会显示在列表和 SEO 描述里"
pubDate: 2026-12-25
tags: ["随笔", "前端"]
featured: false
draft: false
---

正文从这里开始，支持标题、列表、引用、表格、代码块等 Markdown 语法。
```

保存后列表、归档、标签、RSS 和首页统计会自动更新。

## 目录结构

```
├── .github/workflows/deploy.yml  # 推送到 main 自动部署到 GitHub Pages
├── astro.config.mjs          # Astro 配置（site/base、单色代码高亮主题）
├── public/
│   └── favicon.svg           # 像素月牙图标
└── src/
    ├── components/
    │   ├── Header.astro      # 固定顶栏与像素 Logo
    │   ├── Footer.astro      # 页脚
    │   ├── HeroCanvas.astro  # 首屏画布挂载点
    │   ├── PostRow.astro     # 文章列表行
    │   └── Ticker.astro      # 跑马灯
    ├── content/
    │   └── blog/             # 文章（Markdown）
    ├── content.config.ts     # 内容集合 schema
    ├── layouts/BaseLayout.astro
    ├── pages/
    │   ├── index.astro       # 首页（像素月球首屏）
    │   ├── blog/index.astro  # 日志归档 + 标签筛选
    │   ├── blog/[...slug].astro
    │   ├── about.astro       # 关于
    │   ├── 404.astro
    │   └── rss.xml.js        # RSS 订阅
    ├── scripts/hero-scene.ts # 抖动像素场景渲染器
    ├── styles/global.css     # 设计令牌与正文样式
    └── utils/
        ├── posts.ts          # 文章工具函数（排序、字数、标签…）
        └── url.ts            # withBase()：给站内链接拼上部署 base
```

## 部署到 GitHub Pages

本项目已按 GitHub Pages 项目站点配置好，站点地址为 `https://618lixin.github.io/blog_demo/`：

- `astro.config.mjs` 里设置了 `site: 'https://618lixin.github.io'` 和 `base: '/blog_demo'`
- 站内所有绝对链接都经过 `src/utils/url.ts` 的 `withBase()` 拼上 base，改仓库名时只需改 `base`
- `.github/workflows/deploy.yml` 会在推送到 `main` 分支时自动构建并发布

首次部署步骤：

```bash
cd D:\AI电脑\workshop\blog
git init
git add .
git commit -m "init blog"
git branch -M main
git remote add origin https://github.com/618lixin/blog_demo.git
git push -u origin main
```

然后到 GitHub 仓库的 **Settings → Pages**，把 **Source** 设为 **GitHub Actions**（只需设置一次）。之后每次 `git push` 都会自动重新部署，访问 `https://618lixin.github.io/blog_demo/` 即可。

> 如果仓库根目录不是 `blog` 文件夹而是整个 `workshop`，在 `deploy.yml` 的 `withastro/action@v6` 下加两行 `with:` + `path: blog`，并把 `site`/`base` 换成对应的仓库名。

## 部署前要改的地方

- `astro.config.mjs` 中的 `site` / `base`：改用其他仓库或自定义域名时同步修改（自定义域名时去掉 `base`）
- `src/components/Footer.astro` 与 `src/pages/about.astro` 中的 GitHub / 邮箱占位链接
- `src/pages/404.astro`、`src/pages/index.astro`、`src/content/blog/` 中的个人文案

构建产物是纯静态文件，也可以直接部署到 Vercel、Netlify、Cloudflare Pages 等任意静态托管。

# Murasame's Blog · Liquid Glass

独立的 React 19 / TypeScript / Tailwind CSS 4 静态博客。Vite 打包，构建时生成各路径的完整 HTML；正文、目录、导航、文章索引无需 JavaScript 也可阅读。搜索、筛选、日夜模式和 WebGL2 玻璃效果由客户端增强。

## 本地运行

建议 Node.js 22.12+ 或 24 LTS（已在 24.11.1 测试）。在仓库根目录执行：

```sh
npm ci
npm run dev
```

- `npm test`：类型检查、构建并校验所有静态 HTML 的站内链接、图片、锚点及订阅条目。不检查外站可用性。
- `npm run test:browser`：构建后使用本机 Edge 运行桌面与手机回归测试。可设置环境变量 `BROWSER_CHANNEL=chrome`。测试使用本地临时预览服务，不访问外部友链头像。
- `npm run build`：输出 `dist/`。用 `npm run preview` 预览产物，不要使用 file:// 打开。
- 部署到域名根路径，发布 **dist 目录内所有文件**（包括下划线开头的目录），启用目录索引和自定义 404.html。无需 Node 运行时，不要将所有请求重写至首页。RSS 为 /rss.xml，站点地图为 /sitemap.xml。

### Cloudflare Workers 静态部署

- 根目录使用仓库根目录。构建命令 `pnpm run build`，部署命令 `npx wrangler deploy`。仓库中的 wrangler.jsonc 已为 lsrl-blog-liquidglass 指定 ./dist 作为静态资源目录，无需自动配置 Vite、二次构建或另写 Worker 入口。
- 保留目录索引和独立 404 页面。不要使用 SPA 回退，文章链接应直接返回预渲染的文章 HTML。
- 本地构建后可用 `npx wrangler deploy --dry-run` 做不上传的打包检查。

## 维护内容

- `src/model.ts`：站名、域名、社交入口和授权方式。当前域名为 https://blog.shirayukinoa.top 。主页配置邮箱与联系页邮箱按作者原文分别保留。
- `src/content/posts/`：在任意分类目录新增 Markdown。文件名和目录转为小写 URL，例如 LinuxServer/Swap.md 对应 /posts/linuxserver/swap/。修改文件名会改变外链。
- `src/content/spec/`：关于、联系、友链申请和赞助说明；`src/friends.json` 和 `src/donate.json` 是对应名单。当前新仓库没有配置远端，友链申请仍指向原文指定的仓库，发布后可改 friends.md 的 repo 值。
- `public/`：原始图片目录的大小写需保持一致。正文请用如 /Authentik/Ak-1.png 的根路径。头像使用 /images/Murasame.jpg，并为旧友链保留一个历史 WebP 路径。第三方头像仍由各站托管，加载失败显示名字首字符。
- 站内搜索快捷键：Ctrl/⌘ + K，按标题、标签、分类、摘要或页面名查找。视图、日夜模式、文章字号偏好仅保存在当前浏览器中。
- 导航可点击、拖动或用左右键选择。页面首次加载后，站内链接与搜索共用同文档导航：读取目标静态 HTML、缓存已访问页面、更新标题和元数据，再切换主体。浏览器不支持视图过渡或开启减少动态效果时，仍可正常切页。没有脚本时链接照常打开。
- 宽屏文章页左侧提供字号、复制链接和上下跳转，右侧显示跟随目录。窄屏工具移至正文上方，目录可折叠。滑动导航底座和两种目录均使用原版 GlassLayer，与正文分开折射。文章、归档和独立页面共用视口大小的玻璃层，向上下各多绘制 52px，不随文章长度分配纹理。文章与友链页使用原版 GlassActionButton；复制需要 HTTPS 或 localhost 和浏览器剪贴板权限。
- 顶栏右侧的波纹图标（「通透一下」）从按钮中心触发原版 Sweep；复制链接和复制本站信息在剪贴板写入成功后也会绽放。需要支持 WebGL 和 View Transitions 的浏览器，开启「减少动态效果」时不会播放，复制操作仍可用。波纹不切页、不改主题。
- 每个标签页首次直接打开首页时，GlassSlideToConfirm 自动滑动。等待壁纸、首屏图片和字体就绪后，由滑块终点触发 Sweep。8 秒超时放行；直达文章、指定锚点、开启减少动态效果、禁用脚本时均不阻塞内容。
- 首次随系统外观，点击右上角月亮 / 太阳可手动覆盖；刷新前读取浏览器的 theme 偏好，避免深色首屏闪白。

文章示例：

```md
---
title: 我的文章
published: 2026-08-01
description: ''
image: ''
tags: [Linux]
category: Linux
draft: false
---

## 第一节

正文
```

留空的摘要和封面按正文首段、路径主题自动选取。需要自选题图时将 image 设为 / 开头的公开图片路径。支持 GitHub 提示块、容器提示、仓库指令和 HTML。只构建可信的作者内容，尤其要在合并外部 PR 前审查原始 HTML 和脚本。

## 视觉资源

- [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass/tree/c2c438c7a2ae5ddd222a0e75cebf70731af06c9c/src/components/liquid-glass) 按原样放在 src/components/liquid-glass，遵守 LICENSE.liquid-glass。@ui-sdk/core 和 @ui-sdk/react 固定在 0.1.0-beta.13。主题代码与组件库分离。
- 文章插图是本主题离线渲染的七组 3D 模型，保存在 public/art，不依赖在线生成服务。头像、横幅、文章和赞助图片沿用作者资源。
- 单张丛雨壁纸：[Zerochan #2063422](https://www.zerochan.net/2063422)（该页标注为 Yuzusoft，《千恋＊万花》）。1920×1080，转为本地 public/art/murasame.webp，日夜共用，不从第三方站点热链。图片权利归原权利方，来源页面不代表公开转载授权，请在发布前确认使用许可，或替换为自己有权使用的同名文件。

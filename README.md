# Flick Hut

开放的影视搜索与播放站。直接进入即可找片、选集和续播。

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## 片库与视频源

- 首页、搜索结果、观看历史和收藏都可直接打开播放器。旧详情链接也会打开对应影片。影片开始播放时即建立观看记录。
- 游客的收藏和历史保存在当前浏览器。旧账号可在「我的片库」找回自己的云端数据。部署配置见 [DEPLOYMENT.md](DEPLOYMENT.md)。
- CMS 片源在 `config.json` 中维护。`manualOnly` 线路可手动搜索，已有影片直链仍可使用。
- 首页首屏收录 Blender Foundation 的开放电影。播放器的「资源」页签提供影片与剧照的来源和许可链接。

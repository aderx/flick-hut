# 访客使用与 Vercel 部署

## 方案

游客可直接找片、播放、收藏和续播。游客片库保存在本浏览器，换设备会有独立片库。

旧账号使用环境变量中的预设名单，不提供注册、找回密码或后台。密码用 Node.js scrypt 加盐哈希；登录后签发 30 天的 HttpOnly 签名 Cookie。改密码或移除账号后，在新部署中旧会话会失效；旧部署拥有旧环境变量，需要一并停用才可完整撤销其访问。

收藏和观看历史使用 Upstash Redis 的 HTTPS REST API，无 ORM、数据表迁移或额外 SDK。每个账号最多 200 部收藏、最近 100 部观看记录。历史包含最近一集和进度；手机与电脑使用同一个账号即可读到同一份数据。播放器首次真正播放时立即记录，之后约每 30 秒及暂停、结束、离开时同步。待提交的进度保存在对应账号的浏览器缓存，恢复联网或下次打开时重试。

## 旧账号的可选云端同步

在 Vercel 为本项目连接一个 Upstash Redis；使用 REST URL 和读写 Token，不要使用只读 Token。填写以下**服务端变量**，不要加 `NEXT_PUBLIC_`：

| 变量                       | 值                             |
| -------------------------- | ------------------------------ |
| `UPSTASH_REDIS_REST_URL`   | Upstash HTTPS REST 地址        |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash REST 读写 Token        |
| `FLICK_SESSION_SECRET`     | 至少 32 字符的随机密钥         |
| `FLICK_USERS`              | 账号 JSON 数组，示例结构见下文 |

也支持 Vercel 集成提供的 `KV_REST_API_URL` / `KV_REST_API_TOKEN`。游客使用无需配置这些变量。原账号可以从「我的片库」取回历史和收藏。

生成会话密钥（仅在自己的终端执行，将输出粘贴到 Vercel）：

```sh
node -e 'console.log(require("node:crypto").randomBytes(32).toString("hex"))'
```

为每个人生成不同账号，在终端运行下面的命令并输入密码，密码不会回显或进入命令行历史：

```sh
node scripts/create-user.mjs alice
node scripts/create-user.mjs bob
```

将输出对象组成数组，作为 `FLICK_USERS` 的值：

```json
[
  { "username": "alice", "passwordHash": "生成脚本输出的值" },
  { "username": "bob", "passwordHash": "生成脚本输出的值" }
]
```

本地运行时放在被 Git 忽略的 `.env.local`；不要提交密钥、账号哈希或真实数据。账号名称应保持稳定，重命名会使用新的片库命名空间。

配置完成后部署或重新部署。浏览与播放对游客开放。云端片库接口校验原账号的签名会话。资源平台配置通过版本发布更新。登录按来源 IP 每 15 分钟最多 20 次请求（包括成功请求），状态保存在 KV。多人共用同一出口 IP 时共享该限制。

## 部署后验收

1. 游客可访问首页、搜索和片库。旧详情链接会打开对应影片的播放器。资源列表可公开读取，云端片库 API 对游客返回 401。
2. Alice 收藏一部片，换一台设备登录 Alice，应能看到该收藏。
3. 从首页或搜索结果打开播放器。影片开始播放后应立即出现观看历史，仅打开弹窗并保持未播放时应无记录。旧账号换设备可恢复已同步的集数和进度。
4. Bob 的收藏和历史应为空；不能通过提交用户名参数访问 Alice 的记录。
5. 退出后受保护接口返回 401；同站点登录后可重新进入。
6. KV 连接失败时应提示同步失败，不显示虚假的成功状态。

## 使用边界

游客收藏和历史保存在本机。旧账号使用独立的搜索、逐集进度和待同步缓存。云端收藏在写入确认后更新。清空历史会删除该账号云端观看记录，操作前页面会确认。

无需自建数据库服务，但 Upstash 仍是一份托管数据库，应保管密钥。是否收费取决于选择的套餐和实际调用量；部署前在控制台查看额度。不将套餐价格硬编码在项目文档中。

没有把 Vercel 文件系统用于运行时存储。需要通过部署平台关闭旧部署或更新环境变量才能完整撤销旧凭据。

官方资料：[Upstash REST API](https://upstash.com/docs/redis/features/restapi)、[Vercel Redis 集成](https://vercel.com/docs/redis)、[Vercel 环境变量](https://vercel.com/docs/environment-variables)。

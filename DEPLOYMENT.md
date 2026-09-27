# 私人使用与 Vercel 部署

## 方案

账号使用环境变量中的预设名单，不提供注册、找回密码或后台。密码用 Node.js scrypt 加盐哈希；登录后签发 30 天的 HttpOnly 签名 Cookie。改密码或移除账号后，在新部署中旧会话会失效；旧部署拥有旧环境变量，需要一并停用才可完整撤销其访问。

收藏和观看历史使用 Upstash Redis 的 HTTPS REST API，无 ORM、数据表迁移或额外 SDK。每个账号最多 200 部收藏、最近 100 部观看记录。历史包含最近一集和进度；手机与电脑使用同一个账号即可读到同一份数据。每约 30 秒及暂停、离开时尝试同步；同一影片多个设备同时播放时，以最后保存的记录为准。关闭浏览器瞬间的网络请求不能保证送达，最坏会回退到最近一次成功同步的进度。

## 配置环境变量

在 Vercel 为本项目连接一个 Upstash Redis；使用 REST URL 和读写 Token，不要使用只读 Token。填写以下**服务端变量**，不要加 `NEXT_PUBLIC_`：

| 变量 | 值 |
| --- | --- |
| `UPSTASH_REDIS_REST_URL` | Upstash HTTPS REST 地址 |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash REST 读写 Token |
| `FLICK_SESSION_SECRET` | 至少 32 字符的随机密钥 |
| `FLICK_USERS` | 账号 JSON 数组，示例结构见下文 |

也支持 Vercel 集成提供的 `KV_REST_API_URL` / `KV_REST_API_TOKEN`。缺少配置时登录返回不可用，不会默认为公开网站。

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

配置完成后部署或重新部署。主页、播放页、片库及其 API 都检查登录；配置写接口已经关闭，资源平台配置通过版本发布更新。登录按来源 IP 每 15 分钟最多 20 次请求（包括成功请求），状态保存在 KV。多人共用同一出口 IP 时共享该限制。

## 部署后验收

1. 未登录访问 `/`、`/detail`、`/library` 应跳转登录；`/api/config`、`/api/library` 返回 401，搜索和详情 API 的 POST 同样需要登录。
2. Alice 收藏一部片，换一台设备登录 Alice，应能看到该收藏。
3. 播放 30 秒以上并暂停，另一台设备从历史继续，应恢复集数和最近同步进度。
4. Bob 的收藏和历史应为空；不能通过提交用户名参数访问 Alice 的记录。
5. 退出后受保护接口返回 401；同站点登录后可重新进入。
6. KV 连接失败时应提示同步失败，不显示虚假的成功状态。

## 使用边界

浏览器本地保留当前账号的最近搜索与每集进度缓存；这不是另一份云端片库。收藏只在云端写入成功后更新按钮状态。清空历史会删除该账号云端观看记录，操作前页面会确认。

无需自建数据库服务，但 Upstash 仍是一份托管数据库，应保管密钥。是否收费取决于选择的套餐和实际调用量；部署前在控制台查看额度。不将套餐价格硬编码在项目文档中。

没有把 Vercel 文件系统用于运行时存储。需要通过部署平台关闭旧部署或更新环境变量才能完整撤销旧凭据。

官方资料：[Upstash REST API](https://upstash.com/docs/redis/features/restapi)、[Vercel Redis 集成](https://vercel.com/docs/redis)、[Vercel 环境变量](https://vercel.com/docs/environment-variables)。

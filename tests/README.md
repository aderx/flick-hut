# 账号与片库验证

使用 Node.js 内置测试运行器、项目已有 TypeScript 和本机 Redis。测试将 TypeScript 载入独立模块环境，模拟 Next.js Cookie 上下文；真实执行 Redis Lua 脚本。REST 传输适配器只拦截 `https://flick-test.invalid`，转换到指定 Unix socket，未模拟 Redis 的实际存储行为。

仅在独立测试实例执行，不能指向真实 KV。测试账号由随机密码和随机会话密钥生成；会写入并移除 `test-alice`、`test-bob` 的测试记录。

终端 1：

```sh
mkdir -p /tmp/flick-kv-test
redis-server --port 0 --unixsocket /tmp/flick-kv-test/redis.sock --unixsocketperm 700 --save '' --appendonly no --dir /tmp/flick-kv-test
```

终端 2，在项目目录：

```sh
FLICK_TEST_REDIS_SOCKET=/tmp/flick-kv-test/redis.sock \
UPSTASH_REDIS_REST_URL=https://flick-test.invalid \
UPSTASH_REDIS_REST_TOKEN=test-fixture-only \
node --require ./tests/redis-fetch.cjs --test tests/account-library.cjs
```

结束后在终端 1 按 Ctrl-C 停止该测试实例。适配器仅用于测试，不能配置到 Vercel 或生产启动命令。

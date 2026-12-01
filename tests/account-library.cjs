const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, existsSync } = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");
const { randomBytes, scryptSync } = require("node:crypto");
if (process.env.UPSTASH_REDIS_REST_URL !== "https://flick-test.invalid")
  throw new Error(
    "Use the isolated Redis test adapter, never a production KV URL"
  );
const cache = new Map();
let cookie;
function load(file) {
  file = path.resolve(file);
  if (cache.has(file)) return cache.get(file).exports;
  const mod = new Module(file, module);
  mod.filename = file;
  mod.paths = Module._nodeModulePaths(path.dirname(file));
  cache.set(file, mod);
  mod.require = (id) => {
    if (id === "server-only") return {};
    if (id === "next/headers")
      return {
        cookies: async () => ({
          get: () => (cookie ? { value: cookie } : undefined),
        }),
      };
    if (id === "next/navigation")
      return {
        redirect: () => {
          throw new Error("redirect");
        },
      };
    if (id.startsWith("@/") || id.startsWith(".")) {
      const base = id.startsWith("@/")
        ? path.resolve("src", id.slice(2))
        : path.resolve(path.dirname(file), id);
      const target = [base, base + ".ts", base + ".tsx"].find((f) =>
        existsSync(f)
      );
      if (target) return load(target);
    }
    return module.require(id);
  };
  mod._compile(
    ts.transpileModule(readFileSync(file, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    }).outputText,
    file
  );
  return mod.exports;
}
const password = randomBytes(20).toString("hex");
const makeUser = (username) => {
  const salt = randomBytes(16).toString("hex");
  return {
    username,
    passwordHash: `${salt}:${scryptSync(password, salt, 64).toString("hex")}`,
  };
};
const alice = makeUser("test-alice"),
  bob = makeUser("test-bob");
process.env.FLICK_USERS = JSON.stringify([alice, bob]);
process.env.FLICK_SESSION_SECRET = randomBytes(32).toString("hex");
const auth = load("src/lib/auth.ts");
const server = load("src/features/library/server.ts");
const routes = load("src/app/api/library/route.ts");
const login = load("src/app/api/auth/login/route.ts");
const logout = load("src/app/api/auth/logout/route.ts");
const { redis } = load("src/lib/kv.ts");
const movie = {
  id: "test:1",
  platformCode: "test",
  videoId: 1,
  title: "测试影片",
  poster: "",
  platformName: "测试平台",
  year: "2026",
};
const req = (body, origin = "https://flick.test") =>
  new Request("https://flick.test/api/library", {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

test("账号认证、签名、过期和撤销", async () => {
  assert.equal(
    (await auth.verifyCredentials(alice.username, password)).username,
    alice.username
  );
  assert.equal(await auth.verifyCredentials(alice.username, "wrong"), null);
  assert.equal(await auth.verifyCredentials("missing", password), null);
  const token = auth.createSessionToken(alice);
  assert.deepEqual(auth.verifySessionToken(token), {
    username: alice.username,
  });
  assert.equal(auth.verifySessionToken(token + "x"), null);
  assert.equal(
    auth.verifySessionToken(
      auth.createSessionToken(alice, Date.now() - 31 * 86400000)
    ),
    null
  );
  process.env.FLICK_USERS = JSON.stringify([makeUser(alice.username), bob]);
  assert.equal(auth.verifySessionToken(token), null);
  process.env.FLICK_USERS = JSON.stringify([alice, bob]);
});
test("游客可搜索与播放，云端片库仍需登录", async () => {
  assert.equal(
    auth.isSameOrigin(
      new Request("http://localhost:3000/api/auth/login", {
        headers: { origin: "http://127.0.0.1:3000", host: "127.0.0.1:3000" },
      })
    ),
    true
  );
  assert.equal(
    auth.isSameOrigin(
      new Request("http://localhost:3000/api/auth/login", {
        headers: { origin: "http://evil.test", host: "127.0.0.1:3000" },
      })
    ),
    false
  );
  cookie = undefined;
  assert.equal((await routes.GET()).status, 401);
  assert.equal((await routes.POST(req({}))).status, 401);
  const search = load("src/app/api/search/route.ts");
  const detail = load("src/app/api/detail/route.ts");
  const query = { keyword: "Sintel", platformCodeList: ["blender"] };
  assert.equal(
    (await search.POST(req(query, "https://evil.test"))).status,
    403
  );
  const found = await (await search.POST(req(query))).json();
  assert.deepEqual(
    found.searchList.map((item) => item.vod_id),
    [2]
  );
  const selection = { platformCode: "blender", videoId: "2" };
  assert.equal(
    (await detail.POST(req(selection, "https://evil.test"))).status,
    403
  );
  assert.equal(
    (await (await detail.POST(req(selection))).json()).videoInfo.vod_name,
    "辛特尔"
  );
  const config = load("src/app/api/config/route.ts");
  assert.equal((await config.GET()).status, 200);
  assert.equal(config.POST, undefined);
  assert.equal((await login.POST(req({}, "https://evil.test"))).status, 403);
  assert.equal((await logout.POST(req({}, "https://evil.test"))).status, 403);
  cookie = auth.createSessionToken(alice);
  assert.equal((await routes.POST(req({}, "https://evil.test"))).status, 403);
});
test("真实 Redis：收藏按登录账号隔离，客户端用户名不能越权", async () => {
  await server.removeEntry(alice.username, "favorites");
  await server.removeEntry(bob.username, "favorites");
  cookie = auth.createSessionToken(alice);
  assert.equal(
    (
      await routes.POST(
        req({
          collection: "favorites",
          action: "save",
          entry: movie,
          username: bob.username,
        })
      )
    ).status,
    200
  );
  assert.equal(
    (await server.readCollection(alice.username, "favorites")).length,
    1
  );
  assert.equal(
    (await server.readCollection(bob.username, "favorites")).length,
    0
  );
  cookie = auth.createSessionToken(bob);
  assert.equal((await (await routes.GET()).json()).favorites.length, 0);
  cookie = auth.createSessionToken(alice);
  assert.equal(
    (
      await routes.POST(
        req({ collection: "favorites", action: "remove", id: movie.id })
      )
    ).status,
    200
  );
  assert.equal(
    (await server.readCollection(alice.username, "favorites")).length,
    0
  );
});
test("真实 Redis：旧进度不覆盖新进度；历史保留100部；清空生效", async () => {
  await server.removeEntry(alice.username, "history");
  const entry = {
    ...movie,
    episodeIndex: 2,
    episodeName: "第3集",
    position: 120,
    duration: 1200,
    updatedAt: Date.now(),
  };
  assert.ok(server.validateEntry(entry, "history"));
  assert.equal(
    server.validateEntry({ ...entry, position: -1 }, "history"),
    null
  );
  await server.saveEntry(alice.username, "history", entry);
  await server.saveEntry(alice.username, "history", {
    ...entry,
    position: 5,
    updatedAt: entry.updatedAt - 1,
  });
  assert.equal(
    (await server.readCollection(alice.username, "history"))[0].position,
    120
  );
  for (let i = 2; i <= 102; i++)
    await server.saveEntry(alice.username, "history", {
      ...entry,
      id: `test:${i}`,
      videoId: i,
      updatedAt: entry.updatedAt + i,
    });
  const entries = await server.readCollection(alice.username, "history");
  assert.equal(entries.length, 100);
  assert.equal(entries[0].videoId, 102);
  cookie = auth.createSessionToken(alice);
  assert.equal(
    (await routes.POST(req({ collection: "history", action: "clear" }))).status,
    200
  );
  assert.equal(
    (await server.readCollection(alice.username, "history")).length,
    0
  );
});
test("登录会话 Cookie、限流、无效数据和 KV 异常", async () => {
  const response = await login.POST(
    req({ username: alice.username, password })
  );
  assert.equal(response.status, 200);
  assert.match(response.headers.get("set-cookie"), /HttpOnly/i);
  assert.match(response.headers.get("set-cookie"), /SameSite=lax/i);
  cookie = auth.createSessionToken(alice);
  assert.equal(
    (
      await routes.POST(
        req({
          collection: "favorites",
          action: "save",
          entry: { ...movie, poster: "javascript:alert(1)" },
        })
      )
    ).status,
    400
  );
  const { createHash } = require("node:crypto");
  const key = `flick:login:${createHash("sha256")
    .update("local")
    .digest("hex")}`;
  await redis(["SET", key, 20]);
  assert.equal(
    (await login.POST(req({ username: alice.username, password }))).status,
    429
  );
  await redis(["DEL", key]);
  const old = process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.KV_REST_API_TOKEN;
  assert.equal((await routes.GET()).status, 503);
  process.env.UPSTASH_REDIS_REST_TOKEN = old;
});

test("同一片源选择完整的直播放集，保留签名地址和旧集序", () => {
  const { parseVodData } = load("src/lib/service/parse-vod-data.ts");
  const { getVodUrl } = load("src/lib/service/get-vod-url.ts");
  const row = {
    vod_id: "42",
    vod_name: "两集影片",
    vod_pic: "",
    vod_play_from: "网页$$$m3u8",
    vod_play_url:
      "正片$https://video.example/player.html?file=test.m3u8$$$上$https://video.example/1.m3u8?sig=a$b#下$https://video.example/2",
  };
  const [movie] = parseVodData("片源", "cms", [row, row]);
  assert.deepEqual(movie.source, [
    { name: "上", url: "https://video.example/1.m3u8?sig=a$b", type: "m3u8" },
    { name: "下", url: "https://video.example/2", type: "m3u8" },
  ]);
  assert.equal(movie.vod_id, 42);
  assert.equal(parseVodData("片源", "cms", [row, row]).length, 1);
  const url = new URL(
    getVodUrl("https://video.example/api?format=json", { keyword: "A&B #1" })
  );
  assert.equal(url.searchParams.get("wd"), "A&B #1");
  assert.equal(url.searchParams.get("format"), "json");
});

test("首帧可保存零秒，旧集进度和账号缓存彼此独立", () => {
  const { latestHistory, guestKey, pendingPrefix } = load(
    "src/features/library/browser-library.ts"
  );
  const first = {
    ...movie,
    episodeIndex: 0,
    episodeName: "上",
    position: 0,
    duration: 0,
    updatedAt: Date.now(),
  };
  const second = {
    ...first,
    episodeIndex: 1,
    episodeName: "下",
    updatedAt: first.updatedAt + 1,
  };
  assert.ok(server.validateEntry(first, "history"));
  assert.deepEqual(latestHistory([], first), [first]);
  assert.deepEqual(latestHistory([second], first), [second]);
  assert.deepEqual(latestHistory([first], second), [second]);
  assert.notEqual(guestKey("history"), pendingPrefix("guest"));
  assert.notEqual(pendingPrefix("guest"), pendingPrefix("another"));
});

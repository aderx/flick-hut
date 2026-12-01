"use client";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { Eye, EyeOff, LoaderCircle, LogIn } from "lucide-react";

export function LoginClient() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
        signal: AbortSignal.timeout(15000),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "登录失败");
      window.location.assign("/library");
    } catch (cause) {
      setError(
        cause instanceof Error && cause.name !== "TimeoutError"
          ? cause.message
          : "连接超时，请重试"
      );
      setPending(false);
    }
  };
  return (
    <main className="cinema-page items-center justify-center px-5 py-16">
      <div className="tech-panel w-full max-w-sm rounded-3xl border border-cyan-200/15 p-7 sm:p-9">
        <h1 className="mb-2 text-2xl font-bold">取回旧账号片库</h1>
        <p className="mb-6 text-sm leading-6 text-zinc-400">
          输入原账号即可读取云端收藏和观看记录。
        </p>
        <form onSubmit={submit} className="space-y-5">
          <label className="block text-xs text-zinc-400">
            账号
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoComplete="username"
              maxLength={32}
              autoCapitalize="none"
              spellCheck={false}
              className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-black/20 px-4 text-sm text-white focus:border-cyan-300/50 focus:ring-2 focus:ring-cyan-300/10"
            />
          </label>
          <label className="block text-xs text-zinc-400">
            密码
            <span className="relative mt-2 block">
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                maxLength={256}
                className="h-12 w-full rounded-xl border border-white/10 bg-black/20 pl-4 pr-12 text-sm text-white focus:border-cyan-300/50 focus:ring-2 focus:ring-cyan-300/10"
              />
              <button
                type="button"
                onClick={() => setVisible(!visible)}
                aria-label={visible ? "隐藏密码" : "显示密码"}
                className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-zinc-500"
              >
                {visible ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </span>
          </label>
          {error && (
            <p role="alert" className="text-xs leading-6 text-rose-300">
              {error}
            </p>
          )}
          <button
            disabled={pending || !username.trim() || !password}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-300 text-sm font-semibold text-slate-950 shadow-[0_0_25px_#22d3ee20] transition hover:bg-cyan-200 disabled:opacity-40"
          >
            {pending ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <LogIn className="size-4" />
            )}
            {pending ? "正在读取" : "打开云端片库"}
          </button>
        </form>
        <Link
          href="/"
          className="mt-5 block text-center text-sm text-zinc-400 hover:text-white"
        >
          直接进入放映厅
        </Link>
      </div>
    </main>
  );
}

"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Search, UserRound } from "lucide-react";
import { ReactNode, useRef, useState } from "react";
import { toast } from "sonner";
import { useLibrary } from "@/features/library/LibraryProvider";

export function Header({ search }: { search?: ReactNode }) {
  const pathname = usePathname();
  const { username, error, refresh } = useLibrary();
  const [pending, setPending] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountTrigger = useRef<HTMLButtonElement>(null);
  return (
    <header className="relative z-10 border-b border-cyan-200/10 bg-black/15 backdrop-blur-xl">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-cyan-300 focus:px-4 focus:py-2 focus:text-zinc-950"
      >
        跳到主要内容
      </a>
      <div className="relative mx-auto flex min-h-20 max-w-none items-center justify-between gap-3 px-6 sm:px-[5vw]">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5"
          aria-label="Flick Hut 首页"
        >
          <span className="flex size-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-[#c8e8df]">
            <svg viewBox="0 0 32 32" className="size-6" fill="none" aria-hidden="true"><path d="M7 6h12l6 6v14H7z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="m13 11 9 5-9 5z" fill="currentColor" /></svg>
          </span>
          <span className="hidden text-base font-semibold tracking-tight text-zinc-100 min-[400px]:inline">
            flick<span className="font-normal text-zinc-400">hut</span>
            <span className="text-cyan-300">.</span>
          </span>
        </Link>
        {!search && <nav aria-label="主导航" className="flex items-center gap-1 sm:gap-3">
          {[
            { href: "/", label: "发现", Icon: Search },
          ].map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              className={`flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-xs transition hover:bg-cyan-300/5 hover:text-cyan-200 sm:px-3 ${
                pathname === "/" && href === "/"
                  ? "text-cyan-200"
                  : "text-zinc-400"
              }`}
            >
              <Icon className="size-4" />
              {label}
            </Link>
          ))}
        </nav>}
        {search && <div className="absolute left-1/2 -translate-x-1/2">{search}</div>}
        <div className="relative ml-auto" onMouseEnter={() => setAccountOpen(true)} onMouseLeave={() => setAccountOpen(false)} onFocus={() => setAccountOpen(true)} onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setAccountOpen(false);
        }} onKeyDown={(event) => {
          if (event.key === "Escape") { event.stopPropagation(); accountTrigger.current?.focus(); setAccountOpen(false); }
        }}>
          <button ref={accountTrigger} type="button" aria-label={`${username} 的账户菜单`} aria-expanded={accountOpen} aria-controls="account-options" onClick={() => setAccountOpen(true)}
            className="flex min-h-10 items-center gap-2 rounded-lg px-2 text-xs text-zinc-300 transition hover:text-cyan-200">
            <UserRound className="size-4 shrink-0" />
            <span className="max-w-14 truncate sm:max-w-28" title={username || ""}>{username}</span>
          </button>
          {accountOpen && <div className="absolute right-0 top-full z-40 w-40 pt-2">
            <nav id="account-options" aria-label="账户操作" className="rounded-xl border border-white/10 bg-[#10151e]/95 p-1.5 text-xs text-zinc-300 shadow-xl shadow-black/30 backdrop-blur-xl">
              <Link href="/library" aria-current={pathname === "/library" ? "page" : undefined} onClick={() => setAccountOpen(false)} className="flex min-h-10 items-center gap-2.5 rounded-lg px-3 transition hover:bg-white/5 hover:text-white"><UserRound className="size-3.5" />个人中心</Link>
              <button type="button" disabled={pending} onClick={async () => {
                setPending(true);
                try {
                  const response = await fetch("/api/auth/logout", { method: "POST" });
                  if (!response.ok) throw new Error();
                  window.location.assign("/login");
                } catch {
                  toast.error("退出失败，请重试");
                  setPending(false);
                }
              }} className="flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left transition hover:bg-white/5 hover:text-white disabled:opacity-40"><LogOut className="size-3.5" />登出</button>
            </nav>
          </div>}
        </div>
      </div>
      {error && (
        <div
          role="status"
          className="border-t border-amber-300/10 px-4 py-2 text-center text-xs text-amber-200"
        >
          {error}{" "}
          <button type="button" onClick={refresh} className="ml-2 underline">
            重试
          </button>
        </div>
      )}
    </header>
  );
}

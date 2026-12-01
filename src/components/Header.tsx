"use client";
import * as Popover from "@radix-ui/react-popover";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Aperture,
  ChevronDown,
  Clock3,
  LogOut,
  Search,
  Star,
  UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useLibrary } from "@/features/library/LibraryProvider";
import styles from "./Header.module.css";

export function Wordmark({ onHome }: { onHome?: () => void } = {}) {
  return (
    <Link
      className={styles.wordmark}
      href="/"
      aria-label="Flick Hut 首页"
      onClick={(event) => {
        if (
          onHome &&
          !event.metaKey &&
          !event.ctrlKey &&
          !event.shiftKey &&
          !event.altKey
        ) {
          event.preventDefault();
          onHome();
        }
      }}
    >
      <span className={styles.mark}>
        <Aperture aria-hidden="true" />
      </span>
      <span>
        Flick<b>Hut</b>
      </span>
    </Link>
  );
}

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const discovery = pathname === "/" || pathname === "/search";
  const { username, error, refresh } = useLibrary();
  const [pending, setPending] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (discovery) return;
    function shortcut(event: KeyboardEvent) {
      if (
        event.key !== "/" ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        (event.target as HTMLElement)?.closest(
          "input, textarea, select, [contenteditable], [role=dialog]"
        ) ||
        document.querySelector('[role="dialog"]')
      )
        return;
      event.preventDefault();
      router.push("/search");
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [discovery, router]);

  async function leaveAccount() {
    setPending(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error();
      window.location.assign("/");
    } catch {
      toast.error("切换到游客失败，请重试");
      setPending(false);
    }
  }

  return (
    <header className={styles.header} data-overlay={discovery}>
      <a className="skip-link" href="#main-content">
        跳到主要内容
      </a>
      <div className={styles.bar}>
        {!discovery && <Wordmark />}
        <div className={styles.tools}>
          {!discovery && (
            <Link href="/search" className={styles.icon} aria-label="搜索影片">
              <Search size={18} />
            </Link>
          )}
          <Popover.Root open={open} onOpenChange={setOpen}>
            <Popover.Trigger asChild>
              <button
                type="button"
                className={styles.profile}
                aria-label="个人中心"
              >
                <UserRound size={17} />
                <span>{username || "个人中心"}</span>
                <ChevronDown size={13} />
              </button>
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Content
                align="end"
                sideOffset={9}
                collisionPadding={12}
                className={styles.menu}
                aria-label="个人中心"
              >
                <strong>{username || "本机片库"}</strong>
                <Link
                  href="/library?tab=favorites"
                  onClick={() => setOpen(false)}
                >
                  <Star />
                  我的收藏
                </Link>
                <Link
                  href="/library?tab=history"
                  onClick={() => setOpen(false)}
                >
                  <Clock3 />
                  观看记录
                </Link>
                {username && (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={leaveAccount}
                  >
                    <LogOut />
                    切换到游客
                  </button>
                )}
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
        </div>
      </div>
      {error && (
        <div role="status" className="library-notice">
          {error}{" "}
          <button type="button" onClick={refresh}>
            重试
          </button>
        </div>
      )}
    </header>
  );
}

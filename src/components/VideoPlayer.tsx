"use client";

import type Artplayer from "artplayer";
import type { Option } from "artplayer";
import { AlertCircle, LoaderCircle, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface VideoPlayerProps {
  url: string;
  cover: string;
  onNextEpisode?: () => void;
  hasNextEpisode?: boolean;
  progressKey: string;
  initialTime?: number;
  onProgress?: (position: number, duration: number) => void;
}

export default function VideoPlayer({
  url,
  cover,
  onNextEpisode,
  hasNextEpisode = false,
  progressKey,
  initialTime = 0,
  onProgress,
}: VideoPlayerProps) {
  const progressRef = useRef(onProgress);
  const initialRef = useRef(initialTime);
  const containerRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef(onNextEpisode);
  const autoNextRef = useRef(true);
  const nextTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [autoNext, setAutoNext] = useState(true);
  const [nextPending, setNextPending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    progressRef.current = onProgress;
  }, [onProgress]);
  useEffect(() => {
    nextRef.current = onNextEpisode;
  }, [onNextEpisode]);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("video-autonext");
      autoNextRef.current = saved !== "false";
      setAutoNext(autoNextRef.current);
    } catch {
      /* 存储不可用时仍允许正常播放。 */
    }
  }, []);

  useEffect(() => {
    let disposed = false;
    let player: Artplayer | undefined;
    let lastSaved = 0;
    let completed = false;
    const videoKey = progressKey;
    let lastCloudSaved = 0;
    const reportProgress = () => {
      if (
        !player ||
        !Number.isFinite(player.duration) ||
        player.duration <= 0 ||
        player.currentTime <= 0
      )
        return;
      if (Date.now() - lastCloudSaved < 1500) return;
      lastCloudSaved = Date.now();
      progressRef.current?.(player.currentTime, player.duration);
    };
    setLoading(true);
    setError("");
    setNextPending(false);

    const cancelNext = () => {
      if (nextTimerRef.current) clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
      if (!disposed) setNextPending(false);
    };
    const saveProgress = () => {
      if (
        !player ||
        completed ||
        !Number.isFinite(player.currentTime) ||
        player.currentTime <= 0
      )
        return;
      try {
        localStorage.setItem(videoKey, String(player.currentTime));
      } catch {
        /* 不让存储限制中断播放。 */
      }
    };
    const fail = (message: string) => {
      if (!disposed) {
        setError(message);
        setLoading(false);
      }
    };
    const loadTimer = setTimeout(
      () => fail("视频加载时间较长，可以重试或返回搜索选择其他资源平台。"),
      25000
    );
    const ready = () => {
      clearTimeout(loadTimer);
      if (!disposed) {
        setLoading(false);
        setError("");
      }
    };

    const initialize = async () => {
      try {
        const { default: Player } = await import("artplayer");
        const { default: Hls } = await import("hls.js");
        if (disposed || !containerRef.current) return;
        const options: Option = {
          container: containerRef.current,
          url,
          poster: cover,
          lang: "zh-cn",
          theme: "#5eead4",
          autoplay: true,
          setting: true,
          playbackRate: true,
          aspectRatio: true,
          fullscreen: true,
          fullscreenWeb: true,
          pip: true,
          lock: true,
          fastForward: true,
          hotkey: true,
          moreVideoAttr: { playsInline: true },
          controls: hasNextEpisode
            ? [
                {
                  name: "next-episode",
                  position: "left",
                  index: 15,
                  html: "下一集",
                  tooltip: "播放下一集",
                  click: () => nextRef.current?.(),
                },
              ]
            : [],
        };
        if (/\.m3u8(?:[?#]|$)/i.test(url)) {
          options.type = "m3u8";
          options.customType = {
            m3u8: (video, source, art) => {
              if (Hls.isSupported()) {
                const hls = new Hls();
                hls.on(Hls.Events.ERROR, (_, data) => {
                  if (data.fatal) {
                    fail("此资源暂时无法播放，请重试或更换资源平台。");
                    hls.destroy();
                  }
                });
                hls.loadSource(source);
                hls.attachMedia(video);
                art.on("destroy", () => hls.destroy());
              } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
                video.src = source;
              } else {
                fail("当前浏览器不支持此视频格式，请使用其他浏览器尝试。");
              }
            },
          };
        }
        player = new Player(options);
        const art = player;
        art.on("video:canplay", ready);
        art.on("video:playing", ready);
        art.on("video:error", () =>
          fail("视频加载失败，请重试或返回搜索选择其他版本。")
        );
        // 等待视频时长可用后恢复进度，已接近片尾的记录从头播放。
        art.once("video:loadedmetadata", () => {
          let saved = initialRef.current;
          if (!saved) {
            try {
              const local = JSON.parse(
                localStorage.getItem(videoKey) || "null"
              );
              if (typeof local === "number") saved = local;
            } catch {
              /* 本地存储不可用不影响云端续播。 */
            }
          }
          if (
            Number.isFinite(saved) &&
            saved > 0 &&
            Number.isFinite(art.duration) &&
            saved < art.duration - 10
          ) {
            art.currentTime = saved;
            art.notice.show = "已恢复上次播放进度";
          }
        });
        art.on("video:timeupdate", () => {
          if (Date.now() - lastSaved >= 5000) {
            saveProgress();
            lastSaved = Date.now();
          }
          if (Date.now() - lastCloudSaved >= 30000) reportProgress();
        });
        art.on("video:pause", () => {
          saveProgress();
          reportProgress();
        });
        art.on("video:play", () => {
          completed = false;
          cancelNext();
        });
        art.on("video:ended", () => {
          reportProgress();
          completed = true;
          try {
            localStorage.removeItem(videoKey);
          } catch {
            /* 不影响下一集播放。 */
          }
          cancelNext();
          if (hasNextEpisode && autoNextRef.current) {
            setNextPending(true);
            nextTimerRef.current = setTimeout(() => {
              if (!disposed && autoNextRef.current) {
                setNextPending(false);
                nextRef.current?.();
              }
            }, 3000);
          }
        });
      } catch {
        fail("播放器初始化失败，请重试。");
      }
    };
    initialize();
    const leave = () => {
      saveProgress();
      reportProgress();
    };
    window.addEventListener("pagehide", leave);
    return () => {
      disposed = true;
      clearTimeout(loadTimer);
      cancelNext();
      window.removeEventListener("pagehide", leave);
      leave();
      player?.destroy();
    };
  }, [url, cover, hasNextEpisode, attempt, progressKey]);

  return (
    <div>
      <div className="relative overflow-hidden rounded-xl border border-white/10 bg-black sm:rounded-2xl">
        <div ref={containerRef} className="aspect-video w-full" />
        {loading && !error && (
          <div
            role="status"
            className="pointer-events-none absolute inset-0 flex items-center justify-center gap-3 bg-black/70 text-sm text-zinc-300"
          >
            <LoaderCircle className="size-5 animate-spin" />
            正在连接视频…
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-zinc-950/95 p-5 text-center"
          >
            <AlertCircle className="size-7 text-amber-200" />
            <p className="max-w-md text-xs leading-6 text-zinc-300 sm:text-sm">
              {error}
            </p>
            <button
              type="button"
              onClick={() => setAttempt((value) => value + 1)}
              className="flex items-center gap-2 rounded-full bg-teal-300 px-4 py-2 text-xs font-medium text-zinc-950"
            >
              <RotateCcw className="size-3.5" />
              重新加载
            </button>
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 py-4 text-xs text-zinc-500">
        <p className="hidden sm:block">
          空格 暂停 / 播放 <span className="mx-2 text-zinc-700">·</span> ← →
          快退 / 快进
        </p>
        <label className="flex min-h-9 cursor-pointer items-center gap-2 text-zinc-400">
          <input
            type="checkbox"
            checked={autoNext}
            onChange={(event) => {
              const value = event.target.checked;
              autoNextRef.current = value;
              setAutoNext(value);
              if (!value) {
                if (nextTimerRef.current) clearTimeout(nextTimerRef.current);
                setNextPending(false);
              }
              try {
                localStorage.setItem("video-autonext", String(value));
              } catch {
                /* 本次会话仍应用设置。 */
              }
            }}
            className="size-4 accent-teal-300"
          />
          自动播放下一集
        </label>
        {nextPending && (
          <p role="status" className="flex items-center gap-3 text-teal-200">
            3 秒后播放下一集
            <button
              type="button"
              onClick={() => {
                if (nextTimerRef.current) clearTimeout(nextTimerRef.current);
                setNextPending(false);
              }}
              className="underline underline-offset-4"
            >
              取消
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

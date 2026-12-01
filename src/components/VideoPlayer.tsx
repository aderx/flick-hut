"use client";

import type Artplayer from "artplayer";
import type { Option } from "artplayer";
import { AlertCircle, LoaderCircle, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import styles from "@/features/playback/WatchStage.module.css";

interface VideoPlayerProps {
  url: string;
  overlay: ReactNode;
  actions: ReactNode;
  type?: "m3u8";
  cover: string;
  onNextEpisode?: () => void;
  hasNextEpisode?: boolean;
  progressKey: string;
  initialTime?: number;
  onProgress?: (position: number, duration: number) => void;
}

function bindAction(element: HTMLElement, role: "button" | "switch") {
  element.tabIndex = 0;
  element.setAttribute("role", role);
  element.onkeydown = (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.stopPropagation();
      element.click();
    }
  };
}

export default function VideoPlayer({
  url,
  overlay,
  actions,
  type,
  cover,
  onNextEpisode,
  hasNextEpisode = false,
  progressKey,
  initialTime,
  onProgress,
}: VideoPlayerProps) {
  const progressRef = useRef(onProgress);
  const initialRef = useRef(initialTime);
  const containerRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef(onNextEpisode);
  const autoNextRef = useRef(true);
  const nextTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [hosts, setHosts] = useState<{
    surface: HTMLDivElement;
    actions: HTMLElement;
  } | null>(null);
  const episodic = !!onNextEpisode;
  const [nextPending, setNextPending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    progressRef.current = onProgress;
    initialRef.current = initialTime;
  }, [onProgress, initialTime]);
  useEffect(() => {
    nextRef.current = onNextEpisode;
  }, [onNextEpisode]);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("video-autonext");
      autoNextRef.current = saved !== "false";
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
    let started = false;
    let lastReportedAt = 0;
    let lastPosition = -1;
    let lastDuration = -1;
    const reportProgress = () => {
      if (!started || !player || completed) return;
      const position = Number.isFinite(player.currentTime)
        ? Math.max(0, player.currentTime)
        : 0;
      const duration = Number.isFinite(player.duration)
        ? Math.max(0, player.duration)
        : 0;
      if (position === lastPosition && duration === lastDuration) return;
      lastPosition = position;
      lastDuration = duration;
      lastReportedAt = Date.now();
      progressRef.current?.(position, duration);
    };
    setHosts(null);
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
        !started ||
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
      () => fail("连接视频超时，可以重试或在资源列表中切换。"),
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
        const actionSlot = document.createElement("div");
        const settings: NonNullable<Option["settings"]> = [];
        if (hasNextEpisode)
          settings.push({
            name: "next-episode",
            html: "播放下一集",
            mounted(row) {
              bindAction(row, "button");
            },
            onClick() {
              this.setting.show = false;
              cancelNext();
              nextRef.current?.();
            },
          });
        if (episodic)
          settings.push({
            name: "auto-next-episode",
            html: "自动播放下一集",
            switch: autoNextRef.current,
            mounted(row) {
              bindAction(row, "switch");
              row.setAttribute("aria-checked", String(autoNextRef.current));
            },
            onSwitch(item, row) {
              const enabled = !item.switch;
              autoNextRef.current = enabled;
              row.setAttribute("aria-checked", String(enabled));
              if (!enabled) cancelNext();
              try {
                localStorage.setItem("video-autonext", String(enabled));
              } catch {
                /* 本次播放继续应用设置。 */
              }
              return enabled;
            },
          });
        const options: Option = {
          container: containerRef.current,
          url,
          poster: cover,
          lang: "zh-cn",
          theme: "#d4e7dc",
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
          settings,
          controls: [
            { name: "library", position: "right", index: 20, html: actionSlot },
          ],
        };
        if (type === "m3u8" || /\.m3u8(?:[?#]|$)/i.test(url)) {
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
        setHosts({ surface: art.template.$player, actions: actionSlot });
        const gear = art.template.$controlsRight.querySelector<HTMLElement>(
          ".art-control-setting"
        );
        if (gear) {
          bindAction(gear, "button");
          gear.setAttribute("aria-label", "播放设置");
          gear.setAttribute("aria-expanded", "false");
          art.on("setting", (open) =>
            gear.setAttribute("aria-expanded", String(open))
          );
        }
        art.on("video:canplay", ready);
        art.on("video:playing", () => {
          if (disposed) return;
          ready();
          // 首帧播放就建立记录；预加载、恢复旧进度或浏览器拒绝自动播放都不会触发。
          if (!started) {
            started = true;
            completed = false;
            reportProgress();
          }
        });
        art.on("video:error", () =>
          fail("视频加载失败，可以重试或在资源列表中切换。")
        );
        // 等待视频时长可用后恢复进度，已接近片尾的记录从头播放。
        art.once("video:loadedmetadata", () => {
          let saved = initialRef.current;
          if (saved === undefined) {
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
            typeof saved === "number" &&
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
          if (!started || completed) return;
          if (Date.now() - lastSaved >= 5000) {
            saveProgress();
            lastSaved = Date.now();
          }
          if (Date.now() - lastReportedAt >= 30000) reportProgress();
        });
        art.on("video:pause", () => {
          saveProgress();
          reportProgress();
        });
        art.on("video:play", () => {
          cancelNext();
        });
        art.on("video:ended", () => {
          reportProgress();
          completed = true;
          started = false;
          lastPosition = -1;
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
      started = false;
      player?.destroy();
    };
  }, [url, type, cover, episodic, hasNextEpisode, attempt, progressKey]);

  const floating = !hosts || loading || !!error;
  const chrome = (
    <>
      {loading && !error && (
        <div role="status" className={styles.waiting}>
          <LoaderCircle size={19} className="animate-spin" />
          正在连接视频…
        </div>
      )}
      {error && (
        <div role="alert" className={styles.failure}>
          <AlertCircle size={25} />
          <p>{error}</p>
          <button type="button" onClick={() => setAttempt((n) => n + 1)}>
            <RotateCcw size={14} />
            重新加载
          </button>
        </div>
      )}
      {overlay}
      {floating && <div className={styles.floatingActions}>{actions}</div>}
      {nextPending && (
        <p className={styles.countdown} role="status">
          3 秒后播放下一集
          <button
            type="button"
            onClick={() => {
              if (nextTimerRef.current) clearTimeout(nextTimerRef.current);
              nextTimerRef.current = null;
              setNextPending(false);
            }}
          >
            取消
          </button>
        </p>
      )}
    </>
  );
  return (
    <div className={styles.player}>
      <div ref={containerRef} className="size-full" />
      {hosts ? createPortal(chrome, hosts.surface) : chrome}
      {!floating && hosts && createPortal(actions, hosts.actions)}
    </div>
  );
}

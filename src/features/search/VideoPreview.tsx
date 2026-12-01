"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useState } from "react";
import { usePlayback, type PlaybackItem } from "@/features/playback/playback";
import { WatchStage, type ListTab } from "@/features/playback/WatchStage";
import styles from "@/features/playback/WatchStage.module.css";

function PlayerWindow({
  items,
  start,
  trigger,
}: {
  items: PlaybackItem[];
  start: number;
  trigger: HTMLElement | null;
}) {
  const close = usePlayback((state) => state.close);
  const [index, setIndex] = useState(start);
  const [panel, setPanel] = useState<ListTab | null>(null);
  const active = items[index];

  return (
    <Dialog.Root open>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content
          className={styles.dialog}
          tabIndex={-1}
          aria-describedby={undefined}
          data-list={panel !== null}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (event.currentTarget as HTMLElement).focus({ preventScroll: true });
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const back = trigger?.isConnected
              ? trigger
              : document.querySelector<HTMLElement>(
                  '[aria-label="Flick Hut 首页"]'
                );
            back?.focus({ preventScroll: true });
          }}
          onEscapeKeyDown={(event) => event.preventDefault()}
          onPointerDownOutside={(event) => event.preventDefault()}
          onInteractOutside={(event) => event.preventDefault()}
        >
          <WatchStage
            key={active.platformCode + ":" + active.videoId}
            items={items}
            index={index}
            onSelect={setIndex}
            panel={panel}
            setPanel={setPanel}
            onClose={close}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function VideoPreview() {
  const session = usePlayback((state) => state.session);
  return session ? (
    <PlayerWindow
      key={
        session.items[session.start].platformCode +
        ":" +
        session.items[session.start].videoId
      }
      {...session}
    />
  ) : null;
}

"use client";

import { useSearchStore } from "@/store/search";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Check, ChevronDown, SlidersHorizontal } from "lucide-react";

export function PlatformList({ disabled = false }: { disabled?: boolean }) {
  const {
    searchPlatformList,
    selectedPlatformMap,
    updateSelectedPlatformMap,
    setSelectedPlatformMap,
  } = useSearchStore();
  const selected = Object.values(selectedPlatformMap).filter(Boolean);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled || searchPlatformList.length === 0}
          className="flex min-h-9 items-center gap-2 rounded-lg px-2 text-xs text-zinc-300 transition hover:bg-white/5 disabled:opacity-50"
        >
          <SlidersHorizontal className="size-3.5 text-teal-300" />
          {selected.length
            ? `已选 ${selected.length} 个资源平台`
            : "全部资源平台"}
          <ChevronDown className="size-3.5 text-zinc-500" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-64 rounded-xl border-white/10 bg-zinc-900 p-2 text-zinc-200 shadow-xl"
      >
        <p className="px-3 py-2 text-xs text-zinc-500">
          选择搜索范围 · 支持多选
        </p>
        <button
          type="button"
          aria-pressed={!selected.length}
          onClick={() => setSelectedPlatformMap({})}
          className="flex min-h-10 w-full items-center justify-between rounded-lg px-3 text-sm hover:bg-white/5"
        >
          全部平台
          {!selected.length && <Check className="size-4 text-teal-300" />}
        </button>
        <div className="my-2 border-t border-white/10" />
        <div className="max-h-64 overflow-y-auto">
          {searchPlatformList.map((item) => {
            const active = !!selectedPlatformMap[item.code];
            return (
              <button
                type="button"
                key={item.code}
                aria-pressed={active}
                onClick={() =>
                  updateSelectedPlatformMap({
                    [item.code]: active ? undefined : item,
                  })
                }
                className="flex min-h-10 w-full items-center justify-between gap-3 rounded-lg px-3 text-left text-sm hover:bg-white/5"
              >
                {item.name}
                {active && <Check className="size-4 shrink-0 text-teal-300" />}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

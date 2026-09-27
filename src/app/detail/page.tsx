import { requireUser } from "@/lib/auth";
import { DetailClient } from "@/clients/detail";
import { Suspense } from "react";

export default async function Home() {
  await requireUser();
  return (
    <Suspense
      fallback={
        <div className="cinema-page items-center justify-center text-sm text-zinc-400">
          加载中
        </div>
      }
    >
      <DetailClient />
    </Suspense>
  );
}

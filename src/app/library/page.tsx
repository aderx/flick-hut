import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { LibraryClient } from "@/features/library/LibraryClient";
export default async function LibraryPage() {
  await requireUser();
  return (
    <Suspense fallback={<div className="cinema-page" />}>
      <LibraryClient />
    </Suspense>
  );
}

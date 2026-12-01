import { Suspense } from "react";
import { LibraryClient } from "@/features/library/LibraryClient";
export default function LibraryPage() {
  return (
    <Suspense fallback={<div className="cinema-page" />}>
      <LibraryClient
        cloudAccess={Boolean(
          process.env.FLICK_USERS && process.env.FLICK_SESSION_SECRET
        )}
      />
    </Suspense>
  );
}

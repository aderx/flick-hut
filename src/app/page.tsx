import { Suspense } from "react";
import HomeClient from "../clients/home";
import { LinkedPlayback } from "../clients/detail";

export default function Home() {
  return (
    <>
      <HomeClient />
      <Suspense fallback={null}>
        <LinkedPlayback />
      </Suspense>
    </>
  );
}

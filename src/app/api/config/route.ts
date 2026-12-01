import { NextResponse } from "next/server";
import { getConfig } from "@/lib/service/config";
import { openPlatform } from "@/features/discover/open-films";

export function GET() {
  const platforms = getConfig().platformList.map(
    ({ code, name, manualOnly }) => ({
      code,
      name: manualOnly ? name + "（手动）" : name,
    })
  );
  return NextResponse.json({ platformList: [openPlatform, ...platforms] });
}

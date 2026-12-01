import { redirect } from "next/navigation";

export default async function LegacyDetail({
  searchParams,
}: {
  searchParams: Promise<{
    code?: string | string[];
    id?: string | string[];
    p?: string | string[];
  }>;
}) {
  const { code, id, p } = await searchParams;
  if (
    typeof code !== "string" ||
    !code ||
    typeof id !== "string" ||
    !/^\d+$/.test(id) ||
    Number(id) < 1
  )
    redirect("/");
  const query = new URLSearchParams({ watch: code, id });
  if (typeof p === "string" && /^\d+$/.test(p)) query.set("p", p);
  redirect("/?" + query);
}

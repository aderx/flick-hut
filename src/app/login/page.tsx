import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { LoginClient } from "@/clients/login";
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ library?: string }>;
}) {
  if (
    (await searchParams).library !== "cloud" ||
    !process.env.FLICK_USERS ||
    !process.env.FLICK_SESSION_SECRET
  )
    redirect("/");
  if (await getSession()) redirect("/library");
  return <LoginClient />;
}

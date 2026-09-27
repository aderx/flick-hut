import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { LoginClient } from "@/clients/login";
export default async function LoginPage() {
  if (await getSession()) redirect("/");
  return <LoginClient />;
}

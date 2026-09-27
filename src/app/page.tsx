import { requireUser } from "@/lib/auth";
import HomeClient from "../clients/home";

export default async function Home() {
  await requireUser();
  return <HomeClient />;
}

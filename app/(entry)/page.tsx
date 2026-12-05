import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { locales, type Lang } from "../../src/refolks/data";

export default async function Index() {
  const selected = (await cookies()).get("refolks-lang")?.value;
  const locale = locales.includes(selected as Lang) ? selected : "en";
  redirect(`/${locale}/collections/heritage-in-motion`);
}

import { searchEntries } from "@/lib/docs/load";
import { allPages } from "@/lib/docs/nav";

export const dynamic = "force-static";

export async function GET() {
  const entries = await Promise.all(allPages.map((page) => searchEntries(page.slug)));
  return Response.json(entries.flat());
}

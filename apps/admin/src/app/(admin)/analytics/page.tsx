import { AnalyticsView } from "@/components/analytics/AnalyticsView";
import { parseYear } from "@/lib/analytics-types";
import { getAnalyticsData } from "@/lib/analytics";
import { parseRange } from "@/lib/dashboard-types";

export const metadata = { title: "Analytics" };

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { range, year } = await searchParams;
  const data = await getAnalyticsData(parseRange(range), parseYear(year));

  return <AnalyticsView data={data} />;
}

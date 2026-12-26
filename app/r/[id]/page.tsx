import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { ResultsView } from "@/components/results-view";
import { APP_CONFIG } from "@/lib/config";
import { buildPublicReportMetadata } from "@/lib/public-report-og";
import { getServerEnv } from "@/lib/server/env";
import { fetchPublicReport } from "@/lib/server/public-report-loader";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const loaded = await fetchPublicReport(id);
  return buildPublicReportMetadata({
    id,
    siteUrl: getServerEnv().siteUrl,
    result: loaded ? loaded.publicData.result : null,
  });
}

export default async function PublicReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const loaded = await fetchPublicReport(id);
  if (!loaded) {
    notFound();
  }

  const createdDate = new Date(loaded.row.created_at).toLocaleDateString(
    "en-US",
    {
      year: "numeric",
      month: "short",
      day: "numeric",
    },
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <Link
              href="/"
              className="text-base font-semibold tracking-tight text-foreground hover:opacity-80"
            >
              {APP_CONFIG.name}
            </Link>
            <p className="truncate text-xs text-muted-foreground">
              Saved anonymized report · {createdDate}
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/25"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Run your own
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
        <div className="rounded-lg border border-border bg-surface px-4 py-3 text-xs text-muted-foreground">
          Public report link — email, company name, user-written workload
          labels, and AI intake notes are stripped. Workloads are labeled{" "}
          <strong className="text-foreground">Workload 1</strong>,{" "}
          <strong className="text-foreground">Workload 2</strong>, etc. Pricing
          checked {loaded.row.pricing_checked_date}.
        </div>

        <ResultsView
          result={loaded.publicData.result}
          workloadLines={loaded.publicData.workload.lines}
          isExample={false}
          isPublicView={true}
        />
      </main>
    </div>
  );
}

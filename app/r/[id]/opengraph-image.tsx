import { ImageResponse } from "next/og";
import { APP_CONFIG } from "@/lib/config";
import {
  OG_IMAGE_CONTENT_TYPE,
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
  buildPublicReportOgSummary,
  type PublicReportSavingsTier,
} from "@/lib/public-report-og";
import { fetchPublicReport } from "@/lib/server/public-report-loader";

export const dynamic = "force-dynamic";
export const alt = `${APP_CONFIG.name} — Saved LLM cost report`;
export const size = {
  width: OG_IMAGE_WIDTH,
  height: OG_IMAGE_HEIGHT,
};
export const contentType = OG_IMAGE_CONTENT_TYPE;

const BADGE_STYLES: Record<
  PublicReportSavingsTier,
  { backgroundColor: string; borderColor: string; color: string }
> = {
  meaningful: {
    backgroundColor: "#e9f5f0",
    borderColor: "#b6dfd0",
    color: "#0b6e55",
  },
  zero: {
    backgroundColor: "#e9f5f0",
    borderColor: "#b6dfd0",
    color: "#0b6e55",
  },
  low: {
    backgroundColor: "#fef7e6",
    borderColor: "#f2d594",
    color: "#92400e",
  },
  not_found: {
    backgroundColor: "#f1f2ed",
    borderColor: "#e2e4dd",
    color: "#475569",
  },
};

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const loaded = await fetchPublicReport(id);
  const summary = buildPublicReportOgSummary(
    loaded ? loaded.publicData.result : null,
  );
  const badgeStyle = BADGE_STYLES[summary.tier];
  const isMeaningful = summary.tier === "meaningful";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          backgroundColor: "#fafaf7",
          padding: 44,
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            backgroundColor: "#ffffff",
            border: "2px solid #e2e4dd",
            borderRadius: 24,
            padding: "44px 56px",
          }}
        >
          {/* Top bar: brand + honest status pill */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
              }}
            >
              <div
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 999,
                  backgroundColor: "#0b6e55",
                  display: "flex",
                }}
              />
              <span
                style={{
                  fontSize: 38,
                  fontWeight: 700,
                  color: "#0f172a",
                  letterSpacing: "-0.02em",
                }}
              >
                {APP_CONFIG.name}
              </span>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "10px 20px",
                borderRadius: 999,
                border: `2px solid ${badgeStyle.borderColor}`,
                backgroundColor: badgeStyle.backgroundColor,
                color: badgeStyle.color,
                fontSize: 20,
                fontWeight: 600,
              }}
            >
              {summary.badgeLabel}
            </div>
          </div>

          {/* Main savings / honest status block */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 16,
              marginTop: 12,
              marginBottom: 12,
            }}
          >
            <span
              style={{
                fontSize: 20,
                fontWeight: 600,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "#475569",
              }}
            >
              {summary.eyebrow}
            </span>

            <span
              style={{
                fontSize: isMeaningful ? 92 : 74,
                fontWeight: 700,
                letterSpacing: "-0.03em",
                lineHeight: 1.05,
                color: isMeaningful ? "#0b6e55" : "#0f172a",
              }}
            >
              {summary.headline}
            </span>

            <span
              style={{
                fontSize: 28,
                color: "#334155",
                lineHeight: 1.35,
              }}
            >
              {summary.subtext}
            </span>
          </div>

          {/* Footer: spend summary + pay-per-token disclaimer */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
              borderTop: "2px solid #e2e4dd",
              paddingTop: 24,
              gap: 24,
            }}
          >
            <span
              style={{
                fontSize: 22,
                fontWeight: 600,
                color: "#0f172a",
              }}
            >
              {summary.caption}
            </span>
            <span
              style={{
                fontSize: 18,
                color: "#475569",
              }}
            >
              {summary.footnote}
            </span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      status: loaded ? 200 : 404,
      headers: {
        "Cache-Control": loaded
          ? "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800"
          : "no-store",
      },
    },
  );
}

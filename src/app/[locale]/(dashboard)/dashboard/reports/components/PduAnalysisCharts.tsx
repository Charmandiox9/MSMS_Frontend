"use client";

import DownloadableChartPanel from "@/components/dashboard/DownloadableChartPanel";
import {
  CartesianGrid,
  Bar,
  BarChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useLocale, useTranslations } from "next-intl";
import { summarizePduCohorts, type PduReportRow } from "@/lib/pdu-analysis";

const chartColors = [
  "var(--chart-series-1)",
  "var(--chart-series-2)",
];

export default function PduAnalysisCharts({ rows }: { rows: PduReportRow[] }) {
  const t = useTranslations("ReportsPage");
  const locale = useLocale();
  const data = summarizePduCohorts(rows);
  const retentionData = data.filter(
    (cohort) => cohort.retentionPercent !== null,
  );
  const countFormatter = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
  });
  const percentFormatter = (value: number) =>
    `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value)}%`;

  return (
    <section className="space-y-4" aria-labelledby="pdu-chart-section-title">
      <header className="space-y-2">
        <h2
          id="pdu-chart-section-title"
          className="text-xl font-bold text-foreground"
        >
          {t("pduChartSectionTitle")}
        </h2>
        <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
          {t("pduNote")}
        </p>
      </header>
      <div className="grid gap-4 lg:grid-cols-2">
        <DownloadableChartPanel
          title={t("pduAdmittedChartTitle")}
          empty={!data.length ? t("empty") : undefined}
        >
          <div
            className="mt-3 h-72"
            role="img"
            aria-label={t("pduAdmittedChartTitle")}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                accessibilityLayer
                margin={{ top: 8, right: 12, bottom: 4, left: 0 }}
              >
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis
                  dataKey="period"
                  interval="preserveStartEnd"
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                />
                <Tooltip
                  formatter={(value) =>
                    countFormatter.format(Number(value ?? 0))
                  }
                />
                <Bar
                  dataKey="admittedStudents"
                  name={t("pduAdmittedSeries")}
                  fill={chartColors[0]}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </DownloadableChartPanel>
        <DownloadableChartPanel
          title={t("pduRetentionChartTitle")}
          empty={!retentionData.length ? t("pduRetentionUnavailable") : undefined}
        >
          <div
            className="mt-3 h-72"
            role="img"
            aria-label={t("pduRetentionChartTitle")}
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={retentionData}
                accessibilityLayer
                margin={{ top: 8, right: 12, bottom: 4, left: 0 }}
              >
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis
                  dataKey="period"
                  interval="preserveStartEnd"
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(value: number) => `${value}%`}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                />
                <Tooltip
                  formatter={(value) => percentFormatter(Number(value ?? 0))}
                />
                <Line
                  type="monotone"
                  dataKey="retentionPercent"
                  name={t("pduRetentionSeries")}
                  stroke={chartColors[0]}
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </DownloadableChartPanel>
        <DownloadableChartPanel
          title={t("pduGraduationChartTitle")}
          className="lg:col-span-2"
          empty={!data.length ? t("empty") : undefined}
        >
          <div
            className="mt-3 h-72"
            role="img"
            aria-label={t("pduGraduationChartTitle")}
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={data}
                accessibilityLayer
                margin={{ top: 8, right: 12, bottom: 4, left: 0 }}
              >
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis
                  dataKey="period"
                  interval="preserveStartEnd"
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(value: number) => `${value}%`}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                />
                <Tooltip
                  formatter={(value) => percentFormatter(Number(value ?? 0))}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="graduationPercent"
                  name={t("pduGraduationSeries")}
                  stroke={chartColors[0]}
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="curriculumDurationPercent"
                  name={t("pduCurriculumDurationSeries")}
                  stroke={chartColors[1]}
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </DownloadableChartPanel>
      </div>
    </section>
  );
}

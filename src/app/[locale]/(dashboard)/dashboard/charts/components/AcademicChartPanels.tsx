import DownloadableChartPanel from "@/components/dashboard/DownloadableChartPanel";
import {
  createCategorySummaryChartSvg,
  createHorizontalBarChartSvg,
} from "@/lib/chart-export";
import { useTranslations } from "next-intl";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const chartColors = [
  "var(--chart-series-1)",
  "var(--chart-series-2)",
  "var(--chart-series-3)",
  "var(--chart-series-4)",
  "var(--chart-series-5)",
  "var(--chart-series-6)",
];
const chartTextColor = "var(--muted-foreground)";
const chartGridColor = "var(--border)";

const currencyFormat = (currency: string) =>
  new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "CLP" ? 0 : 2,
  });

function SingleCategorySummary({
  label,
  value,
  description,
}: {
  label: string;
  value: string;
  description: string;
}) {
  return (
    <div
      role="img"
      aria-label={`${label}: ${value}. ${description}`}
      className="mt-5 grid min-h-40 content-center gap-2 rounded-xl bg-muted p-6"
    >
      <span className="text-sm font-semibold text-muted-foreground">{label}</span>
      <strong className="text-4xl font-bold tabular-nums text-foreground">{value}</strong>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

function buildSingleCategorySvg(
  panel: HTMLElement,
  label: string,
  value: string,
  description: string,
) {
  const styles = window.getComputedStyle(panel);
  return createCategorySummaryChartSvg(label, value, description, {
    backgroundColor: styles.backgroundColor,
    foregroundColor: styles.color,
    fontFamily: styles.fontFamily,
  });
}

function ChartTooltip({
  active,
  payload,
  label,
  formatValue,
}: {
  active?: boolean;
  payload?: {
    name?: string;
    value?: number | string | null;
    color?: string;
  }[];
  label?: string | number;
  formatValue?: (value: number) => string;
}) {
  const visiblePayload = payload?.filter(
    (item) => item.value !== null && item.value !== undefined,
  );
  if (!active || !visiblePayload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg">
      {label !== undefined && <p className="mb-1 font-semibold">{label}</p>}
      {visiblePayload.map((item) => (
        <p key={item.name} className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: item.color }}
          />
          <span>{item.name}</span>
          <strong className="ml-2 tabular-nums">
            {formatValue
              ? formatValue(Number(item.value ?? 0))
              : new Intl.NumberFormat("es-CL").format(Number(item.value ?? 0))}
          </strong>
        </p>
      ))}
    </div>
  );
}

export function DistributionChart({
  title,
  values,
  empty,
  formatLabel = (label: string) => label,
  selectedLabel,
  onSelect,
}: {
  title: string;
  values: { label: string; value: number }[];
  empty: string;
  formatLabel?: (label: string) => string;
  selectedLabel?: string;
  onSelect?: (label: string) => void;
}) {
  const t = useTranslations("ChartsPage");
  const chartData = values.map((item) => ({
    ...item,
    displayLabel: formatLabel(item.label),
  }));
  const singleCategory = chartData.length === 1 ? chartData[0] : undefined;
  const singleCategoryValue = singleCategory
    ? new Intl.NumberFormat("es-CL").format(singleCategory.value)
    : "";
  const singleCategoryDescription = t("singleCategory");
  return (
    <DownloadableChartPanel
      title={title}
      empty={!values.length ? empty : undefined}
      buildExportSvg={
        singleCategory
          ? (panel) =>
              buildSingleCategorySvg(
                panel,
                singleCategory.displayLabel,
                singleCategoryValue,
                singleCategoryDescription,
              )
          : undefined
      }
      legend={
        singleCategory
          ? undefined
          : chartData.map((item, index) => ({
              label: item.displayLabel,
              value: new Intl.NumberFormat("es-CL").format(item.value),
              color: chartColors[index % chartColors.length],
            }))
      }
    >
      {singleCategory ? (
        <SingleCategorySummary
          label={singleCategory.displayLabel}
          value={singleCategoryValue}
          description={singleCategoryDescription}
        />
      ) : (
        <>
          <div className="mt-3 h-72" role="img" aria-label={title}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart accessibilityLayer>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="displayLabel"
                  innerRadius="55%"
                  outerRadius="78%"
                  paddingAngle={2}
                  stroke="none"
                >
                  {values.map((item, index) => (
                    <Cell
                      key={item.label}
                      fill={chartColors[index % chartColors.length]}
                      fillOpacity={
                        selectedLabel && selectedLabel !== item.label ? 0.35 : 1
                      }
                      cursor={onSelect ? "pointer" : undefined}
                      onClick={() => onSelect?.(item.label)}
                    />
                  ))}
                </Pie>
                <Tooltip
                  content={<ChartTooltip />}
                  formatter={(value) =>
                    new Intl.NumberFormat("es-CL").format(Number(value ?? 0))
                  }
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          {onSelect && (
            <div
              className="mt-3 flex flex-wrap gap-2"
              role="group"
              aria-label={title}
            >
              {chartData.map((item, index) => (
                <button
                  key={item.label}
                  type="button"
                  aria-pressed={selectedLabel === item.label}
                  onClick={() => onSelect(item.label)}
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors ${selectedLabel === item.label ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted"}`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: chartColors[index % chartColors.length],
                    }}
                  />
                  {item.displayLabel} <strong>{item.value}</strong>
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </DownloadableChartPanel>
  );
}

export function TrendChart({
  title,
  researchValues,
  outputValues,
  researchLabel,
  outputLabel,
  empty,
  selectedYear,
  onYearSelect,
}: {
  title: string;
  researchValues: { label: string; value: number }[];
  outputValues: { label: string; value: number }[];
  researchLabel: string;
  outputLabel: string;
  empty: string;
  selectedYear?: string;
  onYearSelect?: (year: string) => void;
}) {
  const years = [
    ...new Set([...researchValues, ...outputValues].map(({ label }) => label)),
  ].sort();
  const researchByYear = new Map(
    researchValues.map(({ label, value }) => [label, value]),
  );
  const outputsByYear = new Map(
    outputValues.map(({ label, value }) => [label, value]),
  );
  const data = years.map((year) => ({
    year,
    research: researchByYear.get(year) ?? null,
    outputs: outputsByYear.get(year) ?? null,
  }));
  return (
    <DownloadableChartPanel title={title} empty={!data.length ? empty : undefined}>
      <div className="mt-3 h-72" role="img" aria-label={title}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            accessibilityLayer
            margin={{ top: 10, right: 16, bottom: 4, left: 0 }}
            onClick={(state) => {
              if (state?.activeLabel !== undefined)
                onYearSelect?.(String(state.activeLabel));
            }}
          >
            <CartesianGrid stroke={chartGridColor} strokeDasharray="3 3" />
            <XAxis
              dataKey="year"
              tick={{ fill: chartTextColor, fontSize: 12 }}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: chartTextColor, fontSize: 12 }}
            />
            <Tooltip content={<ChartTooltip />} />
            <Legend />
            <Line
              type="monotone"
              dataKey="research"
              name={researchLabel}
              stroke={chartColors[0]}
              strokeWidth={2.5}
              dot={{ r: 3 }}
              activeDot={{ r: 5 }}
            />
            <Line
              type="monotone"
              dataKey="outputs"
              name={outputLabel}
              stroke={chartColors[1]}
              strokeWidth={2.5}
              dot={{ r: 3 }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      {onYearSelect && (
        <div
          className="mt-2 flex flex-wrap gap-2"
          role="group"
          aria-label={title}
        >
          {years.map((year) => (
            <button
              key={year}
              type="button"
              aria-pressed={selectedYear === year}
              onClick={() => onYearSelect(year)}
              className={`rounded-full border px-3 py-1.5 text-xs ${selectedYear === year ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted"}`}
            >
              {year}
            </button>
          ))}
        </div>
      )}
    </DownloadableChartPanel>
  );
}

export function PaymentChart({
  title,
  values,
  empty,
  formatLabel,
  selectedComponent,
  onSelect,
}: {
  title: string;
  values: { label: string; value: number }[];
  empty: string;
  formatLabel: (label: string) => string;
  selectedComponent?: string;
  onSelect: (component: string) => void;
}) {
  const t = useTranslations("ChartsPage");
  const data = values.map(({ label, value }) => ({
    component: formatLabel(label),
    amount: value,
  }));
  const singleCategory = values.length === 1 ? values[0] : undefined;
  const singleCategoryValue = singleCategory
    ? currencyFormat("CLP").format(singleCategory.value)
    : "";
  const singleCategoryDescription = t("singleCategory");
  const noPositiveAmounts = values.length > 0 && values.every(({ value }) => value <= 0);
  return (
    <DownloadableChartPanel
      title={title}
      empty={!data.length ? empty : noPositiveAmounts ? t("noPositivePaymentData") : undefined}
      buildExportSvg={
        singleCategory && !noPositiveAmounts
          ? (panel) =>
              buildSingleCategorySvg(
                panel,
                formatLabel(singleCategory.label),
                singleCategoryValue,
                singleCategoryDescription,
              )
          : undefined
      }
      legend={
        singleCategory || noPositiveAmounts
          ? undefined
          : values.map(({ label, value }, index) => ({
              label: formatLabel(label),
              value: currencyFormat("CLP").format(value),
              color: chartColors[(index + 1) % chartColors.length],
            }))
      }
    >
      {singleCategory && !noPositiveAmounts ? (
        <SingleCategorySummary
          label={formatLabel(singleCategory.label)}
          value={singleCategoryValue}
          description={singleCategoryDescription}
        />
      ) : (
        <>
          <div className="mt-3 h-72" role="img" aria-label={title}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                layout="vertical"
                accessibilityLayer
                margin={{ top: 6, right: 18, bottom: 6, left: 12 }}
              >
                <CartesianGrid
                  stroke={chartGridColor}
                  strokeDasharray="3 3"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  tick={{ fill: chartTextColor, fontSize: 11 }}
                  tickFormatter={(value) =>
                    currencyFormat("CLP").format(Number(value))
                  }
                />
                <YAxis
                  type="category"
                  dataKey="component"
                  width={100}
                  tick={{ fill: chartTextColor, fontSize: 11 }}
                />
                <Tooltip
                  content={
                    <ChartTooltip
                      formatValue={(value) =>
                        currencyFormat("CLP").format(value)
                      }
                    />
                  }
                />
                <Bar dataKey="amount" name={title} radius={[0, 5, 5, 0]}>
                  {values.map((item, index) => (
                    <Cell
                      key={item.label}
                      fill={chartColors[(index + 1) % chartColors.length]}
                      fillOpacity={
                        selectedComponent && selectedComponent !== item.label
                          ? 0.35
                          : 1
                      }
                      cursor="pointer"
                      onClick={() => onSelect(item.label)}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div
            className="mt-2 flex flex-wrap gap-2"
            role="group"
            aria-label={title}
          >
            {values.map(({ label, value }, index) => (
              <button
                key={label}
                type="button"
                aria-pressed={selectedComponent === label}
                onClick={() => onSelect(label)}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs ${selectedComponent === label ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted"}`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor:
                      chartColors[(index + 1) % chartColors.length],
                  }}
                />
                {formatLabel(label)}{" "}
                <strong>{currencyFormat("CLP").format(value)}</strong>
              </button>
            ))}
          </div>
        </>
      )}
    </DownloadableChartPanel>
  );
}

export function DepartmentChart({
  title,
  values,
  empty,
}: {
  title: string;
  values: { label: string; value: number }[];
  empty: string;
}) {
  const t = useTranslations("ChartsPage");
  const maximum = Math.max(1, ...values.map((item) => item.value));
  const singleCategory = values.length === 1 ? values[0] : undefined;
  const singleCategoryValue = singleCategory
    ? new Intl.NumberFormat("es-CL").format(singleCategory.value)
    : "";
  const singleCategoryDescription = t("singleCategory");
  return (
    <DownloadableChartPanel
      title={title}
      empty={!values.length ? empty : undefined}
      buildExportSvg={(panel) => {
        if (singleCategory) {
          return buildSingleCategorySvg(
            panel,
            singleCategory.label,
            singleCategoryValue,
            singleCategoryDescription,
          );
        }
        const bar = panel.querySelector<HTMLElement>(".bg-primary");
        const track = panel.querySelector<HTMLElement>(".bg-muted");
        const panelStyles = window.getComputedStyle(panel);
        return createHorizontalBarChartSvg(values, {
          backgroundColor: panelStyles.backgroundColor,
          foregroundColor: panelStyles.color,
          fillColor: bar
            ? window.getComputedStyle(bar).backgroundColor
            : panelStyles.color,
          trackColor: track
            ? window.getComputedStyle(track).backgroundColor
            : panelStyles.backgroundColor,
          fontFamily: panelStyles.fontFamily,
        });
      }}
    >
      {singleCategory ? (
        <SingleCategorySummary
          label={singleCategory.label}
          value={singleCategoryValue}
          description={singleCategoryDescription}
        />
      ) : (
        <ul className="mt-5 space-y-5">
          {values.map((item) => (
            <li key={item.label}>
              <div className="mb-2 flex items-start justify-between gap-3 text-sm">
                <span className="break-words text-muted-foreground">
                  {item.label}
                </span>
                <strong className="tabular-nums">{item.value}</strong>
              </div>
              <div
                aria-hidden="true"
                className="h-3 overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${(item.value / maximum) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </DownloadableChartPanel>
  );
}

import type { AssistantshipTariffBasis } from "../schema-types";

export interface PaymentPreviewSchedule {
  weekday: number;
  startsAtMinute: number;
  endsAtMinute: number;
}

export interface PaymentPreviewTariff {
  basis: AssistantshipTariffBasis;
  monthlyRateClp: number;
  referenceMonthlyHours: number | null;
}

export interface PaymentPreviewMonth {
  month: string;
  scheduledMinutes: number | null;
  amountClp: number;
}

export interface PaymentPreviewResult {
  months: PaymentPreviewMonth[];
  totalAmountClp: number;
}

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;
const DAYS_PER_WEEK = 7;
const MILLISECONDS_PER_DAY = 86_400_000;
const MAX_MONTHS = 120;

export function offsetIsoDate(value: string, days: number): string {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function parseUtcDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    return null;
  }
  return parsed;
}

function minutesByWeekday(schedules: readonly PaymentPreviewSchedule[]): number[] | null {
  if (!schedules.length) return null;
  const sorted = [...schedules].sort(
    (a, b) => a.weekday - b.weekday || a.startsAtMinute - b.startsAtMinute,
  );
  const minutes = Array<number>(DAYS_PER_WEEK).fill(0);
  let previous: PaymentPreviewSchedule | undefined;
  for (const session of sorted) {
    const { weekday, startsAtMinute, endsAtMinute } = session;
    if (
      !Number.isInteger(weekday) ||
      weekday < 1 ||
      weekday > DAYS_PER_WEEK ||
      !Number.isInteger(startsAtMinute) ||
      !Number.isInteger(endsAtMinute) ||
      startsAtMinute < 0 ||
      endsAtMinute > MINUTES_PER_DAY ||
      endsAtMinute <= startsAtMinute
    ) {
      return null;
    }
    if (previous?.weekday === weekday && previous.endsAtMinute > startsAtMinute) {
      return null;
    }
    minutes[weekday % DAYS_PER_WEEK] += endsAtMinute - startsAtMinute;
    previous = session;
  }
  return minutes;
}

/**
 * Computes the month-by-month estimated payment preview matching the backend calculator.
 */
export function calculatePaymentPreview({
  startsOn,
  endsOn,
  tariff,
  schedules,
  weeklyHours,
}: {
  startsOn: string;
  endsOn: string;
  tariff: PaymentPreviewTariff;
  schedules: readonly PaymentPreviewSchedule[];
  weeklyHours: number;
}): PaymentPreviewResult | null {
  const start = parseUtcDate(startsOn);
  const end = parseUtcDate(endsOn);
  if (!start || !end || end < start) return null;
  if (!Number.isFinite(tariff.monthlyRateClp) || tariff.monthlyRateClp <= 0) {
    return null;
  }

  if (tariff.basis === "LEGACY_MONTHLY_WEEKLY_HOUR") {
    if (!Number.isFinite(weeklyHours) || weeklyHours <= 0) return null;
    const months: PaymentPreviewMonth[] = [];
    let totalAmountClp = 0;
    for (let cursor = new Date(start); cursor <= end;) {
      if (months.length >= MAX_MONTHS) return null;
      const nextMonth = new Date(
        Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1),
      );
      const lastDay = new Date(
        Math.min(end.getTime(), nextMonth.getTime() - MILLISECONDS_PER_DAY),
      );
      const days =
        Math.floor((lastDay.getTime() - cursor.getTime()) / MILLISECONDS_PER_DAY) + 1;
      const amountClp = Math.round((tariff.monthlyRateClp * weeklyHours * days) / 30);
      months.push({
        month: cursor.toISOString().slice(0, 7),
        scheduledMinutes: null,
        amountClp,
      });
      totalAmountClp += amountClp;
      cursor = nextMonth;
    }
    return { months, totalAmountClp };
  }

  const rateMinutes =
    tariff.basis === "SCHEDULED_HOURLY"
      ? MINUTES_PER_HOUR
      : (tariff.referenceMonthlyHours ?? 0) * MINUTES_PER_HOUR;
  if (!Number.isFinite(rateMinutes) || rateMinutes <= 0) return null;

  const weeklyMinutes = minutesByWeekday(schedules);
  if (!weeklyMinutes) return null;
  const weekTotal = weeklyMinutes.reduce((total, minutes) => total + minutes, 0);

  const months: PaymentPreviewMonth[] = [];
  let totalAmountClp = 0;
  let monthStart = new Date(start);
  monthStart.setUTCDate(1);
  while (monthStart <= end) {
    if (months.length >= MAX_MONTHS) return null;
    const nextMonth = new Date(monthStart);
    nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
    const first = start > monthStart ? start : monthStart;
    const last = new Date(
      Math.min(end.getTime(), nextMonth.getTime() - MILLISECONDS_PER_DAY),
    );
    const days = (last.getTime() - first.getTime()) / MILLISECONDS_PER_DAY + 1;
    let scheduledMinutes = Math.floor(days / DAYS_PER_WEEK) * weekTotal;
    for (let day = 0; day < days % DAYS_PER_WEEK; day++) {
      scheduledMinutes += weeklyMinutes[(first.getUTCDay() + day) % DAYS_PER_WEEK];
    }
    const amountClp = Math.round((tariff.monthlyRateClp * scheduledMinutes) / rateMinutes);
    months.push({
      month: monthStart.toISOString().slice(0, 7),
      scheduledMinutes,
      amountClp,
    });
    totalAmountClp += amountClp;
    monthStart = nextMonth;
  }

  return { months, totalAmountClp };
}

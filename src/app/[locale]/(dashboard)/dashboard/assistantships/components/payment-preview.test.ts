import { describe, expect, it } from "vitest";
import { calculatePaymentPreview } from "./payment-preview";

describe("calculatePaymentPreview", () => {
  it("calculates monthly breakdown for SCHEDULED_HOURLY based on actual calendar sessions", () => {
    // 2026-08-03 (Mon) to 2026-09-07 (Mon):
    // August has 5 Mondays (3, 10, 17, 24, 31) * 90 min = 450 min = 7.5 h -> 7.5 * 10000 = 75000
    // September has 1 Monday (7) * 90 min = 90 min = 1.5 h -> 1.5 * 10000 = 15000
    const result = calculatePaymentPreview({
      startsOn: "2026-08-03",
      endsOn: "2026-09-07",
      tariff: {
        basis: "SCHEDULED_HOURLY",
        monthlyRateClp: 10000,
        referenceMonthlyHours: null,
      },
      schedules: [{ weekday: 1, startsAtMinute: 1080, endsAtMinute: 1170 }],
      weeklyHours: 2,
    });

    expect(result).toEqual({
      months: [
        { month: "2026-08", scheduledMinutes: 450, amountClp: 75000 },
        { month: "2026-09", scheduledMinutes: 90, amountClp: 15000 },
      ],
      totalAmountClp: 90000,
    });
  });

  it("calculates monthly breakdown for SCHEDULED_MONTHLY_REFERENCE", () => {
    // August: 4 Thursdays (6, 13, 20, 27) * 90 min = 360 min = 6 h; reference = 12 h -> 50% of 120000 = 60000
    const result = calculatePaymentPreview({
      startsOn: "2026-08-01",
      endsOn: "2026-08-31",
      tariff: {
        basis: "SCHEDULED_MONTHLY_REFERENCE",
        monthlyRateClp: 120000,
        referenceMonthlyHours: 12,
      },
      schedules: [{ weekday: 4, startsAtMinute: 600, endsAtMinute: 690 }],
      weeklyHours: 2,
    });

    expect(result).toEqual({
      months: [{ month: "2026-08", scheduledMinutes: 360, amountClp: 60000 }],
      totalAmountClp: 60000,
    });
  });

  it("calculates monthly breakdown for LEGACY_MONTHLY_WEEKLY_HOUR", () => {
    // 2026-08-16 to 2026-09-15: Aug = 16 days, Sep = 15 days
    // 30000 * 2 * 16 / 30 = 32000; 30000 * 2 * 15 / 30 = 30000
    const result = calculatePaymentPreview({
      startsOn: "2026-08-16",
      endsOn: "2026-09-15",
      tariff: {
        basis: "LEGACY_MONTHLY_WEEKLY_HOUR",
        monthlyRateClp: 30000,
        referenceMonthlyHours: null,
      },
      schedules: [],
      weeklyHours: 2,
    });

    expect(result).toEqual({
      months: [
        { month: "2026-08", scheduledMinutes: null, amountClp: 32000 },
        { month: "2026-09", scheduledMinutes: null, amountClp: 30000 },
      ],
      totalAmountClp: 62000,
    });
  });

  it("returns null for overlapping schedules or invalid date ranges", () => {
    expect(
      calculatePaymentPreview({
        startsOn: "2026-08-10",
        endsOn: "2026-08-01",
        tariff: {
          basis: "SCHEDULED_HOURLY",
          monthlyRateClp: 10000,
          referenceMonthlyHours: null,
        },
        schedules: [{ weekday: 1, startsAtMinute: 600, endsAtMinute: 690 }],
        weeklyHours: 2,
      }),
    ).toBeNull();

    expect(
      calculatePaymentPreview({
        startsOn: "2026-08-01",
        endsOn: "2026-08-31",
        tariff: {
          basis: "SCHEDULED_HOURLY",
          monthlyRateClp: 10000,
          referenceMonthlyHours: null,
        },
        schedules: [
          { weekday: 1, startsAtMinute: 600, endsAtMinute: 690 },
          { weekday: 1, startsAtMinute: 650, endsAtMinute: 740 },
        ],
        weeklyHours: 2,
      }),
    ).toBeNull();
  });
});

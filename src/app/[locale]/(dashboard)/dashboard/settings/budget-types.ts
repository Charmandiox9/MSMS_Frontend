export const BUDGET_CATEGORY_LABELS = {
  HOURLY_TEACHERS: "defaultTeacher",
  ASSISTANTSHIPS: "defaultAssistantship",
} as const;

export type BudgetCategoryCode = keyof typeof BUDGET_CATEGORY_LABELS;

export const BUDGET_CATEGORY_CODES = Object.keys(
  BUDGET_CATEGORY_LABELS,
) as BudgetCategoryCode[];

export type BudgetAllocation = {
  code?: BudgetCategoryCode | null;
  name: string;
  amountClp: number;
};

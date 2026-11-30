import { useTranslations } from "next-intl";
import { Select } from "@/components/ui/FormControls";
import FormField from "@/components/ui/FormField";
import SearchField from "@/components/ui/SearchField";
import type { Filters, OptionsData } from "../graphql";

const STATES = ["ACTIVE", "SCHEDULED", "COMPLETED"] as const;

interface AssistantshipHistoryFiltersProps {
  search: string;
  filters: Filters;
  options?: OptionsData["assistantshipOptions"];
  onSearchChange: (value: string) => void;
  onFilterChange: (patch: Partial<Filters>) => void;
}

export default function AssistantshipHistoryFilters({
  search,
  filters,
  options,
  onSearchChange,
  onFilterChange,
}: AssistantshipHistoryFiltersProps) {
  const t = useTranslations("AssistantshipsPage");

  return (
    <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
      <SearchField
        label={t("filters.search")}
        value={search}
        placeholder={t("filters.searchPlaceholder")}
        onChange={onSearchChange}
      />
      <FormField id="assistantship-semester" label={t("filters.semester")}>
        {(field) => (
          <Select
            {...field}
            value={filters.semesterId ?? ""}
            onChange={(event) =>
              onFilterChange({ semesterId: event.target.value || undefined })
            }
          >
            <option value="">{t("filters.allSemesters")}</option>
            {options?.semesters.map((semester) => (
              <option key={semester.id} value={semester.id}>
                {semester.name}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      <FormField id="assistantship-teacher" label={t("filters.teacher")}>
        {(field) => (
          <Select
            {...field}
            value={filters.teacherId ?? ""}
            onChange={(event) =>
              onFilterChange({ teacherId: event.target.value || undefined })
            }
          >
            <option value="">{t("filters.allTeachers")}</option>
            {options?.teachers.map((teacher) => (
              <option key={teacher.id} value={teacher.id}>
                {teacher.name}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      <FormField id="assistantship-state" label={t("filters.state")}>
        {(field) => (
          <Select
            {...field}
            value={filters.state ?? ""}
            onChange={(event) =>
              onFilterChange({
                state: STATES.find((state) => state === event.target.value),
              })
            }
          >
            <option value="">{t("filters.allStates")}</option>
            {STATES.map((state) => (
              <option key={state} value={state}>
                {t(`states.${state}`)}
              </option>
            ))}
          </Select>
        )}
      </FormField>
    </div>
  );
}

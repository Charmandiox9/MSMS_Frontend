import { useTranslations } from "next-intl";
import { Select } from "@/components/ui/FormControls";
import { EditorialContent } from "@/features/editorial/EditorialContent";
import type {
  EditorialManagedEntry,
  EditorialRevisionView,
  EditorialRoleOption,
} from "@/features/editorial/schema-types";

type Props = {
  entry: EditorialManagedEntry;
  revision: EditorialRevisionView;
  roleOptions: EditorialRoleOption[];
  previewLanguage: "es" | "en";
  previewRole: string;
  visiblePreview: boolean;
  visibleGuide: boolean;
  rolesFailed: boolean;
  onLanguageChange: (language: "es" | "en") => void;
  onRoleChange: (role: string) => void;
};

export default function EditorialPreview({
  entry,
  revision,
  roleOptions,
  previewLanguage,
  previewRole,
  visiblePreview,
  visibleGuide,
  rolesFailed,
  onLanguageChange,
  onRoleChange,
}: Props) {
  const t = useTranslations("Editorial");

  return (
    <div className="space-y-5">
      <div className="grid max-w-xl gap-3 sm:grid-cols-2">
        <label className="min-w-0 space-y-1 text-sm font-medium">
          <span>{t("admin.previewLanguage")}</span>
          <Select
            value={previewLanguage}
            onChange={(event) =>
              onLanguageChange(event.target.value === "en" ? "en" : "es")
            }
          >
            <option value="es">{t("language.ES")}</option>
            <option value="en">{t("language.EN")}</option>
          </Select>
        </label>
        <label className="min-w-0 space-y-1 text-sm font-medium">
          <span>{t("audience.previewAs")}</span>
          <Select
            value={previewRole}
            onChange={(event) => onRoleChange(event.target.value)}
          >
            {previewRole &&
              !roleOptions.some(({ code }) => code === previewRole) && (
                <option value={previewRole}>{t("audience.activeRole")}</option>
              )}
            <option value="">{t("audience.noRole")}</option>
            {roleOptions.map(({ code, name }) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </Select>
        </label>
      </div>
      {rolesFailed && (
        <p role="alert" className="text-sm text-danger">
          {t("audience.loadError")}
        </p>
      )}
      {visiblePreview ? (
        <EditorialContent
          key={previewRole}
          publication={entry}
          revision={{
            ...revision,
            guideId: visibleGuide ? revision.guideId : null,
          }}
          preview
          previewRole={previewRole || null}
          language={previewLanguage}
        />
      ) : (
        <p role="status" className="rounded-xl border border-border bg-card p-5">
          {t("audience.hiddenPreview")}
        </p>
      )}
    </div>
  );
}

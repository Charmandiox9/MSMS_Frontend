import { useTranslations } from "next-intl";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import {
  editorialDestinations,
  editorialTopics,
  fieldClass,
} from "@/features/editorial/presentation";
import type {
  EditorialManagedEntry,
  EditorialRevisionView,
  EditorialRoleOption,
} from "@/features/editorial/schema-types";
import AudienceFields from "./AudienceFields";
import DraftFiles from "./DraftFiles";

const textFields = [
  { key: "title", es: "titleEs", en: "titleEn", max: 180 },
  { key: "summary", es: "summaryEs", en: "summaryEn", max: 500 },
  { key: "body", es: "bodyEs", en: "bodyEn", max: 12_000 },
] as const;

const destinations = Object.keys(editorialDestinations) as Array<
  keyof typeof editorialDestinations
>;

type Props = {
  entry: EditorialManagedEntry;
  role: string;
  revision: EditorialRevisionView;
  roleOptions: EditorialRoleOption[];
  restricted: boolean;
  disabled: boolean;
  rolesLoading: boolean;
  rolesFailed: boolean;
  guideSearch: string;
  guides: EditorialManagedEntry[];
  guideLoading: boolean;
  guideFailed: boolean;
  onGuideSearchChange: (value: string) => void;
  onUpdate: (changes: Partial<EditorialRevisionView>) => void;
  onAudienceModeChange: (restricted: boolean) => void;
  onFilesBusy: (busy: boolean) => void;
};

export default function EditorialDraftFields({
  entry,
  role,
  revision,
  roleOptions,
  restricted,
  disabled,
  rolesLoading,
  rolesFailed,
  guideSearch,
  guides,
  guideLoading,
  guideFailed,
  onGuideSearchChange,
  onUpdate,
  onAudienceModeChange,
  onFilesBusy,
}: Props) {
  const t = useTranslations("Editorial");

  return (
    <div className="max-w-5xl space-y-5 rounded-2xl border border-border bg-card p-4 sm:p-6">
      <AudienceFields
        roles={roleOptions}
        selected={revision.roleCodes}
        restricted={restricted}
        disabled={disabled}
        loading={rolesLoading}
        failed={rolesFailed}
        onSelect={(roleCodes) => onUpdate({ roleCodes })}
        onMode={onAudienceModeChange}
      />
      <fieldset
        disabled={disabled}
        className="grid min-w-0 gap-3 sm:grid-cols-2"
      >
        <label className="min-w-0 space-y-1 text-sm font-medium">
          <span>{t("module")}</span>
          <Select
            className={fieldClass}
            value={revision.topic ?? ""}
            onChange={(event) =>
              onUpdate({
                topic:
                  editorialTopics.find((item) => item === event.target.value) ??
                  null,
              })
            }
          >
            <option value="">{t("admin.selectModule")}</option>
            {editorialTopics.map((item) => (
              <option key={item} value={item}>
                {t(`topic.${item}`)}
              </option>
            ))}
          </Select>
        </label>
        <label className="min-w-0 space-y-1 text-sm font-medium">
          <span>{t("admin.destination")}</span>
          <Select
            className={fieldClass}
            value={revision.destination ?? ""}
            onChange={(event) =>
              onUpdate({
                destination:
                  destinations.find((item) => item === event.target.value) ??
                  null,
              })
            }
          >
            <option value="">{t("admin.none")}</option>
            {destinations.map((item) => (
              <option key={item} value={item}>
                {t(`destination.${item}`)}
              </option>
            ))}
          </Select>
        </label>
        {entry.kind === "NEWS" && (
          <>
            <label className="min-w-0 space-y-1 text-sm font-medium">
              <span>{t("admin.findGuide")}</span>
              <Input
                type="search"
                maxLength={100}
                value={guideSearch}
                onChange={(event) => onGuideSearchChange(event.target.value)}
              />
            </label>
            <label className="min-w-0 space-y-1 text-sm font-medium">
              <span>{t("relatedGuide")}</span>
              <Select
                className={fieldClass}
                value={revision.guideId ?? ""}
                onChange={(event) =>
                  onUpdate({ guideId: event.target.value || null })
                }
              >
                <option value="">{t("admin.none")}</option>
                {revision.guideId &&
                  !guides.some((guide) => guide.id === revision.guideId) && (
                    <option value={revision.guideId}>
                      {t("admin.selectedGuide")}
                    </option>
                  )}
                {guides.map((guide) => (
                  <option key={guide.id} value={guide.id}>
                    {guide.published?.titleEs}
                  </option>
                ))}
              </Select>
              {guideLoading && (
                <span role="status" className="text-sm text-muted-foreground">
                  {t("loading")}
                </span>
              )}
              {guideFailed && (
                <span role="alert" className="text-sm text-danger">
                  {t("admin.guideLoadError")}
                </span>
              )}
            </label>
          </>
        )}
      </fieldset>
      <p className="text-sm text-muted-foreground">{t("admin.bodyHelp")}</p>
      <div className="grid min-w-0 gap-5 lg:grid-cols-2">
        {(["es", "en"] as const).map((language) => (
          <fieldset
            key={language}
            disabled={disabled}
            className="min-w-0 space-y-3 rounded-xl border border-border p-4"
          >
            <legend className="px-1 text-sm font-bold">
              {t(language === "es" ? "admin.spanish" : "admin.english")}
            </legend>
            {textFields.map(({ key, max, ...names }) => (
              <label
                key={key}
                className="block min-w-0 space-y-1 text-sm font-medium"
              >
                <span>{t(`admin.fields.${key}`)}</span>
                {key === "title" ? (
                  <Input
                    className={fieldClass}
                    maxLength={max}
                    value={revision[names[language]] ?? ""}
                    onChange={(event) =>
                      onUpdate({ [names[language]]: event.target.value })
                    }
                  />
                ) : (
                  <Textarea
                    className={fieldClass}
                    maxLength={max}
                    rows={key === "body" ? 8 : 3}
                    value={revision[names[language]] ?? ""}
                    onChange={(event) =>
                      onUpdate({ [names[language]]: event.target.value })
                    }
                  />
                )}
              </label>
            ))}
          </fieldset>
        ))}
      </div>
      <DraftFiles
        entryId={entry.id}
        role={role}
        files={revision.files}
        onChange={(files) => onUpdate({ files })}
        busy={disabled}
        onBusy={onFilesBusy}
      />
    </div>
  );
}

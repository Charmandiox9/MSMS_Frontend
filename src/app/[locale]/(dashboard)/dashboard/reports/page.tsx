import AcademicReports from "./components/AcademicReports";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const dataset = Array.isArray(params?.dataset)
    ? params.dataset[0]
    : params?.dataset;
  return (
    <AcademicReports
      initialDataset={dataset === "pduIndicators" ? dataset : undefined}
    />
  );
}

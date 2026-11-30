import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderAs } from "@/test/render";
import { PageSkeleton, TableSkeleton } from "./LoadingSkeletons";

describe("PageSkeleton", () => {
  it("announces one loading state and lays out the page from header to results", () => {
    renderAs(
      <PageSkeleton
        label="Cargando asignaturas"
        layout="subjects"
        actionCount={3}
      />,
      ["ACADEMIC_SECRETARY"],
    );

    expect(screen.getAllByRole("status")).toHaveLength(1);
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("Cargando asignaturas");
    const visualSkeleton = status.parentElement?.querySelector(
      '[aria-hidden="true"]',
    );

    expect(status.parentElement?.getAttribute("aria-busy")).toBe("true");
    expect(visualSkeleton?.firstElementChild?.tagName).toBe("HEADER");
    expect(visualSkeleton?.children[1]?.className).toContain("space-y-5");
    expect(visualSkeleton?.querySelector(".divide-y")).not.toBeNull();
  });

  it("matches the seven-column justification history table", () => {
    const { container } = renderAs(
      <PageSkeleton
        label="Cargando historial"
        layout="justificationHistory"
        actionCount={0}
      />,
      ["ACADEMIC_SECRETARY"],
    );

    const status = screen.getByRole("status");
    const skeletons = status.parentElement?.querySelector('[aria-hidden="true"]');
    const sevenColumnGrids = skeletons?.querySelectorAll(
      '[class*="md:grid-cols-7"]',
    );

    expect(status.textContent).toBe("Cargando historial");
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(sevenColumnGrids?.length).toBeGreaterThan(0);
    expect(container.querySelectorAll('[class*="xl:grid-cols-6"]')).toHaveLength(1);
  });

  it("supports responsive table columns when actions appear at extra-large widths", () => {
    const { container } = renderAs(
      <TableSkeleton columns={3} xlColumns={4} />,
      ["ACADEMIC_SECRETARY"],
    );
    const header = container.querySelector('[class*="md:grid-cols-3"]');

    expect(header?.className).toContain("xl:grid-cols-4");
    expect(header?.children).toHaveLength(4);
    expect(header?.lastElementChild?.className).toContain("hidden xl:block");
  });
});

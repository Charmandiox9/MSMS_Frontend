import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderAs } from "@/test/render";
import AssistantshipWorkflowGuide from "./AssistantshipWorkflowGuide";

describe("AssistantshipWorkflowGuide", () => {
  it("explains the selection steps and opens the application review", () => {
    const onReview = vi.fn();
    renderAs(<AssistantshipWorkflowGuide onReview={onReview} />, ["TEACHING_SUPPORT_COORDINATOR"]);

    expect(screen.getByRole("heading", { name: "Flujo de selección y confirmación" })).toBeDefined();
    expect(screen.getByText(/exporta la nómina para compartirla con el docente/i)).toBeDefined();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: "Revisar postulaciones" }));
    expect(onReview).toHaveBeenCalledOnce();
  });
});

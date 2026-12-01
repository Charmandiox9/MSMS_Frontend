import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Button from "./Button";

describe("Button", () => {
  it("keeps tertiary actions visible with the semantic accent text", () => {
    render(
      <Button variant="tertiary" data-testid="cancel-button">
        Cancelar
      </Button>,
    );

    const button = screen.getByRole("button", { name: "Cancelar" });
    expect(button.className).toContain("text-primary");
    expect(button.className).toContain("focus-visible:outline-focus");
  });

  it("disables itself and announces loading while work is in progress", () => {
    render(<Button loading>Guardando</Button>);

    const button = screen.getByRole("button", { name: "Guardando" });
    expect(button).toHaveProperty("disabled", true);
    expect(button.getAttribute("aria-busy")).toBe("true");
  });
});

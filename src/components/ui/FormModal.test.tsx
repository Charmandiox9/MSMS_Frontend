import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderAs } from "@/test/render";
import FormModal from "./FormModal";

describe("FormModal", () => {
  it("uses the shared form width by default", () => {
    renderAs(
      <FormModal isOpen onClose={vi.fn()} closeLabel="Cerrar" title="Editar">
        <form>
          <label>
            Nombre
            <input />
          </label>
        </form>
      </FormModal>,
      ["SYSTEM_ADMIN"],
    );

    expect(screen.getByRole("dialog").firstElementChild?.className).toContain(
      "max-w-2xl",
    );
  });
});

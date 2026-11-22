import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Button from "./Button";
import FormField from "./FormField";
import { Input } from "./FormControls";

describe("Shared form controls", () => {
  it("keeps a secondary action from submitting a form by default", () => {
    const onSubmit = vi.fn();
    const onCancel = vi.fn();
    render(
      <form onSubmit={onSubmit}>
        <Button variant="secondary" onClick={onCancel}>Cancel edits</Button>
      </form>,
    );

    const cancel = screen.getByRole("button", { name: "Cancel edits" });
    cancel.focus();
    expect(document.activeElement).toBe(cancel);
    fireEvent.click(cancel);
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("exposes saving and prevents clicks while a request is pending", () => {
    const onClick = vi.fn();
    render(<Button loading onClick={onClick}>Saving subject</Button>);
    const button = screen.getByRole("button", { name: "Saving subject", busy: true });
    expect(button).toHaveProperty("disabled", true);
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("associates the label, help and validation message with the native input", () => {
    render(
      <FormField
        id="course-code"
        label="Course code"
        optionalLabel="optional"
        description="Use the code shown in the catalogue."
        error="Enter a code without spaces."
      >
        {(attributes) => <Input {...attributes} defaultValue="A B" />}
      </FormField>,
    );

    const control = screen.getByRole("textbox", {
      name: /^Course code\s*\(optional\)$/,
      description: "Use the code shown in the catalogue. Enter a code without spaces.",
    });
    expect(control.getAttribute("aria-invalid")).toBe("true");
    expect(control).toHaveProperty("value", "A B");
    expect(screen.getByRole("alert").textContent).toBe("Enter a code without spaces.");
  });
});

import { vi } from "vitest";

export function mockFileReaderBase64(base64: string) {
  return vi
    .spyOn(FileReader.prototype, "readAsDataURL")
    .mockImplementation(function (this: FileReader) {
      Object.defineProperty(this, "result", {
        configurable: true,
        value: `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${base64}`,
      });
      queueMicrotask(() => this.dispatchEvent(new ProgressEvent("load")));
    });
}

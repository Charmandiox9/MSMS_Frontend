import { resolve } from "node:path";
import {
  test as base,
  expect,
  type BrowserContext,
  type Page,
} from "@playwright/test";
import { BACKEND_URL } from '../playwright.config';

type AxeViolation = {
  id: string;
  impact: string | null;
  help: string;
  nodes: { target: string[] }[];
};

type AxeEngine = {
  run(
    context: Document,
    options: { runOnly: { type: "tag"; values: string[] } },
  ): Promise<{ violations: AxeViolation[] }>;
};

const axeScriptPath = resolve(process.cwd(), "node_modules/axe-core/axe.min.js");

export type Account = 'admin' | 'secretary' | 'coordinator' | 'analyst' | 'multi';

/** Inicia sesión dejando la cookie que emite el backend tras el login con Google. */
export async function loginAs(context: BrowserContext, account: Account) {
  await context.addCookies([
    { name: 'token', value: account, domain: 'localhost', path: '/', httpOnly: true, sameSite: 'Lax' },
  ]);
}

export async function expectNoAccessibilityViolations(page: Page) {
  await page.addScriptTag({ path: axeScriptPath });
  const violations = await page.evaluate(async () => {
    const axe = (window as Window & { axe?: AxeEngine }).axe;
    if (!axe) throw new Error("axe-core no se cargó en la página.");

    const result = await axe.run(document, {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      },
    });

    return result.violations.map(({ id, impact, help, nodes }) => ({
      id,
      impact,
      help,
      targets: nodes.map((node) => node.target.join(", ")),
    }));
  });

  expect(violations, "La vista debe cumplir WCAG 2.2 AA en axe-core").toEqual([]);
}

export async function backendState() {
  const response = await fetch(`${BACKEND_URL}/__state`);
  return (await response.json()) as {
    inbox: { id: string }[];
    justifications: { id: string; status: string; reasonCategory?: string; rejectionReason?: string | null }[];
    users: { id: string; roles: { code: string }[] }[];
    decisions: Record<string, unknown>[];
  };
}

export const test = base.extend<{ resetBackend: void }>({
  context: async ({ context }, use) => {
    await context.addInitScript(() => localStorage.setItem('marsys_essential_storage_notice_dismissed', '1'));
    await use(context);
  },
  resetBackend: [
    async ({}, use) => {
      await fetch(`${BACKEND_URL}/__reset`, { method: 'POST' });
      await use();
    },
    { auto: true },
  ],
});

export { expect };

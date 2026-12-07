import { withBasePath } from './base-path';

type RuntimeConfig = {
  graphqlUrl?: string | null;
};

const buildTimeGraphqlUrl = process.env.NEXT_PUBLIC_API_URL;
const RUNTIME_CONFIG_TIMEOUT_MS = 4_000;
type RuntimeGraphqlUrlResult = {
  url?: string;
  retryable: boolean;
};

let runtimeGraphqlUrlPromise:
  | Promise<RuntimeGraphqlUrlResult>
  | undefined;

const normalizeGraphqlUrl = (url: string | undefined | null) =>
  url ? withBasePath(url.replace(/\/graphql\/?$/, '')) : undefined;

export async function resolveApiBaseUrl(): Promise<string | undefined> {
  const buildTimeBaseUrl = normalizeGraphqlUrl(buildTimeGraphqlUrl);
  if (typeof window === 'undefined') return buildTimeBaseUrl;

  const runtimeConfigPromise = (runtimeGraphqlUrlPromise ??= (async () => {
    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      RUNTIME_CONFIG_TIMEOUT_MS,
    );

    try {
      const response = await fetch(withBasePath('/api/runtime-config'), {
        cache: 'no-store',
        signal: controller.signal,
      });
      if (!response.ok) return { retryable: true };
      const config = (await response.json()) as RuntimeConfig;
      return {
        url: normalizeGraphqlUrl(config.graphqlUrl),
        retryable: false,
      };
    } catch {
      return { retryable: true };
    } finally {
      clearTimeout(timeoutId);
    }
  })());
  const runtimeConfig = await runtimeConfigPromise;
  if (runtimeConfig.retryable && runtimeGraphqlUrlPromise === runtimeConfigPromise) {
    runtimeGraphqlUrlPromise = undefined;
  }

  return runtimeConfig.url ?? buildTimeBaseUrl;
}

export function getBuildTimeAuthBaseUrl(): string | undefined {
  return normalizeGraphqlUrl(buildTimeGraphqlUrl);
}

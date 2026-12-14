import { afterEach, describe, expect, it, vi } from 'vitest';

async function loadRuntimeConfig(buildTimeUrl?: string) {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_API_URL', buildTimeUrl ?? '');
  return import('./runtime-config');
}

describe('runtime-config', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('prefiere la URL entregada en runtime y le quita /graphql', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ graphqlUrl: 'https://marsys.test/api/graphql/' })));
    const { resolveApiBaseUrl } = await loadRuntimeConfig('http://localhost:3001/api/graphql');

    await expect(resolveApiBaseUrl()).resolves.toBe('https://marsys.test/api');
  });

  it('consulta /api/runtime-config una sola vez', async () => {
    const fetchMock = vi.fn(async () => Response.json({ graphqlUrl: '/api/graphql' }));
    vi.stubGlobal('fetch', fetchMock);
    const { resolveApiBaseUrl } = await loadRuntimeConfig();

    await resolveApiBaseUrl();
    await resolveApiBaseUrl();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    await expect(resolveApiBaseUrl()).resolves.toBe('/api');
  });

  it('reintenta la configuración runtime tras un fallo temporal', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(
        Response.json({ graphqlUrl: 'https://marsys.test/api/graphql' }),
      );
    vi.stubGlobal('fetch', fetchMock);
    const { resolveApiBaseUrl } = await loadRuntimeConfig();

    await expect(resolveApiBaseUrl()).resolves.toBeUndefined();
    await expect(resolveApiBaseUrl()).resolves.toBe('https://marsys.test/api');

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['la respuesta no es OK', async () => new Response(null, { status: 500 })],
    ['la red falla', async () => Promise.reject(new TypeError('Failed to fetch'))],
    ['runtime no trae URL', async () => Response.json({ graphqlUrl: null })],
  ])('vuelve a la URL de build si %s', async (_case, response) => {
    vi.stubGlobal('fetch', vi.fn(response));
    const { resolveApiBaseUrl } = await loadRuntimeConfig('http://localhost:3001/api/graphql');

    await expect(resolveApiBaseUrl()).resolves.toBe('http://localhost:3001/api');
  });

  it('expone la URL de build para el login con Google', async () => {
    const { getBuildTimeAuthBaseUrl } = await loadRuntimeConfig('http://localhost:3001/api/graphql');

    expect(getBuildTimeAuthBaseUrl()).toBe('http://localhost:3001/api');
  });
  it('keeps runtime configuration and OAuth under the public base path', async () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_PATH', '/fasol/marsys');
    const fetchMock = vi.fn(async () => Response.json({ graphqlUrl: '/api/graphql' }));
    vi.stubGlobal('fetch', fetchMock);
    const { resolveApiBaseUrl, getBuildTimeAuthBaseUrl } = await loadRuntimeConfig('/api/graphql');
    expect(getBuildTimeAuthBaseUrl()).toBe('/fasol/marsys/api');
    await expect(resolveApiBaseUrl()).resolves.toBe('/fasol/marsys/api');
    expect(fetchMock).toHaveBeenCalledWith(
      '/fasol/marsys/api/runtime-config',
      expect.objectContaining({
        cache: 'no-store',
        signal: expect.any(AbortSignal),
      }),
    );
  });

  it('usa la URL de build si la configuración en runtime no responde', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn((_input: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener(
          'abort',
          () => reject(new DOMException('Aborted', 'AbortError')),
          { once: true },
        );
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const { resolveApiBaseUrl } = await loadRuntimeConfig('http://localhost:3001/api/graphql');
    const pendingBaseUrl = resolveApiBaseUrl();

    await vi.runAllTimersAsync();

    await expect(pendingBaseUrl).resolves.toBe('http://localhost:3001/api');
  });
});

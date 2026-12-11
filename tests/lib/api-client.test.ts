import { createApiClient } from '@/lib/api/api-client';
import { ApiError } from '@/lib/api/api-error';

const globalWithDev = globalThis as typeof globalThis & { __DEV__: boolean };
type FetchArgs = [input: URL | RequestInfo, init?: RequestInit];

const createMockResponse = ({
  ok = true,
  status = 200,
  contentType = 'application/json',
  jsonData,
  textData = '',
  jsonThrows = false,
}: {
  ok?: boolean;
  status?: number;
  contentType?: string;
  jsonData?: unknown;
  textData?: string;
  jsonThrows?: boolean;
}): Response =>
  ({
    ok,
    status,
    headers: new Headers(contentType ? { 'content-type': contentType } : undefined),
    json: jest.fn(async () => {
      if (jsonThrows) {
        throw new SyntaxError('Unexpected token');
      }
      return jsonData;
    }),
    text: jest.fn(async () => textData),
  }) as unknown as Response;

describe('ApiClient', () => {
  const originalDev = globalWithDev.__DEV__;

  afterEach(() => {
    globalWithDev.__DEV__ = originalDev;
    jest.useRealTimers();
  });

  it('sends GET requests with query parameters and parses JSON responses', async () => {
    const fetchMock = jest.fn<Promise<Response>, FetchArgs>(async () =>
      createMockResponse({ jsonData: { items: ['a', 'b'] } }),
    );
    const client = createApiClient({
      baseUrl: 'https://api.example.com/v1',
      defaultHeaders: { 'X-Client': 'template' },
      fetchImplementation: fetchMock,
    });

    const data = await client.get<{ items: string[] }>('/items', {
      query: {
        active: true,
        ignoredNull: null,
        ignoredUndefined: undefined,
        page: 2,
        tag: ['expo', 'ts'],
      },
    });

    expect(data).toEqual({ items: ['a', 'b'] });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('https://api.example.com/v1/items?active=true&page=2&tag=expo&tag=ts');
    expect(init?.method).toBe('GET');
    const headers = init?.headers as Headers;
    expect(headers.get('Accept')).toBe('application/json');
    expect(headers.get('X-Client')).toBe('template');
  });

  it('serializes JSON bodies for POST, PUT, PATCH, and handles 204 DELETE responses', async () => {
    const fetchMock = jest
      .fn<Promise<Response>, FetchArgs>()
      .mockResolvedValueOnce(createMockResponse({ jsonData: { id: 1 } }))
      .mockResolvedValueOnce(createMockResponse({ jsonData: { id: 1, updated: true } }))
      .mockResolvedValueOnce(createMockResponse({ jsonData: { id: 1, patched: true } }))
      .mockResolvedValueOnce(createMockResponse({ status: 204, contentType: '' }));

    const client = createApiClient({
      baseUrl: 'https://api.example.com',
      fetchImplementation: fetchMock,
    });

    await expect(client.post('/items', { name: 'Alpha' })).resolves.toEqual({ id: 1 });
    await expect(client.put('/items/1', { name: 'Beta' })).resolves.toEqual({
      id: 1,
      updated: true,
    });
    await expect(client.patch('/items/1', { name: 'Gamma' })).resolves.toEqual({
      id: 1,
      patched: true,
    });
    await expect(client.delete('/items/1')).resolves.toBeUndefined();

    const [, postInit] = fetchMock.mock.calls[0] ?? [];
    expect(postInit?.body).toBe(JSON.stringify({ name: 'Alpha' }));
    expect((postInit?.headers as Headers).get('Content-Type')).toBe('application/json');
  });

  it('parses plain text responses and throws INVALID_RESPONSE on malformed JSON', async () => {
    const fetchMock = jest
      .fn<Promise<Response>, FetchArgs>()
      .mockResolvedValueOnce(createMockResponse({ contentType: 'text/plain', textData: 'healthy' }))
      .mockResolvedValueOnce(createMockResponse({ jsonThrows: true }));

    const client = createApiClient({
      baseUrl: 'https://api.example.com',
      fetchImplementation: fetchMock,
    });

    await expect(client.get<string>('/health')).resolves.toBe('healthy');
    await expect(client.get('/broken')).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
      isRetryable: false,
    });
  });

  it('normalizes HTTP errors and marks only 5xx responses as retryable', async () => {
    const fetchMock = jest
      .fn<Promise<Response>, FetchArgs>()
      .mockResolvedValueOnce(createMockResponse({ ok: false, status: 404 }))
      .mockResolvedValueOnce(createMockResponse({ ok: false, status: 503 }));

    const client = createApiClient({
      baseUrl: 'https://api.example.com',
      fetchImplementation: fetchMock,
    });

    await expect(client.get('/missing')).rejects.toMatchObject({
      code: 'HTTP_ERROR',
      status: 404,
      isRetryable: false,
    });

    await expect(client.get('/outage')).rejects.toMatchObject({
      code: 'HTTP_ERROR',
      status: 503,
      isRetryable: true,
    });
  });

  it('rejects missing, credentialed, or insecure production base URLs', async () => {
    const unconfiguredClient = createApiClient();
    await expect(unconfiguredClient.get('/items')).rejects.toMatchObject({
      code: 'API_NOT_CONFIGURED',
    });

    expect(() => createApiClient({ baseUrl: 'https://user:pass@api.example.com' })).toThrow(
      ApiError,
    );

    globalWithDev.__DEV__ = false;
    expect(() => createApiClient({ baseUrl: 'http://api.example.com' })).toThrow(
      expect.objectContaining({ code: 'INSECURE_BASE_URL' }),
    );
  });

  it('rejects absolute or protocol-relative request paths', async () => {
    const fetchMock = jest.fn<Promise<Response>, FetchArgs>();
    const client = createApiClient({
      baseUrl: 'https://api.example.com',
      fetchImplementation: fetchMock,
    });

    await expect(client.get('https://evil.example/steal')).rejects.toMatchObject({
      code: 'INVALID_REQUEST_PATH',
    });
    await expect(client.get('//evil.example/steal')).rejects.toMatchObject({
      code: 'INVALID_REQUEST_PATH',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('maps caller aborts, timeouts, and network failures to normalized ApiError codes', async () => {
    const callerAbortController = new AbortController();
    callerAbortController.abort();

    const abortFetch = jest.fn<Promise<Response>, FetchArgs>(async (_input, init) => {
      if (init?.signal?.aborted) {
        throw new Error('Aborted');
      }
      return createMockResponse({ jsonData: {} });
    });

    const client = createApiClient({
      baseUrl: 'https://api.example.com',
      fetchImplementation: abortFetch,
    });

    await expect(
      client.get('/cancelled', { signal: callerAbortController.signal }),
    ).rejects.toMatchObject({
      code: 'REQUEST_ABORTED',
      isRetryable: false,
    });

    const networkFetch = jest.fn<Promise<Response>, FetchArgs>(async () => {
      throw new TypeError('Network request failed');
    });
    const networkClient = createApiClient({
      baseUrl: 'https://api.example.com',
      fetchImplementation: networkFetch,
    });

    await expect(networkClient.get('/offline')).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
      isRetryable: true,
    });

    jest.useFakeTimers();
    const hangingFetch = jest.fn<Promise<Response>, FetchArgs>(
      (_input, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new Error('Timeout abort'));
          });
        }),
    );

    const timeoutClient = createApiClient({
      baseUrl: 'https://api.example.com',
      fetchImplementation: hangingFetch,
      timeoutMs: 50,
    });

    const pendingRequest = timeoutClient.get('/slow');
    jest.advanceTimersByTime(60);

    await expect(pendingRequest).rejects.toMatchObject({
      code: 'REQUEST_TIMEOUT',
      isRetryable: true,
    });
  });
});

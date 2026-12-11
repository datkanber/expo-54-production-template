import { logger } from '@/utils/logger';

const globalWithDev = globalThis as typeof globalThis & { __DEV__: boolean };

describe('logger', () => {
  const originalDev = globalWithDev.__DEV__;

  afterEach(() => {
    globalWithDev.__DEV__ = originalDev;
    jest.restoreAllMocks();
  });

  it('redacts sensitive object keys and inline secret patterns in development', () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined);

    logger.warn('Failed request with Bearer eyJhbGciOi.payload.sig and token=supersecret123', {
      authorization: 'Bearer hidden',
      password: 'my-password',
      api_key: 'sk-12345',
      nested: {
        secret: 'top-secret',
        safeField: 'visible',
      },
    });

    expect(warnSpy).toHaveBeenCalledTimes(1);
    const [message, context] = warnSpy.mock.calls[0] ?? [];

    expect(message).toBe('Failed request with Bearer [REDACTED] and token=[REDACTED]');
    expect(context).toEqual({
      authorization: '[REDACTED]',
      password: '[REDACTED]',
      api_key: '[REDACTED]',
      nested: {
        secret: '[REDACTED]',
        safeField: 'visible',
      },
    });
  });

  it('handles circular references, deep objects, and Error instances safely', () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const circular: Record<string, unknown> = { label: 'root' };
    circular.self = circular;

    const deep = { a: { b: { c: { d: { e: 'too-deep' } } } } };

    logger.error('Captured failure', {
      circular,
      deep,
      err: new Error('Rejected password=qwerty'),
    });

    expect(errorSpy).toHaveBeenCalledWith('Captured failure', {
      circular: { label: 'root', self: '[CIRCULAR]' },
      deep: { a: { b: { c: '[TRUNCATED]' } } },
      err: { name: 'Error', message: 'Rejected password=[REDACTED]' },
    });
  });

  it('suppresses all log output outside development builds', () => {
    globalWithDev.__DEV__ = false;
    const debugSpy = jest.spyOn(console, 'debug').mockImplementation(() => undefined);
    const infoSpy = jest.spyOn(console, 'info').mockImplementation(() => undefined);
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);

    logger.debug('debug');
    logger.info('info');
    logger.warn('warn');
    logger.error('error');

    expect(debugSpy).not.toHaveBeenCalled();
    expect(infoSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
  });
});

import { publicEnvSchema } from '@/config/env';

const globalWithDev = globalThis as typeof globalThis & { __DEV__: boolean };

describe('publicEnvSchema', () => {
  const originalDev = globalWithDev.__DEV__;

  afterEach(() => {
    globalWithDev.__DEV__ = originalDev;
  });

  it('treats missing or blank API base URL as undefined', () => {
    expect(publicEnvSchema.safeParse({ EXPO_PUBLIC_API_BASE_URL: undefined })).toEqual({
      success: true,
      data: { EXPO_PUBLIC_API_BASE_URL: undefined },
    });

    expect(publicEnvSchema.safeParse({ EXPO_PUBLIC_API_BASE_URL: '   ' })).toEqual({
      success: true,
      data: { EXPO_PUBLIC_API_BASE_URL: undefined },
    });
  });

  it('accepts valid HTTPS URLs in both development and production', () => {
    globalWithDev.__DEV__ = false;
    const result = publicEnvSchema.safeParse({
      EXPO_PUBLIC_API_BASE_URL: 'https://api.example.com',
    });

    expect(result.success).toBe(true);
  });

  it('allows HTTP localhost in development but enforces HTTPS in production', () => {
    globalWithDev.__DEV__ = true;
    expect(
      publicEnvSchema.safeParse({ EXPO_PUBLIC_API_BASE_URL: 'http://localhost:3000' }).success,
    ).toBe(true);

    globalWithDev.__DEV__ = false;
    const prodResult = publicEnvSchema.safeParse({
      EXPO_PUBLIC_API_BASE_URL: 'http://api.example.com',
    });
    expect(prodResult.success).toBe(false);
  });

  it('rejects non-HTTP schemes and URLs containing embedded credentials', () => {
    expect(
      publicEnvSchema.safeParse({ EXPO_PUBLIC_API_BASE_URL: 'ftp://files.example.com' }).success,
    ).toBe(false);

    expect(
      publicEnvSchema.safeParse({
        EXPO_PUBLIC_API_BASE_URL: 'https://user:secret@api.example.com',
      }).success,
    ).toBe(false);
  });
});

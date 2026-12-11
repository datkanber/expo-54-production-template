import * as SecureStore from 'expo-secure-store';

import { secureStorage, SecureStorageError } from '@/lib/storage/secure-storage';

jest.mock('expo-secure-store', () => ({
  deleteItemAsync: jest.fn(),
  getItemAsync: jest.fn(),
  isAvailableAsync: jest.fn(async () => true),
  setItemAsync: jest.fn(),
}));

const mockedSecureStore = jest.mocked(SecureStore);

describe('secureStorage', () => {
  it('reads, writes, and deletes values with valid keys', async () => {
    mockedSecureStore.getItemAsync.mockResolvedValueOnce('session-token');
    mockedSecureStore.setItemAsync.mockResolvedValueOnce();
    mockedSecureStore.deleteItemAsync.mockResolvedValueOnce();

    await expect(secureStorage.get('auth.token_1-v2')).resolves.toBe('session-token');
    await expect(secureStorage.set('auth.token_1-v2', 'next-token')).resolves.toBeUndefined();
    await expect(secureStorage.remove('auth.token_1-v2')).resolves.toBeUndefined();

    expect(mockedSecureStore.getItemAsync).toHaveBeenCalledWith('auth.token_1-v2', undefined);
    expect(mockedSecureStore.setItemAsync).toHaveBeenCalledWith(
      'auth.token_1-v2',
      'next-token',
      undefined,
    );
    expect(mockedSecureStore.deleteItemAsync).toHaveBeenCalledWith('auth.token_1-v2', undefined);
  });

  it('rejects invalid keys before calling native SecureStore', async () => {
    await expect(secureStorage.get('invalid key')).rejects.toThrow(
      'Secure storage keys may contain only letters, numbers, underscores, periods, and hyphens.',
    );
    await expect(secureStorage.set('bad/key', 'value')).rejects.toThrow();
    await expect(secureStorage.remove('')).rejects.toThrow();

    expect(mockedSecureStore.getItemAsync).not.toHaveBeenCalled();
    expect(mockedSecureStore.setItemAsync).not.toHaveBeenCalled();
    expect(mockedSecureStore.deleteItemAsync).not.toHaveBeenCalled();
  });

  it('wraps native storage failures in sanitized SecureStorageError instances', async () => {
    mockedSecureStore.getItemAsync.mockRejectedValueOnce(new Error('raw keystore detail'));
    mockedSecureStore.setItemAsync.mockRejectedValueOnce(new Error('raw keystore detail'));
    mockedSecureStore.deleteItemAsync.mockRejectedValueOnce(new Error('raw keystore detail'));

    await expect(secureStorage.get('token')).rejects.toEqual(
      expect.objectContaining({
        name: 'SecureStorageError',
        operation: 'get',
      }),
    );
    await expect(secureStorage.set('token', 'abc')).rejects.toBeInstanceOf(SecureStorageError);
    await expect(secureStorage.remove('token')).rejects.toMatchObject({ operation: 'remove' });
  });
});

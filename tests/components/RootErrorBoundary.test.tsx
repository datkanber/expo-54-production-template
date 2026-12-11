import { fireEvent, render } from '@testing-library/react-native';

import { RootErrorBoundary } from '@/components/common/RootErrorBoundary';
import { setAppLanguage } from '@/i18n';

const globalWithDev = globalThis as typeof globalThis & { __DEV__: boolean };

describe('RootErrorBoundary', () => {
  const originalDev = globalWithDev.__DEV__;

  beforeEach(async () => {
    await setAppLanguage('en');
  });

  afterEach(async () => {
    globalWithDev.__DEV__ = originalDev;
    await setAppLanguage('en');
  });

  it('renders localized English error copy and invokes retry', async () => {
    const retry = jest.fn(async () => undefined);
    const { getByRole, getByText } = await render(
      <RootErrorBoundary error={new Error('Render crash')} retry={retry} />,
    );

    expect(getByRole('alert')).toHaveTextContent('The app encountered a problem');
    expect(getByText('Restart this screen and try again.')).toBeOnTheScreen();
    expect(getByText('Render crash')).toBeOnTheScreen();

    await fireEvent.press(getByRole('button', { name: 'Restart' }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('renders Turkish localized copy when the active language is tr', async () => {
    await setAppLanguage('tr');
    const retry = jest.fn(async () => undefined);
    const { getByRole, getByText } = await render(
      <RootErrorBoundary error={new Error('Render crash')} retry={retry} />,
    );

    expect(getByRole('alert')).toHaveTextContent('Uygulamada bir sorun oluştu');
    expect(getByText('Bu ekranı yeniden başlatıp tekrar deneyin.')).toBeOnTheScreen();
    expect(getByRole('button', { name: 'Yeniden başlat' })).toBeOnTheScreen();
  });

  it('hides raw error details in production builds', async () => {
    globalWithDev.__DEV__ = false;
    const retry = jest.fn(async () => undefined);
    const { queryByText } = await render(
      <RootErrorBoundary error={new Error('Sensitive stack info')} retry={retry} />,
    );

    expect(queryByText('Sensitive stack info')).toBeNull();
  });
});

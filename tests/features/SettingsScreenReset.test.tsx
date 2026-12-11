import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent } from '@testing-library/react-native';

import { appConfig } from '@/config/app';
import { SettingsScreen } from '@/features/settings/SettingsScreen';
import { setAppLanguage } from '@/i18n';
import { PREFERENCES_STORAGE_KEY } from '@/lib/storage/preferences';
import { usePreferencesStore } from '@/state/preferences-store';

import { renderWithProviders } from '../test-utils';

describe('SettingsScreen app info and preference reset', () => {
  beforeEach(async () => {
    await setAppLanguage('en');
    usePreferencesStore.setState({
      themePreference: 'dark',
      language: 'tr',
      examplePreference: true,
      isHydrated: true,
    });
  });

  it('shows centralized application identity metadata in the about card', async () => {
    const { getByTestId, getByText } = await renderWithProviders(<SettingsScreen />);

    expect(getByTestId('settings-about-card')).toBeOnTheScreen();
    expect(getByText(appConfig.name)).toBeOnTheScreen();
    expect(getByText(appConfig.version)).toBeOnTheScreen();
  });

  it('resets stored local preferences to defaults and shows confirmation copy', async () => {
    const { findByText, getByTestId } = await renderWithProviders(<SettingsScreen />);

    await fireEvent.press(getByTestId('reset-preferences-button'));

    expect(await findByText('Local preferences were reset to defaults.')).toBeOnTheScreen();
    expect(usePreferencesStore.getState()).toMatchObject({
      themePreference: 'system',
      language: 'en',
      examplePreference: false,
      isHydrated: true,
    });
    expect(AsyncStorage.removeItem).toHaveBeenCalledWith(PREFERENCES_STORAGE_KEY);
  });
});

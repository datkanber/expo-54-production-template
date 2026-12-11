import { fireEvent } from '@testing-library/react-native';

import { SettingsScreen } from '@/features/settings/SettingsScreen';
import { setAppLanguage } from '@/i18n';
import { usePreferencesStore } from '@/state/preferences-store';

import { renderWithProviders } from '../test-utils';

describe('SettingsScreen', () => {
  beforeEach(async () => {
    await setAppLanguage('en');
    usePreferencesStore.setState({
      themePreference: 'system',
      language: 'en',
      examplePreference: false,
      isHydrated: true,
    });
  });

  it('renders a hydrating loading view before stored preferences finish loading', async () => {
    usePreferencesStore.setState({ isHydrated: false });

    const { getByTestId } = await renderWithProviders(<SettingsScreen />);

    expect(getByTestId('settings-hydrating')).toBeOnTheScreen();
  });

  it('updates theme, language, and example preference controls', async () => {
    const { getByRole, getByTestId } = await renderWithProviders(<SettingsScreen />);

    await fireEvent.press(getByRole('radio', { name: 'Dark' }));
    expect(usePreferencesStore.getState().themePreference).toBe('dark');

    await fireEvent.press(getByRole('radio', { name: 'Turkish' }));
    expect(usePreferencesStore.getState().language).toBe('tr');

    const toggle = getByTestId('example-preference-toggle');
    expect(toggle.props.accessibilityState).toEqual({ checked: false });

    await fireEvent.press(toggle);
    expect(usePreferencesStore.getState().examplePreference).toBe(true);
  });
});

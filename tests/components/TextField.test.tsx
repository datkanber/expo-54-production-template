import { fireEvent } from '@testing-library/react-native';

import { TextField } from '@/components/ui/TextField';

import { renderWithProviders } from '../test-utils';

describe('TextField', () => {
  it('renders label, helper text, and forwards text changes', async () => {
    const onChangeText = jest.fn();
    const { getByLabelText, getByText } = await renderWithProviders(
      <TextField
        helperText="Use your work email"
        label="Email"
        onChangeText={onChangeText}
        value=""
      />,
    );

    expect(getByText('Use your work email')).toBeOnTheScreen();
    await fireEvent.changeText(getByLabelText('Email'), 'ada@example.com');
    expect(onChangeText).toHaveBeenCalledWith('ada@example.com');
  });

  it('displays error messages as accessible alerts instead of helper text', async () => {
    const { getByLabelText, getByRole, queryByText } = await renderWithProviders(
      <TextField
        accessibilityHint="Required field"
        error="Invalid email address."
        helperText="Hidden helper"
        label="Email"
        value="bad"
      />,
    );

    expect(getByRole('alert')).toHaveTextContent('Invalid email address.');
    expect(queryByText('Hidden helper')).toBeNull();
    expect(getByLabelText('Email').props.accessibilityHint).toBe(
      'Required field. Invalid email address.',
    );
  });

  it('marks non-editable inputs as disabled in accessibility state', async () => {
    const { getByLabelText } = await renderWithProviders(
      <TextField editable={false} label="Account ID" value="acc_123" />,
    );

    expect(getByLabelText('Account ID').props.accessibilityState).toMatchObject({
      disabled: true,
    });
  });
});

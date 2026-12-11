import { fireEvent } from '@testing-library/react-native';

import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingView } from '@/components/common/LoadingView';

import { renderWithProviders } from '../test-utils';

describe('common UI state components', () => {
  it('renders LoadingView with accessible progressbar semantics', async () => {
    const { getByTestId, getByText } = await renderWithProviders(
      <LoadingView message="Loading items..." testID="loading-box" />,
    );

    const loadingBox = getByTestId('loading-box');
    expect(loadingBox).toBeOnTheScreen();
    expect(loadingBox.props.accessibilityRole).toBe('progressbar');
    expect(loadingBox.props.accessibilityLabel).toBe('Loading items...');
    expect(getByText('Loading items...')).toBeOnTheScreen();
  });

  it('renders EmptyState and triggers its optional action handler', async () => {
    const onAction = jest.fn();
    const { getByRole, getByText } = await renderWithProviders(
      <EmptyState
        actionLabel="Create item"
        message="No items yet."
        onAction={onAction}
        title="Empty"
      />,
    );

    expect(getByText('Empty')).toBeOnTheScreen();
    expect(getByText('No items yet.')).toBeOnTheScreen();

    await fireEvent.press(getByRole('button', { name: 'Create item' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('renders ErrorState as an alert and triggers retry', async () => {
    const onRetry = jest.fn();
    const { getByRole, getByText } = await renderWithProviders(
      <ErrorState
        message="Please try again later."
        onRetry={onRetry}
        retryLabel="Retry now"
        title="Load failed"
      />,
    );

    expect(getByRole('alert')).toHaveTextContent('Load failed');
    expect(getByText('Please try again later.')).toBeOnTheScreen();

    await fireEvent.press(getByRole('button', { name: 'Retry now' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

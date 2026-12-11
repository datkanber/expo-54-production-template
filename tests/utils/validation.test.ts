import { emailAddress, trimmedRequiredString, validate } from '@/utils/validation';

describe('validation helpers', () => {
  it('trims and validates required strings', () => {
    const schema = trimmedRequiredString('Field is required.');

    expect(validate(schema, '   ')).toEqual({
      success: false,
      message: 'Field is required.',
    });

    expect(validate(schema, '  Expo  ')).toEqual({
      success: true,
      data: 'Expo',
    });
  });

  it('trims and validates email addresses', () => {
    const schema = emailAddress('Invalid email.');

    expect(validate(schema, 'not-an-email')).toEqual({
      success: false,
      message: 'Invalid email.',
    });

    expect(validate(schema, '  dev@example.com  ')).toEqual({
      success: true,
      data: 'dev@example.com',
    });
  });
});

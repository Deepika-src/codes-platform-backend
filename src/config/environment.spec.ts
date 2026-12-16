import { validateEnvironment } from './environment.js';

describe('validateEnvironment', () => {
  const optionalVariables = [
    'CLOUDINARY_CLOUD_NAME',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET',
    'RESEND_API_KEY',
    'EMAIL_FROM',
  ] as const;

  const originalValues = Object.fromEntries(
    optionalVariables.map((variable) => [
      variable,
      process.env[variable],
    ]),
  );

  beforeEach(() => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv(
      'DATABASE_URL',
      'postgresql://user:password@localhost:5432/database',
    );
    vi.stubEnv(
      'JWT_SECRET',
      'a-production-secret-that-is-at-least-32-characters',
    );
    vi.stubEnv('RAZORPAY_KEY_ID', 'rzp_test_key');
    vi.stubEnv('RAZORPAY_KEY_SECRET', 'rzp_test_secret');
    vi.stubEnv('FRONTEND_URL', 'https://app.example.com');
    vi.stubEnv('OBSERVE_ENABLED', 'false');

    for (const variable of optionalVariables) {
      delete process.env[variable];
    }
  });

  afterEach(() => {
    vi.unstubAllEnvs();

    for (const variable of optionalVariables) {
      const value = originalValues[variable];
      if (value === undefined) {
        delete process.env[variable];
      } else {
        process.env[variable] = value;
      }
    }
  });

  it('allows optional Cloudinary and Resend variables to be absent', () => {
    expect(() => validateEnvironment()).not.toThrow();
  });

  it('rejects placeholder values for optional feature variables', () => {
    process.env.CLOUDINARY_CLOUD_NAME = 'replace-with-cloud-name';

    expect(() => validateEnvironment()).toThrow(
      'CLOUDINARY_CLOUD_NAME is a placeholder',
    );
  });
});

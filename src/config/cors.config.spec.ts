import { getAllowedCorsOrigins } from './cors.config.js';

describe('getAllowedCorsOrigins', () => {
  it('returns exact normalized frontend origins', () => {
    expect(
      getAllowedCorsOrigins({
        NODE_ENV: 'production',
        FRONTEND_URL:
          'https://codes-platform.example/',
      }),
    ).toEqual(['https://codes-platform.example']);
  });

  it('supports comma-separated exact origins', () => {
    expect(
      getAllowedCorsOrigins({
        NODE_ENV: 'production',
        FRONTEND_URLS:
          'https://app.example, https://preview.example',
      }),
    ).toEqual([
      'https://app.example',
      'https://preview.example',
    ]);
  });

  it('rejects wildcard origins', () => {
    expect(() =>
      getAllowedCorsOrigins({
        NODE_ENV: 'production',
        FRONTEND_URL: '*',
      }),
    ).toThrow('Wildcard CORS origins');
  });
});

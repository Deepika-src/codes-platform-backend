export function getAllowedCorsOrigins(
  env: NodeJS.ProcessEnv = process.env,
): string[] {
  const rawOrigins =
    env.FRONTEND_URLS?.trim() || env.FRONTEND_URL?.trim();

  if (!rawOrigins) {
    return env.NODE_ENV === 'production'
      ? []
      : ['http://localhost:3001'];
  }

  const origins = rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (origins.includes('*')) {
    throw new Error(
      'Wildcard CORS origins are not allowed. Set exact frontend origins.',
    );
  }

  return [
    ...new Set(
      origins.map((origin) => {
        const url = new URL(origin);
        if (
          (url.protocol !== 'http:' &&
            url.protocol !== 'https:') ||
          url.pathname !== '/'
        ) {
          throw new Error(
            `Invalid CORS origin: ${origin}`,
          );
        }
        return url.origin;
      }),
    ),
  ];
}

export function createCorsOptions() {
  return {
    origin: getAllowedCorsOrigins(),
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };
}

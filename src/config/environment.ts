import { getAllowedCorsOrigins } from './cors.config.js';
import { isObserveEnabled } from '../observe.js';

const productionRequiredVariables = [
  'DATABASE_URL',
  'JWT_SECRET',
  'RAZORPAY_KEY_ID',
  'RAZORPAY_KEY_SECRET',
] as const;

const optionalFeatureVariables = [
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
  'RESEND_API_KEY',
  'EMAIL_FROM',
] as const;

function isPlaceholder(value: string) {
  return /^(?:YOUR_|replace-with-|change-me)/i.test(value);
}

export function validateEnvironment() {
  if (process.env.NODE_ENV !== 'production') {
    return;
  }

  for (const variable of productionRequiredVariables) {
    const value = process.env[variable]?.trim();
    if (!value || isPlaceholder(value)) {
      throw new Error(
        `Production environment variable ${variable} is not configured.`,
      );
    }

    for (const variable of optionalFeatureVariables) {
      const value = process.env[variable]?.trim();
      if (value && isPlaceholder(value)) {
        throw new Error(
          `Production environment variable ${variable} is a placeholder.`,
        );
      }
    }
  }

  if (
    !process.env.FRONTEND_URL?.trim() &&
    !process.env.FRONTEND_URLS?.trim()
  ) {
    throw new Error(
      'Production requires FRONTEND_URL or FRONTEND_URLS.',
    );
  }

  const origins = getAllowedCorsOrigins();
  if (origins.length === 0) {
    throw new Error(
      'Production requires at least one exact frontend CORS origin.',
    );
  }

  if ((process.env.JWT_SECRET ?? '').length < 32) {
    throw new Error(
      'JWT_SECRET must be at least 32 characters in production.',
    );
  }

  if (isObserveEnabled()) {
    for (const variable of [
      'OBSERVE_APP_KEY',
      'OBSERVE_APP_SECRET',
    ]) {
      const value = process.env[variable]?.trim();
      if (!value || isPlaceholder(value)) {
        throw new Error(
          `OBSERVE_ENABLED=true requires ${variable}.`,
        );
      }
    }
  }
}

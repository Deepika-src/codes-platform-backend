import { NestApplicationOptions } from '@nestjs/common';
import {
  createObserveModule,
  ObserveOptions,
} from '@nestjs/observe';

export const { ObserveModule, ObserveInstrument } =
  createObserveModule();

export function isObserveEnabled() {
  const value = process.env.OBSERVE_ENABLED?.trim().toLowerCase();

  if (!value || value === 'false') {
    return false;
  }

  if (value === 'true') {
    return true;
  }

  throw new Error(
    'OBSERVE_ENABLED must be either "true" or "false".',
  );
}

export function getObserveModule() {
  if (!isObserveEnabled()) {
    return [];
  }

  const appKey = process.env.OBSERVE_APP_KEY?.trim();
  const appSecret = process.env.OBSERVE_APP_SECRET?.trim();

  if (
    !appKey ||
    !appSecret ||
    /^(?:YOUR_|replace-with-|change-me)/i.test(appKey) ||
    /^(?:YOUR_|replace-with-|change-me)/i.test(appSecret)
  ) {
    throw new Error(
      'OBSERVE_ENABLED=true requires OBSERVE_APP_KEY and OBSERVE_APP_SECRET.',
    );
  }

  const options: ObserveOptions = {
    appKey,
    appSecret,
    serviceId:
      process.env.OBSERVE_SERVICE_ID?.trim() ||
      'codes-platform-api',
    forwardLogs: true,
  };

  const serviceVersion =
    process.env.OBSERVE_SERVICE_VERSION?.trim();
  if (serviceVersion) {
    options.serviceVersion = serviceVersion;
  }

  return [ObserveModule.forRoot(options)];
}

export function getObserveApplicationOptions(): NestApplicationOptions {
  return isObserveEnabled()
    ? { instrument: ObserveInstrument }
    : {};
}

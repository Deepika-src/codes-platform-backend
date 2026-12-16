
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module.js';
import { createCorsOptions } from './config/cors.config.js';
import { validateEnvironment } from './config/environment.js';
import { HttpExceptionFilter } from './common/http-exception.filter.js';
import { getObserveApplicationOptions } from './observe.js';

async function bootstrap() {
  validateEnvironment();

  const app = await NestFactory.create(
    AppModule,
    getObserveApplicationOptions(),
  );

  app.enableShutdownHooks();
  app.useGlobalFilters(new HttpExceptionFilter());

  app.enableCors(createCorsOptions());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const port = Number(process.env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }

  await app.listen(port, '0.0.0.0');
}

await bootstrap();

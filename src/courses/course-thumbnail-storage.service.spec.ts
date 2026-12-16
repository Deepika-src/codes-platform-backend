import { ServiceUnavailableException } from '@nestjs/common';

import { CourseThumbnailStorageService } from './course-thumbnail-storage.service.js';

describe('CourseThumbnailStorageService', () => {
  const originalEnv = {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  };

  beforeEach(() => {
    delete process.env.CLOUDINARY_CLOUD_NAME;
    delete process.env.CLOUDINARY_API_KEY;
    delete process.env.CLOUDINARY_API_SECRET;
  });

  afterAll(() => {
    process.env.CLOUDINARY_CLOUD_NAME = originalEnv.cloudName;
    process.env.CLOUDINARY_API_KEY = originalEnv.apiKey;
    process.env.CLOUDINARY_API_SECRET = originalEnv.apiSecret;
  });

  it('reports when thumbnail storage is not configured', async () => {
    const service = new CourseThumbnailStorageService();

    await expect(service.upload(Buffer.from('image'))).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});

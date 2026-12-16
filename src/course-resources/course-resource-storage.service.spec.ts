import { ServiceUnavailableException } from '@nestjs/common';
import { CourseResourceStorageService } from './course-resource-storage.service.js';

describe('CourseResourceStorageService', () => {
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

  it('reports when resource storage is not configured', async () => {
    const service = new CourseResourceStorageService();

    await expect(
      service.upload(Buffer.from('resource'), 'resource.pdf'),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});

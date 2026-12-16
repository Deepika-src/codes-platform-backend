import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';

export interface UploadedCourseResource {
  fileUrl: string;
  storageKey: string;
  sizeBytes: number;
}

@Injectable()
export class CourseResourceStorageService {
  private readonly logger = new Logger(
    CourseResourceStorageService.name,
  );

  async upload(
    buffer: Buffer,
    originalName: string,
  ): Promise<UploadedCourseResource> {
    this.configure();

    try {
      return await new Promise<UploadedCourseResource>(
        (resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            {
              folder: 'course-resources',
              resource_type: 'raw',
              use_filename: true,
              unique_filename: true,
              filename_override: originalName,
            },
            (error, result) => {
              if (error) {
                reject(error);
                return;
              }

              if (!result?.secure_url || !result.public_id) {
                reject(
                  new Error(
                    'Cloudinary did not return a resource URL.',
                  ),
                );
                return;
              }

              resolve({
                fileUrl: result.secure_url,
                storageKey: result.public_id,
                sizeBytes: result.bytes ?? buffer.length,
              });
            },
          );

          stream.end(buffer);
        },
      );
    } catch (error) {
      this.logger.error(
        'Course resource upload failed',
        error instanceof Error ? error.stack : String(error),
      );
      throw new ServiceUnavailableException(
        'Resource upload failed. Please try again.',
      );
    }
  }

  async delete(storageKey: string): Promise<void> {
    this.configure();

    try {
      await cloudinary.uploader.destroy(storageKey, {
        resource_type: 'raw',
        invalidate: true,
      });
    } catch (error) {
      this.logger.error(
        'Course resource deletion failed',
        error instanceof Error ? error.stack : String(error),
      );
      throw new ServiceUnavailableException(
        'Resource deletion failed. Please try again.',
      );
    }
  }

  private configure() {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      throw new ServiceUnavailableException(
        'Resource upload is not configured.',
      );
    }

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
  }
}

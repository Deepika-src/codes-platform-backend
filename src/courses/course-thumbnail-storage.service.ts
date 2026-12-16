import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';

@Injectable()
export class CourseThumbnailStorageService {
  private readonly logger = new Logger(CourseThumbnailStorageService.name);

  async upload(buffer: Buffer): Promise<string> {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      throw new ServiceUnavailableException(
        'Thumbnail upload is not configured.',
      );
    }

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });

    try {
      return await new Promise<string>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: 'course-thumbnails',
            resource_type: 'image',
            transformation: [
              {
                width: 1200,
                height: 675,
                crop: 'limit',
                quality: 'auto',
                fetch_format: 'auto',
              },
            ],
          },
          (error, result) => {
            if (error) {
              reject(error);
              return;
            }

            if (!result?.secure_url) {
              reject(new Error('Cloudinary did not return an image URL.'));
              return;
            }

            resolve(result.secure_url);
          },
        );

        stream.end(buffer);
      });
    } catch (error) {
      this.logger.error(
        'Course thumbnail upload failed',
        error instanceof Error ? error.stack : String(error),
      );
      throw new ServiceUnavailableException(
        'Thumbnail upload failed. Please try again.',
      );
    }
  }
}

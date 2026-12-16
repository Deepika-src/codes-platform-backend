import { Module } from '@nestjs/common';
import { CourseCertificatesController } from './course-certificates.controller.js';
import { CourseCertificatesService } from './course-certificates.service.js';

@Module({
  controllers: [CourseCertificatesController],
  providers: [CourseCertificatesService],
})
export class CourseCertificatesModule {}


import { Module } from '@nestjs/common';
import { CoursesController } from './courses.controller.js';
import { CoursesService } from './courses.service.js';
import { PublicCoursesController } from './public-courses.controller.js';
import { CourseThumbnailStorageService } from './course-thumbnail-storage.service.js';

@Module({
  controllers: [PublicCoursesController, CoursesController],
  providers: [CoursesService, CourseThumbnailStorageService],
})
export class CoursesModule {}

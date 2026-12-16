import { Module } from '@nestjs/common';
import { CourseResourcesController } from './course-resources.controller.js';
import { CourseResourcesService } from './course-resources.service.js';
import { CourseResourceStorageService } from './course-resource-storage.service.js';

@Module({
  controllers: [CourseResourcesController],
  providers: [
    CourseResourcesService,
    CourseResourceStorageService,
  ],
})
export class CourseResourcesModule {}

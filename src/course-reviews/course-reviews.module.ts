import { Module } from '@nestjs/common';
import {
  CourseReviewsController,
  PublicCourseReviewsController,
} from './course-reviews.controller.js';
import { CourseReviewsService } from './course-reviews.service.js';

@Module({
  controllers: [
    PublicCourseReviewsController,
    CourseReviewsController,
  ],
  providers: [CourseReviewsService],
})
export class CourseReviewsModule {}

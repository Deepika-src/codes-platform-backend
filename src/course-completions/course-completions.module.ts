import { Module } from '@nestjs/common';
import { CourseCompletionsController } from './course-completions.controller.js';
import { CourseCompletionsService } from './course-completions.service.js';

@Module({
  controllers: [CourseCompletionsController],
  providers: [CourseCompletionsService],
})
export class CourseCompletionsModule {}

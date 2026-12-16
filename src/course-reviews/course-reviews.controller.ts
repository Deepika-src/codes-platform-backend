import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import {
  Roles,
  UserRole,
} from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { CourseReviewsService } from './course-reviews.service.js';
import { CreateCourseReviewDto } from './dto/create-course-review.dto.js';
import { UpdateCourseReviewDto } from './dto/update-course-review.dto.js';

@Controller('course-reviews')
export class PublicCourseReviewsController {
  constructor(
    private readonly courseReviewsService: CourseReviewsService,
  ) {}

  @Get('public/course/:courseId')
  findPublic(
    @Param('courseId', ParseUUIDPipe) courseId: string,
  ) {
    return this.courseReviewsService.findPublic(courseId);
  }
}

@Controller('course-reviews')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CourseReviewsController {
  constructor(
    private readonly courseReviewsService: CourseReviewsService,
  ) {}

  @Post()
  @Roles(UserRole.STUDENT)
  create(
    @CurrentUser() user: { id: string },
    @Body() dto: CreateCourseReviewDto,
  ) {
    return this.courseReviewsService.create(user.id, dto);
  }

  @Get('course/:courseId/my-review')
  @Roles(UserRole.STUDENT)
  findMyReview(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.courseReviewsService.findMyReview(
      courseId,
      user.id,
    );
  }

  @Patch(':id')
  @Roles(UserRole.STUDENT)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: { id: string },
    @Body() dto: UpdateCourseReviewDto,
  ) {
    return this.courseReviewsService.update(id, user.id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.STUDENT, UserRole.ADMIN)
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: { id: string; role: UserRole },
  ) {
    return this.courseReviewsService.remove(
      id,
      user.id,
      user.role,
    );
  }
}

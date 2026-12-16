import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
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
import { CourseCompletionsService } from './course-completions.service.js';

@Controller('course-completions')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CourseCompletionsController {
  constructor(
    private readonly courseCompletionsService: CourseCompletionsService,
  ) {}

  @Get('course/:courseId')
  @Roles(UserRole.STUDENT)
  getStatus(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.courseCompletionsService.getStatus(courseId, user.id);
  }

  @Post('course/:courseId/sync')
  @Roles(UserRole.STUDENT)
  sync(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.courseCompletionsService.sync(courseId, user.id);
  }
}

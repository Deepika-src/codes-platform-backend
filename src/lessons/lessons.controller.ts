
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';

import { LessonsService } from './lessons.service.js';
import { CreateLessonDto } from './dto/create-lesson.dto.js';
import { UpdateLessonDto } from './dto/update-lesson.dto.js';
import { UpdateLessonCompletionDto } from './dto/update-lesson-completion.dto.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles, UserRole } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';

@Controller('lessons')
@UseGuards(JwtAuthGuard, RolesGuard)
export class LessonsController {
  constructor(
    private readonly lessonsService: LessonsService,
  ) {}

  // Create lesson - Admin only
  @Post()
  @Roles(UserRole.ADMIN)
  create(@Body() dto: CreateLessonDto) {
    return this.lessonsService.create(dto);
  }

  // Enrolled students and admins may access lesson details, including video URLs.
  @Get('course/:courseId')
  @Roles(UserRole.STUDENT, UserRole.ADMIN)
  findByCourse(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @CurrentUser() user: { id: string; role: UserRole },
  ) {
    return this.lessonsService.findByCourse(courseId, user.id, user.role);
  }

  @Get('course/:courseId/progress')
  @Roles(UserRole.STUDENT)
  getProgress(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.lessonsService.getProgress(courseId, user.id);
  }

  @Patch(':id/completion')
  @Roles(UserRole.STUDENT)
  updateCompletion(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: { id: string },
    @Body() dto: UpdateLessonCompletionDto,
  ) {
    return this.lessonsService.updateCompletion(id, user.id, dto.completed);
  }

  // Lesson detail includes a private video URL and is reserved for admins.
  @Get(':id')
  @Roles(UserRole.ADMIN)
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.lessonsService.findOne(id);
  }

  // Update lesson - Admin only
  @Patch(':id')
  @Roles(UserRole.ADMIN)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateLessonDto,
  ) {
    return this.lessonsService.update(id, dto);
  }

  // Delete lesson - Admin only
  @Delete(':id')
  @Roles(UserRole.ADMIN)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.lessonsService.remove(id);
  }
}

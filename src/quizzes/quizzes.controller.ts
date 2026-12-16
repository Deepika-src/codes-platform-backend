import {
  Body,
  Controller,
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
import { QuizzesService } from './quizzes.service.js';
import { CreateQuizDto } from './dto/create-quiz.dto.js';
import { UpdateQuizDto } from './dto/update-quiz.dto.js';
import { CreateQuizQuestionDto } from './dto/create-quiz-question.dto.js';
import { SubmitQuizAttemptDto } from './dto/submit-quiz-attempt.dto.js';

@Controller('quizzes')
@UseGuards(JwtAuthGuard, RolesGuard)
export class QuizzesController {
  constructor(private readonly quizzesService: QuizzesService) {}

  @Post()
  @Roles(UserRole.ADMIN)
  create(@Body() dto: CreateQuizDto) {
    return this.quizzesService.create(dto);
  }

  @Post(':id/questions')
  @Roles(UserRole.ADMIN)
  createQuestion(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateQuizQuestionDto,
  ) {
    return this.quizzesService.createQuestion(id, dto);
  }

  @Get('course/:courseId')
  @Roles(UserRole.STUDENT, UserRole.ADMIN)
  findByCourse(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @CurrentUser() user: { id: string; role: UserRole },
  ) {
    return this.quizzesService.findByCourse(
      courseId,
      user.id,
      user.role,
    );
  }

  @Get(':id')
  @Roles(UserRole.STUDENT, UserRole.ADMIN)
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: { id: string; role: UserRole },
  ) {
    return this.quizzesService.findOne(id, user.id, user.role);
  }

  @Post(':id/attempts')
  @Roles(UserRole.STUDENT)
  submitAttempt(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: { id: string },
    @Body() dto: SubmitQuizAttemptDto,
  ) {
    return this.quizzesService.submitAttempt(id, user.id, dto);
  }

  @Get(':id/attempts')
  @Roles(UserRole.STUDENT)
  findAttempts(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.quizzesService.findAttempts(id, user.id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateQuizDto,
  ) {
    return this.quizzesService.update(id, dto);
  }
}

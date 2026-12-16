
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
  Query,
} from '@nestjs/common';

import { EnrollmentsService } from './enrollments.service.js';
import { CreateEnrollmentDto } from './dto/create-enrollment.dto.js';
import { UpdateEnrollmentDto } from './dto/update-enrollment.dto.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles, UserRole } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { EnrollmentListQueryDto } from './dto/enrollment-list-query.dto.js';

@Controller('enrollments')
@UseGuards(JwtAuthGuard, RolesGuard)
export class EnrollmentsController {
  constructor(
    private readonly enrollmentsService: EnrollmentsService,
  ) {}

  // Student enrolls in a course
  @Post()
  @Roles(UserRole.STUDENT)
  create(
    @CurrentUser() user: any,
    @Body() dto: CreateEnrollmentDto,
  ) {
    return this.enrollmentsService.create(user.id, dto);
  }

  // Student views their own courses
  @Get('my-courses')
  @Roles(UserRole.STUDENT)
  findMyEnrollments(@CurrentUser() user: any) {
    return this.enrollmentsService.findMyEnrollments(user.id);
  }

  // Admin views all enrollments
  @Get()
  @Roles(UserRole.ADMIN)
  findAll(@Query() query: EnrollmentListQueryDto) {
    return this.enrollmentsService.findAll(query);
  }

  // Get enrollment by ID
  @Get(':id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
  ) {
    return this.enrollmentsService.findOne(
      id,
      user.id,
      user.role,
    );
  }

  // Admin updates enrollment status
  @Patch(':id')
  @Roles(UserRole.ADMIN)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEnrollmentDto,
  ) {
    return this.enrollmentsService.update(id, dto);
  }

  // Admin deletes enrollment
  @Delete(':id')
  @Roles(UserRole.ADMIN)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.enrollmentsService.remove(id);
  }
}

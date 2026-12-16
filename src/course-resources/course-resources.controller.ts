import {
  Body,
  Controller,
  Delete,
  Get,
  MaxFileSizeValidator,
  Param,
  ParseFilePipe,
  ParseUUIDPipe,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import {
  Roles,
  UserRole,
} from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { CourseResourcesService } from './course-resources.service.js';
import { CreateCourseResourceDto } from './dto/create-course-resource.dto.js';
import { UpdateCourseResourceDto } from './dto/update-course-resource.dto.js';

@Controller('course-resources')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CourseResourcesController {
  constructor(
    private readonly courseResourcesService: CourseResourcesService,
  ) {}

  @Post()
  @Roles(UserRole.ADMIN)
  @UseInterceptors(
    FileInterceptor('resource', {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  create(
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({
            maxSize: 10 * 1024 * 1024,
          }),
        ],
      }),
    )
    file: Express.Multer.File,
    @Body() dto: CreateCourseResourceDto,
  ) {
    return this.courseResourcesService.create(dto, file);
  }

  @Get('course/:courseId')
  @Roles(UserRole.STUDENT, UserRole.ADMIN)
  findByCourse(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @CurrentUser() user: { id: string; role: UserRole },
  ) {
    return this.courseResourcesService.findByCourse(
      courseId,
      user.id,
      user.role,
    );
  }

  @Get(':id/download')
  @Roles(UserRole.STUDENT)
  getDownload(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.courseResourcesService.getDownload(id, user.id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCourseResourceDto,
  ) {
    return this.courseResourcesService.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.courseResourcesService.remove(id);
  }
}

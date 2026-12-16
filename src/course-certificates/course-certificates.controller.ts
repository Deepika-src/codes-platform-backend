import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import {
  Roles,
  UserRole,
} from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { CourseCertificatesService } from './course-certificates.service.js';

@Controller('course-certificates')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CourseCertificatesController {
  constructor(
    private readonly courseCertificatesService: CourseCertificatesService,
  ) {}

  @Get('course/:courseId')
  @Roles(UserRole.STUDENT)
  getStatus(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.courseCertificatesService.getStatus(courseId, user.id);
  }

  @Post('course/:courseId/issue')
  @Roles(UserRole.STUDENT)
  issue(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.courseCertificatesService.issue(courseId, user.id);
  }

  @Get('course/:courseId/download')
  @Roles(UserRole.STUDENT)
  async download(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @CurrentUser() user: { id: string },
    @Res({ passthrough: true }) response: Response,
  ) {
    const html =
      await this.courseCertificatesService.getDownloadHtml(
        courseId,
        user.id,
      );
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    response.setHeader(
      'Content-Disposition',
      'attachment; filename="course-certificate.html"',
    );
    return html;
  }
}

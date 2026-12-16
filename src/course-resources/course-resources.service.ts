import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { CourseResourceStorageService } from './course-resource-storage.service.js';
import { CreateCourseResourceDto } from './dto/create-course-resource.dto.js';
import { UpdateCourseResourceDto } from './dto/update-course-resource.dto.js';

@Injectable()
export class CourseResourcesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: CourseResourceStorageService,
  ) {}

  async create(
    dto: CreateCourseResourceDto,
    file: Express.Multer.File,
  ) {
    const course = await this.prisma.course.findUnique({
      where: { id: dto.courseId },
      select: { id: true },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    const uploaded = await this.storage.upload(
      file.buffer,
      file.originalname,
    );

    return this.prisma.courseResource.create({
      data: {
        title: dto.title,
        description: dto.description,
        isPublished: dto.isPublished ?? false,
        courseId: dto.courseId,
        fileUrl: uploaded.fileUrl,
        fileName: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: uploaded.sizeBytes,
        storageKey: uploaded.storageKey,
      },
      include: {
        course: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });
  }

  async findByCourse(
    courseId: string,
    userId: string,
    role: string,
  ) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: {
        id: true,
        isPublished: true,
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    const isAdmin = role === 'ADMIN';
    if (!isAdmin) {
      await this.ensureStudentCanAccessCourse(courseId, userId);
    }

    return this.prisma.courseResource.findMany({
      where: {
        courseId,
        ...(isAdmin ? {} : { isPublished: true }),
      },
      select: {
        id: true,
        title: true,
        description: true,
        fileUrl: true,
        fileName: true,
        mimeType: true,
        sizeBytes: true,
        isPublished: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async getDownload(resourceId: string, userId: string) {
    const resource = await this.prisma.courseResource.findUnique({
      where: { id: resourceId },
      select: {
        id: true,
        courseId: true,
        fileUrl: true,
        fileName: true,
        isPublished: true,
      },
    });

    if (!resource || !resource.isPublished) {
      throw new NotFoundException('Published resource not found');
    }

    await this.ensureStudentCanAccessCourse(
      resource.courseId,
      userId,
    );

    return {
      fileUrl: resource.fileUrl,
      fileName: resource.fileName,
    };
  }

  async update(id: string, dto: UpdateCourseResourceDto) {
    await this.findResource(id);

    return this.prisma.courseResource.update({
      where: { id },
      data: dto,
      include: {
        course: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });
  }

  async remove(id: string) {
    const resource = await this.findResource(id);

    await this.storage.delete(resource.storageKey);
    await this.prisma.courseResource.delete({
      where: { id },
    });

    return {
      message: 'Course resource deleted successfully',
    };
  }

  private async findResource(id: string) {
    const resource = await this.prisma.courseResource.findUnique({
      where: { id },
      select: {
        id: true,
        storageKey: true,
      },
    });

    if (!resource) {
      throw new NotFoundException('Course resource not found');
    }

    return resource;
  }

  private async ensureStudentCanAccessCourse(
    courseId: string,
    userId: string,
  ) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: {
        id: true,
        isPublished: true,
      },
    });

    if (!course || !course.isPublished) {
      throw new NotFoundException('Published course not found');
    }

    const enrollment = await this.prisma.enrollment.findFirst({
      where: {
        userId,
        courseId,
        status: {
          in: ['ACTIVE', 'COMPLETED'],
        },
      },
      select: { id: true },
    });

    if (!enrollment) {
      throw new ForbiddenException(
        'You must be enrolled in this course to access its resources',
      );
    }
  }
}

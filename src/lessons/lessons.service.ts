
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreateLessonDto } from './dto/create-lesson.dto.js';
import { UpdateLessonDto } from './dto/update-lesson.dto.js';

@Injectable()
export class LessonsService {
  constructor(private readonly prisma: PrismaService) {}

  // Create a new lesson
  async create(dto: CreateLessonDto) {
    const course = await this.prisma.course.findUnique({
      where: { id: dto.courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    const lesson = await this.prisma.lesson.create({
      data: {
        title: dto.title,
        description: dto.description,
        videoUrl: dto.videoUrl,
        duration: dto.duration ?? 0,
        order: dto.order ?? 1,
        isPublished: dto.isPublished ?? false,
        courseId: dto.courseId,
      },
      include: {
        course: true,
      },
    });

    return {
      message: 'Lesson created successfully',
      lesson,
    };
  }

  // Get all lessons of a course
  async findByCourse(courseId: string, userId: string, role: string) {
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
    if (!isAdmin && !course.isPublished) {
      throw new NotFoundException('Published course not found');
    }

    if (!isAdmin) {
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
          'You must be enrolled in this course to access its lessons',
        );
      }
    }

    return this.prisma.lesson.findMany({
      where: {
        courseId,
        ...(isAdmin ? {} : { isPublished: true }),
      },
      select: {
        id: true,
        title: true,
        description: true,
        videoUrl: true,
        duration: true,
        order: true,
        isPublished: true,
      },
      orderBy: {
        order: 'asc',
      },
    });
  }

  async getProgress(courseId: string, userId: string) {
    await this.ensureStudentCanAccessCourse(courseId, userId);

    const lessons = await this.prisma.lesson.findMany({
      where: {
        courseId,
        isPublished: true,
      },
      select: { id: true },
    });

    const completions = await this.prisma.lessonCompletion.findMany({
      where: {
        userId,
        lessonId: {
          in: lessons.map((lesson) => lesson.id),
        },
      },
      select: { lessonId: true },
    });

    const completedLessonIds = completions.map(
      (completion) => completion.lessonId,
    );
    const totalCount = lessons.length;
    const completedCount = completedLessonIds.length;

    return {
      completedLessonIds,
      completedCount,
      totalCount,
      percentage:
        totalCount === 0
          ? 0
          : Math.round((completedCount / totalCount) * 100),
    };
  }

  async updateCompletion(
    lessonId: string,
    userId: string,
    completed: boolean,
  ) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      select: {
        id: true,
        courseId: true,
        isPublished: true,
      },
    });

    if (!lesson || !lesson.isPublished) {
      throw new NotFoundException('Published lesson not found');
    }

    await this.ensureStudentCanAccessCourse(lesson.courseId, userId);

    if (completed) {
      await this.prisma.lessonCompletion.upsert({
        where: {
          userId_lessonId: {
            userId,
            lessonId,
          },
        },
        create: {
          userId,
          lessonId,
        },
        update: {},
      });
    } else {
      await this.prisma.lessonCompletion.deleteMany({
        where: {
          userId,
          lessonId,
        },
      });
    }

    return this.getProgress(lesson.courseId, userId);
  }

  // Get lesson by ID
  async findOne(id: string) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id },
      include: {
        course: true,
      },
    });

    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }

    return lesson;
  }

  // Update lesson
  async update(id: string, dto: UpdateLessonDto) {
    await this.findOne(id);

    if (dto.courseId) {
      const course = await this.prisma.course.findUnique({
        where: { id: dto.courseId },
      });

      if (!course) {
        throw new NotFoundException('Course not found');
      }
    }

    return this.prisma.lesson.update({
      where: { id },
      data: dto,
      include: {
        course: true,
      },
    });
  }

  // Delete lesson
  async remove(id: string) {
    await this.findOne(id);

    await this.prisma.lesson.delete({
      where: { id },
    });

    return {
      message: 'Lesson deleted successfully',
    };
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
        'You must be enrolled in this course to access its lessons',
      );
    }
  }
}

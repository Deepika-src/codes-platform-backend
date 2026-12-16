import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class CourseCompletionsService {
  constructor(private readonly prisma: PrismaService) {}

  async getStatus(courseId: string, userId: string) {
    await this.ensureStudentCanAccessCourse(courseId, userId);

    const [lessonIds, completion] = await Promise.all([
      this.prisma.lesson.findMany({
        where: {
          courseId,
          isPublished: true,
        },
        select: { id: true },
      }),
      this.prisma.courseCompletion.findUnique({
        where: {
          userId_courseId: {
            userId,
            courseId,
          },
        },
        select: {
          completedAt: true,
        },
      }),
    ]);

    const completedCount = await this.getCompletedLessonCount(
      userId,
      lessonIds.map((lesson) => lesson.id),
    );

    return this.buildStatus(
      completedCount,
      lessonIds.length,
      completion?.completedAt ?? null,
    );
  }

  async sync(courseId: string, userId: string) {
    await this.ensureStudentCanAccessCourse(courseId, userId);

    const lessons = await this.prisma.lesson.findMany({
      where: {
        courseId,
        isPublished: true,
      },
      select: { id: true },
    });
    const completedCount = await this.getCompletedLessonCount(
      userId,
      lessons.map((lesson) => lesson.id),
    );
    const isCompleted =
      lessons.length > 0 && completedCount === lessons.length;

    let completion: { completedAt: Date } | null = null;
    if (isCompleted) {
      completion = await this.prisma.courseCompletion.upsert({
        where: {
          userId_courseId: {
            userId,
            courseId,
          },
        },
        create: {
          userId,
          courseId,
        },
        update: {},
        select: {
          completedAt: true,
        },
      });
    } else {
      await this.prisma.courseCompletion.deleteMany({
        where: {
          userId,
          courseId,
        },
      });
    }

    return this.buildStatus(
      completedCount,
      lessons.length,
      completion?.completedAt ?? null,
    );
  }

  private async getCompletedLessonCount(
    userId: string,
    lessonIds: string[],
  ) {
    if (lessonIds.length === 0) {
      return 0;
    }

    return this.prisma.lessonCompletion.count({
      where: {
        userId,
        lessonId: {
          in: lessonIds,
        },
      },
    });
  }

  private buildStatus(
    completedCount: number,
    totalCount: number,
    completedAt: Date | null,
  ) {
    const isCompleted =
      totalCount > 0 && completedCount === totalCount;

    return {
      isCompleted,
      completedAt: isCompleted ? completedAt : null,
      completedCount,
      totalCount,
      percentage:
        totalCount === 0
          ? 0
          : Math.round((completedCount / totalCount) * 100),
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
        'You must be enrolled in this course to access its completion',
      );
    }
  }
}

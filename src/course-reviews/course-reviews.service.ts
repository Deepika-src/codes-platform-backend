import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreateCourseReviewDto } from './dto/create-course-review.dto.js';
import { UpdateCourseReviewDto } from './dto/update-course-review.dto.js';

@Injectable()
export class CourseReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async findPublic(courseId: string) {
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

    const [reviews, aggregate] = await Promise.all([
      this.prisma.courseReview.findMany({
        where: { courseId },
        select: {
          id: true,
          rating: true,
          comment: true,
          createdAt: true,
          user: {
            select: {
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.prisma.courseReview.aggregate({
        where: { courseId },
        _avg: { rating: true },
        _count: { id: true },
      }),
    ]);

    return {
      averageRating: aggregate._avg.rating ?? 0,
      reviewCount: aggregate._count.id,
      reviews,
    };
  }

  async findMyReview(courseId: string, userId: string) {
    return this.prisma.courseReview.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId,
        },
      },
      select: {
        id: true,
        rating: true,
        comment: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async create(userId: string, dto: CreateCourseReviewDto) {
    await this.ensureStudentCanReview(dto.courseId, userId);

    const existing = await this.prisma.courseReview.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId: dto.courseId,
        },
      },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException(
        'You have already reviewed this course',
      );
    }

    return this.prisma.courseReview.create({
      data: {
        userId,
        courseId: dto.courseId,
        rating: dto.rating,
        comment: dto.comment,
      },
      select: {
        id: true,
        rating: true,
        comment: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async update(
    id: string,
    userId: string,
    dto: UpdateCourseReviewDto,
  ) {
    const review = await this.prisma.courseReview.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
      },
    });

    if (!review || review.userId !== userId) {
      throw new NotFoundException('Course review not found');
    }

    return this.prisma.courseReview.update({
      where: { id },
      data: dto,
      select: {
        id: true,
        rating: true,
        comment: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async remove(id: string, userId: string, role: string) {
    const review = await this.prisma.courseReview.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
      },
    });

    if (!review) {
      throw new NotFoundException('Course review not found');
    }

    if (role !== 'ADMIN' && review.userId !== userId) {
      throw new ForbiddenException(
        'You can only delete your own course review',
      );
    }

    await this.prisma.courseReview.delete({
      where: { id },
    });

    return {
      message: 'Course review deleted successfully',
    };
  }

  private async ensureStudentCanReview(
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
        'You must be enrolled in this course to review it',
      );
    }
  }
}

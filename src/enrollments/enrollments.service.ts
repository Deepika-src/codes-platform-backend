
import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreateEnrollmentDto } from './dto/create-enrollment.dto.js';
import { UpdateEnrollmentDto } from './dto/update-enrollment.dto.js';
import { EnrollmentListQueryDto } from './dto/enrollment-list-query.dto.js';

@Injectable()
export class EnrollmentsService {
  constructor(private readonly prisma: PrismaService) {}

  // Student enrolls in a course
  async create(userId: string, dto: CreateEnrollmentDto) {
    // Check whether course exists
    const course = await this.prisma.course.findUnique({
      where: { id: dto.courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Paid courses cannot be enrolled directly without verified payment
    if (Number(course.price) > 0) {
      const paidOrder = await this.prisma.order.findFirst({
        where: {
          userId,
          courseId: dto.courseId,
          status: 'PAID',
        },
      });

      if (!paidOrder) {
        throw new ForbiddenException(
          'This is a paid course. Please complete payment verification first.',
        );
      }
    }

    // Check duplicate enrollment
    const existingEnrollment =
      await this.prisma.enrollment.findUnique({
        where: {
          userId_courseId: {
            userId,
            courseId: dto.courseId,
          },
        },
      });

    if (existingEnrollment) {
      throw new ConflictException(
        'You are already enrolled in this course',
      );
    }

    // Create enrollment
    const enrollment = await this.prisma.enrollment.create({
      data: {
        userId,
        courseId: dto.courseId,
      },
      include: {
        course: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return {
      message: 'Enrolled successfully',
      enrollment,
    };
  }

  // Get logged-in student's enrollments
  async findMyEnrollments(userId: string) {
    return this.prisma.enrollment.findMany({
      where: { userId },
      include: {
        course: true,
      },
      orderBy: {
        enrolledAt: 'desc',
      },
    });
  }

  async findAll(query: EnrollmentListQueryDto = {}) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;
    const search = query.search?.trim();
    const where = {
      ...(query.status ? { status: query.status } : {}),
      ...(search
        ? {
            OR: [
              {
                user: {
                  name: {
                    contains: search,
                    mode: 'insensitive' as const,
                  },
                },
              },
              {
                user: {
                  email: {
                    contains: search,
                    mode: 'insensitive' as const,
                  },
                },
              },
              {
                course: {
                  title: {
                    contains: search,
                    mode: 'insensitive' as const,
                  },
                },
              },
            ],
          }
        : {}),
    };

    const [enrollments, total] = await Promise.all([
      this.prisma.enrollment.findMany({
        where,
        skip,
        take: limit,
        include: {
          course: {
            select: {
              id: true,
              title: true,
            },
          },
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: {
          enrolledAt: 'desc',
        },
      }),
      this.prisma.enrollment.count({ where }),
    ]);

    return {
      message: 'Enrollments fetched successfully',
      data: enrollments,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // Get enrollment by ID
  async findOne(id: string, userId: string, role: string) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id },
      include: {
        course: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!enrollment) {
      throw new NotFoundException('Enrollment not found');
    }

    // Students can only view their own enrollment
    if (role !== 'ADMIN' && enrollment.userId !== userId) {
      throw new NotFoundException('Enrollment not found');
    }

    return enrollment;
  }

  // Admin updates enrollment status
  async update(id: string, dto: UpdateEnrollmentDto) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id },
    });

    if (!enrollment) {
      throw new NotFoundException('Enrollment not found');
    }

    return this.prisma.enrollment.update({
      where: { id },
      data: {
        status: dto.status,
      },
      include: {
        course: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  // Admin deletes enrollment
  async remove(id: string) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id },
    });

    if (!enrollment) {
      throw new NotFoundException('Enrollment not found');
    }

    await this.prisma.enrollment.delete({
      where: { id },
    });

    return {
      message: 'Enrollment deleted successfully',
    };
  }
}

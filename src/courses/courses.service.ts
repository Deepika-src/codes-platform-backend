import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';
import { CourseListQueryDto } from './dto/course-list-query.dto.js';

@Injectable()
export class CoursesService {
  constructor(private readonly prisma: PrismaService) { }

  // Create a new course
  async create(dto: CreateCourseDto) {
    const category = await this.prisma.category.findUnique({
      where: { id: dto.categoryId },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    const course = await this.prisma.course.create({
      data: {
        title: dto.title,
        description: dto.description,
        price: dto.price,
        thumbnail: dto.thumbnail,
        isPublished: dto.isPublished ?? false,
        categoryId: dto.categoryId,
      },
      include: {
        category: true,
      },
    });

    return {
      message: 'Course created successfully',
      course,
    };
  }

  // Get all courses
  async findAll(query: CourseListQueryDto = {}) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;
    const search = query.search?.trim();
    const where: Prisma.CourseWhereInput = {
      ...(search
        ? {
            title: {
              contains: search,
              mode: 'insensitive',
            },
          }
        : {}),
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    };

    const orderBy = this.getCourseOrderBy(query.sort);
    const [courses, total] = await Promise.all([
      this.prisma.course.findMany({
        where,
        skip,
        take: limit,
        include: {
          category: true,
        },
        orderBy,
      }),
      this.prisma.course.count({ where }),
    ]);

    return {
      message: 'Courses fetched successfully',
      data: courses,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }


  async findPublished(query: CourseListQueryDto = {}) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 9;
    const skip = (page - 1) * limit;
    const search = query.search?.trim();
    const where: Prisma.CourseWhereInput = {
      isPublished: true,
      ...(search
        ? {
            title: {
              contains: search,
              mode: 'insensitive',
            },
          }
        : {}),
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    };

    const [courses, total] = await Promise.all([
      this.prisma.course.findMany({
        where,
        skip,
        take: limit,
        include: {
          category: true,
        },
        orderBy: this.getCourseOrderBy(query.sort),
      }),
      this.prisma.course.count({ where }),
    ]);

    return {
      message: 'Published courses fetched successfully',
      data: courses,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOptions() {
    return this.prisma.course.findMany({
      select: {
        id: true,
        title: true,
      },
      orderBy: {
        title: 'asc',
      },
    });
  }

  async findPublishedCategories() {
    return this.prisma.category.findMany({
      where: {
        courses: {
          some: {
            isPublished: true,
          },
        },
      },
      select: {
        id: true,
        name: true,
      },
      orderBy: {
        name: 'asc',
      },
    });
  }

  private getCourseOrderBy(
    sort: CourseListQueryDto['sort'],
  ): Prisma.CourseOrderByWithRelationInput {
    switch (sort) {
      case 'priceAsc':
        return { price: 'asc' };
      case 'priceDesc':
        return { price: 'desc' };
      case 'titleAsc':
        return { title: 'asc' };
      case 'titleDesc':
        return { title: 'desc' };
      default:
        return { createdAt: 'desc' };
    }
  }





  // Get one published course with its published lessons
  async findPublishedOne(id: string) {
    const course = await this.prisma.course.findFirst({
      where: {
        id,
        isPublished: true,
      },
      include: {
        category: true,
        lessons: {
          where: {
            isPublished: true,
          },
          select: {
            id: true,
            title: true,
            description: true,
            duration: true,
            order: true,
          },
          orderBy: {
            order: 'asc',
          },
        },
      },
    });

    if (!course) {
      throw new NotFoundException('Published course not found');
    }

    return course;
  }




  // Get course by ID
  async findOne(id: string) {
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: {
        category: true,
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    return course;
  }

  // Update course
  async update(id: string, dto: UpdateCourseDto) {
    await this.findOne(id);

    if (dto.categoryId) {
      const category = await this.prisma.category.findUnique({
        where: { id: dto.categoryId },
      });

      if (!category) {
        throw new NotFoundException('Category not found');
      }
    }

    return this.prisma.course.update({
      where: { id },
      data: dto,
      include: {
        category: true,
      },
    });
  }

  // Delete course
  async remove(id: string) {
    await this.findOne(id);

    try {
      await this.prisma.course.delete({
        where: { id },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw new ConflictException(
          'Course cannot be deleted because it has existing payments or orders.',
        );
      }

      throw error;
    }

    return {
      message: 'Course deleted successfully',
    };
  }
}
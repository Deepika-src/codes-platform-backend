
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  // Student creates an order
  async create(userId: string, dto: CreateOrderDto) {
    const course = await this.prisma.course.findUnique({
      where: {
        id: dto.courseId,
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    if (!course.isPublished) {
      throw new BadRequestException(
        'This course is not available for purchase',
      );
    }

    const existingEnrollment = await this.prisma.enrollment.findFirst({
      where: {
        userId,
        courseId: dto.courseId,
        status: 'ACTIVE',
      },
    });

    if (existingEnrollment) {
      throw new BadRequestException(
        'You are already enrolled in this course',
      );
    }

    const order = await this.prisma.order.create({
      data: {
        amount: course.price,
        currency: 'INR',
        userId,
        courseId: dto.courseId,
      },
      include: {
        course: true,
      },
    });

    return {
      message: 'Order created successfully',
      order,
    };
  }

  // Student views their orders
  async findMyOrders(userId: string) {
    return this.prisma.order.findMany({
      where: {
        userId,
      },
      include: {
        course: true,
        payment: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // Admin views all orders
  async findAll() {
    return this.prisma.order.findMany({
      include: {
        course: true,
        payment: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // Admin views one order
  async findOne(id: string) {
    const order = await this.prisma.order.findUnique({
      where: {
        id,
      },
      include: {
        course: true,
        payment: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return order;
  }
}


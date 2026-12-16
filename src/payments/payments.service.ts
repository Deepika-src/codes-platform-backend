
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';
import { RazorpayService } from './razorpay.service.js';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { VerifyPaymentDto } from './dto/verify-payment.dto.js';
import { PaymentListQueryDto } from './dto/payment-list-query.dto.js';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly razorpayService: RazorpayService,
  ) { }

  // Student creates a pending payment for an existing order
  async create(userId: string, dto: CreatePaymentDto) {
    // 1. Find the order
    const order = await this.prisma.order.findUnique({
      where: {
        id: dto.orderId,
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // 2. Check order ownership
    if (order.userId !== userId) {
      throw new ForbiddenException(
        'You are not allowed to pay for this order',
      );
    }

    // 3. Only pending orders can be paid
    if (order.status !== 'PENDING') {
      throw new BadRequestException(
        'This order is not available for payment',
      );
    }

    // 4. Prevent duplicate payment records
    const existingPayment = await this.prisma.payment.findFirst({
      where: {
        order: {
          is: {
            id: order.id,
          },
        },
      },
    });

    if (existingPayment) {
      throw new BadRequestException(
        'A payment already exists for this order',
      );
    }

    // 5. Create pending payment and link it to the order
    const payment = await this.prisma.payment.create({
      data: {
        amount: order.amount,
        currency: order.currency,
        userId,
        courseId: order.courseId,
        order: {
          connect: {
            id: order.id,
          },
        },
      },
      include: {
        course: true,
        order: true,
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
      message: 'Payment initiated successfully',
      payment,
    };
  }



  // Create a Razorpay order for an existing pending payment
  async createRazorpayOrder(userId: string, paymentId: string) {
    // 1. Find payment
    const payment = await this.prisma.payment.findUnique({
      where: {
        id: paymentId,
      },
      include: {
        order: true,
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    // 2. Check payment ownership
    if (payment.userId !== userId) {
      throw new ForbiddenException(
        'You are not allowed to access this payment',
      );
    }

    // 3. Only pending payments can proceed
    if (payment.status !== 'PENDING' || payment.order?.status !== 'PENDING') {
      throw new BadRequestException(
        'This payment is not available for processing',
      );
    }

    // 4. Reuse existing Razorpay order if already created
    if (payment.providerOrderId) {
      return {
        message: 'Existing Razorpay order retrieved successfully',
        paymentId: payment.id,
        razorpayOrderId: payment.providerOrderId,
        amount: Math.round(Number(payment.amount) * 100),
        currency: payment.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
      };
    }
    // 5. Convert amount into paise
    const amountInPaise = Math.round(Number(payment.amount) * 100);

    if (!Number.isSafeInteger(amountInPaise) || amountInPaise <= 0) {
      throw new BadRequestException('Invalid payment amount');
    }

    // 6. Create order on Razorpay
    const razorpayOrder = await this.razorpayService.createOrder(
      amountInPaise / 100,
      payment.currency,
      payment.id,
    );

    // 7. Save Razorpay order ID in database
    const updatedPayment = await this.prisma.payment.update({
      where: {
        id: payment.id,
      },
      data: {
        providerOrderId: razorpayOrder.id,
      },
    });

    // 8. Return checkout-safe details (never return the secret)
    return {
      message: 'Razorpay order created successfully',
      paymentId: updatedPayment.id,
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    };
  }




  // Verify Razorpay payment signature
  async verifyRazorpayPayment(
    userId: string,
    dto: VerifyPaymentDto,
  ) {
    // 1. Find payment using Razorpay Order ID
    const payment = await this.prisma.payment.findFirst({
      where: {
        providerOrderId: dto.razorpay_order_id,
      },
      include: {
        order: true,
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    // 2. Check payment ownership
    // 2a. Verify payment provider and linked order
    if (payment.provider !== 'RAZORPAY') {
      throw new BadRequestException(
        'Invalid payment provider',
      );
    }

    if (!payment.order) {
      throw new BadRequestException(
        'Payment is not linked to an order',
      );
    }

    const order = payment.order;

    if (payment.userId !== userId) {
      throw new ForbiddenException(
        'You are not allowed to verify this payment',
      );
    }

    // 3. Check payment and order status
    if (
      payment.status !== 'PENDING' ||
      order.status !== 'PENDING'
    ) {
      throw new BadRequestException(
        'This payment is not available for verification',
      );
    }

    // 4. Get Razorpay secret
    const secret = process.env.RAZORPAY_KEY_SECRET;

    if (!secret) {
      throw new BadRequestException(
        'Razorpay configuration is missing',
      );
    }

    // 5. Generate expected signature
    const expectedSignature = createHmac('sha256', secret)
      .update(
        `${dto.razorpay_order_id}|${dto.razorpay_payment_id}`,
      )
      .digest('hex');


    if (!/^[a-fA-F0-9]{64}$/.test(dto.razorpay_signature)) {
      throw new BadRequestException(
        'Invalid Razorpay signature format',
      );
    }

    // 6. Compare signatures safely
    const expectedBuffer = Buffer.from(expectedSignature, 'hex');
    const receivedBuffer = Buffer.from(
      dto.razorpay_signature,
      'hex',
    );

    if (
      receivedBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(expectedBuffer, receivedBuffer)
    ) {
      throw new BadRequestException(
        'Invalid Razorpay payment signature',
      );
    }


    // 7. Fetch actual payment details from Razorpay
    const razorpayPayment =
      await this.razorpayService.fetchPayment(
        dto.razorpay_payment_id,
      );

    // 8. Verify Razorpay order ID
    if (razorpayPayment.order_id !== dto.razorpay_order_id) {
      throw new BadRequestException(
        'Payment does not belong to this Razorpay order',
      );
    }

    // 9. Verify payment amount
    const expectedAmount = Math.round(
      Number(payment.amount) * 100,
    );

    if (razorpayPayment.amount !== expectedAmount) {
      throw new BadRequestException(
        'Payment amount does not match',
      );
    }

    // 10. Verify currency
    if (razorpayPayment.currency !== payment.currency) {
      throw new BadRequestException(
        'Payment currency does not match',
      );
    }

    // 11. Verify actual payment status
    if (razorpayPayment.status !== 'captured') {
      throw new BadRequestException(
        'Payment has not been captured successfully',
      );
    }

    // 12. Update payment, order and enrollment atomically
    const result = await this.prisma.$transaction(async (tx) => {
      // Update payment

      const paymentUpdate = await tx.payment.updateMany({
        where: {
          id: payment.id,
          status: 'PENDING',
          providerPaymentId: null,
        },
        data: {
          status: 'SUCCESS',
          providerPaymentId: razorpayPayment.id,
        },
      });

      if (paymentUpdate.count !== 1) {
        throw new BadRequestException(
          'Payment has already been processed',
        );
      }


      const orderUpdate = await tx.order.updateMany({
        where: {
          id: order.id,
          status: 'PENDING',
        },
        data: {
          status: 'PAID',
        },
      });

      if (orderUpdate.count !== 1) {
        throw new BadRequestException(
          'Order has already been processed',
        );
      }


      const updatedPayment = await tx.payment.findUnique({
        where: {
          id: payment.id,
        },
      });

      const updatedOrder = await tx.order.findUnique({
        where: {
          id: order.id,
        },
      });

      if (!updatedPayment || !updatedOrder) {
        throw new BadRequestException(
          'Unable to retrieve updated payment details',
        );
      }



      // Create enrollment or reactivate existing enrollment
      const enrollment = await tx.enrollment.upsert({
        where: {
          userId_courseId: {
            userId: payment.userId,
            courseId: payment.courseId,
          },
        },
        create: {
          userId: payment.userId,
          courseId: payment.courseId,
          status: 'ACTIVE',
        },
        update: {
          status: 'ACTIVE',
        },
      });

      return {
        payment: updatedPayment,
        order: updatedOrder,
        enrollment,
      };
    });

    return {
      message: 'Payment verified and enrollment activated successfully',
      ...result,
    };
  }




  // Get logged-in student's payment history
  async findMyPayments(userId: string) {
    return this.prisma.payment.findMany({
      where: {
        userId,
      },
      include: {
        course: true,
        order: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // Admin gets all payments
  async findAll(query: PaymentListQueryDto = {}) {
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
              {
                providerOrderId: {
                  contains: search,
                  mode: 'insensitive' as const,
                },
              },
              {
                providerPaymentId: {
                  contains: search,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),
    };

    const [payments, total] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        skip,
        take: limit,
        include: {
          course: true,
          order: true,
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
      }),
      this.prisma.payment.count({ where }),
    ]);

    return {
      message: 'Payments fetched successfully',
      data: payments,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // Admin gets a single payment by ID
  async findOne(id: string) {
    const payment = await this.prisma.payment.findUnique({
      where: {
        id,
      },
      include: {
        course: true,
        order: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    return payment;
  }
}

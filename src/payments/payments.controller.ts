
import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Param,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';

import { PaymentsService } from './payments.service.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles, UserRole } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { VerifyPaymentDto } from './dto/verify-payment.dto.js';
import { PaymentListQueryDto } from './dto/payment-list-query.dto.js';

@Controller('payments')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PaymentsController {
  constructor(
    private readonly paymentsService: PaymentsService,
  ) { }

  // Student initiates a payment
  @Post()
  @Roles(UserRole.STUDENT)
  create(
    @CurrentUser() user: any,
    @Body() dto: CreatePaymentDto,
  ) {
    return this.paymentsService.create(user.id, dto);
  }


  // Student creates a Razorpay order for an existing payment
  @Post(':id/razorpay-order')
  @Roles(UserRole.STUDENT)
  createRazorpayOrder(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.paymentsService.createRazorpayOrder(user.id, id);
  }


  // Student verifies Razorpay payment
  @Post('verify')
  @Roles(UserRole.STUDENT)
  verifyRazorpayPayment(
    @CurrentUser() user: any,
    @Body() dto: VerifyPaymentDto,
  ) {
    return this.paymentsService.verifyRazorpayPayment(
      user.id,
      dto,
    );
  }

  // Student views their payment history
  @Get('my-payments')
  @Roles(UserRole.STUDENT)
  findMyPayments(@CurrentUser() user: any) {
    return this.paymentsService.findMyPayments(user.id);
  }

  // Admin views all payments
  @Get()
  @Roles(UserRole.ADMIN)
  findAll(@Query() query: PaymentListQueryDto) {
    return this.paymentsService.findAll(query);
  }

  // Admin views a single payment
  @Get(':id')
  @Roles(UserRole.ADMIN)
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.paymentsService.findOne(id);
  }
}

import { Module } from '@nestjs/common';

import { PaymentsService } from './payments.service.js';
import { PaymentsController } from './payments.controller.js';
import { RazorpayService } from './razorpay.service.js';

@Module({
  providers: [PaymentsService, RazorpayService],
  controllers: [PaymentsController],
})
export class PaymentsModule {}

import {
    Injectable,
    InternalServerErrorException,
} from '@nestjs/common';

import Razorpay from 'razorpay';

@Injectable()
export class RazorpayService {
    private readonly razorpay: Razorpay;

    constructor() {
        const keyId = process.env.RAZORPAY_KEY_ID;
        const keySecret = process.env.RAZORPAY_KEY_SECRET;

        if (!keyId || !keySecret) {
            throw new InternalServerErrorException(
                'Razorpay credentials are missing',
            );
        }

        this.razorpay = new Razorpay({
            key_id: keyId,
            key_secret: keySecret,
        });
    }

    // Create an order on Razorpay
    async createOrder(amount: number, currency: string, receipt: string) {
        return this.razorpay.orders.create({
            amount: Math.round(amount * 100),
            currency,
            receipt,
        });
    }

    // Fetch payment details directly from Razorpay
    async fetchPayment(paymentId: string) {
        return this.razorpay.payments.fetch(paymentId);
    }
}


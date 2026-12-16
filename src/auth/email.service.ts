import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  async sendPasswordResetEmail(email: string, resetUrl: string): Promise<void> {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM;

    if (!apiKey || !from) {
      this.logger.error(
        'Password reset email is not configured.',
      );
      throw new ServiceUnavailableException(
        'Password reset email is unavailable.',
      );
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [email],
        subject: 'Reset your CODES-PLATFORM password',
        html: `
          <p>You requested a password reset for CODES-PLATFORM.</p>
          <p><a href="${resetUrl}">Reset your password</a></p>
          <p>This link expires in 15 minutes and can only be used once.</p>
          <p>If you did not request this, you can safely ignore this email.</p>
        `,
      }),
    });

    if (!response.ok) {
      this.logger.error(
        `Password reset email service returned ${response.status}.`,
      );
      throw new ServiceUnavailableException(
        'Password reset email is unavailable.',
      );
    }
  }
}

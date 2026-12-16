
import { IsEnum } from 'class-validator';
import { EnrollmentStatus } from '../../generated/prisma/client.js';

export class UpdateEnrollmentDto {
  @IsEnum(EnrollmentStatus)
  status: EnrollmentStatus;
}

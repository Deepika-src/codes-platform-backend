import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '../../common/pagination-query.dto.js';

export class PaymentListQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  search?: string;

  @IsOptional()
  @IsIn(['PENDING', 'SUCCESS', 'FAILED', 'REFUNDED'])
  status?: 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED';
}

import {
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

import { PaginationQueryDto } from '../../common/pagination-query.dto.js';

export class CourseListQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  search?: string;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @IsIn(['newest', 'priceAsc', 'priceDesc', 'titleAsc', 'titleDesc'])
  sort?: 'newest' | 'priceAsc' | 'priceDesc' | 'titleAsc' | 'titleDesc';

}

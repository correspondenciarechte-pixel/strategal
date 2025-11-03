import { IsOptional, IsString, IsNumberString, IsIn, IsInt } from 'class-validator';
import { Transform } from 'class-transformer';

export class GetCasesPaginatedDto {
  @IsNumberString()
  @IsOptional()
  page?: string;

  @IsNumberString()
  @IsOptional()
  limit?: string;

  @IsString()
  @IsOptional()
  search?: string;

  @IsString()
  @IsOptional()
  sortBy?: string;

  @IsIn(['ASC', 'DESC'])
  @IsOptional()
  sortOrder?: 'ASC' | 'DESC';

  @IsNumberString()
  @IsOptional()
  authorityId?: string;
}
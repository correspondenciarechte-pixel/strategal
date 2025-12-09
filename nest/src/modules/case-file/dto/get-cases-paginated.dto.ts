import { IsOptional, IsString, IsNumberString, IsIn, IsInt, IsBoolean } from 'class-validator';
import { Transform, Type } from 'class-transformer';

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

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  subjectId?: number;

  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  isDirectAppeal?: boolean;

  @IsNumberString()
  @IsOptional()
  roomId?: string;

  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === '1' || value === true) return true;
    if (value === 'false' || value === '0' || value === false) return false;
    return value;
  })
  isOverdue?: boolean;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  isLandlord: boolean | null; 
}
import { IsOptional, IsString, IsArray, IsNumber } from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateCaseFileRequestDto {
  @IsString()
  caseNumber: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsString()
  filingDate?: string;

  @IsOptional()
  @IsString()
  observations?: string;

  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  subjectId?: number;

  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  authorityId?: number;

  @IsOptional()
  @IsArray()
  @Transform(({ value }) => typeof value === 'string' ? JSON.parse(value) : value)
  userId?: number[];

}

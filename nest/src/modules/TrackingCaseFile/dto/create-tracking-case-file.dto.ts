import { 
  IsNotEmpty, 
  IsNumber, 
  IsString, 
  IsOptional, 
  IsDate,
  IsDateString 
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateTrackingCaseFileDto {
  @IsNotEmpty()
  @IsDateString()
  trackingDate: string;

  @IsOptional()
  @IsString()
  comments?: string;

  @IsNotEmpty()
  @IsNumber()
  updateByUserId: number;

  @IsNotEmpty()
  @IsNumber()
  caseFileId: number;

  @IsNotEmpty()
  @IsNumber()
  trackingHeaderId: number;

  @IsOptional()
  @IsNumber()
  documentId?: number;
}

export class UpdateTrackingCaseFileDto {
  @IsOptional()
  @IsDateString()
  trackingDate?: string;

  @IsOptional()
  @IsString()
  comments?: string;

  @IsOptional()
  @IsNumber()
  updateByUserId?: number;

  @IsOptional()
  @IsNumber()
  caseFileId?: number;

  @IsOptional()
  @IsNumber()
  trackingHeaderId?: number;

  @IsOptional()
  @IsNumber()
  documentId?: number;
}
import { IsEnum, IsOptional, IsString, IsDateString, IsNumber, IsArray } from 'class-validator';
import { Module } from '../../../enums/module.enum'; 

export class CreateCaseFileDto {
  @IsEnum(Module)
  module: Module;

  @IsString()
  caseNumber: string;

  @IsOptional()
  @IsString()
  courtroom?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsString()
  currentStage?: string;

  @IsOptional()
  @IsString()
  caseStatus?: string;

  @IsOptional()
  @IsString()
  statusColor?: string;

  @IsOptional()
  @IsDateString()
  filingDate?: Date;

  @IsOptional()
  @IsDateString()
  lastUpdateDate?: Date;

  @IsOptional()
  @IsString()
  observations?: string;

  @IsOptional()
  clientId?: number;

  @IsOptional()
  @IsNumber({}, { each: true })
  @IsArray()
  userId?: number[];

  @IsOptional()
  @IsNumber()
  subjectId?: number;

  @IsOptional()
  @IsNumber({}, { each: true })
  @IsArray()
  authorityIds?: number[];
}


import { IsNotEmpty, IsDateString, IsString, IsOptional, IsInt } from 'class-validator';

export class CreateNonWorkingDayDto {
  @IsNotEmpty() 
  @IsDateString()
  date: string;

  @IsOptional() 
  @IsString()
  description?: string;

  @IsNotEmpty() 
  @IsInt()
  authorityId: number;
}
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class TaskTemplateDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  authority: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  subject: string;

  @IsString()
  description: string;

  @IsString()
  @MaxLength(255)
  @IsOptional() 
  taskData?: string | null;
}

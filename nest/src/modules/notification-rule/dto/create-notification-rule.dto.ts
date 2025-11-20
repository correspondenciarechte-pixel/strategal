import { IsArray, IsBoolean, IsNumber, IsOptional, IsString, IsIn } from 'class-validator';

export class CreateNotificationRuleDto {
  @IsNumber()
  SubjectId: number;

  @IsNumber()
  AuthId: number;

  @IsOptional()
  @IsBoolean()
  IsSendToUsers?: boolean;

  @IsOptional()
  @IsBoolean()
  IsSendToClients?: boolean;

  @IsNumber()
  @IsIn([1, 2])
  TriggerType: number;

  @IsOptional()
  @IsString()
  Frequency?: string;

  @IsOptional()
  @IsString()
  EventKey?: string;

  @IsArray()
  @IsString({ each: true })
  Channel: string[];
  @IsString()
  Template: string;

  @IsOptional()
  @IsBoolean()
  IsActive?: boolean;
}
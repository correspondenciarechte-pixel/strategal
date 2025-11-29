import { IsArray, IsBoolean, IsNumber, IsOptional, IsString, IsIn } from 'class-validator';

export class CreateNotificationRuleDto {
  @IsNumber()
  SubjectId: number;

  @IsNumber()
  AuthId: number; 

  @IsOptional()
  @IsNumber()
  TableId?: number;

  @IsOptional()
  @IsNumber()
  HeaderId?: number;

  @IsBoolean()
  IsTrackingTable: boolean;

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

  @IsOptional()
  @IsNumber()
  DaysBeforeLag?: number;

  @IsOptional()
  @IsNumber()
  DaysAfterLag?: number;

  @IsArray()
  @IsString({ each: true })
  Channel: string[];

  @IsString()
  Template: string;

  @IsOptional()
  @IsBoolean()
  IsActive?: boolean;
}
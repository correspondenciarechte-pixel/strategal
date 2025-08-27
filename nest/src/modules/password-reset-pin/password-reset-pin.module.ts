import { Module } from '@nestjs/common';
import { PasswordResetPinService } from './password-reset-pin.service';
import { PasswordResetPinController } from './password-reset-pin.controller';
import { PasswordResetPin } from './password-reset-pin.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MailModule } from '../mail/mail.module';

@Module({
  imports: [TypeOrmModule.forFeature([PasswordResetPin]), MailModule],
  providers: [PasswordResetPinService],
  controllers: [PasswordResetPinController],
  exports:[PasswordResetPinService]
})
export class PasswordResetPinModule {}

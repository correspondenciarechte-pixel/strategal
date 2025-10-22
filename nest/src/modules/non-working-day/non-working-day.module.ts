import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NonWorkingDay } from './non-working-day.entity';
import { NonWorkingDaysService } from './non-working-day.service';
import { NonWorkingDaysController } from './non-working-day.controller';
import { AuthModule } from '../auth/auth.module'; 
import { UserAccessTokensModule } from '../user-access-tokens/user-access-tokens.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([NonWorkingDay]),
    AuthModule,
    UserAccessTokensModule
  ],
  providers: [NonWorkingDaysService],
  controllers: [NonWorkingDaysController],
})
export class NonWorkingDayModule {}
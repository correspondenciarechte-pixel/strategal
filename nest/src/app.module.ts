import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { UserAccessTokensModule } from './modules/user-access-tokens/user-access-tokens.module';
import { PasswordResetPinModule } from './modules/password-reset-pin/password-reset-pin.module';
import { RoleModule } from './modules/role/role.module';
import { RoleMappingModule } from './modules/roles-mapping/role-mapping.module';
import { MailModule } from './modules/mail/mail.module';
import { FilesModule } from './modules/file/file.module';
import { ImpiAlertsModule } from './modules/impi-alerts/impi-alerts.module';
import { CaseFilesModule } from './modules/case-file/case-file.module';
import { TasksModule } from './modules/task/task.module';
import { AlertModule } from './modules/alert/alert.module';
import { StatusTaskModule } from './modules/status-task/status-task.module';
import { SubjectModule } from './modules/subject/subject.module';
import { InstructionsModule } from './modules/instructions/instructions.module';
import { TaskCommentsModule } from './modules/task-comments/task-comments.module';
import { PriorityModule } from './modules/priority/priority.module';
import { DocumentTypeModule } from './modules/document-type/document-type.module';
import { TaskTemplateModule } from './modules/task-template/task-template.module';
import { DocumentsModule } from './modules/document/document.module';
import { NonWorkingDayModule } from './modules/non-working-day/non-working-day.module';
import { TrackingCaseFilesModule } from './modules/TrackingCaseFile/tracking-case-file.module';
import { ScheduleModule } from '@nestjs/schedule';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { NotificationRulesModule } from './modules/notification-rule/notification-rule.module';
import { SubWorkflowTrackingCaseFileModule } from './modules/sub-workflow-tracking-case-file/sub-workflow-tracking-case-file.module';
import { SubWorkflowTablesModule } from './modules/sub-workflow-tables/sub-workflow-table.module';
import { RoomModule } from './modules/rooms/room.module';
import { OverdueCasesModule } from './modules/overdue-cases/overdue-cases.module';


@Module({
  imports: [
    ScheduleModule.forRoot(),
    ConfigModule.forRoot({
      isGlobal: true,
      ignoreEnvFile: false,
    }),
    
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'mysql' as const,
        host: configService.get<string>('DB_HOST'),
        port: parseInt(configService.get<string>('DB_PORT')),
        username: configService.get<string>('DB_USERNAME'),
        password: configService.get<string>('DB_PASSWORD'),
        database: configService.get<string>('DB_NAME'),
        entities: [__dirname + '/**/*.entity{.ts,.js}'],
        synchronize: configService.get<string>('DB_SYNCHRONIZE') === 'true',
        logging: configService.get<string>('DB_LOGGING') === 'true',
        charset: 'utf8mb4_unicode_ci',
        extra: {
          connectionLimit: 10,
          charset: 'utf8mb4_unicode_ci',
        },
        driver: require('mysql2')
      }),
      inject: [ConfigService],
    }),
    ScheduleModule.forRoot(),
    EventEmitterModule.forRoot(),
    
    AuthModule,
    UsersModule,
    UserAccessTokensModule,
    PasswordResetPinModule,
    RoleModule,
    RoleMappingModule,
    MailModule,
    ImpiAlertsModule,
    FilesModule,
    CaseFilesModule,
    TasksModule,
    AlertModule,
    StatusTaskModule,
    SubjectModule,
    InstructionsModule,
    TaskCommentsModule,
    PriorityModule,
    DocumentTypeModule,
    TaskTemplateModule,
    DocumentsModule,
    NonWorkingDayModule,
    TrackingCaseFilesModule,
    NotificationRulesModule,
    SubWorkflowTrackingCaseFileModule,
    SubWorkflowTablesModule,
    RoomModule,
    OverdueCasesModule,
  
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FilesService } from './file.service';
import { FilesController } from './file.controller';
import { File } from './file.entity';
import { UsersModule } from '../users/users.module';
import { DocumentsModule } from '../document/document.module';
import { User } from '../users/users.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([File, User]),
    forwardRef(() => UsersModule),
    forwardRef(() => DocumentsModule), 
  ],
  controllers: [FilesController],
  providers: [FilesService],
  exports: [TypeOrmModule, FilesService],
})
export class FilesModule {}
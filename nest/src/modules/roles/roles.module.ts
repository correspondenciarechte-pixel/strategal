import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Role } from './roles.entity';
import { RolesService } from './roles.service';

@Module({
  imports: [TypeOrmModule.forFeature([Role])],             
  providers: [RolesService],
  exports: [RolesService] // ✅ Exportar RolesService para que otros módulos lo usen
})
export class RolesModule {
}

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RolesMapping } from './roles-mapping.entity';
import { RolesMappingService } from './roles-mapping.service';
import { RolesModule } from '../roles/roles.module'; // ✅ Importar el módulo completo

@Module({
  imports: [
    TypeOrmModule.forFeature([RolesMapping]),
    RolesModule // ✅ Importar RolesModule para acceder a RolesService
  ],             
  providers: [RolesMappingService],
  exports: [RolesMappingService] // ✅ Exportar para que otros módulos lo usen
})
export class RolesMappingModule {
}

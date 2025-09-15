import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RoleMapping } from './role-mapping.entity';
import { RoleMappingService } from './role-mapping.service';
import { RoleModule } from '../role/role.module'; // ✅ Importar el módulo completo

@Module({
  imports: [
    TypeOrmModule.forFeature([RoleMapping]),
    RoleModule // ✅ Importar RolesModule para acceder a RolesService
  ],             
  providers: [RoleMappingService],
  exports: [RoleMappingService] // ✅ Exportar para que otros módulos lo usen
})
export class RoleMappingModule {
}

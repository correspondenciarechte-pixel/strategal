// import { Injectable } from '@nestjs/common';
// import { InjectRepository } from '@nestjs/typeorm';
// import { Repository } from 'typeorm';
// import { Role } from './roles.entity';

// @Injectable()
// export class RolesService {

//     constructor(  
//         @InjectRepository(Role)
//         private readonly roleRepository: Repository<Role>){
//         }

//  async CreateRole(roleData: { name: string, description?: string }): Promise<any> {
//   try {
//     const existingRole = await this.roleRepository.findOne({ where: { name: roleData.name } });
//     if (existingRole) return;

//     const newRole = this.roleRepository.create(roleData);
//     return await this.roleRepository.save(newRole);
//   } catch (error) {
//     console.error('Error al crear el rol:', error.message);
//   }
// }

// async FindRole(roleName: string): Promise<Role | null> {
//     try {
//       return await this.roleRepository.findOne({where: {name: roleName}})
//     } catch (error) {
//         throw new Error(error);
//     }
// }

// }  

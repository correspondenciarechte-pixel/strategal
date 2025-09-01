import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RolesMapping } from './roles-mapping.entity';
import { RolesService } from '../role/role.service'; 
import { User } from '../users/users.entity'; 

@Injectable()
export class RolesMappingService {

    constructor(
        @InjectRepository(RolesMapping)
        private readonly rolesMappingRepository: Repository<RolesMapping>,
        private readonly rolesService: RolesService
    ) {}

    
    async NewRoleMapping(user: User, roleName: string): Promise<RolesMapping> {
        try {
            const roleInfo = await this.rolesService.findOneByName(roleName);

            if (!roleInfo) {
                throw new BadRequestException(`Role '${roleName}' not found`);
            }

            const existingMapping = await this.rolesMappingRepository.findOne({
                where: { user: { id: user.id } }
            });

            if (existingMapping) {
                existingMapping.principalType = roleInfo.name;
                existingMapping.role = roleInfo;

                return await this.rolesMappingRepository.save(existingMapping);
            } else {
                const newRoleMapping = this.rolesMappingRepository.create({
                    principalType: roleInfo.name,
                    role: roleInfo,
                    user: user
                });

                return await this.rolesMappingRepository.save(newRoleMapping);
            }

        } catch (error) {
            throw new BadRequestException(`Error creating role mapping: ${error.message}`);
        }
    }


    async GetUserRoleMapping(userId: number): Promise<RolesMapping | null> {
        return await this.rolesMappingRepository.findOne({
            where: { user: { id: userId } },
            relations: ['role', 'user']
        });
    }

    async RevokeUserRole(userId: number): Promise<boolean> {
        const mapping = await this.rolesMappingRepository.findOne({
            where: { user: { id: userId } }
        });

        if (!mapping) return false;

        await this.rolesMappingRepository.remove(mapping);
        return true;
    }
}
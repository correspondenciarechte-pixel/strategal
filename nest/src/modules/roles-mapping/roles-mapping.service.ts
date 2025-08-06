import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RolesMapping } from './roles-mapping.entity';
import { RolesService } from '../roles/roles.service';
import { User } from '../users/users.entity';

@Injectable()
export class RolesMappingService {

    constructor(  
        @InjectRepository(RolesMapping)
        private readonly rolesMappingRepository: Repository<RolesMapping>,
        private readonly rolesService: RolesService
    ) {}

    // ✅ Jarabesoft Standard: Enhanced role mapping with TTL and scopes
    async NewRoleMapping(
        user: User, 
        roleName: string, 
        options?: {
            ttl?: number; // TTL in seconds
            scopes?: string[];
            assignedBy?: number;
        }
    ): Promise<RolesMapping> {
        try {
            const roleInfo = await this.rolesService.FindRole(roleName);
            
            if (!roleInfo) {
                throw new BadRequestException(`Role '${roleName}' not found`);
            }

            // ✅ Calculate expiration date if TTL is provided
            const expiresAt = options?.ttl 
                ? new Date(Date.now() + (options.ttl * 1000))
                : null;

            // ✅ Check if user already has a role mapping
            const existingMapping = await this.rolesMappingRepository.findOne({
                where: { user: { id: user.id } }
            });

            if (existingMapping) {
                // Update existing mapping
                existingMapping.principalType = roleInfo.name;
                existingMapping.role = roleInfo;
                existingMapping.ttl = options?.ttl || null;
                existingMapping.scopes = options?.scopes || null;
                existingMapping.assignedBy = options?.assignedBy || null;
                existingMapping.expiresAt = expiresAt;
                existingMapping.isActive = true;
                existingMapping.updatedAt = new Date();

                return await this.rolesMappingRepository.save(existingMapping);
            }

            // Create new mapping
            const newRoleMapping = this.rolesMappingRepository.create({
                principalType: roleInfo.name, // ✅ Store actual role name
                role: roleInfo,
                user: user,
                ttl: options?.ttl || null,
                scopes: options?.scopes || null,
                assignedBy: options?.assignedBy || null,
                expiresAt: expiresAt,
                isActive: true
            });

            return await this.rolesMappingRepository.save(newRoleMapping);

        } catch (error) {
            throw new BadRequestException(`Error creating role mapping: ${error.message}`);
        }
    }

    // ✅ Check if role mapping is still valid (not expired)
    async IsRoleMappingValid(userId: number): Promise<boolean> {
        const mapping = await this.rolesMappingRepository.findOne({
            where: { user: { id: userId }, isActive: true }
        });

        if (!mapping) return false;

        // Check TTL expiration
        if (mapping.expiresAt && mapping.expiresAt < new Date()) {
            // Mark as inactive if expired
            mapping.isActive = false;
            await this.rolesMappingRepository.save(mapping);
            return false;
        }

        return true;
    }

    // ✅ Get user's current active role mapping
    async GetUserRoleMapping(userId: number): Promise<RolesMapping | null> {
        return await this.rolesMappingRepository.findOne({
            where: { user: { id: userId }, isActive: true },
            relations: ['role', 'user']
        });
    }

    // ✅ Revoke user role (deactivate)
    async RevokeUserRole(userId: number, revokedBy?: number): Promise<boolean> {
        const mapping = await this.rolesMappingRepository.findOne({
            where: { user: { id: userId }, isActive: true }
        });

        if (!mapping) return false;

        mapping.isActive = false;
        mapping.assignedBy = revokedBy || mapping.assignedBy;
        mapping.updatedAt = new Date();

        await this.rolesMappingRepository.save(mapping);
        return true;
    }
}

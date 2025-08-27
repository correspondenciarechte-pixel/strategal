import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../roles/roles.entity';
import { User } from './users.entity';
import { RolesMapping } from '../roles-mapping/roles-mapping.entity';
import { getSeedConfig } from '../../config/seed.config';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class SeedService implements OnModuleInit {
    private readonly logger = new Logger(SeedService.name);
    private isSeeding = false;

    constructor(
        @InjectRepository(Role)
        private readonly rolesRepository: Repository<Role>,
        @InjectRepository(User)
        private readonly usersRepository: Repository<User>,
        @InjectRepository(RolesMapping)
        private readonly rolesMappingRepository: Repository<RolesMapping>,
    ) {}

    async onModuleInit() {
        const config = getSeedConfig();
        
        if (!config.enabled || !config.autoSeedOnStartup) {
            this.logger.log('Seeding automatico deshabilitado');
            return;
        }
        
        // Esperar un poco para asegurar que la base de datos esté completamente lista
        await this.delay(config.delayBeforeSeeding);
        
        // Verificar si ya se ejecutó el seeding
        if (config.seedOnlyIfEmpty) {
            const hasData = await this.checkIfSeedingIsNeeded();
            
            if (hasData) {
                this.logger.log('Base de datos ya tiene datos. Saltando seeding...');
                return;
            }
        }

        // Ejecutar seeding solo si es necesario
        await this.runSeeding();
    }

    private async delay(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    private async checkIfSeedingIsNeeded(): Promise<boolean> {
        try {
            const userCount = await this.usersRepository.count();
            const roleCount = await this.rolesRepository.count();
            
            // Si ya hay usuarios o roles, no necesitamos seeding
            return userCount > 0 || roleCount > 0;
        } catch (error) {
            this.logger.warn('Error verificando datos existentes, procediendo con seeding...');
            return false;
        }
    }

    private async runSeeding(): Promise<void> {
        if (this.isSeeding) {
            this.logger.warn('Seeding ya está en progreso...');
            return;
        }

        this.isSeeding = true;
        
        try {
            this.logger.log('Iniciando seeding automatico de la base de datos...');
            
            // 1. Crear Roles
            this.logger.log('Creando roles...');
            const roles = [
                { name: 'SuperAdmin', description: 'Full system access with all permissions' },
                { name: 'Admin', description: 'Administrative access with limited permissions' },
                { name: 'User', description: 'Standard user access' },
                { name: 'Moderator', description: 'Content moderation capabilities' }
            ];

            const createdRoles = [];
            for (const roleData of roles) {
                const existingRole = await this.rolesRepository.findOne({ where: { name: roleData.name } });
                if (!existingRole) {
                    const role = this.rolesRepository.create(roleData);
                    const savedRole = await this.rolesRepository.save(role);
                    createdRoles.push(savedRole);
                    this.logger.log(`   Creado rol: ${roleData.name}`);
                } else {
                    createdRoles.push(existingRole);
                    this.logger.log(`   Rol ya existe: ${roleData.name}`);
                }
            }

            // 2. Crear Users
            this.logger.log('Creando usuarios...');
            const users = [
                {
                    username: 'superadmin',
                    firstName: 'Super',
                    lastName: 'Administrator',
                    email: 'superadmin@strategal.com',
                    password: 'SuperAdmin123!',
                    emailVerified: true,
                    active: true,
                    roleName: 'SuperAdmin'
                },
                {
                    username: 'admin',
                    firstName: 'System',
                    lastName: 'Administrator',
                    email: 'admin@strategal.com',
                    password: 'Admin123!',
                    emailVerified: true,
                    active: true,
                    roleName: 'Admin'
                },
                {
                    username: 'moderator',
                    firstName: 'Content',
                    lastName: 'Moderator',
                    email: 'moderator@strategal.com',
                    password: 'Moderator123!',
                    emailVerified: true,
                    active: true,
                    roleName: 'Moderator'
                },
                {
                    username: 'user1',
                    firstName: 'John',
                    lastName: 'Doe',
                    email: 'john.doe@strategal.com',
                    password: 'User123!',
                    emailVerified: true,
                    active: true,
                    roleName: 'User'
                },
                {
                    username: 'user2',
                    firstName: 'Jane',
                    lastName: 'Smith',
                    email: 'jane.smith@strategal.com',
                    password: 'User123!',
                    emailVerified: false,
                    active: true,
                    roleName: 'User'
                }
            ];

            for (const userData of users) {
                const existingUser = await this.usersRepository.findOne({ where: { email: userData.email } });
                const { roleName, ...userDataWithoutRole } = userData;
                const role = createdRoles.find(r => r.name === roleName);
                
                if (!existingUser) {
                    // Crear nuevo usuario
                    const hashedPassword = await bcrypt.hash(userData.password, 13);
                    
                    const user = this.usersRepository.create({
                        ...userDataWithoutRole,
                        password: hashedPassword
                    });
                    
                    const savedUser = await this.usersRepository.save(user);
                    
                    // Crear Role Mapping con correcto principalType
                    if (role) {
                        const roleMapping = this.rolesMappingRepository.create({
                            principalType: role.name,
                            user: savedUser,
                            role: role
                        });
                        await this.rolesMappingRepository.save(roleMapping);
                    }
                    
                    this.logger.log(`   Creado usuario: ${userData.username} (${userData.email}) con rol: ${roleName}`);
                } else {
                    this.logger.log(`   Usuario ya existe: ${userData.email}`);
                    
                    if (role) {
                        // Verificar si existe el mapeo de rol
                        let roleMapping = await this.rolesMappingRepository.findOne({
                            where: { user: { id: existingUser.id } },
                            relations: ['user', 'role']
                        });
                        
                        if (!roleMapping) {
                            // Crear mapeo de rol faltante
                            roleMapping = this.rolesMappingRepository.create({
                                principalType: role.name,
                                user: existingUser,
                                role: role
                            });
                            await this.rolesMappingRepository.save(roleMapping);
                            this.logger.log(`   Creado mapeo de rol faltante: ${userData.email} -> ${roleName}`);
                        } else if (roleMapping.principalType !== role.name || roleMapping.role.id !== role.id) {
                            // Actualizar mapeo de rol incorrecto
                            roleMapping.principalType = role.name;
                            roleMapping.role = role;
                            await this.rolesMappingRepository.save(roleMapping);
                            this.logger.log(`   Actualizado mapeo de rol: ${userData.email} -> ${roleName}`);
                        } else {
                            this.logger.log(`   Mapeo de rol correcto: ${userData.email} -> ${roleName}`);
                        }
                    }
                }
            }

            this.logger.log('Seeding automatico completado exitosamente!');
            this.logger.log('');
            this.logger.log('Cuentas creadas:');
            this.logger.log('   SuperAdmin: superadmin@strategal.com / SuperAdmin123!');
            this.logger.log('   Admin:      admin@strategal.com / Admin123!');
            this.logger.log('   Moderator:  moderator@strategal.com / Moderator123!');
            this.logger.log('   User 1:     john.doe@strategal.com / User123!');
            this.logger.log('   User 2:     jane.smith@strategal.com / User123!');
            
        } catch (error) {
            this.logger.error('Error durante el seeding automatico:', error);
            throw error;
        } finally {
            this.isSeeding = false;
        }
    }

    // Método público para ejecutar seeding manualmente si es necesario
    async runManualSeeding(): Promise<void> {
        await this.runSeeding();
    }
}

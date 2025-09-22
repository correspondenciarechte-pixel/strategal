import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../role/role.entity';
import { User } from './users.entity';
import { RoleMapping } from '../roles-mapping/role-mapping.entity';
import { getSeedConfig } from '../../config/seed.config';
import * as bcrypt from 'bcryptjs';
import { RoleModule } from '../role/role.module';
import { RoleService } from '../role/role.service';
import { StatusTaskService } from '../status-task/status-task.service';

@Injectable()
export class SeedService implements OnModuleInit {
    private readonly logger = new Logger(SeedService.name);
    private isSeeding = false;

    constructor(
        @InjectRepository(Role)
        private readonly roleRepository: Repository<Role>,
        @InjectRepository(User)
        private readonly usersRepository: Repository<User>,
        @InjectRepository(RoleMapping)
        private readonly roleMappingRepository: Repository<RoleMapping>,
        private readonly rolesService: RoleService,
        private readonly statusTaskService: StatusTaskService
    ) {}

    async onModuleInit() {
        const config = getSeedConfig();

        if (!config.enabled || !config.autoSeedOnStartup) {
            this.logger.log('Seeding automatico deshabilitado');
            return;
        }

        await this.delay(config.delayBeforeSeeding);

        if (config.seedOnlyIfEmpty) {
            const hasData = await this.checkIfSeedingIsNeeded();

            if (hasData) {
                this.logger.log('Base de datos ya tiene datos. Saltando seeding...');
                return;
            }
        }

        await this.runSeeding();
    }

    private async delay(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    private async checkIfSeedingIsNeeded(): Promise<boolean> {
        try {
            const userCount = await this.usersRepository.count();
            const roleCount = await this.roleRepository.count();
            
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
            this.logger.log('Creando roles...');
            // =========================================================================
            // === AQUÍ SE DEFINEN LOS ROLES CON SUS DESCRIPCIONES Y NIVELES DE ACCESO ===
            // =========================================================================
            const rolesToSeed = [
                { name: 'Socio', description: 'Acceso total a todos los módulos y datos', accessLevel: 100 },
                { name: 'Gerente', description: 'Acceso a todos los proyectos', accessLevel: 90 },
                { name: 'Abogado', description: 'Acceso a todos los proyectos por materia', accessLevel: 70 },
                { name: 'Auxiliar jurídico', description: 'Acceso solo a tareas o documentos asignados', accessLevel: 40 },
                { name: 'Administración y tesorería', description: 'Acceso total a los módulos de pagos, ingresos, facturación y cierres de proyectos', accessLevel: 80 },
                { name: 'Usuario invitado', description: 'Acceso limitado, lectura de informacion compartida', accessLevel: 10 },
            ];
            // =========================================================================
            // =========================================================================

            const createdRoles: Role[] = [];
            for (const roleData of rolesToSeed) {
                const role = await this.rolesService.findOrCreate(roleData);
                createdRoles.push(role);
            }

            this.logger.log('Creando usuarios...');
            const users = [
                {
                    username: 'socio',
                    firstName: 'Juan',
                    lastName: 'Perez',
                    email: 'socio@strategal.com',
                    password: 'Password123!',
                    emailVerified: true,
                    active: true,
                    roleName: 'Socio'
                },
                {
                    username: 'gerente',
                    firstName: 'Maria',
                    lastName: 'Gomez',
                    email: 'gerente@strategal.com',
                    password: 'Password123!',
                    emailVerified: true,
                    active: true,
                    roleName: 'Gerente'
                },
                {
                    username: 'abogado',
                    firstName: 'Carlos',
                    lastName: 'Rodriguez',
                    email: 'abogado@strategal.com',
                    password: 'Password123!',
                    emailVerified: true,
                    active: true,
                    roleName: 'Abogado'
                },
                {
                    username: 'auxiliar',
                    firstName: 'Ana',
                    lastName: 'Martinez',
                    email: 'auxiliar@strategal.com',
                    password: 'Password123!',
                    emailVerified: true,
                    active: true,
                    roleName: 'Auxiliar jurídico'
                },
                {
                    username: 'tesoreria',
                    firstName: 'Luis',
                    lastName: 'Fernandez',
                    email: 'tesoreria@strategal.com',
                    password: 'Password123!',
                    emailVerified: true,
                    active: true,
                    roleName: 'Administración y tesorería'
                },
                {
                    username: 'invitado',
                    firstName: 'Cliente',
                    lastName: 'Externo',
                    email: 'invitado@strategal.com',
                    password: 'Password123!',
                    emailVerified: false,
                    active: true,
                    roleName: 'Usuario invitado'
                }
            ];

            for (const userData of users) {
                const existingUser = await this.usersRepository.findOne({ where: { email: userData.email } });
                const { roleName, ...userDataWithoutRole } = userData;
                
                const role = createdRoles.find(r => r.name === roleName);

                if (!existingUser) {
                    const hashedPassword = await bcrypt.hash(userData.password, 13);
                    const user = this.usersRepository.create({
                        ...userDataWithoutRole,
                        password: hashedPassword,
                        role: role
                    });
                    const savedUser = await this.usersRepository.save(user);
                    
                    if (role) {
                        const roleMapping = this.roleMappingRepository.create({
                            principalType: role.name,
                            user: savedUser,
                            role: role
                        });
                        await this.roleMappingRepository.save(roleMapping);
                    }
                    this.logger.log(`   Creado usuario: ${userData.username} (${userData.email}) con rol: ${roleName}`);
                } else {
                    this.logger.log(`   Usuario ya existe: ${userData.email}`);
                    if (role) {
                        let roleMapping = await this.roleMappingRepository.findOne({
                            where: { user: { id: existingUser.id } },
                            relations: ['user', 'role']
                        });

                        if (!roleMapping) {
                            roleMapping = this.roleMappingRepository.create({
                                principalType: role.name,
                                user: existingUser,
                                role: role
                            });
                            await this.roleMappingRepository.save(roleMapping);
                            this.logger.log(`   Creado mapeo de rol faltante: ${userData.email} -> ${roleName}`);
                        } else if (roleMapping.principalType !== role.name || roleMapping.role.id !== role.id) {
                            roleMapping.principalType = role.name;
                            roleMapping.role = role;
                            await this.roleMappingRepository.save(roleMapping);
                            this.logger.log(`    Actualizado mapeo de rol: ${userData.email} -> ${roleName}`);
                        } else {
                            this.logger.log(`   Mapeo de rol correcto: ${userData.email} -> ${roleName}`);
                        }
                    }
                }
            }

            const taskStatuses = [
              'Asignada',
              'En revisión', 
              'Entregada',
              'Con Comentarios',
              'Completada'
            ];
            await this.statusTaskService.SeedStatuses(taskStatuses);
            this.logger.log(`Estados de tareas creados: ${taskStatuses.join(', ')}`);

            this.logger.log('Seeding automatico completado exitosamente!');
            this.logger.log('');
            this.logger.log('Cuentas creadas:');
            this.logger.log('   Socio: socio@strategal.com / Password123!');
            this.logger.log('   Gerente: gerente@strategal.com / Password123!');
            this.logger.log('   Abogado: abogado@strategal.com / Password123!');
            this.logger.log('   Auxiliar jurídico: auxiliar@strategal.com / Password123!');
            this.logger.log('   Administración y tesorería: tesoreria@strategal.com / Password123!');
            this.logger.log('   Usuario invitado: invitado@strategal.com / Password123!');

        } catch (error) {
            this.logger.error('Error durante el seeding automatico:', error);
            throw error;
        } finally {
            this.isSeeding = false;
        }
    }

    async runManualSeeding(): Promise<void> {
        await this.runSeeding();
    }
}
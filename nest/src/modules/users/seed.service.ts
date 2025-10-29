import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../role/role.entity';
import { User } from './users.entity';
import { RoleMapping } from '../roles-mapping/role-mapping.entity';
import { getSeedConfig } from '../../config/seed.config';
import * as bcrypt from 'bcryptjs';
import { RoleService } from '../role/role.service';
import { StatusTaskService } from '../status-task/status-task.service';
import { SubjectService } from '../subject/subject.service';
import { AuthoritiesService } from '../authority/authority.service';
import { PriorityService } from '../priority/priority.service';
import { DocumentTypeService } from '../document-type/document-type.service';
import { TrackingHeader } from '../TrackingCaseFile/entities/tracking-header.entity';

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
        private readonly statusTaskService: StatusTaskService,
        private readonly subjectService: SubjectService,
        private readonly authorityService: AuthoritiesService,
        private readonly priorityService: PriorityService,
        private readonly documentTypeService: DocumentTypeService,
        @InjectRepository(TrackingHeader)
        private readonly trackingHeaderRepository: Repository<TrackingHeader>,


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

            this.logger.log('Creando materias...');
            await this.seedSubjects();

            this.logger.log('Creando autoridades...');
            await this.seedAuthorities();

            this.logger.log('Creando prioridades...');
            await this.seedPriorities();

            this.logger.log('Creando tipos de documentos...');
            await this.seedDocumentTypes();

            this.logger.log('Creando tracking headers...');
            await this.seedTrackingHeaders();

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

    private async seedSubjects(): Promise<void> {
        const subjectsData = [
            { name: 'PROPIEDAD INTELECTUAL' },
            { name: 'MERCANTIL' },
            { name: 'LABORAL' },
            { name: 'FAMILIAR' },
            { name: 'CORPORATIVO/IGUALAS' },
            { name: 'CIVIL' },
            { name: 'AMPARO' },
            { name: 'ADMINISTRATIVO' },
            { name: 'OTROS' }
        ];

        for (const subjectData of subjectsData) {
            const existingSubject = await this.subjectService.FindByName(subjectData.name);
            if (!existingSubject) {
                await this.subjectService.Create(subjectData.name);
                this.logger.log(`   Creada materia: ${subjectData.name}`);
            } else {
                this.logger.log(`   Materia ya existe: ${subjectData.name}`);
            }
        }
    }

    private async seedAuthorities(): Promise<void> {
        const authoritiesData = [
            // PROPIEDAD INTELECTUAL (IMPI)
            { name: 'IMPI - Instituto Mexicano de la Propiedad Industrial', subjectName: 'PROPIEDAD INTELECTUAL', type: 'Federal' },
            
            // MERCANTIL
            { name: 'CD Estatal - Juicios Civiles y Mercantiles', subjectName: 'MERCANTIL', type: 'Estatal' },
            
            // LABORAL
            { name: 'Junta de Conciliación y Arbitraje', subjectName: 'LABORAL', type: 'Estatal' },
            { name: 'Tribunal Federal de Justicia Administrativa', subjectName: 'LABORAL', type: 'Federal' },
            
            // FAMILIAR
            { name: 'CD Estatal - Juicios Familiares', subjectName: 'FAMILIAR', type: 'Estatal' },
            
            // CORPORATIVO
            { name: 'Secretaría de Economía', subjectName: 'CORPORATIVO/IGUALAS', type: 'Federal' },
            { name: 'SAT - Servicio de Administración Tributaria', subjectName: 'CORPORATIVO/IGUALAS', type: 'Federal' },
            { name: 'CNBV - Comisión Nacional Bancaria y de Valores', subjectName: 'CORPORATIVO/IGUALAS', type: 'Federal' },
            
            // CIVIL
            { name: 'CD Estatal - Juicios Civiles y Mercantiles', subjectName: 'CIVIL', type: 'Estatal' },
            { name: 'Registro Público de la Propiedad', subjectName: 'CIVIL', type: 'Estatal' },
            { name: 'Notarías Públicas', subjectName: 'CIVIL', type: 'Estatal' },
            
            // AMPARO
            { name: 'CD Judicial Federal', subjectName: 'AMPARO', type: 'Federal' },
            { name: 'Suprema Corte de Justicia de la Nación', subjectName: 'AMPARO', type: 'Federal' },
            
            // ADMINISTRATIVO
            { name: 'TJAJAL - Tribunal de Justicia Administrativa del Estado de Jalisco', subjectName: 'ADMINISTRATIVO', type: 'Estatal' },
            { name: 'TFJA - Tribunal Federal de Justicia Administrativa', subjectName: 'ADMINISTRATIVO', type: 'Federal' },
            
            // OTROS
            { name: 'Procuraduría General de la República', subjectName: 'OTROS', type: 'Federal' },
            { name: 'Comisión Nacional de los Derechos Humanos', subjectName: 'OTROS', type: 'Federal' }
        ];

        for (const authorityData of authoritiesData) {
            const existingAuthority = await this.authorityService.FindByName(authorityData.name);
            if (!existingAuthority) {
                const subject = await this.subjectService.FindByName(authorityData.subjectName);
                if (subject) {
                    await this.authorityService.Create({
                        name: authorityData.name,
                        type: authorityData.type,
                        subject: subject
                    });
                    this.logger.log(`   Creada autoridad: ${authorityData.name} (${authorityData.subjectName})`);
                } else {
                    this.logger.warn(`   Materia no encontrada para autoridad: ${authorityData.name} - ${authorityData.subjectName}`);
                }
            } else {
                this.logger.log(`   Autoridad ya existe: ${authorityData.name}`);
            }
        }
    }

    private async seedPriorities(): Promise<void> {
        const prioritiesData = [
            { name: 'Baja', description: 'Prioridad baja', color: '#10B981', order: 1 },
            { name: 'Media', description: 'Prioridad media', color: '#F59E0B', order: 2 },
            { name: 'Alta', description: 'Prioridad alta', color: '#EF4444', order: 3 }
        ];

        for (const priorityData of prioritiesData) {
            const existingPriority = await this.priorityService.findByName(priorityData.name);
            if (!existingPriority) {
                await this.priorityService.create(priorityData);
                this.logger.log(`   Creada prioridad: ${priorityData.name} (${priorityData.color})`);
            } else {
                this.logger.log(`   Prioridad ya existe: ${priorityData.name}`);
            }
        }
    }

    private async seedDocumentTypes(): Promise<void> {
        const documentTypesData = [
            { name: 'Documentos de Apoyo', description: 'Documentos que sirven como apoyo o evidencia', category: 'General', order: 1 },
            { name: 'Tareas', description: 'Documentos relacionados con tareas asignadas', category: 'Operacional', order: 2 },
            { name: 'Seguimiento', description: 'Seguimiento de expedientes', category: 'Legal', order: 3 }
        ];

        for (const documentTypeData of documentTypesData) {
            const existingDocumentType = await this.documentTypeService.findByName(documentTypeData.name);
            if (!existingDocumentType) {
                await this.documentTypeService.create(documentTypeData);
                this.logger.log(`   Creado tipo de documento: ${documentTypeData.name} (${documentTypeData.category})`);
            } else {
                this.logger.log(`   Tipo de documento ya existe: ${documentTypeData.name}`);
            }
        }
    }


    private async seedTrackingHeaders(): Promise<void> {
    const trackingHeadersData = [
        { headerName: 'Expediente', authorityId: 13, subjectId: 8 },
        { headerName: 'Nombre del cliente', authorityId: 13, subjectId: 8 },
        { headerName: 'Ubicación', authorityId: 13, subjectId: 8 },
        { headerName: 'Observaciones', authorityId: 13, subjectId: 8 },
        { headerName: 'Promos pendientes', authorityId: 13, subjectId: 8 },
        { headerName: 'Admisión', authorityId: 13, subjectId: 8 },
        { headerName: 'Aclaración de Admisión', authorityId: 13, subjectId: 8 },
        { headerName: 'Contestación', authorityId: 13, subjectId: 8 },
        { headerName: 'Ampliación', authorityId: 13, subjectId: 8 },
        { headerName: 'Admisión Contestación', authorityId: 13, subjectId: 8 },
        { headerName: 'Alegatos', authorityId: 13, subjectId: 8 },
        { headerName: 'Sentencia', authorityId: 13, subjectId: 8 },
        { headerName: 'Aclaración de Sentencia', authorityId: 13, subjectId: 8 },
        { headerName: 'Voluntarios', authorityId: 13, subjectId: 8 },
    ];

        for (const headerData of trackingHeadersData) {
        const trackingHeader = this.trackingHeaderRepository.create({
            headerName: headerData.headerName,
            authorityId: headerData.authorityId,
            subjectId: headerData.subjectId,
        });
        await this.trackingHeaderRepository.save(trackingHeader);
        this.logger.log(`   Creado tracking header: ${headerData.headerName} (Authority ID: ${headerData.authorityId}, Subject ID: ${headerData.subjectId})`);
        }
    }
}






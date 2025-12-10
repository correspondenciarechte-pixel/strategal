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
import { SubWorkflowTable } from '../sub-workflow-tables/entities/sub-workflow-table.entity';
import { SubWorkflowHeader } from '../sub-workflow-tables/entities/sub-workflow-header.entity';
import { RoomService } from '../rooms/room.service';
import { Room } from '../rooms/room.entity';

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
        @InjectRepository(SubWorkflowTable)
        private readonly subWorkflowTableRepository: Repository<SubWorkflowTable>,
        @InjectRepository(SubWorkflowHeader)
        private readonly subWorkflowHeaderRepository: Repository<SubWorkflowHeader>,
        @InjectRepository(Room)
        private readonly roomRepository: Repository<Room>,
        private readonly roomService: RoomService,


    ) {}

    async onModuleInit() {
        const config = getSeedConfig();

        // if (!config.enabled || !config.autoSeedOnStartup) {
        //     this.logger.log('Seeding automatico deshabilitado');
        //     return;
        // }

        // await this.delay(config.delayBeforeSeeding);

        // if (config.seedOnlyIfEmpty) {
        //     const hasData = await this.checkIfSeedingIsNeeded();

        //     if (hasData) {
        //         this.logger.log('Base de datos ya tiene datos. Saltando seeding...');
        //         return;
        //     }
        // }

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
                    this.logger.log(`   Creado usuario: ${userData.username} (${userData.email}) con rol: ${roleName}`);
                } else {
                    this.logger.log(`   Usuario ya existe: ${userData.email}`);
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
                            this.logger.log(`   Creado mapeo de rol faltante: ${userData.email} -> ${roleName}`);
                        } else if (roleMapping.principalType !== role.name || roleMapping.role.id !== role.id) {
                            roleMapping.principalType = role.name;
                            roleMapping.role = role;
                            await this.roleMappingRepository.save(roleMapping);
                            this.logger.log(`    Actualizado mapeo de rol: ${userData.email} -> ${roleName}`);
                        } else {
                            this.logger.log(`   Mapeo de rol correcto: ${userData.email} -> ${roleName}`);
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

            this.logger.log('Creando tablas de sub-workflows y headers configurables...');
            await this.seedSubWorkflowTrackingTablesAndHeaders();

            this.logger.log('Creando salas...');
            await this.seedRooms();

            this.logger.log('Seeding automatico completado exitosamente!');
            this.logger.log('');
            this.logger.log('Cuentas creadas:');
            this.logger.log('   Socio: socio@strategal.com / Password123!');
            this.logger.log('   Gerente: gerente@strategal.com / Password123!');
            this.logger.log('   Abogado: abogado@strategal.com / Password123!');
            this.logger.log('   Auxiliar jurídico: auxiliar@strategal.com / Password123!');
            this.logger.log('   Administración y tesorería: tesoreria@strategal.com / Password123!');
            this.logger.log('   Usuario invitado: invitado@strategal.com / Password123!');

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
            { name: 'INDAUTOR ', subjectName: 'PROPIEDAD INTELECTUAL', type: 'Federal' },
            { name: 'Internacional', subjectName: 'PROPIEDAD INTELECTUAL', type: 'Internacional' },
            { name: 'Documentación Jurídica', subjectName: 'PROPIEDAD INTELECTUAL', type: 'Genérica' },
            
            // MERCANTIL
            { name: 'CD Estatal - Juicios Civiles y Mercantiles', subjectName: 'MERCANTIL', type: 'Estatal' },
            { name: 'Documentación Jurídica', subjectName: 'MERCANTIL', type: 'Genérica' },
            
            // LABORAL
            { name: 'Junta de Conciliación y Arbitraje', subjectName: 'LABORAL', type: 'Estatal' },
            { name: 'Tribunal Federal de Justicia Administrativa', subjectName: 'LABORAL', type: 'Federal' },
            { name: 'Centro Federal de Conciliación y Registro Laboral', subjectName: 'LABORAL', type: 'Federal' },
            { name: 'Secretaría del Trabajo y Previsión Social', subjectName: 'LABORAL', type: 'Federal' },
            { name: 'Tribunales Laborales Estatales', subjectName: 'LABORAL', type: 'Estatal' },
            { name: 'Tribunales Laborales Federales', subjectName: 'LABORAL', type: 'Federal' },
            { name: 'Documentación Jurídica', subjectName: 'LABORAL', type: 'Genérica' },
            
            // FAMILIAR
            { name: 'CD Estatal - Juicios Familiares', subjectName: 'FAMILIAR', type: 'Estatal' },
            { name: 'Documentación Jurídica', subjectName: 'FAMILIAR', type: 'Genérica' },
            
            // CORPORATIVO
            { name: 'Secretaría de Economía', subjectName: 'CORPORATIVO/IGUALAS', type: 'Federal' },
            { name: 'SAT - Servicio de Administración Tributaria', subjectName: 'CORPORATIVO/IGUALAS', type: 'Federal' },
            { name: 'CNBV - Comisión Nacional Bancaria y de Valores', subjectName: 'CORPORATIVO/IGUALAS', type: 'Federal' },
            { name: 'Control Corporativo', subjectName: 'CORPORATIVO/IGUALAS', type: 'Estatal' },
            { name: 'Empresas Clientes', subjectName: 'CORPORATIVO/IGUALAS', type: 'Estatal' },
            { name: 'Documentación Jurídica', subjectName: 'CORPORATIVO/IGUALAS', type: 'Genérica' },
            
            // CIVIL
            { name: 'CD Estatal - Juicios Civiles y Mercantiles', subjectName: 'CIVIL', type: 'Estatal' },
            { name: 'Registro Público de la Propiedad', subjectName: 'CIVIL', type: 'Estatal' },
            { name: 'Notarías Públicas', subjectName: 'CIVIL', type: 'Estatal' },
            { name: 'Control de Arrendamientos', subjectName: 'CIVIL', type: 'Estatal' },
            { name: 'Seguimiento de Escrituraciones', subjectName: 'CIVIL', type: 'Estatal' },
            { name: 'Documentación Jurídica', subjectName: 'CIVIL', type: 'Genérica' },
            
            // AMPARO
            { name: 'CD Judicial Federal', subjectName: 'AMPARO', type: 'Federal' },
            { name: 'Suprema Corte de Justicia de la Nación', subjectName: 'AMPARO', type: 'Federal' },
            { name: 'Documentación Jurídica', subjectName: 'AMPARO', type: 'Genérica' },
            
            // ADMINISTRATIVO
            { name: 'TJAJAL - Tribunal de Justicia Administrativa del Estado de Jalisco', subjectName: 'ADMINISTRATIVO', type: 'Estatal' },
            { name: 'TFJA - Tribunal Federal de Justicia Administrativa', subjectName: 'ADMINISTRATIVO', type: 'Federal' },
            
            // OTROS
            { name: 'Procuraduría General de la República', subjectName: 'OTROS', type: 'Federal' },
            { name: 'Comisión Nacional de los Derechos Humanos', subjectName: 'OTROS', type: 'Estatal' },
            { name: 'Procedimientos Otras Autoridades', subjectName: 'ADMINISTRATIVO', type: 'Estatal' },
            { name: 'Documentación Jurídica', subjectName: 'ADMINISTRATIVO', type: 'Genérica' },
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
            { name: 'Seguimiento', description: 'Seguimiento de expedientes', category: 'Legal', order: 3 },
            { name: 'Agregados al expediente', description: 'Documentos agregados directamente al expediente', category: 'General', order: 4 },
            { name: 'Correcciones Hechas Por Encargado/a', description: 'Correcciones realizadas por quien asignó la tarea', category: 'Operacional', order: 5 }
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
        const tjajal = await this.authorityService.FindByName('TJAJAL - Tribunal de Justicia Administrativa del Estado de Jalisco');
        const tfja = await this.authorityService.FindByName('TFJA - Tribunal Federal de Justicia Administrativa');
         const impi = await this.authorityService.FindByName('IMPI - Instituto Mexicano de la Propiedad Industrial');
        const cdJudicialFederal = await this.authorityService.FindByName('CD Judicial Federal');
        const scjn = await this.authorityService.FindByName('Suprema Corte de Justicia de la Nación');
        
        const administrativoSubjectId = 8;
        const propiedadIntelectualSubjectId = 1;
        const amparoSubjectId = 7;



        const tjajalHeaders = [
            { headerName: 'ID', authorityId: tjajal?.id || 13, subjectId: administrativoSubjectId, color: null, displayOrder: 1, lagDays: null },
            { headerName: 'Expediente', authorityId: tjajal?.id || 13, subjectId: administrativoSubjectId, color: null, displayOrder: 2, lagDays: null },
            { headerName: 'Nombre del cliente', authorityId: tjajal?.id || 13, subjectId: administrativoSubjectId, color: null, displayOrder: 3, lagDays: null },
            { headerName: 'Ubicación', authorityId: tjajal?.id || 13, subjectId: administrativoSubjectId, color: null, displayOrder: 4, lagDays: null },
            { headerName: 'Observaciones', authorityId: tjajal?.id || 13, subjectId: administrativoSubjectId, color: null, displayOrder: 5, lagDays: null },
            { headerName: 'Promos pendientes', authorityId: tjajal?.id || 13, subjectId: administrativoSubjectId, color: '#FF6B6B', displayOrder: 6, lagDays: 5 },
            { headerName: 'Admisión', authorityId: tjajal?.id || 13, subjectId: administrativoSubjectId, color: '#4ECDC4', displayOrder: 7, lagDays: 15 },
            { headerName: 'Aclaración de Admisión', authorityId: tjajal?.id || 13, subjectId: administrativoSubjectId, color: '#45B7D1', displayOrder: 8, lagDays: 10 },
            { headerName: 'Contestación', authorityId: tjajal?.id || 13, subjectId: administrativoSubjectId, color: '#FFA07A', displayOrder: 9, lagDays: 20 },
            { headerName: 'Ampliación', authorityId: tjajal?.id || 13, subjectId: administrativoSubjectId, color: '#98D8C8', displayOrder: 10, lagDays: 10 },
            { headerName: 'Admisión Contestación', authorityId: tjajal?.id || 13, subjectId: administrativoSubjectId, color: '#F7DC6F', displayOrder: 11, lagDays: 15 },
            { headerName: 'Alegatos', authorityId: tjajal?.id || 13, subjectId: administrativoSubjectId, color: '#BB8FCE', displayOrder: 12, lagDays: 10 },
            { headerName: 'Sentencia', authorityId: tjajal?.id || 13, subjectId: administrativoSubjectId, color: '#85C1E2', displayOrder: 13, lagDays: 30 },
            { headerName: 'Aclaración de Sentencia', authorityId: tjajal?.id || 13, subjectId: administrativoSubjectId, color: '#F8B739', displayOrder: 14, lagDays: 10 },
            { headerName: 'Voluntarios', authorityId: tjajal?.id || 13, subjectId: administrativoSubjectId, color: '#52BE80', displayOrder: 15, lagDays: 15 },
        ];

        const tfjaHeaders = [
            { headerName: 'ID', authorityId: tfja?.id || 14, subjectId: administrativoSubjectId, color: null, displayOrder: 1, lagDays: null },
            { headerName: 'Expediente', authorityId: tfja?.id || 14, subjectId: administrativoSubjectId, color: null, displayOrder: 2, lagDays: null },
            { headerName: 'Nombre del cliente', authorityId: tfja?.id || 14, subjectId: administrativoSubjectId, color: null, displayOrder: 3, lagDays: null },
            { headerName: 'Actor', authorityId: tfja?.id || 14, subjectId: administrativoSubjectId, color: null, displayOrder: 4, lagDays: null },
            { headerName: 'Observaciones', authorityId: tfja?.id || 14, subjectId: administrativoSubjectId, color: null, displayOrder: 5, lagDays: null },
            { headerName: 'Promos pendientes', authorityId: tfja?.id || 14, subjectId: administrativoSubjectId, color: '#FF6B6B', displayOrder: 6, lagDays: 5 },
            { headerName: 'Admisión', authorityId: tfja?.id || 14, subjectId: administrativoSubjectId, color: '#4ECDC4', displayOrder: 7, lagDays: 15 },
            { headerName: 'Suspensión', authorityId: tfja?.id || 14, subjectId: administrativoSubjectId, color: '#9B59B6', displayOrder: 8, lagDays: 10 },
            { headerName: 'Cierre de instrucción', authorityId: tfja?.id || 14, subjectId: administrativoSubjectId, color: '#E67E22', displayOrder: 9, lagDays: 20 },
            { headerName: 'Incidente de suspensión', authorityId: tfja?.id || 14, subjectId: administrativoSubjectId, color: '#3498DB', displayOrder: 10, lagDays: 10 },
            { headerName: 'Contestación', authorityId: tfja?.id || 14, subjectId: administrativoSubjectId, color: '#FFA07A', displayOrder: 11, lagDays: 20 },
            { headerName: 'Ampliación', authorityId: tfja?.id || 14, subjectId: administrativoSubjectId, color: '#98D8C8', displayOrder: 12, lagDays: 10 },
        ];

        const impiHeaders = [
            { headerName: 'ID', authorityId: impi?.id || 1, subjectId: propiedadIntelectualSubjectId, color: null, displayOrder: 1, lagDays: null },
            { headerName: 'Nombre del cliente', authorityId: impi?.id || 1, subjectId: propiedadIntelectualSubjectId, color: null, displayOrder: 2, lagDays: null },
            { headerName: 'Expediente', authorityId: impi?.id || 1, subjectId: propiedadIntelectualSubjectId, color: null, displayOrder: 3, lagDays: null },
            { headerName: 'Titular', authorityId: impi?.id || 1, subjectId: propiedadIntelectualSubjectId, color: null, displayOrder: 4, lagDays: null },
            { headerName: 'N° Marca', authorityId: impi?.id || 1, subjectId: propiedadIntelectualSubjectId, color: null, displayOrder: 5, lagDays: null },
            { headerName: 'Signo distintivo / Denominacción', authorityId: impi?.id || 1, subjectId: propiedadIntelectualSubjectId, color: null, displayOrder: 6, lagDays: null },
            { headerName: 'Presentación', authorityId: impi?.id || 1, subjectId: propiedadIntelectualSubjectId, color: '#E67E22', displayOrder: 7, lagDays: 10 },
            { headerName: 'Gaceta', authorityId: impi?.id || 1, subjectId: propiedadIntelectualSubjectId, color: '#E67E22', displayOrder: 8, lagDays: 15 },
            { headerName: 'Oposición', authorityId: impi?.id || 1, subjectId: propiedadIntelectualSubjectId, color: '#FF6B6B', displayOrder: 9, lagDays: 5 },
            { headerName: 'Notif Estudio Forma', authorityId: impi?.id || 1, subjectId: propiedadIntelectualSubjectId, color: '#FF6B6B', displayOrder: 10, lagDays: 10 },
            { headerName: 'Contestación', authorityId: impi?.id || 1, subjectId: propiedadIntelectualSubjectId, color: null, displayOrder: 11, lagDays: 20 },
            { headerName: 'Notif Estudio Fondo', authorityId: impi?.id || 1, subjectId: propiedadIntelectualSubjectId, color: '#FF6B6B', displayOrder: 12, lagDays: 10 },
            { headerName: 'Contestación', authorityId: impi?.id || 1, subjectId: propiedadIntelectualSubjectId, color: null, displayOrder: 13, lagDays: 20 },
            { headerName: 'Alegatos', authorityId: impi?.id || 1, subjectId: propiedadIntelectualSubjectId, color: null, displayOrder: 14, lagDays: 10 },
            { headerName: 'Resolución', authorityId: impi?.id || 1, subjectId: propiedadIntelectualSubjectId, color: '#F7DC6F', displayOrder: 15, lagDays: 30 },
            { headerName: 'Ticket', authorityId: impi?.id || 1, subjectId: propiedadIntelectualSubjectId, color: '#FF6B6B', displayOrder: 16, lagDays: 5 },
            { headerName: 'Fecha', authorityId: impi?.id || 1, subjectId: propiedadIntelectualSubjectId, color: '#FF6B6B', displayOrder: 17, lagDays: null },
        ];

        const cdJudicialFederalHeaders = [
            { headerName: 'Expediente', authorityId: cdJudicialFederal?.id || 12, subjectId: amparoSubjectId, color: null, displayOrder: 1, lagDays: null },
            { headerName: 'Nombre del cliente', authorityId: cdJudicialFederal?.id || 12, subjectId: amparoSubjectId, color: null, displayOrder: 2, lagDays: null },
            { headerName: 'Ubicación', authorityId: cdJudicialFederal?.id || 12, subjectId: amparoSubjectId, color: null, displayOrder: 3, lagDays: null },
            { headerName: 'Observaciones', authorityId: cdJudicialFederal?.id || 12, subjectId: amparoSubjectId, color: null, displayOrder: 4, lagDays: null },
            { headerName: 'Admisión', authorityId: cdJudicialFederal?.id || 12, subjectId: amparoSubjectId, color: '#4ECDC4', displayOrder: 5, lagDays: 15 },
            { headerName: 'Contestación', authorityId: cdJudicialFederal?.id || 12, subjectId: amparoSubjectId, color: '#FFA07A', displayOrder: 6, lagDays: 20 },
            { headerName: 'Alegatos', authorityId: cdJudicialFederal?.id || 12, subjectId: amparoSubjectId, color: '#BB8FCE', displayOrder: 7, lagDays: 10 },
            { headerName: 'Sentencia', authorityId: cdJudicialFederal?.id || 12, subjectId: amparoSubjectId, color: '#85C1E2', displayOrder: 8, lagDays: 30 },
        ];

        const scjnHeaders = [
            { headerName: 'Expediente', authorityId: scjn?.id || 11, subjectId: amparoSubjectId, color: null, displayOrder: 1, lagDays: null },
            { headerName: 'Nombre del cliente', authorityId: scjn?.id || 11, subjectId: amparoSubjectId, color: null, displayOrder: 2, lagDays: null },
            { headerName: 'Ubicación', authorityId: scjn?.id || 11, subjectId: amparoSubjectId, color: null, displayOrder: 3, lagDays: null },
            { headerName: 'Observaciones', authorityId: scjn?.id || 11, subjectId: amparoSubjectId, color: null, displayOrder: 4, lagDays: null },
            { headerName: 'Admisión', authorityId: scjn?.id || 11, subjectId: amparoSubjectId, color: '#4ECDC4', displayOrder: 5, lagDays: 15 },
            { headerName: 'Contestación', authorityId: scjn?.id || 11, subjectId: amparoSubjectId, color: '#FFA07A', displayOrder: 6, lagDays: 20 },
            { headerName: 'Alegatos', authorityId: scjn?.id || 11, subjectId: amparoSubjectId, color: '#BB8FCE', displayOrder: 7, lagDays: 10 },
            { headerName: 'Sentencia', authorityId: scjn?.id || 11, subjectId: amparoSubjectId, color: '#85C1E2', displayOrder: 8, lagDays: 30 },
        ];

        const arrendamientoAuth = await this.authorityService.FindByName('Control de Arrendamientos');
        const civilSubjectId = 6; 

        const arrendamientoHeaders = [
            { headerName: 'ID', authorityId: arrendamientoAuth?.id, subjectId: civilSubjectId, color: null, displayOrder: 1, lagDays: null },
            { headerName: 'Expediente', authorityId: arrendamientoAuth?.id, subjectId: civilSubjectId, color: null, displayOrder: 2, lagDays: null },
            // COLUMNAS NUEVAS
            { headerName: 'Arrendador', authorityId: arrendamientoAuth?.id, subjectId: civilSubjectId, color: null, displayOrder: 3, lagDays: null },
            { headerName: 'Arrendatario', authorityId: arrendamientoAuth?.id, subjectId: civilSubjectId, color: null, displayOrder: 4, lagDays: null },
            // COLUMNAS EXTRAS
            { headerName: 'Ubicación', authorityId: arrendamientoAuth?.id, subjectId: civilSubjectId, color: null, displayOrder: 5, lagDays: null },
            { headerName: 'Observaciones', authorityId: arrendamientoAuth?.id, subjectId: civilSubjectId, color: null, displayOrder: 6, lagDays: null },
            { headerName: 'Firma de Contrato', authorityId: arrendamientoAuth?.id, subjectId: civilSubjectId, color: '#4ECDC4', displayOrder: 7, lagDays: null },
            { headerName: 'Renovación', authorityId: arrendamientoAuth?.id, subjectId: civilSubjectId, color: '#F7DC6F', displayOrder: 8, lagDays: 365 },
            { headerName: 'Terminación', authorityId: arrendamientoAuth?.id, subjectId: civilSubjectId, color: '#FF6B6B', displayOrder: 9, lagDays: null },
        ];


        const allHeaders = [...tjajalHeaders, ...tfjaHeaders, ...impiHeaders, ...cdJudicialFederalHeaders, ...scjnHeaders, ...arrendamientoHeaders];

        for (const headerData of allHeaders) {
            const existingHeader = await this.trackingHeaderRepository.findOne({
                where: {
                    headerName: headerData.headerName,
                    authorityId: headerData.authorityId,
                    subjectId: headerData.subjectId,
                }
            });

            if (!existingHeader) {
                const trackingHeader = this.trackingHeaderRepository.create({
                    headerName: headerData.headerName,
                    authorityId: headerData.authorityId,
                    subjectId: headerData.subjectId,
                    color: headerData.color,
                    displayOrder: headerData.displayOrder,
                    lagDays: headerData.lagDays ?? null,
                });
                await this.trackingHeaderRepository.save(trackingHeader);
                const lagDaysInfo = headerData.lagDays ? `, LagDays: ${headerData.lagDays}` : '';
                this.logger.log(`   Creado tracking header: ${headerData.headerName} (Authority ID: ${headerData.authorityId}, Subject ID: ${headerData.subjectId}, Order: ${headerData.displayOrder}${lagDaysInfo})`);
            } else {
                let needsUpdate = false;
                // Actualizar el displayOrder si ya existe pero no tiene orden
                if (existingHeader.displayOrder === 0 || existingHeader.displayOrder === null) {
                    existingHeader.displayOrder = headerData.displayOrder;
                    needsUpdate = true;
                }
                // Actualizar lagDays si no está configurado o es diferente
                if (headerData.lagDays !== null && existingHeader.lagDays !== headerData.lagDays) {
                    existingHeader.lagDays = headerData.lagDays;
                    needsUpdate = true;
                }
                if (needsUpdate) {
                    await this.trackingHeaderRepository.save(existingHeader);
                    this.logger.log(`   Actualizado tracking header: ${headerData.headerName} (Order: ${headerData.displayOrder}${headerData.lagDays ? `, LagDays: ${headerData.lagDays}` : ''})`);
                } else {
                    this.logger.log(`   Tracking header ya existe: ${headerData.headerName} (Authority ID: ${headerData.authorityId})`);
                }
            }
        }
    }

    private async seedSubWorkflowTrackingTablesAndHeaders(): Promise<void> {
        const impi = await this.authorityService.FindByName('IMPI - Instituto Mexicano de la Propiedad Industrial');
        const propiedadIntelectualSubject = await this.subjectService.FindByName('PROPIEDAD INTELECTUAL');
        const tjajal = await this.authorityService.FindByName('TJAJAL - Tribunal de Justicia Administrativa del Estado de Jalisco');
        const administrativoSubject = await this.subjectService.FindByName('ADMINISTRATIVO');

        const tables = [];

        // Agregar tablas de sub-workflow para materia PROPIEDAD INTELECTUAL
        if (impi && propiedadIntelectualSubject) {
            tables.push(
                {
                    tableName: 'Monitoreo Declaración de uso',
                    description: 'Lista de casos activos y su progreso',
                    authorityId: null,
                    subjectId: propiedadIntelectualSubject.id,
                    headers: [
                        { headerName: 'ID', displayOrder: 1, lagDays: null },
                        { headerName: 'Nombre del cliente', displayOrder: 2, lagDays: null },
                        { headerName: 'Expediente', displayOrder: 3, lagDays: null },
                        { headerName: 'Titular', displayOrder: 4, lagDays: null },
                        { headerName: 'N° Marca', displayOrder: 5, lagDays: null },
                        { headerName: 'Signo distintivo', displayOrder: 6, lagDays: null },
                        { headerName: 'Contacto', displayOrder: 7, lagDays: null },
                        { headerName: 'Exp. Registro', displayOrder: 8, lagDays: null },
                        { headerName: 'Fecha de concesión', displayOrder: 9, lagDays: null },
                        { headerName: 'Fecha de inicio de declaración de uso 3a', displayOrder: 10, lagDays: 10 },
                        { headerName: 'Fecha límite de declaración de uso 3m', displayOrder: 11, lagDays: 5 },
                        { headerName: 'Sentido', displayOrder: 12, lagDays: null },
                    ],
                },
                {
                    tableName: 'Monitoreo renovación',
                    description: 'Lista de casos activos y su progreso',
                    authorityId: null,
                    subjectId: propiedadIntelectualSubject.id,
                    headers: [
                        { headerName: 'ID', displayOrder: 1, lagDays: null },
                        { headerName: 'Nombre del cliente', displayOrder: 2, lagDays: null },
                        { headerName: 'Expediente', displayOrder: 3, lagDays: null },
                        { headerName: 'Titular', displayOrder: 4, lagDays: null },
                        { headerName: 'N° Marca', displayOrder: 5, lagDays: null },
                        { headerName: 'Signo distintivo', displayOrder: 6, lagDays: null },
                        { headerName: 'Contacto', displayOrder: 7, lagDays: null },
                        { headerName: 'Fecha de terminación', displayOrder: 8, lagDays: null },
                        { headerName: 'Fecha de renovación 6m', displayOrder: 9, lagDays: 10 },
                        { headerName: 'Fecha límite de renovación 6m', displayOrder: 10, lagDays: 5 },
                        { headerName: 'Sentido', displayOrder: 11, lagDays: null },
                    ],
                },
                {
                    tableName: 'Negativas de desistimientos',
                    description: 'Lista de casos activos y su progreso',
                    authorityId: null,
                    subjectId: propiedadIntelectualSubject.id,
                    headers: [
                        { headerName: 'ID', displayOrder: 1, lagDays: null },
                        { headerName: 'Nombre del cliente', displayOrder: 2, lagDays: null },
                        { headerName: 'Expediente', displayOrder: 3, lagDays: null },
                        { headerName: 'Titular', displayOrder: 4, lagDays: null },
                        { headerName: 'N° Marca', displayOrder: 5, lagDays: null },
                        { headerName: 'Signo distintivo', displayOrder: 6, lagDays: null },
                        { headerName: 'Contacto', displayOrder: 7, lagDays: null },
                        { headerName: 'Exp. Registro', displayOrder: 8, lagDays: null },
                        { headerName: 'Fecha de resolución', displayOrder: 9, lagDays: 15 },
                        { headerName: 'Fecha de notificación', displayOrder: 10, lagDays: 10 },
                        { headerName: 'Sentido', displayOrder: 11, lagDays: null },
                        { headerName: 'Observaciones', displayOrder: 12, lagDays: null },
                    ],
                },
                {
                    tableName: 'Monitoreo En conflicto',
                    description: 'Lista de casos activos y su progreso',
                    authorityId: null,
                    subjectId: propiedadIntelectualSubject.id,
                    headers: [
                        { headerName: 'ID', displayOrder: 1, lagDays: null },
                        { headerName: 'Nombre del cliente', displayOrder: 2, lagDays: null },
                        { headerName: 'Expediente', displayOrder: 3, lagDays: null },
                        { headerName: 'Titular', displayOrder: 4, lagDays: null },
                        { headerName: 'N° Marca', displayOrder: 5, lagDays: null },
                        { headerName: 'Estatus', displayOrder: 6, lagDays: null },
                        { headerName: 'Novedad', displayOrder: 7, lagDays: 5 },
                        { headerName: 'En conflicto con', displayOrder: 8, lagDays: null },
                        { headerName: 'Última revisión', displayOrder: 9, lagDays: 10 },
                    ],
                },
            );
        } else {
            this.logger.warn('   No se encontró la autoridad IMPI o la materia PROPIEDAD INTELECTUAL. Saltando creación de tablas de sub-workflows para PROPIEDAD INTELECTUAL.');
        }

        // Agregar tablas de sub-workflow para materia ADMINISTRATIVO
        if (tjajal && administrativoSubject) {
            tables.push({
                tableName: 'Pendientes de cumplimiento',
                description: 'Lista de casos activos y su progreso en TJAJAL',
                authorityId: tjajal.id,
                subjectId: administrativoSubject.id,
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null },
                    { headerName: 'Expediente', displayOrder: 2, lagDays: null },
                    { headerName: 'Nombre del cliente', displayOrder: 3, lagDays: null },
                    { headerName: 'Ubicación', displayOrder: 4, lagDays: null },
                    { headerName: 'Observaciones', displayOrder: 5, lagDays: null },
                    { headerName: 'Promos pendientes', displayOrder: 6, lagDays: 5 },
                    { headerName: 'Admisión', displayOrder: 7, lagDays: 15 },
                    { headerName: 'Aclaración de Admisión', displayOrder: 8, lagDays: 10 },
                    { headerName: 'Contestación', displayOrder: 9, lagDays: 20 },
                    { headerName: 'Ampliación', displayOrder: 10, lagDays: 10 },
                    { headerName: 'Admisión Contestación', displayOrder: 11, lagDays: 15 },
                    { headerName: 'Alegatos', displayOrder: 12, lagDays: 10 },
                    { headerName: 'Sentencia', displayOrder: 13, lagDays: 30 },
                    { headerName: 'Aclaración de Sentencia', displayOrder: 14, lagDays: 10 },
                    { headerName: 'Voluntarios', displayOrder: 15, lagDays: 15 },
                ],
            });
        } else {
            this.logger.warn('   No se encontró la autoridad TJAJAL o la materia ADMINISTRATIVO. Saltando creación de tabla de sub-workflow para administrativo.');
        }

        for (const tableData of tables) {
            let table = await this.subWorkflowTableRepository.findOne({
                where: { tableName: tableData.tableName },
            });

            if (!table) {
                table = this.subWorkflowTableRepository.create({
                    tableName: tableData.tableName,
                    description: tableData.description,
                    authority: tableData.authorityId ? { id: tableData.authorityId } as any : null,
                    subject: { id: tableData.subjectId } as any,
                });
                table = await this.subWorkflowTableRepository.save(table);
                this.logger.log(`   Creada tabla de sub-workflow: ${tableData.tableName} (Authority: ${tableData.authorityId ?? 'Todas'}, Subject: ${tableData.subjectId})`);
            } else {
                let needsSave = false;
                if (table.description !== tableData.description) {
                    table.description = tableData.description;
                    needsSave = true;
                }
                const currentAuthorityId = table.authority?.id ?? null;
                if (currentAuthorityId !== tableData.authorityId) {
                    table.authority = tableData.authorityId ? { id: tableData.authorityId } as any : null;
                    needsSave = true;
                }
                if (!table.subject || table.subject.id !== tableData.subjectId) {
                    table.subject = { id: tableData.subjectId } as any;
                    needsSave = true;
                }
                if (needsSave) {
                    table = await this.subWorkflowTableRepository.save(table);
                    this.logger.log(`   Actualizada tabla de sub-workflow: ${tableData.tableName}`);
                } else {
                    this.logger.log(`   Tabla de sub-workflow ya existe: ${tableData.tableName}`);
                }
            }

            for (const headerData of tableData.headers) {
                const existingHeader = await this.subWorkflowHeaderRepository.findOne({
                    where: {
                        headerName: headerData.headerName,
                        trackingTable: { id: table.id },
                    },
                    relations: ['trackingTable'],
                });

                if (!existingHeader) {
                    const header = this.subWorkflowHeaderRepository.create({
                        trackingTable: table,
                        headerName: headerData.headerName,
                        displayOrder: headerData.displayOrder,
                        authority: tableData.authorityId ? { id: tableData.authorityId } as any : null,
                        subject: { id: tableData.subjectId } as any,
                        lagDays: headerData.lagDays ?? null,
                    });
                    await this.subWorkflowHeaderRepository.save(header);
                    const lagDaysInfo = headerData.lagDays ? `, LagDays: ${headerData.lagDays}` : '';
                    this.logger.log(`      Creado header de sub-workflow: ${headerData.headerName} (${tableData.tableName}${lagDaysInfo})`);
                } else {
                    let updateHeader = false;
                    if (existingHeader.headerName !== headerData.headerName) {
                        existingHeader.headerName = headerData.headerName;
                        updateHeader = true;
                    }
                    if (existingHeader.displayOrder !== headerData.displayOrder) {
                        existingHeader.displayOrder = headerData.displayOrder;
                        updateHeader = true;
                    }
                    const currentHeaderAuthorityId = existingHeader.authority?.id ?? null;
                    if (currentHeaderAuthorityId !== tableData.authorityId) {
                        existingHeader.authority = tableData.authorityId ? { id: tableData.authorityId } as any : null;
                        updateHeader = true;
                    }
                    if (!existingHeader.subject || existingHeader.subject.id !== tableData.subjectId) {
                        existingHeader.subject = { id: tableData.subjectId } as any;
                        updateHeader = true;
                    }
                    // Actualizar lagDays si no está configurado o es diferente
                    if (headerData.lagDays !== null && headerData.lagDays !== undefined && existingHeader.lagDays !== headerData.lagDays) {
                        existingHeader.lagDays = headerData.lagDays;
                        updateHeader = true;
                    }
                    if (updateHeader) {
                        await this.subWorkflowHeaderRepository.save(existingHeader);
                        const lagDaysInfo = headerData.lagDays ? `, LagDays: ${headerData.lagDays}` : '';
                        this.logger.log(`      Actualizado header de sub-workflow: ${headerData.headerName} (${tableData.tableName}${lagDaysInfo})`);
                    } else {
                        this.logger.log(`      Header de sub-workflow ya existe: ${headerData.headerName} (${tableData.tableName})`);
                    }
                }
            }
        }
    }
    private async seedRooms(): Promise<void> {
    // PROPIEDAD INTELECTUAL
    const roomsPropiedadIntelectual = [
        { roomName: 'Primera sala IMPI', roomNumber: 1, subjectName: 'PROPIEDAD INTELECTUAL' },
        { roomName: 'Segunda sala IMPI', roomNumber: 2, subjectName: 'PROPIEDAD INTELECTUAL' },
        { roomName: 'Tercera sala IMPI', roomNumber: 3, subjectName: 'PROPIEDAD INTELECTUAL' },
        { roomName: 'Cuarta sala IMPI', roomNumber: 4, subjectName: 'PROPIEDAD INTELECTUAL' },
        { roomName: 'Quinta sala IMPI', roomNumber: 5, subjectName: 'PROPIEDAD INTELECTUAL' },
    ];

    // MERCANTIL
    const roomsMercantil = [
        { roomName: 'CD Estatal - Juicios Civiles y Mercantiles 1', roomNumber: 1, subjectName: 'MERCANTIL' },
        { roomName: 'CD Estatal - Juicios Civiles y Mercantiles 2', roomNumber: 2, subjectName: 'MERCANTIL' },
        { roomName: 'CD Estatal - Juicios Civiles y Mercantiles 3', roomNumber: 3, subjectName: 'MERCANTIL' },
        { roomName: 'Sala Documentación Jurídica Mercantil 1', roomNumber: 1, subjectName: 'MERCANTIL' },
        { roomName: 'Sala Documentación Jurídica Mercantil 2', roomNumber: 2, subjectName: 'MERCANTIL' },
        { roomName: 'Sala Documentación Jurídica Mercantil 3', roomNumber: 3, subjectName: 'MERCANTIL' },
    ];

    // FAMILIAR
    const roomsFamiliar = [
        { roomName: 'Sala CD Estatal - Juicios Familiares 1', roomNumber: 1, subjectName: 'FAMILIAR' },
        { roomName: 'Sala CD Estatal - Juicios Familiares 2', roomNumber: 2, subjectName: 'FAMILIAR' },
        { roomName: 'Sala CD Estatal - Juicios Familiares 3', roomNumber: 3, subjectName: 'FAMILIAR' },
        { roomName: 'Sala Documentación Jurídica Familiar 1', roomNumber: 1, subjectName: 'FAMILIAR' },
        { roomName: 'Sala Documentación Jurídica Familiar 2', roomNumber: 2, subjectName: 'FAMILIAR' },
        { roomName: 'Sala Documentación Jurídica Familiar 3', roomNumber: 3, subjectName: 'FAMILIAR' },
    ];

    // CORPORATIVO/IGUALAS
    const roomsCorporativo = [
        { roomName: 'Sala Control Corporativo 1', roomNumber: 1, subjectName: 'CORPORATIVO/IGUALAS' },
        { roomName: 'Sala Control Corporativo 2', roomNumber: 2, subjectName: 'CORPORATIVO/IGUALAS' },
        { roomName: 'Sala Control Corporativo 3', roomNumber: 3, subjectName: 'CORPORATIVO/IGUALAS' },
        { roomName: 'Sala Empresas Clientes 1', roomNumber: 1, subjectName: 'CORPORATIVO/IGUALAS' },
        { roomName: 'Sala Empresas Clientes 2', roomNumber: 2, subjectName: 'CORPORATIVO/IGUALAS' },
        { roomName: 'Sala Empresas Clientes 3', roomNumber: 3, subjectName: 'CORPORATIVO/IGUALAS' },
        { roomName: 'Sala Documentación Jurídica Corporativo 1', roomNumber: 1, subjectName: 'CORPORATIVO/IGUALAS' },
        { roomName: 'Sala Documentación Jurídica Corporativo 2', roomNumber: 2, subjectName: 'CORPORATIVO/IGUALAS' },
        { roomName: 'Sala Documentación Jurídica Corporativo 3', roomNumber: 3, subjectName: 'CORPORATIVO/IGUALAS' },
    ];

    // CIVIL
    const roomsCivil = [
        { roomName: 'Sala Control de Arrendamientos 1', roomNumber: 1, subjectName: 'CIVIL' },
        { roomName: 'Sala Control de Arrendamientos 2', roomNumber: 2, subjectName: 'CIVIL' },
        { roomName: 'Sala Control de Arrendamientos 3', roomNumber: 3, subjectName: 'CIVIL' },
        { roomName: 'Sala Seguimiento de Escrituraciones 1', roomNumber: 1, subjectName: 'CIVIL' },
        { roomName: 'Sala Seguimiento de Escrituraciones 2', roomNumber: 2, subjectName: 'CIVIL' },
        { roomName: 'Sala Seguimiento de Escrituraciones 3', roomNumber: 3, subjectName: 'CIVIL' },
        { roomName: 'Sala CD Estatal - Juicios Civiles y Mercantiles 1', roomNumber: 1, subjectName: 'CIVIL' },
        { roomName: 'Sala CD Estatal - Juicios Civiles y Mercantiles 2', roomNumber: 2, subjectName: 'CIVIL' },
        { roomName: 'Sala CD Estatal - Juicios Civiles y Mercantiles 3', roomNumber: 3, subjectName: 'CIVIL' },
        { roomName: 'Sala Documentación Jurídica Civil 1', roomNumber: 1, subjectName: 'CIVIL' },
        { roomName: 'Sala Documentación Jurídica Civil 2', roomNumber: 2, subjectName: 'CIVIL' },
        { roomName: 'Sala Documentación Jurídica Civil 3', roomNumber: 3, subjectName: 'CIVIL' },
    ];

    // AMPARO
    const roomsAmparo = [
        { roomName: 'Sala CD Judicial Federal 1', roomNumber: 1, subjectName: 'AMPARO' },
        { roomName: 'Sala CD Judicial Federal 2', roomNumber: 2, subjectName: 'AMPARO' },
        { roomName: 'Sala CD Judicial Federal 3', roomNumber: 3, subjectName: 'AMPARO' },
        { roomName: 'Sala Documentación Jurídica Amparo 1', roomNumber: 1, subjectName: 'AMPARO' },
        { roomName: 'Sala Documentación Jurídica Amparo 2', roomNumber: 2, subjectName: 'AMPARO' },
        { roomName: 'Sala Documentación Jurídica Amparo 3', roomNumber: 3, subjectName: 'AMPARO' },
    ];

    // ADMINISTRATIVO
    const roomsAdministrativo = [
        { roomName: 'Sala TIJAL 1', roomNumber: 1, subjectName: 'ADMINISTRATIVO' },
        { roomName: 'Sala TIJAL 2', roomNumber: 2, subjectName: 'ADMINISTRATIVO' },
        { roomName: 'Sala TIJAL 3', roomNumber: 3, subjectName: 'ADMINISTRATIVO' },
        { roomName: 'Sala TFJA 1', roomNumber: 1, subjectName: 'ADMINISTRATIVO' },
        { roomName: 'Sala TFJA 2', roomNumber: 2, subjectName: 'ADMINISTRATIVO' },
        { roomName: 'Sala TFJA 3', roomNumber: 3, subjectName: 'ADMINISTRATIVO' },
        { roomName: 'Sala Procedimientos Otras Autoridades 1', roomNumber: 1, subjectName: 'ADMINISTRATIVO' },
        { roomName: 'Sala Procedimientos Otras Autoridades 2', roomNumber: 2, subjectName: 'ADMINISTRATIVO' },
        { roomName: 'Sala Procedimientos Otras Autoridades 3', roomNumber: 3, subjectName: 'ADMINISTRATIVO' },
        { roomName: 'Sala Documentación Jurídica Administrativo 1', roomNumber: 1, subjectName: 'ADMINISTRATIVO' },
        { roomName: 'Sala Documentación Jurídica Administrativo 2', roomNumber: 2, subjectName: 'ADMINISTRATIVO' },
        { roomName: 'Sala Documentación Jurídica Administrativo 3', roomNumber: 3, subjectName: 'ADMINISTRATIVO' },
    ];

    const roomsData = [
        ...roomsPropiedadIntelectual,
        ...roomsMercantil,
        ...roomsFamiliar,
        ...roomsCorporativo,
        ...roomsCivil,
        ...roomsAmparo,
        ...roomsAdministrativo,
    ];

    for (const roomData of roomsData) {
            const subject = await this.subjectService.FindByName(roomData.subjectName);
            if (subject) {
                const existingRoom = await this.roomRepository.findOne({
                    where: [
                        { roomNumber: roomData.roomNumber, subject: { id: subject.id } },
                        { roomName: roomData.roomName, subject: { id: subject.id } }
                    ]
                });

                if (!existingRoom) {
                    try {
                        const newRoom = this.roomRepository.create({
                            roomName: roomData.roomName,
                            roomNumber: roomData.roomNumber,
                            subject: subject
                        });
                        await this.roomRepository.save(newRoom);
                        this.logger.log(`      Creada sala: ${roomData.roomName} (Num: ${roomData.roomNumber})`);
                    } catch (error) {
                        this.logger.warn(`      No se pudo crear la sala ${roomData.roomName}: ${error.message}`);
                    }
                } else {
                    if (existingRoom.roomName !== roomData.roomName) {
                         existingRoom.roomName = roomData.roomName;
                         await this.roomRepository.save(existingRoom);
                         this.logger.log(`      Actualizado nombre de sala ${roomData.roomNumber}: ${roomData.roomName}`);
                    } else {
                         this.logger.log(`      Sala ya existe: ${roomData.roomName} (Num: ${roomData.roomNumber})`);
                    }
                }
            } else {
                this.logger.warn(`      No se encontró la materia para la sala: ${roomData.roomName}`);
            }
        }
    }
}





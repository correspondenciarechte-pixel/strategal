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
import { Subject } from '../subject/subject.entity';
import { Authority } from '../authority/authority.entity';
import { PriorityService } from '../priority/priority.service';
import { DocumentTypeService } from '../document-type/document-type.service';
import { TrackingHeader } from '../TrackingCaseFile/entities/tracking-header.entity';
import { TrackingHeaderValueMode } from '../TrackingCaseFile/entities/tracking-header.entity';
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
        @InjectRepository(Authority)
        private readonly authorityRepository: Repository<Authority>,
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
            const subjectIds = await this.seedSubjects();

            this.logger.log('Creando autoridades...');
            const authorityIds = await this.seedAuthorities(subjectIds);

            this.logger.log('Creando prioridades...');
            await this.seedPriorities();

            this.logger.log('Creando tipos de documentos...');
            await this.seedDocumentTypes();

            this.logger.log('Creando tracking headers...');
            await this.seedTrackingHeaders(subjectIds, authorityIds);

            this.logger.log('Creando tablas de sub-workflows y headers configurables...');
            await this.seedSubWorkflowTrackingTablesAndHeaders(subjectIds, authorityIds);

            this.logger.log('Creando salas...');
            await this.seedRooms(subjectIds);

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

    private NormalizeSeedKey(value: string): string {
        return value
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^A-Z0-9]/gi, '')
            .toUpperCase();
    }

    private async seedSubjects(): Promise<Map<string, number>> {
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

        const subjectIds = new Map<string, number>();
        const existingSubjects = await this.subjectService.GetAll();
        const existingByNormalized = new Map<string, Subject>();
        existingSubjects.forEach(subject => {
            existingByNormalized.set(this.NormalizeSeedKey(subject.name), subject);
        });

        for (const subjectData of subjectsData) {
            const normalizedName = this.NormalizeSeedKey(subjectData.name);
            let subject = existingByNormalized.get(normalizedName) ?? await this.subjectService.FindByName(subjectData.name);
            if (!subject) {
                subject = await this.subjectService.Create(subjectData.name);
                this.logger.log(`   Creada materia: ${subjectData.name}`);
                existingByNormalized.set(normalizedName, subject);
            } else {
                this.logger.log(`   Materia ya existe: ${subjectData.name}`);
            }

            subjectIds.set(normalizedName, subject.id);
        }

        return subjectIds;
    }

    private async seedAuthorities(subjectIds: Map<string, number>): Promise<Map<string, number>> {
        const authoritiesData = [
            // PROPIEDAD INTELECTUAL (IMPI)
            { name: 'IMPI', subjectName: 'PROPIEDAD INTELECTUAL', type: 'Federal' },
            { name: 'INDAUTOR', subjectName: 'PROPIEDAD INTELECTUAL', type: 'Federal' },
            { name: 'INTERNACIONAL', subjectName: 'PROPIEDAD INTELECTUAL', type: 'INTERNACIONAL' },
            { name: 'DOCUMENTACION JURIDICA', subjectName: 'PROPIEDAD INTELECTUAL', type: 'Generica' },
            
            // MERCANTIL
            { name: 'CD JUDICIAL ESTATAL - JUICIOS CIVILES Y MERCANTILES', subjectName: 'MERCANTIL', type: 'Estatal' },
            { name: 'DOCUMENTACION JURIDICA', subjectName: 'MERCANTIL', type: 'Generica' },
            
            // LABORAL
            { name: 'CENTRO FEDERAL DE CONCILIACION Y REGISTRO LABORAL', subjectName: 'LABORAL', type: 'Federal' },
            { name: 'SECRETARIA DEL TRABAJO Y PREVISION SOCIAL', subjectName: 'LABORAL', type: 'Federal' },
            { name: 'TRIBUNALES LABORALES ESTATALES', subjectName: 'LABORAL', type: 'Estatal' },
            { name: 'TRIBUNALES LABORALES FEDERALES', subjectName: 'LABORAL', type: 'Federal' },
            { name: 'DOCUMENTACION JURIDICA', subjectName: 'LABORAL', type: 'Generica' },
            
            // FAMILIAR
            { name: 'CD JUDICIAL ESTATAL - JUICIOS FAMILIARES', subjectName: 'FAMILIAR', type: 'Estatal' },
            { name: 'DOCUMENTACION JURIDICA', subjectName: 'FAMILIAR', type: 'Generica' },
            
            // CORPORATIVO/IGUALAS
            { name: 'CONTROL CORPORATIVO', subjectName: 'CORPORATIVO/IGUALAS', type: 'Estatal' },
            { name: 'EMPRESAS CLIENTES', subjectName: 'CORPORATIVO/IGUALAS', type: 'Estatal' },
            { name: 'DOCUMENTACION JURIDICA', subjectName: 'CORPORATIVO/IGUALAS', type: 'Generica' },
            
            // CIVIL
            { name: 'CONTROL DE ARRENDAMIENTOS', subjectName: 'CIVIL', type: 'Estatal' },
            { name: 'SEGUIMIENTO DE ESCRITURACIONES', subjectName: 'CIVIL', type: 'Estatal' },
            { name: 'CD JUDICIAL ESTATAL - JUICIOS CIVILES Y MERCANTILES', subjectName: 'CIVIL', type: 'Estatal' },
            { name: 'DOCUMENTACION JURIDICA', subjectName: 'CIVIL', type: 'Generica' },
            
            // AMPARO
            { name: 'CD JUDICIAL FEDERAL', subjectName: 'AMPARO', type: 'Federal' },
            { name: 'DOCUMENTACION JURIDICA', subjectName: 'AMPARO', type: 'Generica' },
            
            // ADMINISTRATIVO
            { name: 'TJAJAL', subjectName: 'ADMINISTRATIVO', type: 'Estatal' },
            { name: 'TFJA', subjectName: 'ADMINISTRATIVO', type: 'Federal' },
            { name: 'PROCEDIMIENTOS OTRAS AUTORIDADES', subjectName: 'ADMINISTRATIVO', type: 'Estatal' },
            { name: 'DOCUMENTACION JURIDICA', subjectName: 'ADMINISTRATIVO', type: 'Generica' },
            
            // OTROS
            { name: 'Procuraduría General de la República', subjectName: 'OTROS', type: 'Federal' },
            { name: 'Comisión Nacional de los Derechos Humanos', subjectName: 'OTROS', type: 'Estatal' },
        ];

        const authorityIds = new Map<string, number>();

        for (const authorityData of authoritiesData) {
            const subjectId = subjectIds.get(this.NormalizeSeedKey(authorityData.subjectName));
            if (!subjectId) {
                this.logger.warn(`   Materia no encontrada para autoridad: ${authorityData.name} - ${authorityData.subjectName}`);
                continue;
            }

            let authority = await this.authorityRepository.findOne({
                where: { name: authorityData.name },
                relations: ['subject'],
            });

            if (!authority) {
                const candidates = await this.authorityRepository.find({
                    where: { subject: { id: subjectId } },
                });
                const normalizedAuthority = this.NormalizeSeedKey(authorityData.name);
                authority = candidates.find(candidate => this.NormalizeSeedKey(candidate.name) === normalizedAuthority) ?? null;
            }

            if (!authority) {
                authority = this.authorityRepository.create({
                    name: authorityData.name,
                    type: authorityData.type,
                    subject: { id: subjectId } as any,
                });
                authority = await this.authorityRepository.save(authority);
                this.logger.log(`   Creada autoridad: ${authorityData.name} (${authorityData.subjectName})`);
            } else {
                let needsSave = false;
                if (authority.name !== authorityData.name) {
                    authority.name = authorityData.name;
                    needsSave = true;
                }
                if (authority.type !== authorityData.type) {
                    authority.type = authorityData.type;
                    needsSave = true;
                }
                if (!authority.subject || authority.subject.id !== subjectId) {
                    authority.subject = { id: subjectId } as any;
                    needsSave = true;
                }

                if (needsSave) {
                    authority = await this.authorityRepository.save(authority);
                    this.logger.log(`   Actualizada autoridad: ${authorityData.name} (${authorityData.subjectName})`);
                } else {
                    this.logger.log(`   Autoridad ya existe: ${authorityData.name}`);
                }
            }

            authorityIds.set(this.NormalizeSeedKey(authorityData.name), authority.id);
        }

        return authorityIds;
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


    private async seedTrackingHeaders(subjectIds: Map<string, number>, authorityIds: Map<string, number>): Promise<void> {
        const getSubjectId = (name: string): number | null => {
            const id = subjectIds.get(this.NormalizeSeedKey(name));
            if (!id) {
                this.logger.warn(`   Materia no encontrada para tracking headers: ${name}`);
                return null;
            }
            return id;
        };

        const getAuthorityId = (name: string): number | null => {
            const id = authorityIds.get(this.NormalizeSeedKey(name));
            if (!id) {
                this.logger.warn(`   Autoridad no encontrada para tracking headers: ${name}`);
                return null;
            }
            return id;
        };

        const administrativoSubjectId = getSubjectId('ADMINISTRATIVO');
        const propiedadIntelectualSubjectId = getSubjectId('PROPIEDAD INTELECTUAL');
        const amparoSubjectId = getSubjectId('AMPARO');
        const civilSubjectId = getSubjectId('CIVIL');

        const tjajalId = getAuthorityId('TJAJAL');
        const tfjaId = getAuthorityId('TFJA');
        const impiId = getAuthorityId('IMPI');
        const cdJudicialFederalId = getAuthorityId('CD JUDICIAL FEDERAL');
        const scjnId = getAuthorityId('Suprema Corte de Justicia de la Nación');
        const arrendamientoId = getAuthorityId('CONTROL DE ARRENDAMIENTOS');

        const tjajalHeaders = administrativoSubjectId && tjajalId
            ? [
                { headerName: 'ID', authorityId: tjajalId, subjectId: administrativoSubjectId, color: null, displayOrder: 1, lagDays: null },
                { headerName: 'Expediente', authorityId: tjajalId, subjectId: administrativoSubjectId, color: null, displayOrder: 2, lagDays: null },
                { headerName: 'Nombre del cliente', authorityId: tjajalId, subjectId: administrativoSubjectId, color: null, displayOrder: 3, lagDays: null },
                { headerName: 'Ubicación', authorityId: tjajalId, subjectId: administrativoSubjectId, color: null, displayOrder: 4, lagDays: null },
                { headerName: 'Observaciones', authorityId: tjajalId, subjectId: administrativoSubjectId, color: null, displayOrder: 5, lagDays: null },
                { headerName: 'Promos pendientes', authorityId: tjajalId, subjectId: administrativoSubjectId, color: '#FF6B6B', displayOrder: 6, lagDays: 5 },
                { headerName: 'Admisión', authorityId: tjajalId, subjectId: administrativoSubjectId, color: '#4ECDC4', displayOrder: 7, lagDays: 15 },
                { headerName: 'Aclaración de Admisión', authorityId: tjajalId, subjectId: administrativoSubjectId, color: '#45B7D1', displayOrder: 8, lagDays: 10 },
                { headerName: 'Contestaci?n', authorityId: tjajalId, subjectId: administrativoSubjectId, color: '#FFA07A', displayOrder: 9, lagDays: 20 },
                { headerName: 'Ampliación', authorityId: tjajalId, subjectId: administrativoSubjectId, color: '#98D8C8', displayOrder: 10, lagDays: 10 },
                { headerName: 'Admisión Contestación', authorityId: tjajalId, subjectId: administrativoSubjectId, color: '#F7DC6F', displayOrder: 11, lagDays: 15 },
                { headerName: 'Alegatos', authorityId: tjajalId, subjectId: administrativoSubjectId, color: '#BB8FCE', displayOrder: 12, lagDays: 10 },
                { headerName: 'Sentencia', authorityId: tjajalId, subjectId: administrativoSubjectId, color: '#85C1E2', displayOrder: 13, lagDays: 30 },
                { headerName: 'Aclaración de Sentencia', authorityId: tjajalId, subjectId: administrativoSubjectId, color: '#F8B739', displayOrder: 14, lagDays: 10 },
                { headerName: 'Voluntarios', authorityId: tjajalId, subjectId: administrativoSubjectId, color: '#52BE80', displayOrder: 15, lagDays: 15 },
            ]
            : [];

        const tfjaHeaders = administrativoSubjectId && tfjaId
            ? [
                { headerName: 'ID', authorityId: tfjaId, subjectId: administrativoSubjectId, color: null, displayOrder: 1, lagDays: null },
                { headerName: 'Expediente', authorityId: tfjaId, subjectId: administrativoSubjectId, color: null, displayOrder: 2, lagDays: null },
                { headerName: 'Nombre del cliente', authorityId: tfjaId, subjectId: administrativoSubjectId, color: null, displayOrder: 3, lagDays: null },
                { headerName: 'Actor', authorityId: tfjaId, subjectId: administrativoSubjectId, color: null, displayOrder: 4, lagDays: null },
                { headerName: 'Observaciones', authorityId: tfjaId, subjectId: administrativoSubjectId, color: null, displayOrder: 5, lagDays: null },
                { headerName: 'Promos pendientes', authorityId: tfjaId, subjectId: administrativoSubjectId, color: '#FF6B6B', displayOrder: 6, lagDays: 5 },
                { headerName: 'Admisión', authorityId: tfjaId, subjectId: administrativoSubjectId, color: '#4ECDC4', displayOrder: 7, lagDays: 15 },
                { headerName: 'Suspensión', authorityId: tfjaId, subjectId: administrativoSubjectId, color: '#9B59B6', displayOrder: 8, lagDays: 15 },
                { headerName: 'Cierre de instrucción', authorityId: tfjaId, subjectId: administrativoSubjectId, color: '#E67E22', displayOrder: 9, lagDays: 20 },
                { headerName: 'Incidente de suspensión', authorityId: tfjaId, subjectId: administrativoSubjectId, color: '#3498DB', displayOrder: 10, lagDays: 10 },
                { headerName: 'Contestación', authorityId: tfjaId, subjectId: administrativoSubjectId, color: '#FFA07A', displayOrder: 11, lagDays: 20 },
                { headerName: 'Ampliación', authorityId: tfjaId, subjectId: administrativoSubjectId, color: '#98D8C8', displayOrder: 12, lagDays: 10 },
            ]
            : [];

        const impiHeaders = propiedadIntelectualSubjectId && impiId
            ? [
                { headerName: 'ID', authorityId: impiId, subjectId: propiedadIntelectualSubjectId, color: null, displayOrder: 1, lagDays: null },
                { headerName: 'Nombre del cliente', authorityId: impiId, subjectId: propiedadIntelectualSubjectId, color: null, displayOrder: 2, lagDays: null },
                { headerName: 'Expediente', authorityId: impiId, subjectId: propiedadIntelectualSubjectId, color: null, displayOrder: 3, lagDays: null },
                { headerName: 'Titular', authorityId: impiId, subjectId: propiedadIntelectualSubjectId, color: null, displayOrder: 4, lagDays: null },
                { headerName: 'N° de Marca', authorityId: impiId, subjectId: propiedadIntelectualSubjectId, color: null, displayOrder: 5, lagDays: null },
                { headerName: 'Signo distintivo / Denominación', authorityId: impiId, subjectId: propiedadIntelectualSubjectId, color: null, displayOrder: 6, lagDays: null },
                { headerName: 'Presentación', authorityId: impiId, subjectId: propiedadIntelectualSubjectId, color: '#E67E22', displayOrder: 7, lagDays: 10 },
                { headerName: 'Gaceta', authorityId: impiId, subjectId: propiedadIntelectualSubjectId, color: '#E67E22', displayOrder: 8, lagDays: 15 },
                { headerName: 'Oposición', authorityId: impiId, subjectId: propiedadIntelectualSubjectId, color: '#FF6B6B', displayOrder: 9, lagDays: 5 },
                { headerName: 'Notif Estudio Forma', authorityId: impiId, subjectId: propiedadIntelectualSubjectId, color: '#FF6B6B', displayOrder: 10, lagDays: 10 },
                { headerName: 'Contestación', authorityId: impiId, subjectId: propiedadIntelectualSubjectId, color: null, displayOrder: 11, lagDays: 20 },
                { headerName: 'Notif Estudio Fondo', authorityId: impiId, subjectId: propiedadIntelectualSubjectId, color: '#FF6B6B', displayOrder: 12, lagDays: 10 },
                { headerName: 'Contestación', authorityId: impiId, subjectId: propiedadIntelectualSubjectId, color: null, displayOrder: 13, lagDays: 20 },
                { headerName: 'Alegatos', authorityId: impiId, subjectId: propiedadIntelectualSubjectId, color: null, displayOrder: 14, lagDays: 10 },
                { headerName: 'Resolución', authorityId: impiId, subjectId: propiedadIntelectualSubjectId, color: '#F7DC6F', displayOrder: 15, lagDays: 30 },
                { headerName: 'Ticket', authorityId: impiId, subjectId: propiedadIntelectualSubjectId, color: '#FF6B6B', displayOrder: 16, lagDays: 5 },
                { headerName: 'Fecha', authorityId: impiId, subjectId: propiedadIntelectualSubjectId, color: '#FF6B6B', displayOrder: 17, lagDays: null },
            ]
            : [];

        const cdJudicialFederalHeaders = amparoSubjectId && cdJudicialFederalId
            ? [
                { headerName: 'Expediente', authorityId: cdJudicialFederalId, subjectId: amparoSubjectId, color: null, displayOrder: 1, lagDays: null },
                { headerName: 'Nombre del cliente', authorityId: cdJudicialFederalId, subjectId: amparoSubjectId, color: null, displayOrder: 2, lagDays: null },
                { headerName: 'Ubicación', authorityId: cdJudicialFederalId, subjectId: amparoSubjectId, color: null, displayOrder: 3, lagDays: null },
                { headerName: 'Observaciones', authorityId: cdJudicialFederalId, subjectId: amparoSubjectId, color: null, displayOrder: 4, lagDays: null },
                { headerName: 'Admisión', authorityId: cdJudicialFederalId, subjectId: amparoSubjectId, color: '#4ECDC4', displayOrder: 5, lagDays: 15 },
                { headerName: 'Contestación', authorityId: cdJudicialFederalId, subjectId: amparoSubjectId, color: '#FFA07A', displayOrder: 6, lagDays: 20 },
                { headerName: 'Alegatos', authorityId: cdJudicialFederalId, subjectId: amparoSubjectId, color: '#BB8FCE', displayOrder: 7, lagDays: 10 },
                { headerName: 'Sentencia', authorityId: cdJudicialFederalId, subjectId: amparoSubjectId, color: '#85C1E2', displayOrder: 8, lagDays: 30 },
            ]
            : [];

        const scjnHeaders = amparoSubjectId && scjnId
            ? [
                { headerName: 'Expediente', authorityId: scjnId, subjectId: amparoSubjectId, color: null, displayOrder: 1, lagDays: null },
                { headerName: 'Nombre del cliente', authorityId: scjnId, subjectId: amparoSubjectId, color: null, displayOrder: 2, lagDays: null },
                { headerName: 'Ubicación', authorityId: scjnId, subjectId: amparoSubjectId, color: null, displayOrder: 3, lagDays: null },
                { headerName: 'Observaciones', authorityId: scjnId, subjectId: amparoSubjectId, color: null, displayOrder: 4, lagDays: null },
                { headerName: 'Admisión', authorityId: scjnId, subjectId: amparoSubjectId, color: '#4ECDC4', displayOrder: 5, lagDays: 15 },
                { headerName: 'Contestación', authorityId: scjnId, subjectId: amparoSubjectId, color: '#FFA07A', displayOrder: 6, lagDays: 20 },
                { headerName: 'Alegatos', authorityId: scjnId, subjectId: amparoSubjectId, color: '#BB8FCE', displayOrder: 7, lagDays: 10 },
                { headerName: 'Sentencia', authorityId: scjnId, subjectId: amparoSubjectId, color: '#85C1E2', displayOrder: 8, lagDays: 30 },
            ]
            : [];

        const arrendamientoHeaders = civilSubjectId && arrendamientoId
            ? [
                { headerName: 'ID', authorityId: arrendamientoId, subjectId: civilSubjectId, color: null, displayOrder: 1, lagDays: null },
                { headerName: 'Expediente', authorityId: arrendamientoId, subjectId: civilSubjectId, color: null, displayOrder: 2, lagDays: null },
                // COLUMNAS NUEVAS
                { headerName: 'Arrendador', authorityId: arrendamientoId, subjectId: civilSubjectId, color: null, displayOrder: 3, lagDays: null },
                { headerName: 'Arrendatario', authorityId: arrendamientoId, subjectId: civilSubjectId, color: null, displayOrder: 4, lagDays: null },
                // COLUMNAS EXTRAS
                { headerName: 'Ubicación', authorityId: arrendamientoId, subjectId: civilSubjectId, color: null, displayOrder: 5, lagDays: null },
                { headerName: 'Observaciones', authorityId: arrendamientoId, subjectId: civilSubjectId, color: null, displayOrder: 6, lagDays: null },
                { headerName: 'Firma de Contrato', authorityId: arrendamientoId, subjectId: civilSubjectId, color: '#4ECDC4', displayOrder: 7, lagDays: null },
                { headerName: 'Renovación', authorityId: arrendamientoId, subjectId: civilSubjectId, color: '#F7DC6F', displayOrder: 8, lagDays: 365 },
                { headerName: 'Terminación', authorityId: arrendamientoId, subjectId: civilSubjectId, color: '#FF6B6B', displayOrder: 9, lagDays: null },
            ]
            : [];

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
                // Actualizar lagDays si no est? configurado o es diferente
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

    private async seedSubWorkflowTrackingTablesAndHeaders(
        subjectIds: Map<string, number>,
        authorityIds: Map<string, number>,
    ): Promise<void> {
        
        const whiteColor = '#FFFFFF';

        const definitions = [
            // --- PROPIEDAD INTELECTUAL ---
           {
                tableName: 'IMPI - Monitoreo Declaración de uso',
                description: 'Monitoreo',
                subjectName: 'PROPIEDAD INTELECTUAL',
                authorityName: 'IMPI',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Clase', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT }, // Números -> TEXT
                    { headerName: 'Signo distintivo', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Titular', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Número de registro', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Fecha de concesión', displayOrder: 9, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Fecha de inicio de declaración', displayOrder: 10, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Fecha límite de declaración', displayOrder: 11, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Estatus', displayOrder: 12, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'IMPI -Monitoreo Renovación',
                description: 'Monitoreo',
                subjectName: 'PROPIEDAD INTELECTUAL',
                authorityName: 'IMPI',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Clase', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Signo distintivo', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Titular', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Número de registro', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Fecha de terminación', displayOrder: 9, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Fecha de renovación', displayOrder: 10, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Fecha límite de renovación', displayOrder: 11, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Estatus', displayOrder: 12, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'IMPI - Negativas/desistimientos',
                description: 'Monitoreo',
                subjectName: 'PROPIEDAD INTELECTUAL',
                authorityName: 'IMPI',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Clase', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Signo distintivo', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Titular', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Número de registro', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Fecha de resolución', displayOrder: 9, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Fecha de notificación', displayOrder: 10, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Sentido', displayOrder: 11, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 12, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'IMPI - Monitoreo En conflicto',
                description: 'Monitoreo',
                subjectName: 'PROPIEDAD INTELECTUAL',
                authorityName: 'IMPI',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Clase', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Signo distintivo', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Titular', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Número de registro', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Marca en conflicto', displayOrder: 9, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Vigencia', displayOrder: 10, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Fecha limite declaración', displayOrder: 11, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Observaciones', displayOrder: 12, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'IMPI - Seguimiento',
                description: 'Lista de casos activos y su progreso',
                subjectName: 'PROPIEDAD INTELECTUAL',
                authorityName: 'IMPI',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Clase', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Signo distintivo', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Titular', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Cuenta PASE', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 9, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Presentación', displayOrder: 10, lagDays: 180, valueMode: TrackingHeaderValueMode.DATE }, // Implica fecha de presentación
                    { headerName: 'Gaceta', displayOrder: 11, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Notificación Estudio de forma', displayOrder: 12, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Contestación', displayOrder: 13, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Notificación Oposición', displayOrder: 14, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Notificación Estudio de fondo', displayOrder: 15, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Contestación', displayOrder: 16, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Alegatos', displayOrder: 17, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Resolución', displayOrder: 18, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Ticket y fecha', displayOrder: 19, lagDays: null, valueMode: TrackingHeaderValueMode.BOTH },
                    { headerName: 'Estatus', displayOrder: 20, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'INDAUTOR',
                description: 'Monitoreo',
                subjectName: 'PROPIEDAD INTELECTUAL',
                authorityName: 'INDAUTOR',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Honorarios', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'INTERNACIONAL - Seguimiento',
                description: 'Lista de casos activos y su progreso',
                subjectName: 'PROPIEDAD INTELECTUAL',
                authorityName: 'INTERNACIONAL',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Clase', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Signo distintivo', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Titular', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Fecha de presentación', displayOrder: 9, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Última actuación', displayOrder: 10, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Próximo seguimiento', displayOrder: 11, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Estatus', displayOrder: 12, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'INTERNACIONAL - Monitoreo mantenimiento',
                description: 'Monitoreo',
                subjectName: 'PROPIEDAD INTELECTUAL',
                authorityName: 'INTERNACIONAL',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Clase', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Signo distintivo', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Titular', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Fecha de presentación', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Fecha de terminación', displayOrder: 9, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Próximo mantenimiento', displayOrder: 10, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Fecha límite próximo mantenimiento', displayOrder: 11, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Estatus', displayOrder: 12, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'Documentación jurídica (PROPIEDAD INTELECTUAL)',
                description: 'Monitoreo',
                subjectName: 'PROPIEDAD INTELECTUAL',
                authorityName: 'Documentación Jurídica',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Honorarios', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },

            // =========================================================
            // MERCANTIL
            // =========================================================
            {
                tableName: 'CD JUDICIAL ESTATAL - JUICIOS MERCANTILES - Seguimiento',
                description: 'Lista de casos activos y su progreso',
                subjectName: 'MERCANTIL',
                authorityName: 'CD JUDICIAL ESTATAL - JUICIOS CIVILES Y MERCANTILES',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Juzgado', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Promociones o audiencias pendientes', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.BOTH },
                    { headerName: 'Admisión', displayOrder: 8, lagDays: 20, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Prevención', displayOrder: 9, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Emplazamiento', displayOrder: 10, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Contestación', displayOrder: 11, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Desahogo de vista', displayOrder: 12, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Pruebas y alegatos', displayOrder: 13, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Sentencia', displayOrder: 14, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Causa Estado', displayOrder: 15, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Ejecución', displayOrder: 16, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Estatus', displayOrder: 17, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'CD JUDICIAL ESTATAL - JUICIOS MERCANTILES - Información de expedientes',
                description: 'Monitoreo',
                subjectName: 'MERCANTIL',
                authorityName: 'CD JUDICIAL ESTATAL - JUICIOS CIVILES Y MERCANTILES',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Juzgado', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Parte', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Autorizados', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Devolución de documentos', displayOrder: 9, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Honorarios', displayOrder: 10, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 11, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'Documentación jurídica (MERCANTIL)',
                description: 'Monitoreo',
                subjectName: 'MERCANTIL',
                authorityName: 'Documentación Jurídica',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Honorarios', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },

            // =========================================================
            // LABORAL
            // =========================================================
            {
                tableName: 'Conciliaciones y registros',
                description: 'Monitoreo',
                subjectName: 'LABORAL',
                authorityName: 'Centro Federal de Conciliación y Registro Laboral',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Honorarios', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'Inspecciones',
                description: 'Monitoreo',
                subjectName: 'LABORAL',
                authorityName: 'Secretaría del Trabajo y Previsión Social',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Honorarios', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'Juicios laborales estatales',
                description: 'Lista de casos activos y su progreso',
                subjectName: 'LABORAL',
                authorityName: 'Tribunales Laborales Estatales',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Honorarios', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'Juicios laborales federales',
                description: 'Lista de casos activos y su progreso',
                subjectName: 'LABORAL',
                authorityName: 'Tribunales Laborales Federales',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Honorarios', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'Documentación jurídica (LABORAL)',
                description: 'Monitoreo',
                subjectName: 'LABORAL',
                authorityName: 'Documentación Jurídica',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Honorarios', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },

            // =========================================================
            // FAMILIAR
            // =========================================================
            {
                tableName: 'CD JUDICIAL ESTATAL - JUICIOS FAMILIARES - Seguimiento',
                description: 'Lista de casos activos y su progreso',
                subjectName: 'FAMILIAR',
                authorityName: 'CD JUDICIAL ESTATAL - JUICIOS FAMILIARES',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Juzgado', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'CD JUDICIAL ESTATAL - JUICIOS FAMILIARES - Información de expedientes',
                description: 'Monitoreo',
                subjectName: 'FAMILIAR',
                authorityName: 'CD JUDICIAL ESTATAL - JUICIOS FAMILIARES',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Juzgado', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Parte', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Autorizados', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Devolución de documentos', displayOrder: 9, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Honorarios', displayOrder: 10, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 11, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'Documentación jurídica (FAMILIAR)',
                description: 'Monitoreo',
                subjectName: 'FAMILIAR',
                authorityName: 'Documentación Jurídica',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Honorarios', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },

            // =========================================================
            // CORPORATIVO
            // =========================================================
            {
                tableName: 'CONTROL CORPORATIVO - Seguimiento',
                description: 'Lista de casos activos y su progreso',
                subjectName: 'CORPORATIVO/IGUALAS',
                authorityName: 'CONTROL CORPORATIVO',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Acto', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Fedatario', displayOrder: 5, lagDays: 10, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Requisitos', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Enviado a fedatario', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Proyecto final', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Fecha de firma', displayOrder: 9, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Copia certificada', displayOrder: 10, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Cambios aplicados', displayOrder: 11, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Acuse Copia certificada', displayOrder: 12, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Testimonio', displayOrder: 13, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Boleta de inscripción', displayOrder: 14, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Acuse Testimonio', displayOrder: 15, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contrato de servicios', displayOrder: 16, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Factura', displayOrder: 17, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'PSM afectaciones', displayOrder: 18, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 19, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Próximo seguimiento', displayOrder: 20, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Estatus', displayOrder: 21, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'EMPRESAS CLIENTES',
                description: 'Monitoreo',
                subjectName: 'CORPORATIVO/IGUALAS',
                authorityName: 'EMPRESAS CLIENTES',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Honorarios', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'Documentación jurídica (CORPORATIVO)',
                description: 'Monitoreo',
                subjectName: 'CORPORATIVO/IGUALAS',
                authorityName: 'Documentación Jurídica',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Honorarios', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },

            // =========================================================
            // CIVIL
            // =========================================================
            {
                tableName: 'Control de arrendamientos',
                description: 'Monitoreo',
                subjectName: 'CIVIL',
                authorityName: 'CONTROL DE ARRENDAMIENTOS',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Arrendador', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Arrendatario', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Fiador', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Uso del inmueble', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Domicilio del inmueble', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Monto de la renta', displayOrder: 9, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Fecha de firma', displayOrder: 10, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Fecha de vencimiento', displayOrder: 11, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Observaciones', displayOrder: 12, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 13, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'Seguimiento de escrituraciones',
                description: 'Lista de casos activos y su progreso',
                subjectName: 'CIVIL',
                authorityName: 'SEGUIMIENTO DE ESCRITURACIONES',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Fecha solicitud cotización', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Cotización enviada', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Cita avalúo', displayOrder: 7, lagDays: 10, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Certificado libertad gravamen', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Elaborar proyecto escritura', displayOrder: 9, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Proyecto autorizado', displayOrder: 10, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Fecha firma proyecto', displayOrder: 11, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Cierre escritura', displayOrder: 12, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Recabar documentos ISTP', displayOrder: 13, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Gestionar pago ISR e IVA', displayOrder: 14, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Gestionar testimonio RPP', displayOrder: 15, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Fecha presentación testimonio', displayOrder: 16, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Monitoreo estatus RPP', displayOrder: 17, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Acuse entrega cliente', displayOrder: 18, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 19, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'CD JUDICIAL ESTATAL - JUICIOS CIVILES - Seguimiento',
                description: 'Lista de casos activos y su progreso',
                subjectName: 'CIVIL',
                authorityName: 'CD JUDICIAL ESTATAL - JUICIOS CIVILES Y MERCANTILES',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Juzgado', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Promociones o audiencias pendientes', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.BOTH },
                    { headerName: 'Admisión', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Prevención', displayOrder: 9, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Emplazamiento', displayOrder: 10, lagDays: 20, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Contestación', displayOrder: 11, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Desahogo de vista', displayOrder: 12, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Pruebas y alegatos', displayOrder: 13, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Sentencia', displayOrder: 14, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Causa Estado', displayOrder: 15, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Ejecución', displayOrder: 16, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Estatus', displayOrder: 17, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'CD JUDICIAL ESTATAL - JUICIOS CIVILES - Información de expedientes',
                description: 'Monitoreo',
                subjectName: 'CIVIL',
                authorityName: 'CD JUDICIAL ESTATAL - JUICIOS CIVILES Y MERCANTILES',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Juzgado', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Parte', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Autorizados', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Devolución de documentos', displayOrder: 9, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Honorarios', displayOrder: 10, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 11, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'Documentación jurídica (CIVIL)',
                description: 'Monitoreo',
                subjectName: 'CIVIL',
                authorityName: 'Documentación Jurídica',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Honorarios', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },

            // =========================================================
            // AMPARO
            // =========================================================
            {
                tableName: 'CD JUDICIAL FEDERAL - Seguimiento Amparo Directo',
                description: 'Lista de casos activos y su progreso',
                subjectName: 'AMPARO',
                authorityName: 'CD JUDICIAL FEDERAL',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Tribunal', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 5, lagDays: 20, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Presentación', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Admisión', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Suspensión', displayOrder: 9, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Manifestaciones', displayOrder: 10, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Audiciencia constitucional', displayOrder: 11, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Sentencia', displayOrder: 12, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Causa Estado', displayOrder: 13, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Ejecución de sentencia', displayOrder: 14, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Estatus', displayOrder: 15, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'CD JUDICIAL FEDERAL - Seguimiento Amparo Indirecto',
                description: 'Lista de casos activos y su progreso',
                subjectName: 'AMPARO',
                authorityName: 'CD JUDICIAL FEDERAL',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Tribunal', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 5, lagDays: 20, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Presentación', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Admisión', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Suspensión', displayOrder: 9, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Ampliación', displayOrder: 10, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Manifestaciones', displayOrder: 11, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Audiencia constitucioanl', displayOrder: 12, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Sentencia', displayOrder: 13, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Causa Estado', displayOrder: 14, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Ejecución de sentencia', displayOrder: 15, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Estatus', displayOrder: 16, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'CD JUDICIAL FEDERAL - Información de expedientes',
                description: 'Monitoreo',
                subjectName: 'AMPARO',
                authorityName: 'CD JUDICIAL FEDERAL',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Tribunal/Juzgado', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto Directo/Indirecto', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Autorizados', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Devolución de documentos', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Honorarios', displayOrder: 9, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 10, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'Documentación jurídica (AMPARO)',
                description: 'Monitoreo',
                subjectName: 'AMPARO',
                authorityName: 'Documentación Jurídica',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Honorarios', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },

            // =========================================================
            // ADMINISTRATIVO
            // =========================================================
            {
                tableName: 'TJAJAL - Seguimiento',
                description: 'Lista de casos activos y su progreso',
                subjectName: 'ADMINISTRATIVO',
                authorityName: 'TJAJAL',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Sala', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 6, lagDays: 30, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Promociones pendientes', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.BOTH },
                    { headerName: 'Admisión', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Aclaración de Admisión', displayOrder: 9, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Suspensión', displayOrder: 10, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Contestación', displayOrder: 11, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Ampliación', displayOrder: 12, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Admisión ampliación', displayOrder: 13, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Contestación ampliación', displayOrder: 14, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Alegatos', displayOrder: 15, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Sentencia', displayOrder: 16, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Aclaración de Sentencia', displayOrder: 17, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Voluntario', displayOrder: 18, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Forzoso', displayOrder: 19, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Efectivo Apercibimiento', displayOrder: 20, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Superior Jerarquico', displayOrder: 21, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Arresto', displayOrder: 22, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Separación del cargo', displayOrder: 23, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Estatus', displayOrder: 24, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'Pendientes de cumplimiento',
                description: 'Lista de casos activos y su progreso en TJAJAL',
                subjectName: 'ADMINISTRATIVO',
                authorityName: 'TJAJAL',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Sala', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Autoridad', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Datos de identificación', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Folios', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Sentencia Boletín', displayOrder: 8, lagDays: 10, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Sentencia correcta', displayOrder: 9, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Voluntario boletin', displayOrder: 10, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Forzoso con amonestación', displayOrder: 11, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'SETJ', displayOrder: 12, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Multa Boletín', displayOrder: 13, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Superior Jerarquico', displayOrder: 14, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Arresto Boletín', displayOrder: 15, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Separación del cargo', displayOrder: 16, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Otros acuerdos', displayOrder: 17, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Promo pendiente', displayOrder: 18, lagDays: null, valueMode: TrackingHeaderValueMode.BOTH },
                    { headerName: 'Gestión ante autoridad', displayOrder: 19, lagDays: null, valueMode: TrackingHeaderValueMode.BOTH },
                    { headerName: 'Presentación de solicitud', displayOrder: 20, lagDays: null, valueMode: TrackingHeaderValueMode.BOTH },
                    { headerName: 'PNT presentación', displayOrder: 21, lagDays: null, valueMode: TrackingHeaderValueMode.BOTH },
                    { headerName: 'PNT fecha limite', displayOrder: 22, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'PNT cuenta', displayOrder: 23, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Presentar próxima promo', displayOrder: 24, lagDays: null, valueMode: TrackingHeaderValueMode.BOTH },
                    { headerName: 'Presentar amparo', displayOrder: 25, lagDays: null, valueMode: TrackingHeaderValueMode.BOTH },
                    { headerName: 'Observaciones', displayOrder: 26, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 27, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'TFJA - Seguimiento',
                description: 'Lista de casos activos y su progreso',
                subjectName: 'ADMINISTRATIVO',
                authorityName: 'TFJA',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Sala', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Promociones pendientes', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.BOTH },
                    { headerName: 'Admisión', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Suspensión', displayOrder: 9, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Contestación', displayOrder: 10, lagDays: 20, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Ampliación', displayOrder: 11, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Admisión ampliación', displayOrder: 12, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Contestación ampliación', displayOrder: 13, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Alegatos', displayOrder: 14, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Sentencia', displayOrder: 15, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Aclaración de Sentencia', displayOrder: 16, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Voluntario', displayOrder: 17, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Forzoso', displayOrder: 18, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Efectivo Apercibimiento', displayOrder: 19, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Estatus', displayOrder: 20, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'Documentación jurídica (ADMINISTRATIVO)',
                description: 'Monitoreo',
                subjectName: 'ADMINISTRATIVO',
                authorityName: 'Documentación Jurídica',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Honorarios', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            },
            {
                tableName: 'TJAJAL - Seguimiento Sala Superior',
                description: 'Lista de casos activos y su progreso',
                subjectName: 'ADMINISTRATIVO',
                authorityName: 'TJAJAL',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente de origen', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Sala de origen', displayOrder: 3, lagDays: 20, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente de Sala Superior', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Promociones pendientes', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.BOTH },
                    { headerName: 'Admisión', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Manifestaciones', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Turno', displayOrder: 9, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Ponente', displayOrder: 10, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Sentencia', displayOrder: 11, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Devolución a sala de origen', displayOrder: 12, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Estatus', displayOrder: 13, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ],
            },
            {
                tableName: 'TJAJAL - Información de expedientes',
                description: 'Monitoreo',
                subjectName: 'ADMINISTRATIVO',
                authorityName: 'TJAJAL',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Sala', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Datos de identificación', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Actos impugnados', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Autorizados', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Firma', displayOrder: 9, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Honorarios', displayOrder: 10, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Fojas firmadas', displayOrder: 11, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Devolución de documentos', displayOrder: 12, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 13, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ],
            },
            {
                tableName: 'TFJA - Seguimiento Sala Regional',
                description: 'Lista de casos activos y su progreso',
                subjectName: 'ADMINISTRATIVO',
                authorityName: 'TFJA',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente de origen', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Sala de origen', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente de Sala Superior', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Promociones pendientes', displayOrder: 6, lagDays: 20, valueMode: TrackingHeaderValueMode.BOTH },
                    { headerName: 'Admisión', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Manifestaciones', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Turno', displayOrder: 9, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Ponente', displayOrder: 10, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Sentencia', displayOrder: 11, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Devolución a sala de origen', displayOrder: 12, lagDays: null, valueMode: TrackingHeaderValueMode.DATE },
                    { headerName: 'Estatus', displayOrder: 13, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ],
            },
            {
                tableName: 'TFJA - Información de expedientes',
                description: 'Monitoreo',
                subjectName: 'ADMINISTRATIVO',
                authorityName: 'TFJA',
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Expediente', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Sala', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Datos de identificación', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Autorizados', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Honorarios', displayOrder: 8, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Devolución de documentos', displayOrder: 9, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 10, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ],
            },
            {
                tableName: 'Procedimientos otras autoridades',
                description: 'Monitoreo',
                subjectName: 'ADMINISTRATIVO',
                authorityName: null, 
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Honorarios', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ],
            },

            // =========================================================
            // OTRO
            // =========================================================
            {
                tableName: 'Documentación jurídica no clasificada en lo anterior',
                description: 'Monitoreo',
                subjectName: 'OTROS', 
                authorityName: null,
                headers: [
                    { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Asunto', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Nombre del cliente', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Contacto', displayOrder: 4, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Honorarios', displayOrder: 5, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Observaciones', displayOrder: 6, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                    { headerName: 'Estatus', displayOrder: 7, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
                ]
            }
        ];

        const simpleHeaders = [
            { headerName: 'ID', displayOrder: 1, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
            { headerName: 'Cliente', displayOrder: 2, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
            { headerName: 'Expediente', displayOrder: 3, lagDays: null, valueMode: TrackingHeaderValueMode.TEXT },
        ];

        const redAuthoritiesList = [
            { tableName: 'IMPI', authorityName: 'IMPI', subjectName: 'PROPIEDAD INTELECTUAL' },
            { tableName: 'CD JUDICIAL ESTATAL - JUICIOS CIVILES Y MERCANTILES', authorityName: 'CD JUDICIAL ESTATAL - JUICIOS CIVILES Y MERCANTILES', subjectName: 'MERCANTIL' },
            { tableName: 'CD JUDICIAL ESTATAL - JUICIOS FAMILIARES', authorityName: 'CD JUDICIAL ESTATAL - JUICIOS FAMILIARES', subjectName: 'FAMILIAR' },
            { tableName: 'CONTROL CORPORATIVO', authorityName: 'CONTROL CORPORATIVO', subjectName: 'CORPORATIVO/IGUALAS' },
            { tableName: 'CONTROL DE ARRENDAMIENTOS', authorityName: 'CONTROL DE ARRENDAMIENTOS', subjectName: 'CIVIL' },
            { tableName: 'SEGUIMIENTO DE ESCRITURACIONES', authorityName: 'SEGUIMIENTO DE ESCRITURACIONES', subjectName: 'CIVIL' },
            { tableName: 'CD JUDICIAL ESTATAL - JUICIOS CIVILES Y MERCANTILES', authorityName: 'CD JUDICIAL ESTATAL - JUICIOS CIVILES Y MERCANTILES', subjectName: 'CIVIL' },
            { tableName: 'CD JUDICIAL FEDERAL', authorityName: 'CD JUDICIAL FEDERAL', subjectName: 'AMPARO' },
            { tableName: 'TJAJAL', authorityName: 'TJAJAL', subjectName: 'ADMINISTRATIVO' },
            { tableName: 'TFJA', authorityName: 'TFJA', subjectName: 'ADMINISTRATIVO' },
        ];

        redAuthoritiesList.forEach(simpleAuth => {
            definitions.push({
                tableName: simpleAuth.tableName,
                description: 'Monitoreo',
                subjectName: simpleAuth.subjectName,
                authorityName: simpleAuth.authorityName, 
                headers: simpleHeaders 
            });
        });

        for (const data of definitions) {
            
            const subjectId = subjectIds.get(this.NormalizeSeedKey(data.subjectName));
            if (!subjectId) {
                this.logger.warn(`   Materia no encontrada: ${data.subjectName}. Saltando tabla ${data.tableName}.`);
                continue;
            }

            const authorityId = data.authorityName ? authorityIds.get(this.NormalizeSeedKey(data.authorityName)) ?? null : null;
            if (data.authorityName && !authorityId) {
                this.logger.warn(`   Autoridad no encontrada: ${data.authorityName}. Saltando tabla ${data.tableName}.`);
                continue;
            }

            let table = await this.subWorkflowTableRepository.findOne({
                where: { tableName: data.tableName },
            });

            if (!table) {
                table = this.subWorkflowTableRepository.create({
                    tableName: data.tableName,
                    description: data.description,
                    authority: authorityId ? { id: authorityId } as any : null,
                    subject: { id: subjectId } as any,
                });
                table = await this.subWorkflowTableRepository.save(table);
                this.logger.log(`   Creada tabla: ${data.tableName} (Materia: ${data.subjectName})`);
            } else {
                let needsSave = false;
                if (table.description !== data.description) {
                    table.description = data.description;
                    needsSave = true;
                }
                const currentAuthId = table.authority?.id ?? null;
                const newAuthId = authorityId ?? null;
                if (currentAuthId !== newAuthId) {
                    table.authority = authorityId ? { id: authorityId } as any : null;
                    needsSave = true;
                }
                if (!table.subject || table.subject.id !== subjectId) {
                    table.subject = { id: subjectId } as any;
                    needsSave = true;
                }
                
                if (needsSave) {
                    table = await this.subWorkflowTableRepository.save(table);
                    this.logger.log(`   Actualizada tabla: ${data.tableName}`);
                }
            }

            for (const headerData of data.headers) {
                const existingHeader = await this.subWorkflowHeaderRepository.findOne({
                    where: {
                        headerName: headerData.headerName,
                        trackingTable: { id: table.id },
                    },
                    relations: ['trackingTable', 'authority', 'subject'],
                });

                if (!existingHeader) {
                    const header = this.subWorkflowHeaderRepository.create({
                        trackingTable: table,
                        headerName: headerData.headerName,
                        displayOrder: headerData.displayOrder,
                        authority: authorityId ? { id: authorityId } as any : null,
                        subject: { id: subjectId } as any,
                        lagDays: headerData.lagDays ?? null,
                        color: whiteColor,
                        valueMode: headerData.valueMode,
                    });
                    await this.subWorkflowHeaderRepository.save(header);
                } else {
                    let updateHeader = false;
                    if (existingHeader.displayOrder !== headerData.displayOrder) {
                        existingHeader.displayOrder = headerData.displayOrder;
                        updateHeader = true;
                    }
                    if (headerData.lagDays !== undefined && existingHeader.lagDays !== headerData.lagDays) {
                        existingHeader.lagDays = headerData.lagDays;
                        updateHeader = true;
                    }
                    const currentHeaderAuthId = existingHeader.authority?.id ?? null;
                    const newHeaderAuthId = authorityId ?? null;
                    if (currentHeaderAuthId !== newHeaderAuthId) {
                        existingHeader.authority = authorityId ? { id: authorityId } as any : null;
                        updateHeader = true;
                    }
                    if (!existingHeader.subject || existingHeader.subject.id !== subjectId) {
                        existingHeader.subject = { id: subjectId } as any;
                        updateHeader = true;
                    }
                    if (existingHeader.color !== whiteColor) {
                        existingHeader.color = whiteColor;
                        updateHeader = true;
                    }
                    if (existingHeader.valueMode !== headerData.valueMode) {
                        existingHeader.valueMode = headerData.valueMode;
                        updateHeader = true;
                    }

                    if (updateHeader) {
                        await this.subWorkflowHeaderRepository.save(existingHeader);
                    }
                }
            }
        }
    }

    private async seedRooms(subjectIds: Map<string, number>): Promise<void> {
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
        { roomName: 'CD JUDICIAL ESTATAL - JUICIOS CIVILES Y MERCANTILES 1', roomNumber: 1, subjectName: 'MERCANTIL' },
        { roomName: 'CD JUDICIAL ESTATAL - JUICIOS CIVILES Y MERCANTILES 2', roomNumber: 2, subjectName: 'MERCANTIL' },
        { roomName: 'CD JUDICIAL ESTATAL - JUICIOS CIVILES Y MERCANTILES 3', roomNumber: 3, subjectName: 'MERCANTIL' },
        { roomName: 'Sala Documentación Jurídica Mercantil 1', roomNumber: 1, subjectName: 'MERCANTIL' },
        { roomName: 'Sala Documentación Jurídica Mercantil 2', roomNumber: 2, subjectName: 'MERCANTIL' },
        { roomName: 'Sala Documentación Jurídica Mercantil 3', roomNumber: 3, subjectName: 'MERCANTIL' },
    ];

    // FAMILIAR
    const roomsFamiliar = [
        { roomName: 'Sala CD JUDICIAL ESTATAL - JUICIOS FAMILIARES 1', roomNumber: 1, subjectName: 'FAMILIAR' },
        { roomName: 'Sala CD JUDICIAL ESTATAL - JUICIOS FAMILIARES 2', roomNumber: 2, subjectName: 'FAMILIAR' },
        { roomName: 'Sala CD JUDICIAL ESTATAL - JUICIOS FAMILIARES 3', roomNumber: 3, subjectName: 'FAMILIAR' },
        { roomName: 'Sala Documentación Jurídica Familiar 1', roomNumber: 1, subjectName: 'FAMILIAR' },
        { roomName: 'Sala Documentación Jurídica Familiar 2', roomNumber: 2, subjectName: 'FAMILIAR' },
        { roomName: 'Sala Documentación Jurídica Familiar 3', roomNumber: 3, subjectName: 'FAMILIAR' },
    ];

    // CORPORATIVO/IGUALAS
    const roomsCorporativo = [
        { roomName: 'Sala CONTROL CORPORATIVO 1', roomNumber: 1, subjectName: 'CORPORATIVO/IGUALAS' },
        { roomName: 'Sala CONTROL CORPORATIVO 2', roomNumber: 2, subjectName: 'CORPORATIVO/IGUALAS' },
        { roomName: 'Sala CONTROL CORPORATIVO 3', roomNumber: 3, subjectName: 'CORPORATIVO/IGUALAS' },
        { roomName: 'Sala EMPRESAS CLIENTES 1', roomNumber: 1, subjectName: 'CORPORATIVO/IGUALAS' },
        { roomName: 'Sala EMPRESAS CLIENTES 2', roomNumber: 2, subjectName: 'CORPORATIVO/IGUALAS' },
        { roomName: 'Sala EMPRESAS CLIENTES 3', roomNumber: 3, subjectName: 'CORPORATIVO/IGUALAS' },
        { roomName: 'Sala Documentación Jurídica Corporativo 1', roomNumber: 1, subjectName: 'CORPORATIVO/IGUALAS' },
        { roomName: 'Sala Documentación Jurídica Corporativo 2', roomNumber: 2, subjectName: 'CORPORATIVO/IGUALAS' },
        { roomName: 'Sala Documentación Jurídica Corporativo 3', roomNumber: 3, subjectName: 'CORPORATIVO/IGUALAS' },
    ];

    // CIVIL
    const roomsCivil = [
        { roomName: 'Sala CONTROL DE ARRENDAMIENTOS 1', roomNumber: 1, subjectName: 'CIVIL' },
        { roomName: 'Sala CONTROL DE ARRENDAMIENTOS 2', roomNumber: 2, subjectName: 'CIVIL' },
        { roomName: 'Sala CONTROL DE ARRENDAMIENTOS 3', roomNumber: 3, subjectName: 'CIVIL' },
        { roomName: 'Sala SEGUIMIENTO DE ESCRITURACIONES 1', roomNumber: 1, subjectName: 'CIVIL' },
        { roomName: 'Sala SEGUIMIENTO DE ESCRITURACIONES 2', roomNumber: 2, subjectName: 'CIVIL' },
        { roomName: 'Sala SEGUIMIENTO DE ESCRITURACIONES 3', roomNumber: 3, subjectName: 'CIVIL' },
        { roomName: 'Sala CD JUDICIAL ESTATAL - JUICIOS CIVILES Y MERCANTILES 1', roomNumber: 1, subjectName: 'CIVIL' },
        { roomName: 'Sala CD JUDICIAL ESTATAL - JUICIOS CIVILES Y MERCANTILES 2', roomNumber: 2, subjectName: 'CIVIL' },
        { roomName: 'Sala CD JUDICIAL ESTATAL - JUICIOS CIVILES Y MERCANTILES 3', roomNumber: 3, subjectName: 'CIVIL' },
        { roomName: 'Sala Documentación Jurídica Civil 1', roomNumber: 1, subjectName: 'CIVIL' },
        { roomName: 'Sala Documentación Jurídica Civil 2', roomNumber: 2, subjectName: 'CIVIL' },
        { roomName: 'Sala Documentación Jurídica Civil 3', roomNumber: 3, subjectName: 'CIVIL' },
    ];

    // AMPARO
    const roomsAmparo = [
        { roomName: 'Sala CD JUDICIAL FEDERAL 1', roomNumber: 1, subjectName: 'AMPARO' },
        { roomName: 'Sala CD JUDICIAL FEDERAL 2', roomNumber: 2, subjectName: 'AMPARO' },
        { roomName: 'Sala CD JUDICIAL FEDERAL 3', roomNumber: 3, subjectName: 'AMPARO' },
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
        { roomName: 'Sala PROCEDIMIENTOS OTRAS AUTORIDADES 1', roomNumber: 1, subjectName: 'ADMINISTRATIVO' },
        { roomName: 'Sala PROCEDIMIENTOS OTRAS AUTORIDADES 2', roomNumber: 2, subjectName: 'ADMINISTRATIVO' },
        { roomName: 'Sala PROCEDIMIENTOS OTRAS AUTORIDADES 3', roomNumber: 3, subjectName: 'ADMINISTRATIVO' },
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
        const subjectId = subjectIds.get(this.NormalizeSeedKey(roomData.subjectName));
        
        if (subjectId) {
            const existingRoom = await this.roomRepository.findOne({
                where: [
                    { roomNumber: roomData.roomNumber, subject: { id: subjectId } },
                    { roomName: roomData.roomName, subject: { id: subjectId } }
                ]
            });

            if (!existingRoom) {
                try {
                    const newRoom = this.roomRepository.create({
                        roomName: roomData.roomName,
                        roomNumber: roomData.roomNumber,
                        subject: { id: subjectId } as any
                    });
                    await this.roomRepository.save(newRoom);
                    this.logger.log(`      Creada sala: ${roomData.roomName} (Num: ${roomData.roomNumber})`);
                } catch (error) {
                    this.logger.warn(`      No se pudo crear la sala ${roomData.roomName}: ${error.message}`);
                }
            } else {
                // Si existe pero el nombre es diferente, actualizamos el nombre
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



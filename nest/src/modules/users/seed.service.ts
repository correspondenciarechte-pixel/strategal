import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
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
import { TrackingHeader, TrackingHeaderValueMode } from '../TrackingCaseFile/entities/tracking-header.entity';
import { SubWorkflowTable } from '../sub-workflow-tables/entities/sub-workflow-table.entity';
import { SubWorkflowHeader } from '../sub-workflow-tables/entities/sub-workflow-header.entity';
import * as fs from 'fs';
import * as path from 'path';



type CatalogHeader = {
    headerName: string;
    displayOrder?: number | null;
    lagDays?: number | null;
    valueType?: string | null;
};

type CatalogTable = {
    tableName: string;
    description?: string | null;
    headers?: CatalogHeader[];
};

type CatalogAuthority = {
    authorityName: string | null;
    tables: CatalogTable[];
};

type CatalogSubject = {
    subjectName: string;
    authorities: CatalogAuthority[];
};

type TrackingCatalog = {
    subjects: CatalogSubject[];
};

type NormalizedHeader = {
    headerName: string;
    displayOrder: number;
    lagDays: number | null;
    valueMode: TrackingHeaderValueMode;
};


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
        @InjectRepository(Authority)
        private readonly authorityRepository: Repository<Authority>,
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
            this.logger.warn('Seeding ya est? en progreso...');
            return;
        }

        this.isSeeding = true;

        try {
            this.logger.log('Iniciando seeding automatico de la base de datos...');
            this.logger.log('Creando roles...');
            // =========================================================================
            // === AQU? SE DEFINEN LOS ROLES CON SUS DESCRIPCIONES Y NIVELES DE ACCESO ===
            // =========================================================================
            const rolesToSeed = [
                { name: 'Socio', description: 'Acceso total a todos los m?dulos y datos', accessLevel: 100 },
                { name: 'Gerente', description: 'Acceso a todos los proyectos', accessLevel: 90 },
                { name: 'Abogado', description: 'Acceso a todos los proyectos por materia', accessLevel: 70 },
                { name: 'Auxiliar juridico', description: 'Acceso solo a tareas o documentos asignados', accessLevel: 40 },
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
                    roleName: 'Auxiliar juridico'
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
              'En revision', 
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

            this.logger.log('Creando tablas de seguimiento y sub-workflows...');
            await this.seedTablesFromCatalog(subjectIds, authorityIds);


            this.logger.log('Seeding automatico completado exitosamente!');
            this.logger.log('');
            this.logger.log('Cuentas creadas:');
            this.logger.log('   Socio: socio@strategal.com / Password123!');
            this.logger.log('   Gerente: gerente@strategal.com / Password123!');
            this.logger.log('   Abogado: abogado@strategal.com / Password123!');
            this.logger.log('   Auxiliar juridico: auxiliar@strategal.com / Password123!');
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
            { name: 'OTROS' },
            { name: 'SIN MATERIA' }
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
            { name: 'JUZGADOS DE CIUDAD JUDICIAL ESTATAL', subjectName: 'MERCANTIL', type: 'Estatal' },
            { name: 'CD JUDICIAL ESTATAL - JUICIOS CIVILES Y MERCANTILES', subjectName: 'MERCANTIL', type: 'Estatal' },
            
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
            { name: 'NOTARIAS/CORREDURIAS', subjectName: 'CORPORATIVO/IGUALAS', type: 'Estatal' },
            { name: 'CONTROL CORPORATIVO', subjectName: 'CORPORATIVO/IGUALAS', type: 'Estatal' },
            { name: 'EMPRESAS CLIENTES', subjectName: 'CORPORATIVO/IGUALAS', type: 'Estatal' },
            { name: 'DOCUMENTACION JURIDICA', subjectName: 'CORPORATIVO/IGUALAS', type: 'Generica' },
            
            // CIVIL
            { name: 'JUZGADOS FORANEOS', subjectName: 'CIVIL', type: 'Estatal' },
            { name: 'NOTARíAS', subjectName: 'CIVIL', type: 'Estatal' },
            { name: 'CONTROL DE ARRENDAMIENTOS', subjectName: 'CIVIL', type: 'Estatal' },
            { name: 'SEGUIMIENTO DE ESCRITURACIONES', subjectName: 'CIVIL', type: 'Estatal' },
            { name: 'CD JUDICIAL ESTATAL - JUICIOS CIVILES Y MERCANTILES', subjectName: 'CIVIL', type: 'Estatal' },
            { name: 'DOCUMENTACION JURIDICA', subjectName: 'CIVIL', type: 'Generica' },
            
            // AMPARO
            { name: 'JUZGADOS DE DISTRITO', subjectName: 'AMPARO', type: 'Federal' },
            { name: 'TRIBUNALES COLEGIADOS DE CIRCUITO', subjectName: 'AMPARO', type: 'Federal' },
            { name: 'CD JUDICIAL FEDERAL', subjectName: 'AMPARO', type: 'Federal' },
            { name: 'DOCUMENTACION JURIDICA', subjectName: 'AMPARO', type: 'Generica' },
            
            // ADMINISTRATIVO
            { name: 'TJAJAL', subjectName: 'ADMINISTRATIVO', type: 'Estatal' },
            { name: 'TFJA', subjectName: 'ADMINISTRATIVO', type: 'Federal' },
            { name: 'PROCEDIMIENTOS OTRAS AUTORIDADES', subjectName: 'ADMINISTRATIVO', type: 'Estatal' },
            { name: 'DOCUMENTACION JURIDICA', subjectName: 'ADMINISTRATIVO', type: 'Generica' },
            
            // SIN MATERIA
            { name: 'CD JUDICIAL ESTATAL - JUICIOS ORALES MERCANTILES', subjectName: 'SIN MATERIA', type: 'Estatal' },
            { name: 'CD JUDICIAL ESTATAL - JUICIOS MERCANTILES EJECUTIVOS', subjectName: 'SIN MATERIA', type: 'Estatal' },
            { name: 'CD JUDICIAL ESTATAL - JUICIOS DE DIVORCIO (FAMILIARES)', subjectName: 'SIN MATERIA', type: 'Estatal' },

            // OTROS
            { name: 'OTRO', subjectName: 'OTROS', type: 'Estatal' },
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
    private GetTrackingCatalog(): TrackingCatalog {
    try {
        const filePath = path.join(process.cwd(), 'boletines-strategal.json');
        console.log('filePath', filePath, fs.existsSync(filePath));
        if (!fs.existsSync(filePath)) {
            this.logger.warn(`   No se encontro boletines-strategal.json en ${filePath}`);
            return { subjects: [] };
        }
        const raw = fs.readFileSync(filePath, 'utf8');
        return JSON.parse(raw) as TrackingCatalog;
    } catch (error) {
        this.logger.warn(`   Error leyendo boletines-strategal.json: ${error.message}`);
        return { subjects: [] };
    }
}

    private NormalizeCatalogSubjectName(subjectName: string | null | undefined): string {
    const value = (subjectName || '').trim();
    if (!value) {
        return 'OTROS';
    }
    const normalized = this.NormalizeSeedKey(value);
    if (
        normalized === this.NormalizeSeedKey('OTRO') ||
        normalized === this.NormalizeSeedKey('OTROS')
    ) {
        return 'OTROS';
    }
    if (normalized === this.NormalizeSeedKey('SIN_MATERIA')) {
        return 'SIN MATERIA';
    }
    return value.toUpperCase();
}



    private IsTrackingTable(tableName: string, authorityName: string | null): boolean {
    const normalizedTable = this.NormalizeSeedKey(tableName);
    if (normalizedTable === this.NormalizeSeedKey('SEGUIMIENTO')) {
        return true;
    }
    if (!authorityName) {
        return false;
    }
    const authorityTracking = `${authorityName} - Seguimiento`;
    return normalizedTable === this.NormalizeSeedKey(authorityTracking);
}



    private MapValueMode(valueType?: string | null): TrackingHeaderValueMode {
    const normalized = this.NormalizeSeedKey((valueType || '').trim());
    if (normalized === this.NormalizeSeedKey('FECHA') || normalized === this.NormalizeSeedKey('DATE')) {
        return TrackingHeaderValueMode.DATE;
    }
    if (normalized === this.NormalizeSeedKey('TEXTO') || normalized === this.NormalizeSeedKey('TEXT') || normalized === this.NormalizeSeedKey('LETRASYNUMEROS')) {
        return TrackingHeaderValueMode.TEXT;
    }
    if (normalized === this.NormalizeSeedKey('AMBOS') || normalized === this.NormalizeSeedKey('BOTH')) {
        return TrackingHeaderValueMode.BOTH;
    }
    return TrackingHeaderValueMode.BOTH;
}



    private NormalizeHeaders(headers: CatalogHeader[] | undefined, subjectName: string, tableName: string): NormalizedHeader[] {
    let normalizedHeaders = (headers || [])
        .map(header => ({
            headerName: (header.headerName || '').trim(),
            lagDays: header.lagDays ?? null,
            valueType: header.valueType ?? null,
        }))
        .filter(header => header.headerName.length > 0);

    if (normalizedHeaders.length == 0) {
        normalizedHeaders = [
            { headerName: 'ID', lagDays: null, valueType: 'TEXTO' },
            { headerName: 'Expediente', lagDays: null, valueType: 'TEXTO' },
            { headerName: 'Nombre del cliente', lagDays: null, valueType: 'TEXTO' },
        ];
    }
    const tableKey = this.NormalizeSeedKey(tableName);
    const isDocJuridica = tableKey.includes(this.NormalizeSeedKey('DOCUMENTACION JURIDICA'));

    if (isDocJuridica) {
        const seen = new Set();
        const deduped = [];
        for (const header of normalizedHeaders) {
            const key = this.NormalizeSeedKey(header.headerName);
            if (!key) {
                continue;
            }
            if (seen.has(key)) {
                continue;
            }
            seen.add(key);
            deduped.push(header);
        }
        normalizedHeaders = deduped;
    }

    const expedienteKey = this.NormalizeSeedKey('EXPEDIENTE');
    const idKey = this.NormalizeSeedKey('ID');

    const idIndex = normalizedHeaders.findIndex(header => this.NormalizeSeedKey(header.headerName) == idKey);
    let idHeader = idIndex >= 0 ? normalizedHeaders[idIndex] : { headerName: 'ID', lagDays: null, valueType: 'TEXTO' };

    normalizedHeaders = normalizedHeaders.filter((header, index) => this.NormalizeSeedKey(header.headerName) != idKey || index == idIndex);
    normalizedHeaders = normalizedHeaders.filter(header => this.NormalizeSeedKey(header.headerName) != expedienteKey);

    const expedienteHeader = { headerName: 'Expediente', lagDays: null, valueType: 'TEXTO' };
    normalizedHeaders = [idHeader, expedienteHeader, ...normalizedHeaders.filter(header => this.NormalizeSeedKey(header.headerName) != idKey)];

    return normalizedHeaders.map((header, index) => ({
        headerName: header.headerName,
        displayOrder: index + 1,
        lagDays: header.lagDays ?? null,
        valueMode: this.MapValueMode(header.valueType),
    }));
}




    private async ResolveAuthorityId(authorityName: string, subjectId: number, authorityIds: Map<string, number>): Promise<number | null> {
    const normalized = this.NormalizeSeedKey(authorityName);
    const mapId = authorityIds.get(normalized);
    if (mapId) {
        return mapId;
    }

    let authority = await this.authorityRepository.findOne({
        where: { name: authorityName, subject: { id: subjectId } },
        relations: ['subject'],
    });

    if (!authority) {
        const candidates = await this.authorityRepository.find({
            where: { subject: { id: subjectId } },
        });
        authority = candidates.find(candidate => this.NormalizeSeedKey(candidate.name) === normalized) ?? null;
    }

    return authority ? authority.id : null;
}



    private async seedTablesFromCatalog(
    subjectIds: Map<string, number>,
    authorityIds: Map<string, number>,
): Promise<void> {
    const trackingCatalog = this.GetTrackingCatalog();
    const trackingCountByAuthority = new Map<number, number>();

    for (const subject of trackingCatalog.subjects || []) {
        const normalizedSubjectName = this.NormalizeCatalogSubjectName(subject.subjectName);
        const subjectId = subjectIds.get(this.NormalizeSeedKey(normalizedSubjectName));
        if (!subjectId) {
            this.logger.warn(`Materia no encontrada para tablas: ${normalizedSubjectName}`);
            continue;
        }

        for (const authority of subject.authorities || []) {
            const authorityName = authority.authorityName ? authority.authorityName.trim() : null;
            const authorityId = authorityName
                ? await this.ResolveAuthorityId(authorityName, subjectId, authorityIds)
                : null;

            if (authorityName && !authorityId) {
                this.logger.warn(`Autoridad no encontrada para tablas: ${authorityName} (${normalizedSubjectName})`);
            }

            for (const table of authority.tables || []) {
                const tableName = (table.tableName || '').trim();
                if (!tableName) {
                    this.logger.warn(`Tabla sin nombre en ${normalizedSubjectName}`);
                    continue;
                }

                if (!table.headers || table.headers.length === 0) {
                    this.logger.warn(`Tabla sin headers; se agregan defaults: ${normalizedSubjectName} / ${tableName}`);
                }

                const isTracking = this.IsTrackingTable(tableName, authorityName);
                const headers = this.NormalizeHeaders(table.headers || [], normalizedSubjectName, tableName);

                if (isTracking && authorityId) {
                    const currentCount = trackingCountByAuthority.get(authorityId) || 0;
                    if (currentCount >= 2) {
                        this.logger.warn(`Tracking extra ignorado: ${tableName} (${authorityName})`);
                        continue;
                    }

                    for (const header of headers) {
                        const existingHeader = await this.trackingHeaderRepository.findOne({
                            where: {
                                headerName: header.headerName,
                                authorityId: authorityId,
                                subjectId: subjectId,
                            },
                        });

                        if (!existingHeader) {
                            const newHeader = this.trackingHeaderRepository.create({
                                headerName: header.headerName,
                                displayOrder: header.displayOrder,
                                lagDays: header.lagDays,
                                valueMode: header.valueMode,
                                authorityId: authorityId,
                                subjectId: subjectId,
                                color: null,
                            });
                            await this.trackingHeaderRepository.save(newHeader);
                            this.logger.log(`   Creado tracking header: ${header.headerName} (${tableName})`);
                        } else {
                            let needsSave = false;
                            if (existingHeader.displayOrder !== header.displayOrder) {
                                existingHeader.displayOrder = header.displayOrder;
                                needsSave = true;
                            }
                            if (existingHeader.lagDays !== header.lagDays) {
                                existingHeader.lagDays = header.lagDays;
                                needsSave = true;
                            }
                            if (existingHeader.valueMode !== header.valueMode) {
                                existingHeader.valueMode = header.valueMode;
                                needsSave = true;
                            }
                            if (needsSave) {
                                await this.trackingHeaderRepository.save(existingHeader);
                                this.logger.log(`   Actualizado tracking header: ${header.headerName} (${tableName})`);
                            }
                        }
                    }

                    trackingCountByAuthority.set(authorityId, currentCount + 1);
                    continue;
                }

                if (isTracking && !authorityId) {
                    this.logger.warn(`Seguimiento sin autoridad, se crea como subworkflow: ${normalizedSubjectName} / ${tableName}`);
                }

                const tableAuthorityId = authorityId;
                const existingTable = await this.subWorkflowTableRepository.findOne({
                    where: {
                        tableName: tableName,
                        subject: { id: subjectId },
                        authority: tableAuthorityId ? { id: tableAuthorityId } : IsNull(),
                    },
                    relations: ['subject', 'authority'],
                });

                let tableEntity = existingTable;
                if (!tableEntity) {
                    tableEntity = this.subWorkflowTableRepository.create({
                        tableName: tableName,
                        description: table.description || null,
                        isActive: true,
                        subject: { id: subjectId } as any,
                        authority: tableAuthorityId ? ({ id: tableAuthorityId } as any) : null,
                    });
                    tableEntity = await this.subWorkflowTableRepository.save(tableEntity);
                    this.logger.log(`   Creada tabla sub-workflow: ${tableName}`);
                } else {
                    let needsSave = false;
                    if (tableEntity.description !== (table.description || null)) {
                        tableEntity.description = table.description || null;
                        needsSave = true;
                    }
                    if (tableEntity.authority && tableAuthorityId && tableEntity.authority.id !== tableAuthorityId) {
                        tableEntity.authority = { id: tableAuthorityId } as any;
                        needsSave = true;
                    }
                    if (!tableEntity.authority && tableAuthorityId) {
                        tableEntity.authority = { id: tableAuthorityId } as any;
                        needsSave = true;
                    }
                    if (tableEntity.authority && !tableAuthorityId) {
                        tableEntity.authority = null as any;
                        needsSave = true;
                    }
                    if (needsSave) {
                        tableEntity = await this.subWorkflowTableRepository.save(tableEntity);
                        this.logger.log(`   Actualizada tabla sub-workflow: ${tableName}`);
                    }
                }

                for (const header of headers) {
                    const existingHeader = await this.subWorkflowHeaderRepository.findOne({
                        where: {
                            headerName: header.headerName,
                            trackingTable: { id: tableEntity.id },
                        },
                        relations: ['trackingTable'],
                    });

                    if (!existingHeader) {
                        const newHeader = this.subWorkflowHeaderRepository.create({
                            headerName: header.headerName,
                            displayOrder: header.displayOrder,
                            lagDays: header.lagDays,
                            valueMode: header.valueMode,
                            authorityId: tableAuthorityId,
                            subject: { id: subjectId } as any,
                            trackingTable: { id: tableEntity.id } as any,
                            color: null,
                        });
                        await this.subWorkflowHeaderRepository.save(newHeader);
                        continue;
                    }

                    let needsSave = false;
                    if (existingHeader.displayOrder !== header.displayOrder) {
                        existingHeader.displayOrder = header.displayOrder;
                        needsSave = true;
                    }
                    if (existingHeader.lagDays !== header.lagDays) {
                        existingHeader.lagDays = header.lagDays;
                        needsSave = true;
                    }
                    if (existingHeader.valueMode !== header.valueMode) {
                        existingHeader.valueMode = header.valueMode;
                        needsSave = true;
                    }
                    if (existingHeader.authorityId !== tableAuthorityId) {
                        existingHeader.authorityId = tableAuthorityId;
                        needsSave = true;
                    }
                    if (!existingHeader.subject || existingHeader.subject.id !== subjectId) {
                        existingHeader.subject = { id: subjectId } as any;
                        needsSave = true;
                    }
                    if (needsSave) {
                        await this.subWorkflowHeaderRepository.save(existingHeader);
                    }
                }
            }
        }
    }
}

    private async seedDocumentTypes(): Promise<void> {
        const documentTypesData = [
            { name: 'Documentos de Apoyo', description: 'Documentos que sirven como apoyo o evidencia', category: 'General', order: 1 },
            { name: 'Tareas', description: 'Documentos relacionados con tareas asignadas', category: 'Operacional', order: 2 },
            { name: 'Seguimiento', description: 'Seguimiento de expedientes', category: 'Legal', order: 3 },
            { name: 'Agregados al expediente', description: 'Documentos agregados directamente al expediente', category: 'General', order: 4 },
            { name: 'Correcciones Hechas Por Encargado/a', description: 'Correcciones realizadas por quien asigno la tarea', category: 'Operacional', order: 5 },
            { name: 'Políticas y Procedimientos', description: 'Documentos de políticas y procedimientos asociados a la tarea', category: 'General', order: 6 }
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

}

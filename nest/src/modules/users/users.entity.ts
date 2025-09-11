import { Entity, BaseEntity, PrimaryGeneratedColumn, Column, OneToMany, OneToOne, ManyToOne, JoinColumn, ManyToMany, JoinTable } from 'typeorm';
import { UserAccessToken } from '../user-access-tokens/user-access-tokens.entity';
import { RolesMapping } from '../roles-mapping/roles-mapping.entity';
import { Alert } from '../alert/alert.entity';
import { CaseFile } from '../case-file/case-file.entity';
import { CaseFileStage } from '../case-file-stage/case-file-stage.entity';
import { Communication } from '../communication/communication.entity';
import { CorporateControl } from '../corporate-control/corporate-control.entity';
import { ImpiCaseFile } from '../impi-case-file/impi-case-file.entity';
import { Role } from '../role/role.entity';
import { Task } from '../task/task.entity';

@Entity()
export class User extends BaseEntity {
    @PrimaryGeneratedColumn('increment')
    id: number;
  
    @Column({ nullable: false })
    username: string;
  
    @Column({ nullable: false, comment: 'User first name' })
    firstName: string;

    @Column({ nullable: false, comment: 'User last name' })
    lastName: string;

    @Column({ nullable: false })
    email: string;

    @Column({nullable: true }) 
    colorHex: string;

    @Column({ nullable: false })
    password: string;

    @Column({ default: false })
    emailVerified: boolean;

    @Column({ default: false })
    active: boolean;

    @OneToMany(() => UserAccessToken, accessToken => accessToken.userId)
    accessTokens: UserAccessToken[];

    @OneToOne(() => RolesMapping, rolesMapping => rolesMapping.user, { cascade: true, eager: true })
    rolesMapping: RolesMapping;

    @OneToMany(() => Alert, alert => alert.handledBy)
    alerts: Alert[];

    @OneToMany(() => CaseFile, caseFile => caseFile.client)
    caseFiles: CaseFile[];

    @OneToMany(() => CaseFileStage, caseFileStage => caseFileStage.createdBy)
    caseFileStage: CaseFileStage[];

    @OneToMany(() => Communication, communication => communication.user)
    communications: Communication[];

    @OneToMany(() => CorporateControl, corporateControl => corporateControl.user)
    corporateControls: CorporateControl[];

    @OneToMany(() => ImpiCaseFile, impiCaseFile => impiCaseFile.user)
    impiCaseFiles: ImpiCaseFile[];

    @ManyToOne(() => Role, role => role.users)
    @JoinColumn({ name: 'roleId' })
    role: Role;

    @OneToMany(() => Task, task => task.assignedTo)
    tasks: Task[];

    @ManyToMany(() => CaseFile, caseFile => caseFile.users)
    assignedCaseFiles: CaseFile[];

  }

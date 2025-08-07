import { Entity, BaseEntity, PrimaryGeneratedColumn, Column, OneToMany, OneToOne } from 'typeorm';
import { UserAccessToken } from '../user-access-tokens/user-access-tokens.entity';
import { RolesMapping } from '../roles-mapping/roles-mapping.entity';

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

  }

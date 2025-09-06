import { Entity, PrimaryGeneratedColumn, Column, OneToMany, CreateDateColumn, UpdateDateColumn, BaseEntity } from 'typeorm';
import { User } from '../users/users.entity'; 
import { RolesMapping } from '../roles-mapping/roles-mapping.entity';

@Entity('Role')
export class Role extends BaseEntity { 
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: 'varchar', unique: true, nullable: false })
    name: string;

    @Column({ type: 'int', default: 10 }) 
    accessLevel: number;

    @Column({ type: 'varchar', nullable: true }) 
    description?: string;

    @Column({ type: 'boolean', default: true })
    isActive: boolean;

    @CreateDateColumn() 
    createdAt: Date;

    @UpdateDateColumn() 
    updatedAt: Date;

    @OneToMany(() => User, user => user.role) 
    users: User[];

    @OneToMany(() => RolesMapping, rolesMapping => rolesMapping.role)
    rolesMappings: RolesMapping[];
}
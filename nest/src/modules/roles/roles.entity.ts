import { Entity, BaseEntity, PrimaryGeneratedColumn, Column, OneToMany, CreateDateColumn, UpdateDateColumn } from 'typeorm'
import { RolesMapping } from '../roles-mapping/roles-mapping.entity';

@Entity()
export class Role extends BaseEntity {
    @PrimaryGeneratedColumn('increment')
    id: number;
  
    @Column({ unique: true, nullable: false })
    name: string;

    @Column({ nullable: true })
    description?: string;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @OneToMany(() => RolesMapping, rolesMapping => rolesMapping.role)
    rolesMappings: RolesMapping[];
}

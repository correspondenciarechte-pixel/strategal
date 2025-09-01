import { Entity, BaseEntity, PrimaryGeneratedColumn, Column, OneToOne, ManyToOne, JoinColumn } from 'typeorm';
import { Role } from '../role/role.entity'; 
import { User } from '../users/users.entity'; 

@Entity('roles_mapping')
export class RolesMapping extends BaseEntity {
    @PrimaryGeneratedColumn('increment')
    id: number;

    @Column({ name: 'principalType', length: 50, comment: 'Role name (SuperAdmin, Admin, User, etc.)' })
    principalType: string;

    @OneToOne(() => User)
    @JoinColumn({ name: 'userId' })
    user: User;

    @ManyToOne(() => Role)
    @JoinColumn({ name: 'roleId' })
    role: Role;
}

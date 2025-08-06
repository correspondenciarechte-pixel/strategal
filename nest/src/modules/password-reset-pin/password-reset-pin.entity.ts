import { Entity, BaseEntity, PrimaryGeneratedColumn, Column, OneToMany, } from 'typeorm'

@Entity()
export class PasswordResetPin extends BaseEntity {
    @PrimaryGeneratedColumn('increment')
    id: number;
  
    @Column({ nullable: false })
    pin: number;

    @Column({ nullable: false })
    email: string;

    @Column({ nullable: false })
    expDate: string;
   
  }

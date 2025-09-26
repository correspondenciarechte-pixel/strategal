import { Entity, BaseEntity, PrimaryGeneratedColumn, Column, OneToOne, JoinColumn, ManyToOne, } from 'typeorm'
import { User } from '../users/users.entity';
import { text } from 'stream/consumers';
@Entity()
export class UserAccessToken extends BaseEntity {
    @PrimaryGeneratedColumn('increment')
    id: number;
  
    @Column({ default: null })
    ttl: string;
  
    @Column({ default: null })
    scopes: string;

    @Column({ type: 'text', nullable: false })
    token: string;

    @Column({ nullable: false })
    created: Date;

    @ManyToOne(type => User, user => user.accessTokens, { eager: true })
    @JoinColumn({ name: 'userId' })
    user: User;

    @Column({ nullable: false })
    userId: number;

     @Column({ default: null })
    active: boolean;
   
  }

import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, Unique } from 'typeorm';
import { User } from '../users/user.entity';
import { TransactionCategory } from '../transactions/transaction.entity';

@Entity('budgets')
@Unique(['userId', 'category', 'month'])
export class Budget {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  limitAmount: number;

  @Column({ type: 'enum', enum: TransactionCategory })
  category: TransactionCategory;

  @Column() // format: YYYY-MM
  month: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  userId: string;

  @CreateDateColumn()
  createdAt: Date;
}

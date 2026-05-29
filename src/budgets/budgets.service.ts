import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { Budget } from './budget.entity';
import { User } from '../users/user.entity';
import { TransactionCategory } from '../transactions/transaction.entity';

export class CreateBudgetDto {
  category: TransactionCategory;
  limitAmount: number;
  month: string; // YYYY-MM
}

@Injectable()
export class BudgetsService {
  constructor(
    @InjectRepository(Budget) private repo: Repository<Budget>,
    @InjectQueue('budget-alerts') private alertQueue: Queue,
  ) {}

  async create(dto: CreateBudgetDto, user: User): Promise<Budget> {
    const existing = await this.repo.findOne({
      where: { userId: user.id, category: dto.category, month: dto.month },
    });
    if (existing) throw new ConflictException('Budget already exists for this category and month');
    const budget = this.repo.create({ ...dto, userId: user.id });
    return this.repo.save(budget);
  }

  async findAll(user: User, month?: string): Promise<Budget[]> {
    const where: any = { userId: user.id };
    if (month) where.month = month;
    return this.repo.find({ where, order: { category: 'ASC' } });
  }

  async update(id: string, limitAmount: number, user: User): Promise<Budget> {
    const budget = await this.repo.findOne({ where: { id, userId: user.id } });
    if (!budget) throw new NotFoundException('Budget not found');
    budget.limitAmount = limitAmount;
    return this.repo.save(budget);
  }

  async remove(id: string, user: User): Promise<void> {
    const budget = await this.repo.findOne({ where: { id, userId: user.id } });
    if (!budget) throw new NotFoundException('Budget not found');
    await this.repo.remove(budget);
  }

  async checkAndAlert(userId: string, category: TransactionCategory, month: string, spent: number) {
    const budget = await this.repo.findOne({ where: { userId, category, month } });
    if (!budget) return;
    const percentage = (spent / Number(budget.limitAmount)) * 100;
    if (percentage >= 80) {
      await this.alertQueue.add('budget-alert', {
        userId, category, month,
        spent, limit: budget.limitAmount, percentage: Math.round(percentage),
      }, { attempts: 3, backoff: 5000 });
    }
  }
}

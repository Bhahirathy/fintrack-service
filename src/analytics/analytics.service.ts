import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { Transaction, TransactionType } from '../transactions/transaction.entity';
import { User } from '../users/user.entity';

@Injectable()
export class AnalyticsService {
  private redis: Redis;

  constructor(
    @InjectRepository(Transaction) private txRepo: Repository<Transaction>,
    private config: ConfigService,
  ) {
    this.redis = new Redis({
      host: this.config.get('REDIS_HOST', 'localhost'),
      port: this.config.get<number>('REDIS_PORT', 6379),
    });
  }

  private cacheKey(userId: string, month: string) {
    return `analytics:${userId}:${month}`;
  }

  async getMonthlyAnalytics(user: User, month: string) {
    const key = this.cacheKey(user.id, month);

    // Try cache first
    const cached = await this.redis.get(key);
    if (cached) return { ...JSON.parse(cached), fromCache: true };

    // Compute from DB
    const data = await this.computeAnalytics(user.id, month);

    // Cache for 10 minutes
    await this.redis.setex(key, 600, JSON.stringify(data));
    return { ...data, fromCache: false };
  }

  async invalidateCache(userId: string, month: string) {
    await this.redis.del(this.cacheKey(userId, month));
  }

  private async computeAnalytics(userId: string, month: string) {
    const txs = await this.txRepo
      .createQueryBuilder('tx')
      .where('tx.userId = :userId', { userId })
      .andWhere("TO_CHAR(tx.date, 'YYYY-MM') = :month", { month })
      .getMany();

    const totalIncome = txs.filter(t => t.type === TransactionType.INCOME).reduce((s, t) => s + Number(t.amount), 0);
    const totalExpense = txs.filter(t => t.type === TransactionType.EXPENSE).reduce((s, t) => s + Number(t.amount), 0);

    const byCategory: Record<string, number> = {};
    txs.filter(t => t.type === TransactionType.EXPENSE).forEach(t => {
      byCategory[t.category] = (byCategory[t.category] || 0) + Number(t.amount);
    });

    const dailyTrend: Record<string, { income: number; expense: number }> = {};
    txs.forEach(t => {
      const day = t.date;
      if (!dailyTrend[day]) dailyTrend[day] = { income: 0, expense: 0 };
      dailyTrend[day][t.type] += Number(t.amount);
    });

    return {
      month, totalIncome, totalExpense,
      netSavings: totalIncome - totalExpense,
      transactionCount: txs.length,
      byCategory,
      dailyTrend: Object.entries(dailyTrend)
        .map(([date, vals]) => ({ date, ...vals }))
        .sort((a, b) => a.date.localeCompare(b.date)),
    };
  }

  async getYearlySummary(user: User, year: string) {
    const result = await this.txRepo
      .createQueryBuilder('tx')
      .select("TO_CHAR(tx.date, 'MM') as month")
      .addSelect("SUM(CASE WHEN tx.type = 'income' THEN tx.amount ELSE 0 END)", 'income')
      .addSelect("SUM(CASE WHEN tx.type = 'expense' THEN tx.amount ELSE 0 END)", 'expense')
      .where('tx.userId = :userId', { userId: user.id })
      .andWhere("TO_CHAR(tx.date, 'YYYY') = :year", { year })
      .groupBy("TO_CHAR(tx.date, 'MM')")
      .orderBy("TO_CHAR(tx.date, 'MM')", 'ASC')
      .getRawMany();

    return result.map(r => ({
      month: r.month,
      income: Number(r.income),
      expense: Number(r.expense),
      savings: Number(r.income) - Number(r.expense),
    }));
  }
}

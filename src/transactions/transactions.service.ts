import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from './transaction.entity';
import { CreateTransactionDto, TransactionFilterDto } from './transaction.dto';
import { User, UserRole } from '../users/user.entity';

@Injectable()
export class TransactionsService {
  constructor(@InjectRepository(Transaction) private repo: Repository<Transaction>) {}

  async create(dto: CreateTransactionDto, user: User): Promise<Transaction> {
    const tx = this.repo.create({ ...dto, userId: user.id });
    return this.repo.save(tx);
  }

  async findAll(user: User, filter: TransactionFilterDto) {
    const { type, category, month, page = 1, limit = 10 } = filter;
    const qb = this.repo.createQueryBuilder('tx');

    // Admin sees all, users see only their own
    if (user.role !== UserRole.ADMIN) {
      qb.where('tx.userId = :userId', { userId: user.id });
    }

    if (type) qb.andWhere('tx.type = :type', { type });
    if (category) qb.andWhere('tx.category = :category', { category });
    if (month) {
      qb.andWhere("TO_CHAR(tx.date, 'YYYY-MM') = :month", { month });
    }

    qb.orderBy('tx.date', 'DESC').addOrderBy('tx.createdAt', 'DESC');
    qb.skip((page - 1) * limit).take(limit);

    const [data, total] = await qb.getManyAndCount();
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string, user: User): Promise<Transaction> {
    const tx = await this.repo.findOne({ where: { id } });
    if (!tx) throw new NotFoundException('Transaction not found');
    if (user.role !== UserRole.ADMIN && tx.userId !== user.id) throw new ForbiddenException();
    return tx;
  }

  async update(id: string, dto: Partial<CreateTransactionDto>, user: User): Promise<Transaction> {
    const tx = await this.findOne(id, user);
    Object.assign(tx, dto);
    return this.repo.save(tx);
  }

  async remove(id: string, user: User): Promise<void> {
    const tx = await this.findOne(id, user);
    await this.repo.remove(tx);
  }

  async findForExport(userId: string, month?: string): Promise<Transaction[]> {
    const qb = this.repo.createQueryBuilder('tx').where('tx.userId = :userId', { userId });
    if (month) qb.andWhere("TO_CHAR(tx.date, 'YYYY-MM') = :month", { month });
    return qb.orderBy('tx.date', 'DESC').getMany();
  }
}

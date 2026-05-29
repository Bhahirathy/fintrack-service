import { Processor, Process } from '@nestjs/bull';
import { Job } from 'bull';
import { Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from '../notifications/notification.entity';

@Processor('budget-alerts')
export class BudgetAlertsProcessor {
  private readonly logger = new Logger(BudgetAlertsProcessor.name);

  constructor(
    @InjectRepository(Notification) private notifRepo: Repository<Notification>,
  ) {}

  @Process('budget-alert')
  async handleAlert(job: Job) {
    const { userId, category, month, spent, limit, percentage } = job.data;
    this.logger.log(`Budget alert: ${category} at ${percentage}% for user ${userId}`);

    const message = percentage >= 100
      ? `⚠️ Budget exceeded! You've spent ₹${spent} on ${category} (limit: ₹${limit}) in ${month}.`
      : `🔔 Budget warning: ${percentage}% used for ${category}. Spent ₹${spent} of ₹${limit} in ${month}.`;

    const notif = this.notifRepo.create({ userId, message, type: 'budget_alert' });
    await this.notifRepo.save(notif);
  }
}

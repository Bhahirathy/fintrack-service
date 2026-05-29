import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { Budget } from './budget.entity';
import { BudgetsService } from './budgets.service';
import { BudgetsController } from './budgets.controller';
import { BudgetAlertsProcessor } from './budget-alerts.processor';
import { Notification } from '../notifications/notification.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Budget, Notification]),
    BullModule.registerQueue({ name: 'budget-alerts' }),
  ],
  providers: [BudgetsService, BudgetAlertsProcessor],
  controllers: [BudgetsController],
  exports: [BudgetsService],
})
export class BudgetsModule {}

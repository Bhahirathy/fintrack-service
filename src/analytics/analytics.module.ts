import { Controller, Get, Query, UseGuards, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/user.entity';
import { Transaction } from '../transactions/transaction.entity';

@ApiTags('Analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('analytics')
export class AnalyticsController {
  constructor(private service: AnalyticsService) {}

  @Get('monthly')
  @ApiOperation({ summary: 'Get monthly analytics (Redis cached)' })
  monthly(@CurrentUser() user: User, @Query('month') month: string) {
    const m = month || new Date().toISOString().slice(0, 7);
    return this.service.getMonthlyAnalytics(user, m);
  }

  @Get('yearly')
  @ApiOperation({ summary: 'Get yearly income/expense summary' })
  yearly(@CurrentUser() user: User, @Query('year') year: string) {
    const y = year || new Date().getFullYear().toString();
    return this.service.getYearlySummary(user, y);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Transaction])],
  providers: [AnalyticsService],
  controllers: [AnalyticsController],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}

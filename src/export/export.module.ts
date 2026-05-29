import { Controller, Get, Query, UseGuards, Res, Module } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { Response } from 'express';
import { ExportService } from './export.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/user.entity';
import { TransactionsModule } from '../transactions/transactions.module';

@ApiTags('Export')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('export')
export class ExportController {
  constructor(private service: ExportService) {}

  @Get('csv')
  @ApiOperation({ summary: 'Export transactions as CSV' })
  async csv(@CurrentUser() user: User, @Query('month') month: string, @Res() res: Response) {
    const csv = await this.service.exportCsv(user.id, month);
    const filename = `fintrack-${month || 'all'}.csv`;
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  }

  @Get('json')
  @ApiOperation({ summary: 'Export transactions as JSON with summary' })
  json(@CurrentUser() user: User, @Query('month') month: string) {
    return this.service.exportJson(user.id, month);
  }
}

@Module({
  imports: [TransactionsModule],
  providers: [ExportService],
  controllers: [ExportController],
})
export class ExportModule {}

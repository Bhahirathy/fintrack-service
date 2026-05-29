import { Injectable } from '@nestjs/common';
import { TransactionsService } from '../transactions/transactions.service';

@Injectable()
export class ExportService {
  constructor(private txService: TransactionsService) {}

  async exportCsv(userId: string, month?: string): Promise<string> {
    const transactions = await this.txService.findForExport(userId, month);

    const headers = ['Date', 'Type', 'Category', 'Description', 'Amount', 'Note'];
    const rows = transactions.map(t => [
      t.date, t.type, t.category, `"${t.description}"`, t.amount, t.note || '',
    ]);

    return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  }

  async exportJson(userId: string, month?: string) {
    const transactions = await this.txService.findForExport(userId, month);
    const totalIncome = transactions.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
    const totalExpense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
    return {
      exportedAt: new Date().toISOString(),
      month: month || 'all',
      summary: { totalIncome, totalExpense, netSavings: totalIncome - totalExpense, count: transactions.length },
      transactions,
    };
  }
}

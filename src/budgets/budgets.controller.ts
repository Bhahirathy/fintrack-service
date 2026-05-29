import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { BudgetsService, CreateBudgetDto } from './budgets.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/user.entity';

@ApiTags('Budgets')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('budgets')
export class BudgetsController {
  constructor(private service: BudgetsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a budget for a category and month' })
  create(@Body() dto: CreateBudgetDto, @CurrentUser() user: User) {
    return this.service.create(dto, user);
  }

  @Get()
  @ApiOperation({ summary: 'Get all budgets, optionally filtered by month' })
  findAll(@CurrentUser() user: User, @Query('month') month?: string) {
    return this.service.findAll(user, month);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update budget limit' })
  update(@Param('id') id: string, @Body('limitAmount') limitAmount: number, @CurrentUser() user: User) {
    return this.service.update(id, limitAmount, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a budget' })
  remove(@Param('id') id: string, @CurrentUser() user: User) {
    return this.service.remove(id, user);
  }
}

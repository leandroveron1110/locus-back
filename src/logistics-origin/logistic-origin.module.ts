import { Module } from '@nestjs/common';
import { LogisticsOriginController } from './controllers/logistics-origin.controller';
import { LogisticsOriginCommand } from './services/commands/logistics-origin.command';
import { LogisticsOriginQuery } from './services/querys/logistics-origin.query';
import { LogisticsOriginAccountService } from './services/commands/logistics-origin-account.service';


@Module({
  controllers: [LogisticsOriginController],
  providers: [
    LogisticsOriginCommand,
    LogisticsOriginQuery,
    LogisticsOriginAccountService
  ],
  exports: [
    LogisticsOriginCommand,
    LogisticsOriginQuery,
    LogisticsOriginAccountService
  ],
})
export class LogisticsOriginModule {}
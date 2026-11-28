import { Module } from '@nestjs/common';
import { LogisticsOriginController } from './controllers/logistics-origin.controller';
import { LogisticsOriginCommand } from './services/commands/logistics-origin.command';
import { LogisticsOriginQuery } from './services/querys/logistics-origin.query';


@Module({
  controllers: [LogisticsOriginController],
  providers: [
    LogisticsOriginCommand,
    LogisticsOriginQuery,
  ],
  exports: [
    LogisticsOriginCommand,
    LogisticsOriginQuery,
  ],
})
export class LogisticsOriginModule {}
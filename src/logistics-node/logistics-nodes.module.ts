import { Module } from '@nestjs/common';

import { LogisticsNodesController } from './controllers/logistics-nodes.controller';
import { LogisticsNodesCommand } from './services/commands/logistics-nodes.command';
import { LogisticsNodesQuery } from './services/queries/logistics-nodes.query';


@Module({
  controllers: [LogisticsNodesController],
  providers: [
    LogisticsNodesCommand,
    LogisticsNodesQuery,
  ],
  exports: [
    LogisticsNodesCommand,
    LogisticsNodesQuery,
  ],
})
export class LogisticsNodesModule {}
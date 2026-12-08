import { forwardRef, Module } from '@nestjs/common';
import { DeliveryCommandsService } from './services/command/delivery-command.service';
import { DeliveryQueriesService } from './services/query/delivery-queries.service';
import { DeliveryCommandsV2Controller } from './controller/delivery-commands-v2.controller';
// import { DeliveryCommandsV2Service } from "./services/command/delivery-command-v2.service";
// import { DeliveryQueriesV2Service } from "./services/query/delivery-queries-v2.service";
import { RealtimeModule } from 'src/realtime/realtime.module';
import { DeliveryCommandOrchestratorModule } from 'src/orchestrators/delivery-command/delivery-command-orchestrator.module';
import { ListActiveCommandsQuery } from './services/query/list-active-commands/list-active-commands.query';
import { ControlNodesController } from './controller/control-nodes.controller';
import { ControlNodesService } from './services/query/control-nodes.service';
import { DeliveryStopsController } from './controller/delivery-command.controller';

@Module({
  controllers: [
    DeliveryCommandsV2Controller,
    ControlNodesController,
    DeliveryStopsController
  ],
  imports: [RealtimeModule, forwardRef(() => DeliveryCommandOrchestratorModule),],
  providers: [
    DeliveryCommandsService,
    DeliveryQueriesService,
    ListActiveCommandsQuery,
    ControlNodesService,
  ],
  exports: [ListActiveCommandsQuery]
})
export class DeliveryCommandModule {}

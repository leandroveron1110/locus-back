import { forwardRef, Module } from '@nestjs/common';

import { DeliveryCommandWorkflow } from './workflows/delivery-command.workflow';
import { PrismaModule } from 'src/prisma/prisma.module';
import { PrismaDeliveryCreationTransaction } from 'src/infrastructure/persistence/prisma/delivery/transactions/prisma-delivery-creation.transaction';
import { PrismaDeliveryAssignmentRepository } from 'src/infrastructure/persistence/prisma/delivery/repositories/prisma-delivery-assignment.repository';
import { AssignDeliveryStopService } from 'src/cores/delivery-assignment-core/public';
import { AssignDeliveryStopOrchestrator } from '../delivery-assignment/assign-delivery-stop.orchestrator';
import { DeliveryStopWorkflow } from '../delivery-stop/delivery-stop';
import { NodeGateway } from 'src/realtime/gatways/node.gateway';
import { RealtimeModule } from 'src/realtime/realtime.module';
import { ListActiveCommandsQuery } from 'src/delivery-command/services/query/list-active-commands/list-active-commands.query';
import { DeliveryCommandModule } from 'src/delivery-command/delivery-command.module';
import { LogisticsOriginGateway } from 'src/realtime/gatways/logistics-origin.gateway';

export const DELIVERY_CREATION_TRANSACTION = Symbol(
  'DELIVERY_CREATION_TRANSACTION',
);

@Module({
  imports: [
    PrismaModule,
    RealtimeModule,
    forwardRef(() => DeliveryCommandModule),
  ],
  providers: [
    PrismaDeliveryCreationTransaction,
    PrismaDeliveryAssignmentRepository,

    {
      provide: AssignDeliveryStopService,
      useFactory: (repository: PrismaDeliveryAssignmentRepository) => {
        return new AssignDeliveryStopService(repository);
      },
      inject: [PrismaDeliveryAssignmentRepository],
    },

    {
      provide: AssignDeliveryStopOrchestrator,
      useFactory: (
        service: AssignDeliveryStopService,
        nodeGateway: NodeGateway,
        logisticsOriginGateway: LogisticsOriginGateway
      ) => {
        return new AssignDeliveryStopOrchestrator(service, nodeGateway, logisticsOriginGateway);
      },
      inject: [AssignDeliveryStopService, NodeGateway, LogisticsOriginGateway],
    },

    {
      provide: DELIVERY_CREATION_TRANSACTION,
      useExisting: PrismaDeliveryCreationTransaction,
    },

    {
      provide: DeliveryCommandWorkflow,
      useFactory: (
        transaction: PrismaDeliveryCreationTransaction,
        nodeGateway: NodeGateway,
        logisticsOriginGateway: LogisticsOriginGateway,
        query: ListActiveCommandsQuery,
      ) => {
        return new DeliveryCommandWorkflow(
          transaction,
          nodeGateway,
          logisticsOriginGateway,
          query,
        );
      },
      inject: [
        PrismaDeliveryCreationTransaction,
        NodeGateway,
        LogisticsOriginGateway,
        ListActiveCommandsQuery,
      ],
    },

    {
      provide: DeliveryStopWorkflow,
      useFactory: (
        t: PrismaDeliveryCreationTransaction,
        nodeGateway: NodeGateway,
        repo: PrismaDeliveryAssignmentRepository,
        logisticsOriginGateway: LogisticsOriginGateway,
      ) => {
        return new DeliveryStopWorkflow(
          t,
          nodeGateway,
          repo,
          logisticsOriginGateway,
        );
      },
      inject: [
        PrismaDeliveryCreationTransaction,
        NodeGateway,
        PrismaDeliveryAssignmentRepository,
        LogisticsOriginGateway,
      ],
    },
  ],
  exports: [
    DeliveryCommandWorkflow,
    AssignDeliveryStopOrchestrator,
    DeliveryStopWorkflow,
  ],
})
export class DeliveryCommandOrchestratorModule {}
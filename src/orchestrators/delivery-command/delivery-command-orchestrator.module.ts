import { Module } from '@nestjs/common';

import { DeliveryCommandWorkflow } from './workflows/delivery-command.workflow';
import { PrismaModule } from 'src/prisma/prisma.module';
import { PrismaDeliveryCreationTransaction } from 'src/infrastructure/persistence/prisma/delivery/transactions/prisma-delivery-creation.transaction';
import { PrismaDeliveryAssignmentRepository } from 'src/infrastructure/persistence/prisma/delivery/repositories/prisma-delivery-assignment.repository';
import { AssignDeliveryStopService } from 'src/cores/delivery-assignment-core/public';
import { AssignDeliveryStopOrchestrator } from '../delivery-assignment/assign-delivery-stop.orchestrator';
import { DeliveryStopWorkflow } from '../delivery-stop/delivery-stop';

export const DELIVERY_CREATION_TRANSACTION = Symbol(
  'DELIVERY_CREATION_TRANSACTION',
);

@Module({
  imports: [PrismaModule],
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
    AssignDeliveryStopOrchestrator,

    {
      provide: DELIVERY_CREATION_TRANSACTION,
      useExisting: PrismaDeliveryCreationTransaction,
    },

    {
      provide: DeliveryCommandWorkflow,
      useFactory: (transaction: PrismaDeliveryCreationTransaction) => {
        return new DeliveryCommandWorkflow(transaction);
      },
      inject: [PrismaDeliveryCreationTransaction],
    },
    {
      provide: DeliveryStopWorkflow,
      useFactory: (t: PrismaDeliveryCreationTransaction) => {
        return new DeliveryStopWorkflow(t);
      },
      inject: [PrismaDeliveryCreationTransaction],
    },
  ],
  exports: [
    DeliveryCommandWorkflow,
    AssignDeliveryStopOrchestrator,
    DeliveryStopWorkflow,
  ],
})
export class DeliveryCommandOrchestratorModule {}

import { Injectable } from '@nestjs/common';


import { PrismaDeliveryCommandRepository } from '../repositories/prisma-delivery-command.repository';
import { PrismaDeliveryStopRepository } from '../repositories/prisma-delivery-stop.repository';
import { DeliveryCreationRepositories, DeliveryCreationTransactionPort } from '../repositories/delivery-creation-transaction.port';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class PrismaDeliveryCreationTransaction
  implements DeliveryCreationTransactionPort
{
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  async execute<T>(
    operation: (
      repositories: DeliveryCreationRepositories,
    ) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(
      async (tx) => {
        const repositories: DeliveryCreationRepositories = {
          commandRepository: new PrismaDeliveryCommandRepository(
            this.prisma,
            tx,
          ),

          stopRepository: new PrismaDeliveryStopRepository(
            this.prisma,
            tx,
          ),
        };

        return operation(repositories);
      },
    );
  }
}
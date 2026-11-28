import { DeliveryCommandRepositoryPort } from "src/cores/delivery-command-core/public";
import { DeliveryStopRepositoryPort } from "src/cores/delivery-stop-core/public";

export interface DeliveryCreationRepositories {
  readonly commandRepository: DeliveryCommandRepositoryPort;
  readonly stopRepository: DeliveryStopRepositoryPort;
}

export interface DeliveryCreationTransactionPort {
  execute<T>(
    operation: (
      repositories: DeliveryCreationRepositories,
    ) => Promise<T>,
  ): Promise<T>;
}
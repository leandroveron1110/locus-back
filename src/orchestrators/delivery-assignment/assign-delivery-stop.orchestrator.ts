import { Injectable } from '@nestjs/common';
import {
  AssignDeliveryStopInput,
  AssignDeliveryStopService,
} from 'src/cores/delivery-assignment-core/public';

@Injectable()
export class AssignDeliveryStopOrchestrator {
  constructor(
    private readonly assignDeliveryStopService: AssignDeliveryStopService,
  ) {}

  async execute(input: AssignDeliveryStopInput) {
    // El Core valida las reglas y ejecuta la asignación.
    // El Orchestrator no duplica esas validaciones.
    const result = await this.assignDeliveryStopService.execute(input);

    if (result.success) {
      return { assignmentId: result.data.signal.assignmentId };
    }
  }
}

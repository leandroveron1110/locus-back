import { Injectable } from '@nestjs/common';
import {
  AssignDeliveryStopInput,
  AssignDeliveryStopService,
} from 'src/cores/delivery-assignment-core/public';
import { AssignDeliveryStopDto } from 'src/delivery-command/dtos/request/assing-delivery-stop.dto';
import { DELIVERY_EVENTS } from 'src/realtime/contracts/realtime-event.contract';
import { NodeGateway } from 'src/realtime/gatways/node.gateway';

@Injectable()
export class AssignDeliveryStopOrchestrator {
  constructor(
    private readonly assignDeliveryStopService: AssignDeliveryStopService,
    private readonly nodeGateway: NodeGateway,
  ) {}

  async execute(input: AssignDeliveryStopDto) {
    // El Core valida las reglas y ejecuta la asignación.
    // El Orchestrator no duplica esas validaciones.
    const result = await this.assignDeliveryStopService.execute({
      assignedById: "",
      assignedByType: "COURIER",
      courierId: input.courierId,
      deliveryCompanyId: input.deliveryCompanyId,
      stopId: input.stopId
    });

    if (result.success) {
      this.nodeGateway.emitToNode(input.nodeId,  DELIVERY_EVENTS.DELIVERY_COMMAND_ASSIGNED, {
        assignmentId: result.data.signal.assignmentId,
        stopId: result.data.signal.stopId,
        courierId: result.data.signal.courierId,
      });
      return { assignmentId: result.data.signal.assignmentId };
    }
  }
}

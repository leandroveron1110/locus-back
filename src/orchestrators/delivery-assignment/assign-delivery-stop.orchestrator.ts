import { Injectable } from '@nestjs/common';
import {
  AssignDeliveryStopInput,
  AssignDeliveryStopService,
} from 'src/cores/delivery-assignment-core/public';
import { AssignDeliveryStopDto } from 'src/delivery-command/dtos/request/assing-delivery-stop.dto';
import {
  DELIVERY_EVENTS,
  LOGISTICS_ORIGIN_EVENTS,
} from 'src/realtime/contracts/realtime-event.contract';
import { LogisticsOriginGateway } from 'src/realtime/gatways/logistics-origin.gateway';
import { NodeGateway } from 'src/realtime/gatways/node.gateway';

@Injectable()
export class AssignDeliveryStopOrchestrator {
  constructor(
    private readonly assignDeliveryStopService: AssignDeliveryStopService,
    private readonly nodeGateway: NodeGateway,
    private readonly logisticsOriginGateway: LogisticsOriginGateway,
  ) {}

  async execute(input: AssignDeliveryStopDto) {
    // El Core valida las reglas y ejecuta la asignación.
    // El Orchestrator no duplica esas validaciones.
    const result = await this.assignDeliveryStopService.execute({
      assignedById: '',
      assignedByType: 'COURIER',
      courierId: input.courierId,
      deliveryCompanyId: input.deliveryCompanyId,
      stopId: input.stopId,
    });

    if (result.success) {
      this.nodeGateway.emitToNode(
        input.nodeId,
        DELIVERY_EVENTS.DELIVERY_COMMAND_ASSIGNED,
        {
          assignmentId: result.data.signal.assignmentId,
          stopId: result.data.signal.stopId,
          courierId: result.data.signal.courierId,
        },
      );
      if (result.data.signal.logisticsOriginId) {
        this.logisticsOriginGateway.emitToLogisticsOrigin(
          result.data.signal.logisticsOriginId,
          LOGISTICS_ORIGIN_EVENTS.STOP_STATUS_UPDATED_ASSING,
          {
          stopId: result.data.signal.stopId,
          commandId: result.data.signal.commandId,
          courierNumber: result.data.signal.courierNumber,
          fullName: result.data.signal.fullName,
          courierId: result.data.signal.courierId,
          phone: result.data.signal.phone

        }
        );
      }
      return { assignmentId: result.data.signal.assignmentId };
    }
  }
}

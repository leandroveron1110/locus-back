
import { Injectable } from "@nestjs/common";
import { AssignDeliveryStopInput, AssignDeliveryStopService } from "src/cores/delivery-assignment-core/public";

@Injectable()
export class AssignDeliveryStopOrchestrator {
  constructor(
    private readonly assignDeliveryStopService: AssignDeliveryStopService,
  ) {}

  async execute(input: AssignDeliveryStopInput) {
    // El Core valida las reglas y ejecuta la asignación.
    // El Orchestrator no duplica esas validaciones.
    const result = await this.assignDeliveryStopService.execute(input);

    // Por ahora no hay otra capacidad que coordinar.
    // Conservamos el resultado para que la capa de entrada
    // pueda responder con el resultado y su Signal.
    return result;
  }
}

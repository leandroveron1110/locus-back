import { CommandByOrderId } from "../../public";

export interface CancelationPlan {
  commandIds: string[];
  stopIds: string[];
}

export function ValidateCancelationForBusiness(
  commands: CommandByOrderId[],
): CancelationPlan {
  const commandIds = new Set<string>();
  const stopIds = new Set<string>();

  for (const command of commands) {
    commandIds.add(command.id);

    for (const stop of command.stops) {
      if (stop.status !== "CANCELLED" && stop.status !== "DELIVERED") {
        stopIds.add(stop.id);
      }
    }
  }

  return {
    commandIds: Array.from(commandIds),
    stopIds: Array.from(stopIds),
  };
}
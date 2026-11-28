import {
  BusinessCommandStatus,
  LogisticsCommandStatus,
} from '../enums/delivery-command.enums';

export type CommandStatusRuleFailure =
  | 'COMMAND_STATUS_UNCHANGED'
  | 'COMMAND_ALREADY_FINALIZED'
  | 'BUSINESS_STATUS_UNCHANGED'
  | 'BUSINESS_COMMAND_ALREADY_FINALIZED';

export type CommandStatusValidationResult =
  | {
      success: true;
    }
  | {
      success: false;
      reason: CommandStatusRuleFailure;
      message: string;
    };

export class CommandStatusRule {
  static validateLogisticsTransition(
    current: LogisticsCommandStatus,
    next: LogisticsCommandStatus,
  ): CommandStatusValidationResult {
    if (current === next) {
      return {
        success: false,
        reason: 'COMMAND_STATUS_UNCHANGED',
        message: 'La solicitud ya tiene ese estado.',
      };
    }

    const terminalStatuses: LogisticsCommandStatus[] = [
      LogisticsCommandStatus.COMPLETED,
      LogisticsCommandStatus.REJECTED,
      LogisticsCommandStatus.CANCELLED,
    ];

    if (terminalStatuses.includes(current)) {
      return {
        success: false,
        reason: 'COMMAND_ALREADY_FINALIZED',
        message: 'No se puede modificar una solicitud finalizada.',
      };
    }

    return { success: true };
  }

  static validateBusinessTransition(
    current: BusinessCommandStatus | null,
    next: BusinessCommandStatus,
  ): CommandStatusValidationResult {
    if (current === next) {
      return {
        success: false,
        reason: 'BUSINESS_STATUS_UNCHANGED',
        message: 'La solicitud ya tiene ese estado comercial.',
      };
    }

    const terminalStatuses: BusinessCommandStatus[] = [
      BusinessCommandStatus.COMPLETED,
      BusinessCommandStatus.CANCELLED,
    ];

    if (current !== null && terminalStatuses.includes(current)) {
      return {
        success: false,
        reason: 'BUSINESS_COMMAND_ALREADY_FINALIZED',
        message:
          'No se puede modificar el estado de una solicitud comercial finalizada.',
      };
    }

    return { success: true };
  }
}

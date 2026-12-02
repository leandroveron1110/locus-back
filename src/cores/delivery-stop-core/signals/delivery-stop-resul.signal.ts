import { ErrorCodes } from '../domain/enums/error.enum';

export type DeliveryStopResult<T> =
  | {
      readonly success: true;
      readonly data: {
        readonly signal: T;
      };
    }
  | {
      readonly success: false;
      readonly reason: ErrorCodes;
    };
    

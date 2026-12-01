
import {
  Controller,
  Patch,
  Param,
  Body,
} from '@nestjs/common';

import { Public } from 'src/auth/decorators/public.decorator';
import { DeliveryStopWorkflow } from 'src/orchestrators/delivery-stop/delivery-stop';

import {
  DeliverDeliveryStopInput,
  UpdateDeliveryStopDestinationInput,
} from 'src/cores/delivery-stop-core/public';
import { FailDeliveryStopInput } from 'src/cores/delivery-stop-core/inputs/stauts/fail-delivery-stop.input';

@Controller('delivery-stop')
export class DeliveryStopsController {
  constructor(
    private readonly deliveryStop: DeliveryStopWorkflow,
  ) {}

  // --------------------------------------------------
  // ACCEPT
  // --------------------------------------------------

  @Patch(':id/base/accept/:stopId')
  @Public()
  baseAcceptDispatch(
    @Param('id') id: string,
    @Param('stopId') stopId: string,
  ) {
    return this.deliveryStop.accept({
      deliveryCompanyId: id,
      stopId,
    });
  }

  // --------------------------------------------------
  // REJECT
  // --------------------------------------------------

  @Patch(':id/base/reject/:stopId')
  @Public()
  baseRejectDispatch(
    @Param('id') id: string,
    @Param('stopId') stopId: string,
  ) {
    return this.deliveryStop.reject({
      deliveryCompanyId: id,
      stopId,
    });
  }

  // --------------------------------------------------
  // PICKUP
  // --------------------------------------------------

  @Patch(':id/base/pickup/:stopId')
  @Public()
  basePickupDispatch(
    @Param('id') id: string,
    @Param('stopId') stopId: string,
  ) {
    return this.deliveryStop.pickup({
      deliveryCompanyId: id,
      stopId,
    });
  }

  @Patch('destination')
  @Public()
  updateDeliveryStopDestination(
    @Body() payload: UpdateDeliveryStopDestinationInput,
  ) {
    return this.deliveryStop.updateDeliveryStopDestination(payload);
  }

  // --------------------------------------------------
  // DELIVER
  // --------------------------------------------------

  @Patch('base/completed')
  @Public()
  baseSetCompleted(
    @Body() dto: DeliverDeliveryStopInput,
  ) {
    return this.deliveryStop.completed(dto);
  }

  // --------------------------------------------------
  // FAIL
  // --------------------------------------------------

  @Patch('base/failed')
  @Public()
  baseSetFailed(
    @Body() dto: FailDeliveryStopInput,
  ) {
    return this.deliveryStop.fail(dto);
  }

  // --------------------------------------------------
  // CANCEL
  // --------------------------------------------------

  @Patch(':id/base/cancel/:stopId')
  @Public()
  baseCancelDispatch(
    @Param('id') id: string,
    @Param('stopId') stopId: string,
  ) {
    return this.deliveryStop.cancel({
      deliveryCompanyId: id,
      stopId,
    });
  }
}

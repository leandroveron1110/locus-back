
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
import { UpdateDeliveryStopDestinationDto } from 'src/orchestrators/delivery-stop/dto/update-delivery-stop-destination.input';

@Controller('delivery-stop')
export class DeliveryStopsController {
  constructor(
    private readonly deliveryStop: DeliveryStopWorkflow,
  ) {}

  // --------------------------------------------------
  // ACCEPT
  // --------------------------------------------------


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
    @Body() payload: UpdateDeliveryStopDestinationDto,
  ) {
    const deliveryCompanyId = process.env.DELIVERY_COMPANY_ID;

      if(deliveryCompanyId) {
        payload.deliveryCompanyId = deliveryCompanyId;
        return this.deliveryStop.updateDeliveryStopDestination(payload);
      }
  }

  // --------------------------------------------------
  // DELIVER
  // --------------------------------------------------

  @Patch('base/completed')
  @Public()
  baseSetCompleted(
    @Body() dto: DeliverDeliveryStopInput,
  ) {
    const deliveryCompanyId = process.env.DELIVERY_COMPANY_ID;

      if(deliveryCompanyId) {
        dto.deliveryCompanyId = deliveryCompanyId
        return this.deliveryStop.completed(dto);
      }
  }

  // --------------------------------------------------
  // FAIL
  // --------------------------------------------------

  @Patch('base/failed')
  @Public()
  baseSetFailed(
    @Body() dto: FailDeliveryStopInput,
  ) {
          const deliveryCompanyId = process.env.DELIVERY_COMPANY_ID;

      if(deliveryCompanyId) {
        dto.deliveryCompanyId =  deliveryCompanyId;
        return this.deliveryStop.fail(dto);

      }
  }

  // --------------------------------------------------
  // CANCEL
  // --------------------------------------------------

  @Patch('cancel/:stopId')
  @Public()
  baseCancelDispatch(
    @Param('stopId') stopId: string,
  ) {
      const deliveryCompanyId = process.env.DELIVERY_COMPANY_ID;

      if(deliveryCompanyId) {
        return this.deliveryStop.cancel({
          deliveryCompanyId: deliveryCompanyId,
          stopId,
        });
      }
    }
}

// delivery-commands.controller.ts
import {
  Controller,
  Post,
  Body,
  Patch,
  Param,
  Get,
  Query,
  Delete,
  DefaultValuePipe,
  ParseIntPipe,
} from '@nestjs/common';
import { DeliveryCommandStatusX, DeliveryCommandTypeX } from '@prisma/client';
import { DeliveryCommandsService } from '../services/command/delivery-command.service';
import { DeliveryQueriesService } from '../services/query/delivery-queries.service';
import {
  CreateDeliveryCommandDto,
  FindDeliveryCommandsDto,
} from '../dtos/request/create-delivery-command.dto';
import { Public } from 'src/auth/decorators/public.decorator';
import { DeliveryStopWorkflow } from 'src/orchestrators/delivery-stop/delivery-stop';
import { DeliverDeliveryStopInput } from 'src/cores/delivery-stop-core/public';

@Controller('delivery-stop')
export class DeliveryCommandsController {
  constructor(private readonly deliveryStop: DeliveryStopWorkflow) {}

  // la mensajeria acepta el vaije
  @Patch(':id/base/accept/idDeliveryStop')
  @Public()
  baseAcceptDispatch(
    @Param('id') id: string,
    @Param('idDeliveryStop') stopId: string,
  ) {
    return this.deliveryStop.accept({
      deliveryCompanyId: id,
      stopId: stopId,
    });
  }

  @Patch('base/in-completed')
  @Public()
  baseSetComplet(@Body() dto: DeliverDeliveryStopInput) {
    return this.deliveryStop.completed(dto);
  }
}

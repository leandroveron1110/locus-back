import { Controller, Get, Param, Query, Req } from '@nestjs/common';
import { ControlNodesService } from '../services/query/control-nodes.service';
import { Public } from 'src/auth/decorators/public.decorator';


@Controller('logistics/control-nodes')
export class ControlNodesController {
  constructor(private readonly controlNodesService: ControlNodesService) {}

  @Get(':deliveryCompanyId')
  @Public()
  async getControlNodes(@Param('deliveryCompanyId') deliveryCompanyId: string) {
    return this.controlNodesService.getControlNodes(deliveryCompanyId);
  }
}

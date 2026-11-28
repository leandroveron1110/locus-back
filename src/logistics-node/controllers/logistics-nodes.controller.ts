import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { CreateLogisticsNodeDto } from '../dto/create-logistics-node.dto';
import { UpdateLogisticsNodeDto } from '../dto/update-logistics-node.dto';
import { LogisticsNodesCommand } from '../services/commands/logistics-nodes.command';
import { LogisticsNodesQuery } from '../services/queries/logistics-nodes.query';
import { Public } from 'src/auth/decorators/public.decorator';

@Controller('logistics-nodes')
export class LogisticsNodesController {
  constructor(
    private readonly command: LogisticsNodesCommand,
    private readonly query: LogisticsNodesQuery,
  ) {}

  @Post()
  @Public()
  create(@Body() dto: CreateLogisticsNodeDto) {
    return this.command.create(dto);
  }

  @Get('manifest')
  @Public()
  manifest(@Query('activeOnly') activeOnly?: string) {
    return this.query.manifest(activeOnly !== 'false');
  }

  @Get('sync')
  @Public()
  sync(@Query('activeOnly') activeOnly?: string) {
    return this.query.syncPayload(activeOnly !== 'false');
  }

  @Get()
  @Public()
  findAll(@Query('activeOnly') activeOnly?: string) {
    return this.query.findAll(activeOnly === 'true');
  }

  @Get(':id')
  @Public()
  findById(@Param('id', ParseUUIDPipe) id: string) {
    return this.query.findById(id);
  }

  @Patch(':id')
  @Public()
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateLogisticsNodeDto,
  ) {
    return this.command.update(id, dto);
  }

  @Delete(':id')
  @Public()
  delete(@Param('id', ParseUUIDPipe) id: string) {
    return this.command.delete(id);
  }
}

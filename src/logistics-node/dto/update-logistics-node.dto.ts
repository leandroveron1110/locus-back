
import { PartialType } from '@nestjs/mapped-types';
import { CreateLogisticsNodeDto } from './create-logistics-node.dto';

export class UpdateLogisticsNodeDto extends PartialType(
  CreateLogisticsNodeDto,
) {}

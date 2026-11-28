import { PartialType } from '@nestjs/mapped-types';
import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class CreateLogisticsOriginDto {
  @IsString()
  deliveryCompanyId: string
  @IsOptional() @IsString()
  businessId?: string | null;

  @IsString() @IsNotEmpty()
  name: string;

  @IsOptional() @IsString()
  phone?: string | null;

  @IsString() @IsNotEmpty()
  address: string;

  @IsNumber() @Min(-90) @Max(90)
  latitude: number;

  @IsNumber() @Min(-180) @Max(180)
  longitude: number;

  @IsOptional() @IsString()
  defaultNotes?: string | null;

  @IsOptional()
  nodeId?: string | null;   // se persiste como logisticsNodeId
}

export class UpdateLogisticsOriginDto extends PartialType(CreateLogisticsOriginDto) {
  @IsOptional() @IsBoolean()
  isActive?: boolean;
}

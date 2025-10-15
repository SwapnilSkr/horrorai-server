import {
  IsArray,
  IsOptional,
  IsString,
  IsNumber,
  IsObject,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { SceneConfig } from '../types/composting.types';

export class ComposeVideoDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SceneConfig)
  scenes: SceneConfig[];

  @IsOptional()
  @IsString()
  backgroundAudioUrl?: string;

  @IsOptional()
  @IsObject()
  resolution?: { width: number; height: number };

  @IsOptional()
  @IsNumber()
  fps?: number;
}

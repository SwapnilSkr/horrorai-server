import { IsNumber, IsString, IsOptional, IsIn } from 'class-validator';

export class SceneConfig {
  @IsNumber()
  scene: number;

  @IsString()
  @IsIn(['static', 'video'])
  type: 'static' | 'video';

  @IsString()
  assetPath: string;

  @IsNumber()
  duration: number;

  @IsString()
  description: string;

  @IsOptional()
  @IsString()
  effect?: string;

  @IsOptional()
  @IsString()
  @IsIn(['fade', 'crossfade', 'glitch', 'none'])
  transition?: 'fade' | 'crossfade' | 'glitch' | 'none';

  @IsOptional()
  @IsString()
  audioPath?: string;
}

export interface CompositionOptions {
  outputPath: string;
  scenes: SceneConfig[];
  backgroundAudio?: string;
  resolution?: { width: number; height: number };
  fps?: number;
}

export interface VideoMetadata {
  format?: {
    duration?: string;
    size?: string;
    bit_rate?: string;
  };
  streams?: Array<{
    codec_type?: string;
    codec_name?: string;
    width?: number;
    height?: number;
    duration?: string;
  }>;
}

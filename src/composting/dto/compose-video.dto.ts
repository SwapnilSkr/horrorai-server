import { SceneConfig } from '../types/composting.types';

export class ComposeVideoDto {
  scenes: SceneConfig[];
  backgroundAudioUrl?: string;
  resolution?: { width: number; height: number };
  fps?: number;
}

export interface SceneConfig {
  scene: number;
  type: 'static' | 'video';
  assetPath: string;
  duration: number;
  description: string;
  effect?: string;
  transition?: 'fade' | 'crossfade' | 'glitch' | 'none';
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

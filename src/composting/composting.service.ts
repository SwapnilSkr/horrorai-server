import { Injectable, Logger } from '@nestjs/common';
import * as path from 'path';
import * as fs from 'fs/promises';
import { createCanvas, loadImage } from 'canvas';
import type { CanvasRenderingContext2D, Image } from 'canvas';
import { spawn } from 'child_process';
import {
  SceneConfig,
  CompositionOptions,
  VideoMetadata,
} from './types/composting.types';
import ffmpegPathInstaller from '@ffmpeg-installer/ffmpeg';
import ffprobePathInstaller from '@ffprobe-installer/ffprobe';

const ffmpegPath = ffmpegPathInstaller.path;
const ffprobePath = ffprobePathInstaller.path;

@Injectable()
export class CompostingService {
  private readonly logger = new Logger(CompostingService.name);
  private readonly tempDir = path.join(process.cwd(), 'temp');
  private readonly framesDir = path.join(this.tempDir, 'frames');

  constructor() {
    void this.ensureTempDirectories();
  }

  private async ensureTempDirectories() {
    await fs.mkdir(this.tempDir, { recursive: true });
    await fs.mkdir(this.framesDir, { recursive: true });
  }

  private runFfmpegCommand(args: string[]): Promise<void> {
    return new Promise((resolve, reject) => {
      const command = ffmpegPath;

      this.logger.log(`Running ffmpeg command: ${command} ${args.join(' ')}`);

      const child = spawn(command, args);

      let errorOutput = '';

      child.stderr.on('data', (data: Buffer) => {
        const message = data.toString();
        errorOutput += message;
      });

      child.on('close', (code: number) => {
        if (code === 0) {
          resolve();
        } else {
          this.logger.error(
            `FFmpeg command failed with code ${code}: ${errorOutput}`,
          );
          reject(
            new Error(
              `FFmpeg command failed with code ${code}: ${errorOutput}`,
            ),
          );
        }
      });

      child.on('error', (error: Error) => {
        this.logger.error(`FFmpeg command failed: ${error.message}`);
        reject(error);
      });
    });
  }

  async composeVideo(options: CompositionOptions): Promise<string> {
    this.logger.log('Starting video composition...');

    const {
      scenes,
      outputPath,
      resolution = { width: 1920, height: 1080 },
      fps = 30,
    } = options;

    try {
      const processedScenes: string[] = [];

      for (const scene of scenes) {
        const processedPath = await this.processScene(scene, resolution, fps);
        processedScenes.push(processedPath);
      }

      const concatFilePath = path.join(this.tempDir, 'concat_list.txt');
      await this.createConcatFile(processedScenes, concatFilePath);

      const concatenatedPath = path.join(this.tempDir, 'concatenated.mp4');
      await this.concatenateScenes(concatFilePath, concatenatedPath);

      if (options.backgroundAudio) {
        await this.addBackgroundAudio(
          concatenatedPath,
          options.backgroundAudio,
          outputPath,
        );
      } else {
        await fs.rename(concatenatedPath, outputPath);
      }

      await this.cleanup(
        processedScenes.concat([concatFilePath, concatenatedPath]),
      );

      this.logger.log(`Video composition complete: ${outputPath}`);
      return outputPath;
    } catch (error) {
      this.logger.error('Video composition failed:', error);
      throw error;
    }
  }

  private async processScene(
    scene: SceneConfig,
    resolution: { width: number; height: number },
    fps: number,
  ): Promise<string> {
    const outputPath = path.join(
      this.tempDir,
      `scene_${scene.scene}_processed.mp4`,
    );

    if (scene.type === 'static') {
      await this.createVideoFromImage(scene, outputPath, resolution, fps);
    } else {
      await this.applyVideoEffects(scene, outputPath, resolution);
    }

    return outputPath;
  }

  private async createVideoFromImage(
    scene: SceneConfig,
    outputPath: string,
    resolution: { width: number; height: number },
    fps: number,
  ): Promise<void> {
    this.logger.log(`Processing static image scene ${scene.scene}...`);

    const frameCount = Math.floor(scene.duration * fps);
    const sceneFramesDir = path.join(this.framesDir, `scene_${scene.scene}`);
    await fs.mkdir(sceneFramesDir, { recursive: true });

    await this.generateKenBurnsFrames(
      scene.assetPath,
      sceneFramesDir,
      frameCount,
      resolution,
    );

    await this.framesToVideo(sceneFramesDir, outputPath, fps, scene);
  }

  private async generateKenBurnsFrames(
    imagePath: string,
    outputDir: string,
    frameCount: number,
    resolution: { width: number; height: number },
  ): Promise<void> {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call
    const image = (await loadImage(imagePath)) as Image;
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call
    const canvas = createCanvas(resolution.width, resolution.height);
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
    const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;

    const startScale = 1.0;
    const endScale = 1.3;
    const startX = 0;
    const startY = 0;

    for (let i = 0; i < frameCount; i++) {
      const progress = i / frameCount;
      const scale = startScale + (endScale - startScale) * progress;

      const scaledWidth = resolution.width * scale;
      const scaledHeight = resolution.height * scale;
      const x = startX - (scaledWidth - resolution.width) / 2;
      const y = startY - (scaledHeight - resolution.height) / 2;

      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      ctx.fillStyle = '#000000';
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
      ctx.fillRect(0, 0, resolution.width, resolution.height);

      // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
      ctx.drawImage(image, x, y, scaledWidth, scaledHeight);

      const framePath = path.join(
        outputDir,
        `frame_${String(i).padStart(4, '0')}.png`,
      );
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
      const buffer = canvas.toBuffer('image/png');
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      await fs.writeFile(framePath, buffer);
    }
  }

  private framesToVideo(
    framesDir: string,
    outputPath: string,
    fps: number,
    scene: SceneConfig,
  ): Promise<void> {
    const framePattern = path
      .join(framesDir, 'frame_%04d.png')
      .replace(/\\/g, '/');
    const filters = this.buildHorrorFilters(scene).join(',');

    const args: string[] = [
      '-framerate',
      `${fps}`,
      '-i',
      framePattern,
      '-c:v',
      'libx264',
      '-vf',
      filters,
      '-pix_fmt',
      'yuv420p',
      '-preset',
      'medium',
      '-crf',
      '23',
      '-t',
      `${scene.duration}`,
      outputPath,
    ];

    return this.runFfmpegCommand(args);
  }

  private applyVideoEffects(
    scene: SceneConfig,
    outputPath: string,
    resolution: { width: number; height: number },
  ): Promise<void> {
    const filters = this.buildHorrorFilters(scene);
    filters.unshift(
      `scale=${resolution.width}:${resolution.height}:force_original_aspect_ratio=decrease,pad=${resolution.width}:${resolution.height}:(ow-iw)/2:(oh-ih)/2`,
    );

    const filterString = filters.join(',');

    const args: string[] = [
      '-i',
      scene.assetPath,

      '-c:v',
      'libx264',
      '-vf',
      filterString,
      '-pix_fmt',
      'yuv420p',
      '-preset',
      'medium',
      '-crf',
      '23',
      '-t',
      `${scene.duration}`,
      outputPath,
    ];

    return this.runFfmpegCommand(args);
  }

  private buildHorrorFilters(scene: SceneConfig): string[] {
    const filters: string[] = [];
    const effect = scene.effect?.toLowerCase() || '';
    const duration = scene.duration;

    filters.push('fade=in:0:30');

    if (effect.includes('glitch')) {
      filters.push('noise=alls=20:allf=t+u');
      filters.push('hue=s=0.5');
    }

    if (effect.includes('flicker')) {
      filters.push('eq=brightness=0.1:contrast=1.2');
    }

    if (effect.includes('dark') || effect.includes('vignette')) {
      filters.push('vignette=PI/4');
    }

    if (effect.includes('desaturate')) {
      filters.push('hue=s=0.5');
      filters.push('colorbalance=rs=-0.3:gs=-0.2:bs=0.3');
    }

    if (effect.includes('grain')) {
      filters.push('noise=alls=10:allf=t');
    }

    if (effect.includes('blur')) {
      filters.push('unsharp=5:5:0.8:3:3:0.4');
    }

    filters.push('eq=contrast=1.1:brightness=-0.05:saturation=0.8');

    filters.push(`fade=out:st=${duration - 1}:d=1`);

    return filters;
  }

  private async createConcatFile(
    scenes: string[],
    outputPath: string,
  ): Promise<void> {
    const content = scenes
      .map((scene) => `file '${scene.replace(/\\/g, '/')}'`)
      .join('\n');
    await fs.writeFile(outputPath, content);
  }

  private concatenateScenes(
    concatFilePath: string,
    outputPath: string,
  ): Promise<void> {
    const args: string[] = [
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      concatFilePath.replace(/\\/g, '/'),
      '-c',
      'copy',
      outputPath,
    ];
    return this.runFfmpegCommand(args);
  }

  private addBackgroundAudio(
    videoPath: string,
    audioPath: string,
    outputPath: string,
  ): Promise<void> {
    const args: string[] = [
      '-i',
      videoPath,
      '-i',
      audioPath,
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      '-map',
      '0:v:0',
      '-map',
      '1:a:0',
      '-shortest',
      outputPath,
    ];
    return this.runFfmpegCommand(args);
  }

  private async cleanup(files: string[]): Promise<void> {
    for (const file of files) {
      try {
        await fs.unlink(file);
      } catch (error: unknown) {
        const errorMessage =
          error instanceof Error ? error.message : String(error);
        this.logger.warn(
          `Failed to delete temp file: ${file} with error: ${errorMessage}`,
        );
      }
    }
  }

  getVideoMetadata(videoPath: string): Promise<VideoMetadata> {
    return new Promise((resolve, reject) => {
      const args = [
        '-v',
        'quiet',
        '-print_format',
        'json',
        '-show_format',
        '-show_streams',
        videoPath,
      ];

      const child = spawn(ffprobePath, args);
      let jsonOutput = '';

      child.stdout.on('data', (data: Buffer) => {
        jsonOutput += data.toString();
      });

      child.on('close', (code: number) => {
        if (code === 0) {
          try {
            resolve(JSON.parse(jsonOutput) as VideoMetadata);
          } catch {
            reject(new Error('Failed to parse ffprobe JSON output.'));
          }
        } else {
          reject(new Error(`ffprobe failed with code ${code}.`));
        }
      });

      child.on('error', (err: Error) => {
        reject(err);
      });
    });
  }
}

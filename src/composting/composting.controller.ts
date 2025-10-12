import { Controller, Post, Body } from '@nestjs/common';
import { CompostingService } from './composting.service';
import * as path from 'path';
import { ComposeVideoDto } from './dto/compose-video.dto';

@Controller('video')
export class CompostingController {
  constructor(private readonly compostingService: CompostingService) {}

  @Post('compose')
  async composeVideo(@Body() dto: ComposeVideoDto) {
    const outputPath = path.join(
      process.cwd(),
      'output',
      `horror_${Date.now()}.mp4`,
    );

    const result = await this.compostingService.composeVideo({
      scenes: dto.scenes,
      backgroundAudio: dto.backgroundAudioUrl,
      outputPath,
      resolution: dto.resolution,
      fps: dto.fps,
    });

    return {
      success: true,
      videoPath: result,
      message: 'Video composed successfully',
    };
  }
}

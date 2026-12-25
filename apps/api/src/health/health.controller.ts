import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Health')
@Controller({ path: 'health', version: '1' })
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Verifica se a API está disponível.' })
  check(): { service: string; status: string; timestamp: string } {
    return {
      service: 'carroemdia-api',
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }
}

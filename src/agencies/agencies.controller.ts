import {
  Body,
  Controller,
  Get,
  Post,
} from '@nestjs/common';

import { AgenciesService } from './agencies.service.js';
import { CreateAgencyDto } from './dto/create-agency.dto.js';

@Controller('agencies')
export class AgenciesController {
  constructor(
    private readonly agenciesService: AgenciesService,
  ) {}

  @Post()
  create(@Body() data: CreateAgencyDto) {
    return this.agenciesService.create(data);
  }

  @Get()
  findAll() {
    return this.agenciesService.findAll();
  }
}
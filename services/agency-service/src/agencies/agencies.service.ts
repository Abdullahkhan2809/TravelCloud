import { PrismaService } from "../prisma/prisma.service.js";
import { Injectable } from "@nestjs/common";
import { CreateAgencyDto } from "./dto/create-agency.dto.js";

@Injectable()
export class AgenciesService {
  constructor(private prisma: PrismaService) {}

  async create(data: CreateAgencyDto) {
    if (!data.contactEmail) {
      throw new Error("contactEmail is required");
    }

    return this.prisma.agency.create({
      data: {
        ...data,
        contactEmail: data.contactEmail,
      },
    });
  }

  async findAll() {
    return this.prisma.agency.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });
  }
}

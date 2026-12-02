import { PrismaService } from "../prisma/prisma.service.js";
import { Injectable , NotFoundException} from "@nestjs/common";
import { CreateAgencyDto } from "./dto/create-agency.dto.js";
import { UpdateAgencyDto } from "./dto/update-agency.dto.js";

@Injectable()
export class AgenciesService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  async getCurrentAgency(tenantId: string) {
    const agency = await this.prisma.agency.findUnique({
      where: {
        id: tenantId,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        contactEmail: true,
        createdAt: true,
      },
    });

    if (!agency) {
      throw new NotFoundException('Agency not found');
    }

    return agency;
  }

  async updateCurrentAgency(
    tenantId: string,
    data: UpdateAgencyDto,
  ) {
    const result = await this.prisma.agency.updateMany({
      where: {
        id: tenantId,
      },
      data,
    });

    if (result.count === 0) {
      throw new NotFoundException('Agency not found');
    }

    return this.getCurrentAgency(tenantId);
  }
}
import { Test, TestingModule } from '@nestjs/testing';
import { FleetServiceService } from './fleet-service.service';

describe('FleetServiceService', () => {
  let service: FleetServiceService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [FleetServiceService],
    }).compile();

    service = module.get<FleetServiceService>(FleetServiceService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

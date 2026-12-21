import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { SubWorkflowTrackingCaseFileService } from './sub-workflow-tracking-case-file.service';
import { SubWorkflowTrackingCaseFile, SubWorkflowValueType } from './entities/sub-workflow-tracking-case-file.entity';
import { SubWorkflowTableChange } from './entities/sub-workflow-table-change.entity';
import { SubWorkflowTable } from '../sub-workflow-tables/entities/sub-workflow-table.entity';
import { SubWorkflowHeader } from '../sub-workflow-tables/entities/sub-workflow-header.entity';
import { CaseFile } from '../case-file/case-file.entity';
import { TrackingHeader } from '../TrackingCaseFile/entities/tracking-header.entity';
import { DocumentsService } from '../document/document.service';
import { OverdueCasesService } from '../overdue-cases/overdue-cases.service';

const TABLE_ID = 31;
const HEADER_ID = 329;
const CASE_FILE_ID = 500;

function CreateRepositoryMock() {
  return {
    findOne: jest.fn().mockResolvedValue(null),
    create: jest.fn((data) => data),
    save: jest.fn((entity) => Promise.resolve({ id: 1, ...entity })),
    update: jest.fn().mockResolvedValue(undefined),
  };
}

// Mimics TypeORM: the trackingTable relation is only populated when requested.
function CreateHeaderRepositoryMock(headerTableId: number) {
  const repository = CreateRepositoryMock();
  repository.findOne.mockImplementation(({ where, relations }) => {
    if (where.id !== HEADER_ID) return Promise.resolve(null);
    const header: Partial<SubWorkflowHeader> = { id: HEADER_ID, headerName: 'Clase' };
    if (relations?.includes('trackingTable')) {
      header.trackingTable = { id: headerTableId } as SubWorkflowTable;
    }
    return Promise.resolve(header);
  });
  return repository;
}

async function BuildService(headerTableId: number) {
  const caseFileRepository = CreateRepositoryMock();
  caseFileRepository.findOne.mockResolvedValue({ id: CASE_FILE_ID, caseNumber: 'EXP-1' });
  const tableRepository = CreateRepositoryMock();
  tableRepository.findOne.mockImplementation(({ where }) =>
    Promise.resolve({ id: where.id, tableName: 'Monitoreo Declaración de uso' }),
  );
  const trackingRepository = CreateRepositoryMock();

  const moduleRef = await Test.createTestingModule({
    providers: [
      SubWorkflowTrackingCaseFileService,
      { provide: getRepositoryToken(SubWorkflowTrackingCaseFile), useValue: trackingRepository },
      { provide: getRepositoryToken(SubWorkflowTable), useValue: tableRepository },
      { provide: getRepositoryToken(SubWorkflowTableChange), useValue: CreateRepositoryMock() },
      { provide: getRepositoryToken(CaseFile), useValue: caseFileRepository },
      { provide: getRepositoryToken(SubWorkflowHeader), useValue: CreateHeaderRepositoryMock(headerTableId) },
      { provide: getRepositoryToken(TrackingHeader), useValue: CreateRepositoryMock() },
      { provide: DocumentsService, useValue: { CreateWithType: jest.fn() } },
      { provide: OverdueCasesService, useValue: { CheckCaseFileOverdue: jest.fn().mockResolvedValue(undefined) } },
      { provide: EventEmitter2, useValue: { emit: jest.fn() } },
    ],
  }).compile();

  return { service: moduleRef.get(SubWorkflowTrackingCaseFileService), trackingRepository };
}

describe('SubWorkflowTrackingCaseFileService.CreateOrUpdateStatus', () => {
  const dto = {
    caseFileId: CASE_FILE_ID,
    trackingTableId: TABLE_ID,
    trackingHeaderId: HEADER_ID,
    valueType: SubWorkflowValueType.TEXT,
    valueText: '35',
  };

  it('saves a value when the header belongs to the table', async () => {
    const { service, trackingRepository } = await BuildService(TABLE_ID);

    await expect(service.CreateOrUpdateStatus(dto as any, 1)).resolves.toBeDefined();
    expect(trackingRepository.save).toHaveBeenCalledTimes(1);
  });

  it('rejects a header that belongs to another table', async () => {
    const { service, trackingRepository } = await BuildService(TABLE_ID + 1);

    await expect(service.CreateOrUpdateStatus(dto as any, 1)).rejects.toThrow(BadRequestException);
    expect(trackingRepository.save).not.toHaveBeenCalled();
  });
});

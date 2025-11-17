import {
  DataSource,
  EntitySubscriberInterface,
  EventSubscriber,
  InsertEvent,
  UpdateEvent,
  EntityManager,
} from 'typeorm';
import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { TrackingCaseFile } from './entities/tracking-case-file.entity';

@Injectable() 
@EventSubscriber()
export class TrackingCaseFileSubscriber
  implements EntitySubscriberInterface<TrackingCaseFile>
{
  private readonly logger = new Logger(TrackingCaseFileSubscriber.name);

  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly dataSource: DataSource, 
  ) {
    dataSource.subscribers.push(this);
    this.logger.log('TrackingCaseFileSubscriber registrado y escuchando...');
  }

  listenTo() {
    return TrackingCaseFile;
  }

  afterInsert(event: InsertEvent<TrackingCaseFile>) {
    this.HandleEvent(event.entity, event.manager);
  }

  afterUpdate(event: UpdateEvent<TrackingCaseFile>) {
    this.HandleEvent(event.databaseEntity, event.manager);
  }

  private async HandleEvent(
    entity: TrackingCaseFile,
    manager: EntityManager,
  ) {
    try {
      if (!entity || !entity.id) {
        this.logger.warn('HandleEvent llamado sin una entidad o ID válido');
        return;
      }

      const trackingRecord = await manager.findOne(TrackingCaseFile, {
        where: { id: entity.id },
        relations: ['trackingHeader', 'caseFile'],
      });

      if (!trackingRecord || !trackingRecord.trackingHeader) {
        this.logger.error(
          `Suscriptor no pudo cargar trackingHeader para el registro ${entity.id}`,
        );
        return;
      }

      const headerName = trackingRecord.trackingHeader.headerName;
      if (!headerName) {
        this.logger.warn(
          `El trackingHeader ${trackingRecord.trackingHeader.id} no tiene headerName, no se emitirá evento.`,
        );
        return;
      }

      const staticEventKey = 'tracking.updated';

      const payload = {
        eventKey: headerName, 
        trackingRecord: trackingRecord,
        caseFile: trackingRecord.caseFile,
        header: trackingRecord.trackingHeader,
      };

      this.eventEmitter.emit(staticEventKey, payload);

      this.logger.log(
        `SUSCRIPTOR emitió: '${staticEventKey}' (Regla: '${payload.eventKey}')`,
      );
    } catch (error) {
      this.logger.error(
        `Error en TrackingCaseFileSubscriber: ${error.message}`,
        error.stack,
      );
    }
  }
}
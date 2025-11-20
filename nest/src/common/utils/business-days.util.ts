import { NonWorkingDay } from '../../modules/non-working-day/non-working-day.entity';

/**
 * Utilidad para calcular días hábiles
 * Considera fines de semana (sábado y domingo) y días no hábiles por autoridad
 */
export class BusinessDaysUtil {
  /**
   * Calcula el número de días hábiles entre dos fechas
   * @param startDate Fecha de inicio
   * @param endDate Fecha de fin
   * @param nonWorkingDays Lista de días no hábiles para la autoridad
   * @returns Número de días hábiles
   */
  static calculateBusinessDays(
    startDate: Date,
    endDate: Date,
    nonWorkingDays: NonWorkingDay[] = [],
  ): number {
    const normalizedDates = this.normalizeDates(startDate, endDate);
    if (!normalizedDates) {
      return 0;
    }

    const { start, end } = normalizedDates;
    const nonWorkingDaysSet = this.createNonWorkingDaysSet(nonWorkingDays);

    return this.countBusinessDaysBetween(start, end, nonWorkingDaysSet);
  }

  /**
   * Normaliza las fechas y valida el rango
   */
  private static normalizeDates(startDate: Date, endDate: Date): { start: Date; end: Date } | null {
    if (!startDate || !endDate) {
      return null;
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    
    start.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);

    if (start > end) {
      return null;
    }

    return { start, end };
  }

  /**
   * Crea un Set de timestamps de días no hábiles para búsqueda rápida
   */
  private static createNonWorkingDaysSet(nonWorkingDays: NonWorkingDay[]): Set<number> {
    return new Set(
      nonWorkingDays.map(day => {
        const date = new Date(day.date);
        date.setHours(0, 0, 0, 0);
        return date.getTime();
      })
    );
  }

  /**
   * Cuenta los días hábiles entre dos fechas
   */
  private static countBusinessDaysBetween(start: Date, end: Date, nonWorkingDaysSet: Set<number>): number {
    let businessDays = 0;
    const currentDate = new Date(start);

    while (currentDate <= end) {
      if (this.isBusinessDayInternal(currentDate, nonWorkingDaysSet)) {
        businessDays++;
      }
      currentDate.setDate(currentDate.getDate() + 1);
    }

    return businessDays;
  }

  /**
   * Verifica internamente si una fecha es día hábil usando un Set de timestamps
   */
  private static isBusinessDayInternal(date: Date, nonWorkingDaysSet: Set<number>): boolean {
    const dayOfWeek = date.getDay();
    const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;
    const dateTime = date.getTime();
    const isNotNonWorkingDay = !nonWorkingDaysSet.has(dateTime);

    return isWeekday && isNotNonWorkingDay;
  }

  /**
   * Calcula la fecha futura agregando días hábiles a una fecha de inicio
   * @param startDate Fecha de inicio
   * @param businessDaysToAdd Número de días hábiles a agregar
   * @param nonWorkingDays Lista de días no hábiles para la autoridad
   * @returns Fecha resultante
   */
  static addBusinessDays(
    startDate: Date,
    businessDaysToAdd: number,
    nonWorkingDays: NonWorkingDay[] = [],
  ): Date {
    if (!startDate || businessDaysToAdd <= 0) {
      return new Date(startDate);
    }

    const result = new Date(startDate);
    result.setHours(0, 0, 0, 0);
    const nonWorkingDaysSet = this.createNonWorkingDaysSet(nonWorkingDays);

    return this.addBusinessDaysToDate(result, businessDaysToAdd, nonWorkingDaysSet);
  }

  /**
   * Agrega días hábiles a una fecha
   */
  private static addBusinessDaysToDate(date: Date, businessDaysToAdd: number, nonWorkingDaysSet: Set<number>): Date {
    let daysAdded = 0;

    while (daysAdded < businessDaysToAdd) {
      date.setDate(date.getDate() + 1);
      if (this.isBusinessDayInternal(date, nonWorkingDaysSet)) {
        daysAdded++;
      }
    }

    return date;
  }

  /**
   * Verifica si una fecha es día hábil
   * @param date Fecha a verificar
   * @param nonWorkingDays Lista de días no hábiles para la autoridad
   * @returns true si es día hábil
   */
  static isBusinessDay(date: Date, nonWorkingDays: NonWorkingDay[] = []): boolean {
    const normalizedDate = new Date(date);
    normalizedDate.setHours(0, 0, 0, 0);
    const nonWorkingDaysSet = this.createNonWorkingDaysSet(nonWorkingDays);

    return this.isBusinessDayInternal(normalizedDate, nonWorkingDaysSet);
  }
}


import { Injectable, inject } from '@angular/core';
import { ApiService } from './api.service';
import { Observable, map } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class FileContentService {
  private apiService = inject(ApiService);

  constructor() { }

  /**
   * @param file - El archivo a leer
   * @returns Promise<string> - El contenido del archivo como string
   */
  async ReadFileContent(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          let content = '';
          
          if (file.name.toLowerCase().endsWith('.txt')) {
            content = e.target?.result as string || '';
          } else if (file.name.toLowerCase().endsWith('.doc') || file.name.toLowerCase().endsWith('.docx')) {
            // Para archivos DOC/DOCX, por ahora solo mostramos el nombre
            // En una implementación real, necesitarías una librería como mammoth.js
            content = `[ Archivo DOC/DOCX: ${file.name}]\n\nNota: Para extraer el contenido completo de archivos DOC/DOCX, se requiere una librería especializada como mammoth.js. Por ahora, solo se guarda el nombre del archivo.`;
          } else {
            // Para otros tipos de archivo, intentar leer como texto
            content = e.target?.result as string || '';
          }

          resolve(content);
        } catch (error) {
          reject(new Error('Error al leer el archivo'));
        }
      };

      reader.onerror = () => {
        reject(new Error('Error al leer el archivo'));
      };

      if (file.name.toLowerCase().endsWith('.txt')) {
        reader.readAsText(file, 'UTF-8');
      } else {
        // Para archivos DOC/DOCX y otros, simulamos la lectura
        reader.readAsText(file);
      }
    });
  }

  /**
   * Valida el tipo de archivo permitido
   * @param file - El archivo a validar
   * @returns boolean - True si el archivo es válido
   */
  ValidateFileType(file: File): boolean {
    const allowedTypes = ['.txt', '.doc', '.docx'];
    const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
    return allowedTypes.includes(fileExtension);
  }

  /**
   * Valida el tamaño del archivo
   * @param file - El archivo a validar
   * @param maxSizeInMB - Tamaño máximo en MB (por defecto 10MB)
   * @returns boolean - True si el archivo es válido
   */
  ValidateFileSize(file: File, maxSizeInMB: number = 10): boolean {
    const maxSize = maxSizeInMB * 1024 * 1024; // Convertir a bytes
    return file.size <= maxSize;
  }

  /**
   * Obtiene información del archivo
   * @param file - El archivo
   * @returns object - Información del archivo
   */
  GetFileInfo(file: File): { name: string; size: string; type: string; contentLength: number } {
    const sizeInMB = (file.size / (1024 * 1024)).toFixed(2);
    return {
      name: file.name,
      size: `${sizeInMB} MB`,
      type: file.type || 'application/octet-stream',
      contentLength: 0 // Se calculará después de leer el contenido
    };
  }

 
  getContentFromServer(documentId: string): Observable<string> {
    
    return this.apiService.Get<{ content: string }>(`documents/content/${documentId}`)
      .pipe(
        map(apiResponse => apiResponse.data?.content || '')
      );
  }

}

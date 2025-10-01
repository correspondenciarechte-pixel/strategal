import { Injectable } from '@angular/core';
import * as mammoth from 'mammoth'; 

@Injectable({
  providedIn: 'root'
})
export class FileContentService {

  constructor() { }

  /**
   * @param file - El archivo a leer
   * @returns Promise<string> - El contenido del archivo como string
   */
  async ReadFileContent(file: File): Promise<string> {
    const fileExtension = file.name.toLowerCase().split('.').pop();
  
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
  
      reader.onload = async (e: ProgressEvent<FileReader>) => {
        try {
          const result = e.target?.result;
          if (!result) {
            return reject(new Error('No se pudo leer el archivo.'));
          }
  
          if (fileExtension === 'txt') {
            resolve(result as string);
          }
          else if (fileExtension === 'doc') {
            return reject(new Error(
              'El formato .doc no está soportado. Por favor convierta el archivo a .docx antes de subirlo.'
            ));
          } 
           else if (fileExtension === 'docx') {
            const arrayBuffer = result as ArrayBuffer;
            const { value } = await mammoth.extractRawText({ arrayBuffer });
            resolve(value);
          } else {
            resolve(`[Tipo de archivo .${fileExtension} no soportado para extracción de contenido]`);
          }
        } catch (error) {
          console.error('Error procesando el archivo:', error);
          reject(new Error('Error al procesar el archivo.'));
        }
      };
  
      reader.onerror = () => reject(new Error('Error al leer el archivo con FileReader.'));
  
      if (fileExtension === 'docx') {
        reader.readAsArrayBuffer(file);
      } else {
        reader.readAsText(file, 'UTF-8');
      }
    });
  }
  

  /**
   * Valida el tipo de archivo permitido
   * @param file - El archivo a validar
   * @returns boolean - True si el archivo es válido
   */
  ValidateFileType(file: File): boolean {
    const allowedTypes = ['.txt', '.docx'];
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

 
}


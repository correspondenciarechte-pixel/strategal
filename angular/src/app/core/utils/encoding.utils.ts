/**
 * Utilidades para manejo de codificación de caracteres
 */

/**
 * Decodifica nombres de archivo que pueden estar mal codificados.
 * Maneja casos donde texto UTF-8 se interpretó incorrectamente como Latin-1.
 * 
 * El problema típico es cuando UTF-8 se lee como Latin-1 y luego se guarda:
 * - "ó" en UTF-8 es 0xC3 0xB3
 * - Si se interpreta como Latin-1: "Ã" (0xC3) + "³" (0xB3)
 * - Resultado visible: "Ã³"
 * 
 * Ejemplos de corrección:
 * - "RelaciÃ³n" → "Relación"
 * - "PlanificaciÃ³n" → "Planificación"
 * - "InformaciÃ³n" → "Información"
 * 
 * @param name - El nombre del archivo potencialmente mal codificado
 * @returns El nombre corregido con codificación UTF-8 válida
 */
export function decodeFileName(name: string | undefined | null): string {
  if (!name) return '';
  
  // Si no contiene caracteres problemáticos, devolver tal cual
  if (!name.includes('Ã') && !name.includes('Â')) {
    return name;
  }
  
  // Método 1: Corrección de codificación doble
  // Convertir cada carácter a su código Latin-1, luego interpretar los bytes como UTF-8
  try {
    const latin1Bytes: number[] = [];
    let hasNonLatin1 = false;
    
    for (let i = 0; i < name.length; i++) {
      const charCode = name.charCodeAt(i);
      if (charCode > 255) {
        hasNonLatin1 = true;
        break;
      }
      latin1Bytes.push(charCode);
    }
    
    // Si todos los caracteres están en el rango Latin-1, intentar decodificar como UTF-8
    if (!hasNonLatin1 && latin1Bytes.length > 0) {
      const utf8Decoder = new TextDecoder('utf-8', { fatal: false });
      const decoded = utf8Decoder.decode(new Uint8Array(latin1Bytes));
      
      // Verificar si la decodificación mejoró el resultado
      if (decoded && decoded !== name && !decoded.includes('Ã') && !decoded.includes('Â')) {
        return decoded;
      }
    }
  } catch {
    // Continuar con otros métodos
  }
  
  // Método 2: Mapeo directo de los casos más comunes en español
  // Reemplazamos los patrones más frecuentes de codificación incorrecta
  let corrected = name;
  
  // Mapa de reemplazos más comunes usando códigos de carácter para evitar problemas de codificación
  const replacements: Array<[string, string]> = [
    // Vocales minúsculas con tilde (los más comunes)
    ['Ã³', 'ó'],  // ó (0xC3 0xB3 mal interpretado)
    ['Ã¡', 'á'],  // á (0xC3 0xA1)
    ['Ã©', 'é'],  // é (0xC3 0xA9)
    ['Ã­', 'í'],  // í (0xC3 0xAD)
    ['Ãº', 'ú'],  // ú (0xC3 0xBA)
    ['Ã±', 'ñ'],  // ñ (0xC3 0xB1)
    ['Ã¼', 'ü'],  // ü (0xC3 0xBC)
    // Vocales mayúsculas con tilde
    ['Ã\u0081', 'Á'],  // Á (0xC3 0x81)
    ['Ã‰', 'É'],       // É (0xC3 0x89)
    ['Ã\u008d', 'Í'],  // Í (0xC3 0x8D)
    ['Ã"', 'Ó'],       // Ó (0xC3 0x93)
    ['Ãš', 'Ú'],       // Ú (0xC3 0x9A)
    ['Ã\u0091', 'Ñ'],  // Ñ (0xC3 0x91)
    // Eliminar caracteres de ancho cero
    ['Â', ''],
  ];
  
  // Aplicar todas las correcciones (en orden de frecuencia)
  for (const [wrong, correct] of replacements) {
    corrected = corrected.split(wrong).join(correct);
  }
  
  // Método 3: Intentar decodificación URI estándar como último recurso
  if (corrected !== name && (corrected.includes('Ã') || corrected.includes('Â'))) {
    try {
      const uriDecoded = decodeURIComponent(escape(corrected));
      if (uriDecoded && !uriDecoded.includes('Ã') && !uriDecoded.includes('Â')) {
        return uriDecoded;
      }
    } catch {
      // Continuar
    }
  }
  
  return corrected;
}


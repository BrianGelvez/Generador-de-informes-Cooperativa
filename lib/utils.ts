import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export type TechnicalReportFormData = {
  fecha: string
  ruta: string
  cuenta: string
  titular: string
  numeroMedidor: string
  estadoMedidor: string
  direccion: string
  observacion: string
  accionRecomendada: string
  tecnicoResponsable: string
  // Optional extended fields to support list sections if needed later
  zona?: string
  usuariosPendientes?: Array<{
    nombre: string
    numeroMedidor: string
    estado: string
    consumoMensual?: string | number
  }>
  observacionesGenerales?: string
}

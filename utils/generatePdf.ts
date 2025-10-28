import { jsPDF } from "jspdf"
import { TechnicalReportFormData } from "@/lib/utils"

type RGB = { r: number; g: number; b: number }

const COLORS = {
  primaryGreen: hexToRgb("#007A3D"),
  accentYellow: hexToRgb("#F2E04A"),
  textDark: { r: 20, g: 20, b: 20 },
  black: { r: 0, g: 0, b: 0 },
  grey: { r: 120, g: 120, b: 120 },
} as const

const PAGE = {
  unit: "mm" as const,
  format: "a4" as const,
  marginTop: 18,
  marginBottom: 18,
  marginLeft: 18,
  marginRight: 18,
  lineHeight: 7,
}

function hexToRgb(hex: string): RGB {
  const value = hex.replace("#", "")
  const bigint = parseInt(value, 16)
  return {
    r: (bigint >> 16) & 255,
    g: (bigint >> 8) & 255,
    b: bigint & 255,
  }
}

function formatDateToDDMMYYYY(date: Date): string {
  const dd = String(date.getDate()).padStart(2, "0")
  const mm = String(date.getMonth() + 1).padStart(2, "0")
  const yyyy = date.getFullYear()
  return `${dd}/${mm}/${yyyy}`
}

function sanitizeFileSegment(text: string | undefined | null, fallback: string): string {
  const base = (text ?? fallback).normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  return base.replace(/[^a-zA-Z0-9-_\s]/g, "").trim().replace(/\s+/g, "_") || fallback
}

function ensureSpace(doc: jsPDF, y: number, needed: number): number {
  const pageHeight = doc.internal.pageSize.getHeight()
  if (y + needed > pageHeight - PAGE.marginBottom) {
    doc.addPage()
    return PAGE.marginTop
  }
  return y
}

function addTextBlock(doc: jsPDF, text: string, x: number, y: number, maxWidth: number, fontSize = 11): number {
  doc.setFont("helvetica", "normal")
  doc.setFontSize(fontSize)
  const lines = doc.splitTextToSize(text, maxWidth)
  lines.forEach((line: any) => {
    y = ensureSpace(doc, y, PAGE.lineHeight)
    y += PAGE.lineHeight
    doc.text(line, x, y)
  })
  return y
}

function addSectionTitle(doc: jsPDF, title: string, x: number, y: number): number {
  doc.setTextColor(COLORS.black.r, COLORS.black.g, COLORS.black.b)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(13)
  y = ensureSpace(doc, y, PAGE.lineHeight * 1.6)
  y += PAGE.lineHeight
  doc.text(title.toUpperCase(), x, y)
  doc.setTextColor(COLORS.textDark.r, COLORS.textDark.g, COLORS.textDark.b)
  return y
}

function addDivider(doc: jsPDF, y: number): number {
  const pageWidth = doc.internal.pageSize.getWidth()
  const x1 = PAGE.marginLeft
  const x2 = pageWidth - PAGE.marginRight
  y = ensureSpace(doc, y, 4)
  y += 4
  doc.setDrawColor(0)
  doc.setLineWidth(0.4)
  doc.line(x1, y, x2, y)
  return y
}

async function loadImageDataUrl(path: string): Promise<string | null> {
  try {
    const res = await fetch(path)
    if (!res.ok) return null
    const blob = await res.blob()
    return await new Promise<string>((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

function addKeyValueLine(doc: jsPDF, label: string, value: string, x: number, y: number, maxWidth: number): number {
  doc.setFontSize(11)
  const labelText = `${label}: `
  const labelWidth = doc.getTextWidth(labelText)
  y = ensureSpace(doc, y, PAGE.lineHeight)
  y += PAGE.lineHeight
  doc.setFont("helvetica", "bold")
  doc.text(labelText, x, y)
  doc.setFont("helvetica", "normal")
  const valueWidth = maxWidth - labelWidth
  const lines = doc.splitTextToSize(value || "N/D", valueWidth)
  if (lines.length === 1) {
    doc.text(lines[0], x + labelWidth, y)
    return y
  }
  // Si se parte en varias líneas, dibujar la primera junto a la etiqueta y el resto debajo
  doc.text(lines[0], x + labelWidth, y)
  for (let i = 1; i < lines.length; i++) {
    y = ensureSpace(doc, y, PAGE.lineHeight)
    y += PAGE.lineHeight
    doc.text(lines[i], x, y)
  }
  return y
}

function addBulletList(doc: jsPDF, items: string[], x: number, y: number, maxWidth: number): number {
  doc.setFont("helvetica", "normal")
  doc.setFontSize(11)
  const bulletIndent = 4
  for (const item of items) {
    const lines = doc.splitTextToSize(item, maxWidth - bulletIndent)
    y = ensureSpace(doc, y, PAGE.lineHeight)
    y += PAGE.lineHeight
    doc.text("•", x, y)
    doc.text(lines[0], x + bulletIndent, y)
    for (let i = 1; i < lines.length; i++) {
      y = ensureSpace(doc, y, PAGE.lineHeight)
      y += PAGE.lineHeight
      doc.text(lines[i], x + bulletIndent, y)
    }
  }
  return y
}

export async function generateTechnicalReportPDF(formData: TechnicalReportFormData, options?: { advanced?: boolean; withLogo?: boolean; printFriendly?: boolean; aiDraft?: {
  titulo?: string
  subtitulo?: string
  detalleInconveniente?: string
  conclusion?: string
  recomendaciones?: string[]
} }): void {
  const doc = new jsPDF({ unit: PAGE.unit, format: PAGE.format, orientation: "portrait" })

  const pageWidth = doc.internal.pageSize.getWidth()
  const usableWidth = pageWidth - PAGE.marginLeft - PAGE.marginRight
  let cursorY = PAGE.marginTop

  // Header con logo (izquierda), título centrado, subtítulo centrado
  const useLogo = options?.withLogo !== false
  let headerTop = cursorY
  let logoDrawn = false
  if (useLogo) {
    const dataUrl = await loadImageDataUrl("/logocoop.png")
    if (dataUrl) {
      const logoW = 18
      const logoH = 18
      doc.addImage(dataUrl, "PNG", PAGE.marginLeft, headerTop, logoW, logoH)
      logoDrawn = true
    }
  }
  const centerX = pageWidth / 2
  doc.setFont("helvetica", "bold")
  doc.setFontSize(15)
  doc.setTextColor(COLORS.black.r, COLORS.black.g, COLORS.black.b)
  const headerTitle = (options?.aiDraft?.titulo?.trim() || "INFORME TÉCNICO").toUpperCase()
  doc.text(headerTitle, centerX, headerTop + 6, { align: "center" })
  doc.setFont("helvetica", "normal")
  doc.setFontSize(12)
  doc.setTextColor(COLORS.grey.r, COLORS.grey.g, COLORS.grey.b)
  const headerSubtitle = options?.aiDraft?.subtitulo?.trim() || "Cooperativa Eléctrica Ltda. de San José de la Dormida"
  doc.text(headerSubtitle, centerX, headerTop + 12.5, { align: "center" })
  doc.setTextColor(COLORS.textDark.r, COLORS.textDark.g, COLORS.textDark.b)
  cursorY = headerTop + (logoDrawn ? 22 : 20)
  // Separador
  cursorY = addDivider(doc, cursorY)

  // Meta
  cursorY += PAGE.lineHeight * 1.5
  const fecha = formData.fecha ? formatDateToDDMMYYYY(new Date(formData.fecha)) : formatDateToDDMMYYYY(new Date())
  const responsable = formData.tecnicoResponsable || "N/D"
  cursorY = addKeyValueLine(doc, "Fecha", fecha, PAGE.marginLeft, cursorY, usableWidth)
  cursorY = addKeyValueLine(doc, "Responsable", responsable, PAGE.marginLeft, cursorY, usableWidth)

  // Datos del suministro
  cursorY = addSectionTitle(doc, "Datos del suministro", PAGE.marginLeft, cursorY + PAGE.lineHeight * 0.6)
  cursorY = addKeyValueLine(doc, "Ruta", String(formData.ruta || "N/D"), PAGE.marginLeft, cursorY, usableWidth)
  cursorY = addKeyValueLine(doc, "Cuenta del usuario", String(formData.cuenta || "N/D"), PAGE.marginLeft, cursorY, usableWidth)
  cursorY = addKeyValueLine(doc, "Titular", String(formData.titular || "N/D"), PAGE.marginLeft, cursorY, usableWidth)
  if (formData.numeroTitular) {
    cursorY = addKeyValueLine(doc, "N° de titular", String(formData.numeroTitular), PAGE.marginLeft, cursorY, usableWidth)
  }
  cursorY = addKeyValueLine(doc, "N° de medidor", String(formData.numeroMedidor || "N/D"), PAGE.marginLeft, cursorY, usableWidth)
  if (formData.cuentasTitular && formData.cuentasTitular.length > 0) {
    cursorY = addKeyValueLine(doc, "Otras cuentas del titular", formData.cuentasTitular.join(", "), PAGE.marginLeft, cursorY, usableWidth)
  }

  // Section: Datos Generales
  cursorY = addSectionTitle(doc, "Datos Generales", PAGE.marginLeft, cursorY + PAGE.lineHeight * 0.6)
  const zona = formData.zona || formData.ruta || "N/D"
  const cantidadUsuarios = Array.isArray(formData.usuariosPendientes) ? formData.usuariosPendientes.length : 1

  const tieneOrdenPendienteHeuristica = (() => {
    const estado = (formData.estadoMedidor || "").toLowerCase()
    const accion = (formData.accionRecomendada || "").toLowerCase()
    const estadosCriticos = ["sin-comunicacion", "no-instalado", "danado", "dificultad-lectura"]
    const accionesCriticas = ["reemplazo", "reubicacion", "orden-trabajo", "sistema"]
    return estadosCriticos.includes(estado) || accionesCriticas.includes(accion)
  })()

  const medidoresPendientes = Array.isArray(formData.usuariosPendientes)
    ? formData.usuariosPendientes.length
    : tieneOrdenPendienteHeuristica
      ? 1
      : 0

  const obsGenerales = formData.observacionesGenerales || formData.observacion || ""

  cursorY = addKeyValueLine(doc, "Zona o barrio", String(zona), PAGE.marginLeft, cursorY, usableWidth)
  cursorY = addKeyValueLine(doc, "Cantidad de usuarios revisados", String(cantidadUsuarios), PAGE.marginLeft, cursorY, usableWidth)
  cursorY = addKeyValueLine(doc, "Medidores con orden de cambio pendiente", String(medidoresPendientes), PAGE.marginLeft, cursorY, usableWidth)
  if (obsGenerales) {
    cursorY = addKeyValueLine(doc, "Observaciones", obsGenerales, PAGE.marginLeft, cursorY, usableWidth)
  }

  // Section: Detalles de Usuarios con Orden de Cambio Pendiente
  cursorY = addSectionTitle(doc, "Detalles de usuarios con orden de cambio pendiente", PAGE.marginLeft, cursorY + PAGE.lineHeight)

  if (Array.isArray(formData.usuariosPendientes) && formData.usuariosPendientes.length > 0) {
    const items = formData.usuariosPendientes.map((u, idx) => `${idx + 1}. ${u.nombre || "N/D"} – ${u.numeroMedidor || "N/D"} – ${u.estado || "N/D"} – ${u.consumoMensual ?? "N/D"}`)
    cursorY = addBulletList(doc, items, PAGE.marginLeft, cursorY, usableWidth)
  } else if (tieneOrdenPendienteHeuristica) {
    const item = `1. ${formData.titular || "N/D"} – ${formData.numeroMedidor || "N/D"} – ${formData.estadoMedidor || "N/D"} – ${"N/D"}`
    cursorY = addBulletList(doc, [item], PAGE.marginLeft, cursorY, usableWidth)
  } else {
    cursorY = addTextBlock(doc, "No se registraron usuarios con orden de cambio pendiente.", PAGE.marginLeft, cursorY, usableWidth)
  }

  // Advanced narrative sections
  if (options?.advanced) {
    // Detalle del inconveniente
    cursorY = addSectionTitle(doc, "Detalle del inconveniente", PAGE.marginLeft, cursorY + PAGE.lineHeight)
    const detalle = options?.aiDraft?.detalleInconveniente || obsGenerales || ""
    cursorY = addTextBlock(doc, detalle || "Sin detalles adicionales.", PAGE.marginLeft, cursorY, usableWidth)

    // Conclusión
    cursorY = addSectionTitle(doc, "Conclusión", PAGE.marginLeft, cursorY + PAGE.lineHeight)
    const conclusion = options?.aiDraft?.conclusion || "Se sugiere proceder según recomendaciones adjuntas."
    cursorY = addTextBlock(doc, conclusion, PAGE.marginLeft, cursorY, usableWidth)

    // Recomendación
    cursorY = addSectionTitle(doc, "Recomendación", PAGE.marginLeft, cursorY + PAGE.lineHeight)
    const recomendaciones = options?.aiDraft?.recomendaciones && options.aiDraft.recomendaciones.length > 0
      ? options.aiDraft.recomendaciones
      : [
        `Actualizar el registro del sistema para la Ruta ${formData.ruta} y medidor ${formData.numeroMedidor}.`,
        `Verificar vinculación correcta del medidor con el recorrido y sector correspondientes.`,
        `Dejar constancia interna del ajuste y notificar áreas involucradas.`,
      ]
    recomendaciones.forEach((r, i) => {
      cursorY = addTextBlock(doc, `${i + 1}. ${r}`, PAGE.marginLeft, cursorY, usableWidth)
    })
    cursorY = addDivider(doc, cursorY)
  } else {
    // Section: Observaciones Generales (básico)
    cursorY = addSectionTitle(doc, "Observaciones Generales", PAGE.marginLeft, cursorY + PAGE.lineHeight)
    if (obsGenerales) {
      cursorY = addTextBlock(doc, obsGenerales, PAGE.marginLeft, cursorY, usableWidth)
    } else {
      cursorY = addTextBlock(doc, "Sin observaciones adicionales.", PAGE.marginLeft, cursorY, usableWidth)
    }
  }

  // Firma
  cursorY = addTextBlock(doc, "\nFirma del responsable:", PAGE.marginLeft, cursorY, usableWidth)
  cursorY = addTextBlock(doc, ".................................................", PAGE.marginLeft, cursorY, usableWidth)

  // Pie de página sobrio (B/N)
  doc.setTextColor(COLORS.grey.r, COLORS.grey.g, COLORS.grey.b)
  doc.setFontSize(9)
  // Numeración de páginas
  const total = doc.getNumberOfPages()
  for (let i = 1; i <= total; i++) {
    doc.setPage(i)
    const bottomY = doc.internal.pageSize.getHeight() - PAGE.marginBottom + 5
    doc.text("Documento generado automáticamente – Uso interno", PAGE.marginLeft, bottomY)
    doc.text(`Página ${i} de ${total}`, pageWidth - PAGE.marginRight, bottomY, { align: "right" })
  }
  doc.setTextColor(COLORS.textDark.r, COLORS.textDark.g, COLORS.textDark.b)

  // Save
  const fileSuffix = sanitizeFileSegment(formData.zona || formData.ruta, "General")
  const fileName = `Informe_Tecnico_${fileSuffix}.pdf`
  doc.save(fileName)
}



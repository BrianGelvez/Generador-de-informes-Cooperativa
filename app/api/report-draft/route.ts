import { NextResponse } from "next/server"
import OpenAI from "openai"

type DraftInput = {
  fecha: string
  ruta: string
  cuenta: string
  titular: string
  numeroTitular?: string
  numeroMedidor: string
  estadoMedidor: string
  direccion: string
  observacion: string
  accionRecomendada: string
  tecnicoResponsable: string
  cuentasTitular?: string[] | string
}

type DraftOutput = {
  titulo: string
  subtitulo?: string
  detalleInconveniente: string
  conclusion: string
  recomendaciones: string[]
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { formData: DraftInput }
    const form = body?.formData
    if (!form) {
      return NextResponse.json({ error: "Missing formData" }, { status: 400 })
    }

    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) {
      const fallback = buildLocalDraft(form)
      return NextResponse.json(fallback, { status: 200 })
    }

    const client = new OpenAI({ apiKey })
    const cuentasList = Array.isArray(form.cuentasTitular)
      ? form.cuentasTitular
      : typeof form.cuentasTitular === "string"
        ? form.cuentasTitular.split(',').map((s) => s.trim()).filter(Boolean)
        : []
    const system =
      "Eres un redactor técnico del Departamento Eléctrico de una cooperativa. Redacta en español, tono formal, claro y conciso. Devuelve exclusivamente JSON válido con campos: titulo, subtitulo, detalleInconveniente, conclusion, recomendaciones (array de strings cortas)."
    const user = `Genera un borrador de informe técnico a partir de estos datos:
Fecha: ${form.fecha}
Ruta: ${form.ruta}
Cuenta: ${form.cuenta}
Titular: ${form.titular}
N° de titular: ${form.numeroTitular ?? "N/D"}
NumeroMedidor: ${form.numeroMedidor}
EstadoMedidor: ${form.estadoMedidor}
Direccion: ${form.direccion}
Observacion: ${form.observacion}
AccionRecomendada: ${form.accionRecomendada}
TecnicoResponsable: ${form.tecnicoResponsable}
Otras cuentas del titular: ${cuentasList.length ? cuentasList.join(', ') : "Ninguna"}

Instrucciones de estilo:
- titulo en MAYÚSCULAS si corresponde.
- subtitulo corto descriptivo del caso (opcional).
- detalleInconveniente: 2-4 párrafos, con negritas conceptuales sugeridas (no incluyas markdown, el texto será impreso plano).
- conclusion: 1-2 párrafos.
- recomendaciones: 3 ítems como máximo, cada uno breve en modo imperativo.`

    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.3,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      response_format: { type: "json_object" },
    })

    const content = completion.choices[0]?.message?.content || "{}"
    let parsed: DraftOutput
    try {
      parsed = JSON.parse(content)
    } catch {
      parsed = buildLocalDraft(form)
    }
    return NextResponse.json(parsed, { status: 200 })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: "Draft generation failed" }, { status: 500 })
  }
}

function buildLocalDraft(form: DraftInput): DraftOutput {
  const cuentasList = Array.isArray(form.cuentasTitular)
    ? form.cuentasTitular
    : typeof form.cuentasTitular === "string"
      ? form.cuentasTitular.split(',').map((s) => s.trim()).filter(Boolean)
      : []
  return {
    titulo: "INFORME TÉCNICO – CORRECCIÓN DE REGISTRO",
    subtitulo: "Ajuste administrativo sin impacto al usuario",
    detalleInconveniente:
      `Durante el control operativo se observó una inconsistencia entre la ubicación física y el registro del sistema correspondiente a la cuenta Nº ${form.cuenta}. El medidor ${form.numeroMedidor} asociado al titular ${form.titular} (titular Nº ${form.numeroTitular ?? "N/D"}) presenta estado "${form.estadoMedidor}" en ${form.direccion}.\n\n` +
      `Se verifica que el suministro pertenece a la Ruta ${form.ruta}. La observación técnica reportada indica: ${form.observacion}.` +
      `${cuentasList.length ? `\n\nEl titular posee otras cuentas: ${cuentasList.join(', ')}.` : ''}`,
    conclusion:
      `No se detectan anomalías técnicas en el equipo. Se trata de una corrección administrativa que requiere actualizar el registro para reflejar la situación real del suministro.`,
    recomendaciones: [
      `Actualizar el registro del sistema para la Ruta ${form.ruta} y el medidor ${form.numeroMedidor}.`,
      `Verificar la vinculación correcta del medidor con el recorrido y sector correspondientes.`,
      `Registrar en acta la modificación realizada y notificar a las áreas involucradas.`,
    ],
  }
}



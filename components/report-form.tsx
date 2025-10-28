"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { useToast } from "@/hooks/use-toast"
import { Toaster } from "@/components/ui/toaster"
import { motion } from "framer-motion"
import { generateTechnicalReportPDF } from "@/utils/generatePdf"

// Zod validation schema
const reportSchema = z.object({
  fecha: z.string().min(1, "La fecha es requerida"),
  ruta: z.string().min(1, "La ruta es requerida"),
  cuenta: z.string().min(1, "La cuenta es requerida"),
  titular: z.string().min(1, "El titular es requerido"),
  numeroTitular: z.string().min(1, "El N° de titular es requerido"),
  numeroMedidor: z.string().min(1, "El número de medidor es requerido"),
  estadoMedidor: z.string().min(1, "El estado del medidor es requerido"),
  direccion: z.string().min(1, "La dirección es requerida"),
  observacion: z.string().min(10, "La observación debe tener al menos 10 caracteres"),
  accionRecomendada: z.string().min(1, "La acción recomendada es requerida"),
  tecnicoResponsable: z.string().min(1, "El técnico responsable es requerido"),
  cuentasTitular: z.string().optional(), // coma separada
})

type ReportFormData = z.infer<typeof reportSchema>

export default function ReportForm() {
  const { toast } = useToast()

  const form = useForm<ReportFormData>({
    resolver: zodResolver(reportSchema),
    defaultValues: {
      fecha: new Date().toISOString().split("T")[0],
      ruta: "",
      cuenta: "",
      titular: "",
      numeroTitular: "",
      numeroMedidor: "",
      estadoMedidor: "",
      direccion: "",
      observacion: "",
      accionRecomendada: "",
      tecnicoResponsable: "",
      cuentasTitular: "",
    },
  })

  const onSubmit = (data: ReportFormData) => {
    try {
      generateTechnicalReportPDF({
        fecha: data.fecha,
        ruta: data.ruta,
        cuenta: data.cuenta,
        titular: data.titular,
        numeroTitular: data.numeroTitular,
        numeroMedidor: data.numeroMedidor,
        estadoMedidor: data.estadoMedidor,
        direccion: data.direccion,
        observacion: data.observacion,
        accionRecomendada: data.accionRecomendada,
        tecnicoResponsable: data.tecnicoResponsable,
        cuentasTitular: (data.cuentasTitular || "").split(',').map(s => s.trim()).filter(Boolean),
      })
      toast({
        title: "📄 PDF generado",
        description: "El informe técnico se descargó correctamente.",
        duration: 4000,
      })
    } catch (e) {
      console.error(e)
      toast({
        title: "❌ Error al generar PDF",
        description: "Intente nuevamente.",
        variant: "destructive",
        duration: 5000,
      })
    }
  }

  // Motion variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.06, delayChildren: 0.12 },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 8 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.35 },
    },
  }

  const focusRing = "focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#106009] focus:ring-white/70"

  async function onAiGenerate() {
    try {
      const data = form.getValues()
      const res = await fetch("/api/report-draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ formData: data }),
      })
      if (!res.ok) throw new Error("AI draft failed")
      const draft = await res.json() as {
        titulo?: string
        subtitulo?: string
        detalleInconveniente?: string
        conclusion?: string
        recomendaciones?: string[]
      }
      generateTechnicalReportPDF({
        fecha: data.fecha,
        ruta: data.ruta,
        cuenta: data.cuenta,
        titular: data.titular,
        numeroTitular: data.numeroTitular,
        numeroMedidor: data.numeroMedidor,
        estadoMedidor: data.estadoMedidor,
        direccion: data.direccion,
        observacion: data.observacion,
        accionRecomendada: data.accionRecomendada,
        tecnicoResponsable: data.tecnicoResponsable,
        cuentasTitular: (data.cuentasTitular || "").split(',').map(s => s.trim()).filter(Boolean),
      }, { advanced: true, aiDraft: draft })
      toast({
        title: "🤖 Informe mejorado",
        description: "Se generó un PDF con redacción técnica avanzada.",
        duration: 4500,
      })
    } catch (e) {
      console.error(e)
      toast({
        title: "❌ Error con la IA",
        description: "No se pudo generar el borrador. Reintente.",
        variant: "destructive",
        duration: 5000,
      })
    }
  }

  return (
    <>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-white mb-2">Generador de Informe Técnico</h2>
        <p className="text-white/90">Complete los datos para generar el informe técnico en PDF.</p>
      </div>

      <Form {...form}>
        <motion.form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-4"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {/* Fecha */}
          <motion.div variants={itemVariants}>
            <FormField
            control={form.control}
            name="fecha"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-white font-semibold">Fecha</FormLabel>
                <FormControl>
                    <Input
                      type="date"
                      {...field}
                      className={`rounded-md bg-white text-gray-900 placeholder:text-gray-500 ${focusRing}`}
                    />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
            />
          </motion.div>

          {/* Ruta and Cuenta in a grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <motion.div variants={itemVariants}>
              <FormField
              control={form.control}
              name="ruta"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white font-semibold">Ruta</FormLabel>
                  <FormControl>
                      <Input
                      placeholder="Ej: Ruta 1"
                      {...field}
                        className={`rounded-md bg-white text-gray-900 placeholder:text-gray-500 ${focusRing}`}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
              />
            </motion.div>

            <motion.div variants={itemVariants}>
              <FormField
              control={form.control}
              name="cuenta"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white font-semibold">Cuenta del Usuario</FormLabel>
                  <FormControl>
                      <Input
                      type="number"
                      placeholder="Ej: 12345"
                      {...field}
                        className={`rounded-md bg-white text-gray-900 placeholder:text-gray-500 ${focusRing}`}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
              />
            </motion.div>
          </div>

          {/* Titular */}
          <motion.div variants={itemVariants}>
            <FormField
            control={form.control}
            name="titular"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-white font-semibold">Titular / Nombre del Usuario</FormLabel>
                <FormControl>
                    <Input
                    placeholder="Nombre completo del titular"
                    {...field}
                      className={`rounded-md bg-white text-gray-900 placeholder:text-gray-500 ${focusRing}`}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
            />
          </motion.div>

          {/* N° de titular y Cuentas del titular */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <motion.div variants={itemVariants}>
              <FormField
              control={form.control}
              name="numeroTitular"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white font-semibold">N° de titular</FormLabel>
                  <FormControl>
                      <Input
                      placeholder="Ej: 2779"
                      {...field}
                        className={`rounded-md bg-white text-gray-900 placeholder:text-gray-500 ${focusRing}`}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
              />
            </motion.div>
            <motion.div variants={itemVariants}>
              <FormField
              control={form.control}
              name="cuentasTitular"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white font-semibold">Cuentas del titular (separadas por coma)</FormLabel>
                  <FormControl>
                      <Input
                      placeholder="Ej: 5436, 7789, 8810"
                      {...field}
                        className={`rounded-md bg-white text-gray-900 placeholder:text-gray-500 ${focusRing}`}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
              />
            </motion.div>
          </div>

          {/* Número de Medidor and Estado */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <motion.div variants={itemVariants}>
              <FormField
              control={form.control}
              name="numeroMedidor"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white font-semibold">Número de Medidor</FormLabel>
                  <FormControl>
                      <Input
                      placeholder="Ej: MED-001234"
                      {...field}
                        className={`rounded-md bg-white text-gray-900 placeholder:text-gray-500 ${focusRing}`}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
              />
            </motion.div>

            <motion.div variants={itemVariants}>
              <FormField
              control={form.control}
              name="estadoMedidor"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white font-semibold">Estado del Medidor</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                        <SelectTrigger className={`rounded-md bg-white text-gray-900 ${focusRing}`}>
                        <SelectValue placeholder="Seleccione un estado" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="comunica">Comunica</SelectItem>
                      <SelectItem value="sin-comunicacion">Sin comunicación</SelectItem>
                      <SelectItem value="no-instalado">No instalado</SelectItem>
                      <SelectItem value="danado">Dañado</SelectItem>
                      <SelectItem value="dificultad-lectura">Dificultad de lectura</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
              />
            </motion.div>
          </div>

          {/* Dirección */}
          <motion.div variants={itemVariants}>
            <FormField
            control={form.control}
            name="direccion"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-white font-semibold">Dirección / Domicilio</FormLabel>
                <FormControl>
                    <Input
                    placeholder="Dirección completa"
                    {...field}
                      className={`rounded-md bg-white text-gray-900 placeholder:text-gray-500 ${focusRing}`}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
            />
          </motion.div>

          {/* Observación Técnica */}
          <motion.div variants={itemVariants}>
            <FormField
            control={form.control}
            name="observacion"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-white font-semibold">Observación Técnica</FormLabel>
                <FormControl>
                    <Textarea
                    placeholder="Describa las observaciones técnicas encontradas..."
                    rows={4}
                    {...field}
                      className={`rounded-md bg-white text-gray-900 placeholder:text-gray-500 ${focusRing}`}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
            />
          </motion.div>

          {/* Acción Recomendada */}
          <motion.div variants={itemVariants}>
            <FormField
            control={form.control}
            name="accionRecomendada"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-white font-semibold">Acción Recomendada</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                      <SelectTrigger className={`rounded-md bg-white text-gray-900 ${focusRing}`}>
                      <SelectValue placeholder="Seleccione una acción" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="reemplazo">Reemplazo</SelectItem>
                    <SelectItem value="reubicacion">Reubicación</SelectItem>
                    <SelectItem value="reubicacion">Sistema</SelectItem>
                    <SelectItem value="orden-trabajo">Orden de trabajo</SelectItem>
                    <SelectItem value="notificar-socio">Notificar socio</SelectItem>
                    <SelectItem value="ninguna">Ninguna</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
            />
          </motion.div>

          {/* Técnico Responsable */}
          <motion.div variants={itemVariants}>
            <FormField
            control={form.control}
            name="tecnicoResponsable"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-white font-semibold">Técnico Responsable</FormLabel>
                <FormControl>
                    <Input
                    placeholder="Nombre del técnico"
                    {...field}
                      className={`rounded-md bg-white text-gray-900 placeholder:text-gray-500 ${focusRing}`}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
            />
          </motion.div>

          {/* Submit Button */}
          <motion.div variants={itemVariants}>
            <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }}>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Button
                  type="submit"
                  className="w-full bg-white hover:bg-gray-100 text-[#106009] font-semibold py-6 rounded-md transition-colors shadow-md"
                >
                  Validar datos
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    const data = form.getValues()
                    generateTechnicalReportPDF({
                      fecha: data.fecha,
                      ruta: data.ruta,
                      cuenta: data.cuenta,
                      titular: data.titular,
                      numeroTitular: data.numeroTitular,
                      numeroMedidor: data.numeroMedidor,
                      estadoMedidor: data.estadoMedidor,
                      direccion: data.direccion,
                      observacion: data.observacion,
                      accionRecomendada: data.accionRecomendada,
                      tecnicoResponsable: data.tecnicoResponsable,
                      cuentasTitular: (data.cuentasTitular || "").split(',').map(s => s.trim()).filter(Boolean),
                    }, { withLogo: true, printFriendly: true })
                  }}
                  className="w-full bg-[#007A3D] hover:bg-[#005C2C] text-white font-semibold px-6 py-6 rounded-md shadow-md transition-all"
                >
                  Generar PDF
                </Button>
                <Button
                  type="button"
                  onClick={onAiGenerate}
                  className="w-full bg-[#F2E04A] hover:bg-[#e6d542] text-[#073b1e] font-semibold px-6 py-6 rounded-md shadow-md transition-all"
                >
                  Mejorar con IA y generar PDF
                </Button>
              </div>
            </motion.div>
          </motion.div>

        </motion.form>
      </Form>

      <Toaster />
    </>
  )
}

"use client"

import ReportForm from "@/components/report-form"
import { motion } from "framer-motion"

export default function Home() {
  return (
    <main className="relative overflow-hidden min-h-screen bg-white flex items-center justify-center p-4">
      {/* Decorative animated glow */}
      <motion.div
        aria-hidden
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 0.15, scale: 1 }}
        transition={{ duration: 1.2, ease: "easeOut" }}
        className="pointer-events-none absolute inset-0"
      >
        <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-[#106009] blur-[120px]" />
        <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-[#008037] blur-[140px]" />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative w-full max-w-4xl bg-[#106009] rounded-2xl shadow-lg p-8 text-white"
      >
        {/* Header with Logo */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1, ease: "easeOut" }}
          className="text-center mb-8"
        >
          <motion.img
            src="/logocoop.png"
            alt="Logo Cooperativa Eléctrica"
            className="w-32 h-32 mx-auto mb-4"
            initial={{ rotate: -3, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 120, damping: 12, delay: 0.05 }}
          />
          <h1 className="text-3xl font-bold text-white mb-2">
            Cooperativa Eléctrica Ltda. de San José de la Dormida
          </h1>
          <p className="text-lg text-white/90">Área Técnica</p>
        </motion.div>

        {/* Form Component */}
        <ReportForm />
      </motion.div>
    </main>
  )
}

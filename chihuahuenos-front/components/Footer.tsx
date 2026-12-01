import Link from "next/link";
import { LuMapPin, LuShieldCheck } from "react-icons/lu";

export default function Footer() {
    return (
        <footer className="bg-[#091B30] text-slate-300 border-t border-slate-800 mt-16">
            <div className="max-w-6xl mx-auto px-4 py-10 grid grid-cols-1 md:grid-cols-4 gap-8 text-sm">
                <div className="space-y-3">
                    <img
                        src="/logo.png"
                        alt="Logo Chihuahueños Transportes S.A. de C.V."
                        className="h-28 sm:h-32 w-auto object-contain"
                    />
                    <p className="text-xs text-slate-400 leading-relaxed">
                        Conectando el norte, centro y sur de la República Mexicana con unidades de 32 plazas, aire acondicionado y rastreo satelital.
                    </p>
                </div>

                <div>
                    <h3 className="text-white font-semibold mb-3 text-xs uppercase tracking-wider">Terminales Principales</h3>
                    <ul className="space-y-2 text-xs text-slate-400">
                        <li className="flex items-center gap-1.5">
                            <LuMapPin size={14} className="text-amber-400 shrink-0" /> Central Camionera Chihuahua
                        </li>
                        <li className="flex items-center gap-1.5">
                            <LuMapPin size={14} className="text-amber-400 shrink-0" /> Central de Autobuses Monterrey
                        </li>
                        <li className="flex items-center gap-1.5">
                            <LuMapPin size={14} className="text-amber-400 shrink-0" /> Terminal Central del Norte CDMX
                        </li>
                        <li className="flex items-center gap-1.5">
                            <LuMapPin size={14} className="text-amber-400 shrink-0" /> CAPU Puebla &amp; Terminal Oaxaca
                        </li>
                    </ul>
                </div>

                <div>
                    <h3 className="text-white font-semibold mb-3 text-xs uppercase tracking-wider">Atención y Accesos</h3>
                    <ul className="space-y-2 text-xs text-slate-400">
                        <li>
                            <Link href="/" className="hover:text-white transition">
                                Consulta de viajes
                            </Link>
                        </li>
                        <li>
                            <Link href="/my-tickets" className="hover:text-white transition">
                                Mis boletos y pase de abordar
                            </Link>
                        </li>
                        <li>
                            <Link href="/my-tickets" className="hover:text-white transition">
                                Verificación de identidad (INE)
                            </Link>
                        </li>
                        <li>
                            <Link href="/login" className="hover:text-white transition">
                                Portal de pasajeros
                            </Link>
                        </li>
                    </ul>
                </div>

                <div>
                    <h3 className="text-white font-semibold mb-3 text-xs uppercase tracking-wider">Requisitos de Abordaje</h3>
                    <div className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 text-xs text-slate-400 space-y-2">
                        <p className="flex items-center gap-1.5 text-slate-200 font-medium">
                            <LuShieldCheck size={16} className="text-emerald-400 shrink-0" />
                            Identificación Oficial Vigente
                        </p>
                        <p>
                            Presentarse 30 minutos antes de la salida con boleto digital e identificación oficial (INE o Pasaporte).
                        </p>
                    </div>
                </div>
            </div>

            <div className="border-t border-slate-800/80 py-4 px-4 text-center text-xs text-slate-500">
                © {new Date().getFullYear()} Transportes Chihuahueños S.A. de C.V. — Todos los derechos reservados.
            </div>
        </footer>
    );
}
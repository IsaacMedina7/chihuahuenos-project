"use client";

import { API_URL, TOKEN_NAME } from "@/constants";
import { Button, Card, CardBody, CardHeader, Input, Spinner } from "@nextui-org/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";
import { LuEye, LuEyeOff } from "react-icons/lu";

export default function LoginPage() {
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();
    const searchParams = useSearchParams();
    const justRegistered = searchParams.get("registered") === "true";
    const [showPassword, setShowPassword] = useState(false);

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setSubmitting(true);
        setError(null);

        const formData = new FormData(e.currentTarget);
        const authData = {
            userEmail: String(formData.get("userEmail") || "").trim(),
            userPassword: String(formData.get("userPassword") || ""),
        };

        try {
            const response = await fetch(`${API_URL}/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(authData),
                credentials: "include",
            });

            if (!response.ok) {
                setError("Correo o contraseña incorrectos.");
                setSubmitting(false);
                return;
            }

            const token = await response.text();
            if (token) {
                document.cookie = `${TOKEN_NAME}=${encodeURIComponent(token)}; path=/; max-age=${60 * 60 * 24 * 7}; samesite=lax`;
                const payload = JSON.parse(atob(token.split(".")[1]));
                const isAdmin = payload?.userRoles?.includes("Admin");
                router.push(isAdmin ? "/admin" : "/");
                router.refresh();
            }
        } catch {
            setError("No se pudo conectar con el servidor.");
            setSubmitting(false);
        }
    };

    return (
        <div className="flex justify-center items-center min-h-[75vh] w-full">
            <Card className="w-full max-w-md mx-auto shadow-xl border border-slate-200 overflow-hidden">
                <CardHeader className="bg-gradient-to-r from-[#0F2942] to-[#163A5F] text-white px-6 py-5 flex flex-col items-start gap-1">
                    <h1 className="text-2xl font-extrabold text-white">Iniciar Sesión</h1>
                    <p className="text-xs text-slate-300">Ingresa a tu cuenta de Chihuahueños S.A. de C.V.</p>
                </CardHeader>

                <CardBody className="px-6 py-6">
                    {justRegistered && (
                        <div className="mb-4 p-3 rounded-md bg-emerald-50 border border-emerald-300 text-emerald-800 text-sm">
                            Cuenta creada correctamente. Ya puedes iniciar sesión.
                        </div>
                    )}

                    {error && (
                        <div className="mb-4 p-3 rounded-md bg-red-50 border border-red-300 text-red-700 text-sm">
                            {error}
                        </div>
                    )}

                    <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
                        <Input
                            label="Correo electrónico"
                            name="userEmail"
                            type="email"
                            placeholder="ejemplo@correo.com"
                            isRequired
                            variant="bordered"
                        />
                        <Input
                            name="userPassword"
                            type={showPassword ? "text" : "password"}
                            label="Contraseña"
                            placeholder="••••••••"
                            variant="bordered"
                            isRequired
                            endContent={
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="text-slate-400 hover:text-[#0F2942] focus:outline-none"
                                    aria-label="Mostrar u ocultar contraseña"
                                >
                                    {showPassword ? <LuEyeOff size={18} /> : <LuEye size={18} />}
                                </button>
                            }
                        />

                        <Button
                            type="submit"
                            color="warning"
                            className="w-full bg-amber-400 hover:bg-amber-300 text-[#091B30] font-bold shadow-sm"
                            isDisabled={submitting}
                        >
                            {submitting ? <Spinner size="sm" color="current" /> : "Entrar"}
                        </Button>
                    </form>

                    <p className="text-sm text-center text-slate-600 mt-5">
                        ¿Aún no tienes cuenta?{" "}
                        <Link href="/signup" className="text-amber-500 hover:text-amber-600 font-bold hover:underline">
                            Regístrate aquí
                        </Link>
                    </p>
                </CardBody>
            </Card>
        </div>
    );
}
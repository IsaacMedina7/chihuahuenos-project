"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card, CardBody, CardHeader, Input, Spinner } from "@nextui-org/react";
import { LuEye, LuEyeOff } from "react-icons/lu";
import { API_URL, TOKEN_NAME } from "@/constants";

export default function SignupPage() {
    const router = useRouter();
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<{
        fullName?: string;
        email?: string;
        password?: string;
        confirmPassword?: string;
    }>({});

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError(null);
        setFieldErrors({});

        const formData = new FormData(e.currentTarget);
        const fullName = String(formData.get("userFullName") || "").trim();
        const email = String(formData.get("userEmail") || "").trim();
        const password = String(formData.get("userPassword") || "");
        const confirm = String(formData.get("confirmPassword") || "");

        const newErrors: typeof fieldErrors = {};

        if (fullName.length < 3) {
            newErrors.fullName = "Ingresa tu nombre y apellido (mínimo 3 caracteres).";
        }
        if (!email.includes("@") || !email.includes(".")) {
            newErrors.email = "Ingresa un correo electrónico válido (ej. usuario@dominio.com).";
        }
        if (password.length < 8) {
            newErrors.password = `Te faltan ${8 - password.length} caracteres (mínimo 8 en total).`;
        }
        if (password !== confirm) {
            newErrors.confirmPassword = "Las contraseñas no coinciden. Verifica mayúsculas y minúsculas.";
        }

        if (Object.keys(newErrors).length > 0) {
            setFieldErrors(newErrors);
            return;
        }

        setSubmitting(true);

        try {
            const res = await fetch(`${API_URL}/auth/signup`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    userFullName: fullName,
                    userEmail: email,
                    userPassword: password,
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                const raw = Array.isArray(data?.message) ? data.message.join(" ") : String(data?.message || "");
                if (
                    raw.toLowerCase().includes("already") ||
                    raw.toLowerCase().includes("exist") ||
                    raw.toLowerCase().includes("duplicate")
                ) {
                    setFieldErrors({ email: "Este correo electrónico ya está registrado. Intenta iniciar sesión." });
                } else if (raw.toLowerCase().includes("password")) {
                    setFieldErrors({ password: "La contraseña debe tener al menos 8 caracteres." });
                } else {
                    setError("No se pudo crear la cuenta. Revisa que tus datos sean correctos.");
                }
                setSubmitting(false);
                return;
            }

            router.push("/login?registered=true");
            router.refresh();
        } catch {
            setError("No se pudo conectar con el servidor. Verifica tu conexión e intenta de nuevo.");
            setSubmitting(false);
        }
    };

    return (
        <Card className="w-full max-w-md mx-auto border border-slate-200 shadow-xl bg-white overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-[#0F2942] to-[#163A5F] text-white px-6 py-5 flex flex-col items-start gap-1">
                <h1 className="text-2xl font-extrabold text-white">Crear Cuenta</h1>
                <p className="text-xs text-slate-200">
                    Regístrate para reservar y comprar tus boletos
                </p>
            </CardHeader>

            <CardBody className="p-6 space-y-5">
                {error && (
                    <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <Input
                        name="userFullName"
                        type="text"
                        label="Nombre completo"
                        placeholder="Ej. Isaac Cisneros"
                        variant="bordered"
                        isInvalid={Boolean(fieldErrors.fullName)}
                        errorMessage={fieldErrors.fullName}
                        onValueChange={() => setFieldErrors((p) => ({ ...p, fullName: undefined }))}
                        isRequired
                    />

                    <Input
                        name="userEmail"
                        type="email"
                        label="Correo electrónico"
                        placeholder="ejemplo@correo.com"
                        variant="bordered"
                        isInvalid={Boolean(fieldErrors.email)}
                        errorMessage={fieldErrors.email}
                        onValueChange={() => setFieldErrors((p) => ({ ...p, email: undefined }))}
                        isRequired
                    />

                    <Input
                        name="userPassword"
                        type={showPassword ? "text" : "password"}
                        label="Contraseña (mínimo 8 caracteres)"
                        placeholder="••••••••"
                        variant="bordered"
                        isInvalid={Boolean(fieldErrors.password)}
                        errorMessage={fieldErrors.password}
                        onValueChange={() => setFieldErrors((p) => ({ ...p, password: undefined }))}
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

                    <Input
                        name="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        label="Repetir contraseña"
                        placeholder="••••••••"
                        variant="bordered"
                        isInvalid={Boolean(fieldErrors.confirmPassword)}
                        errorMessage={fieldErrors.confirmPassword}
                        onValueChange={() => setFieldErrors((p) => ({ ...p, confirmPassword: undefined }))}
                        isRequired
                        endContent={
                            <button
                                type="button"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                className="text-slate-400 hover:text-[#0F2942] focus:outline-none"
                                aria-label="Mostrar u ocultar confirmación de contraseña"
                            >
                                {showConfirmPassword ? <LuEyeOff size={18} /> : <LuEye size={18} />}
                            </button>
                        }
                    />

                    <Button
                        type="submit"
                        color="warning"
                        className="w-full bg-amber-400 hover:bg-amber-300 text-[#091B30] font-bold shadow-sm"
                        isDisabled={submitting}
                    >
                        {submitting ? <Spinner size="sm" color="current" /> : "Registrarse"}
                    </Button>
                </form>

                <p className="text-center text-xs text-slate-500">
                    ¿Ya tienes una cuenta?{" "}
                    <Link href="/login" className="text-amber-500 hover:text-amber-600 font-bold hover:underline">
                        Inicia sesión
                    </Link>
                </p>
            </CardBody>
        </Card>
    );
}
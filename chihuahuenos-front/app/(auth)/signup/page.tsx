"use client";

import { API_URL } from "@/constants";
import { Button, Card, CardBody, CardHeader, Input, Spinner } from "@nextui-org/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export default function SignupPage() {
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError(null);

        const formData = new FormData(e.currentTarget);
        const userFullName = String(formData.get("userFullName") || "").trim();
        const userEmail = String(formData.get("userEmail") || "").trim();
        const userPassword = String(formData.get("userPassword") || "");
        const confirmPassword = String(formData.get("confirmPassword") || "");

        if (userPassword.length < 8) {
            setError("La contraseña debe tener al menos 8 caracteres.");
            return;
        }

        if (userPassword !== confirmPassword) {
            setError("Las contraseñas no coinciden.");
            return;
        }

        setSubmitting(true);
        try {
            const response = await fetch(`${API_URL}/auth/signup`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userFullName, userEmail, userPassword }),
            });

            const data = await response.json();

            if (!response.ok) {
                const msg = Array.isArray(data?.message) ? data.message.join(", ") : data?.message;
                setError(msg || "No se pudo completar el registro.");
                setSubmitting(false);
                return;
            }

            router.push("/login?registered=true");
        } catch {
            setError("Error de conexión con el servidor.");
            setSubmitting(false);
        }
    };

    return (
        <div className="flex justify-center items-center min-h-[75vh]">
            <Card className="w-full max-w-md shadow-xl border border-slate-200">
                <CardHeader className="bg-gradient-to-r from-[#0F2942] to-[#163A5F] text-white px-6 py-5 flex flex-col items-start gap-1">
                    <h1 className="text-2xl font-extrabold text-white">Crear Cuenta</h1>
                    <p className="text-xs text-slate-200">
                        Regístrate para reservar y comprar tus boletos
                    </p>
                </CardHeader>

                <CardBody className="px-6 py-6">
                    {error && (
                        <div className="mb-4 p-3 rounded-md bg-red-50 border border-red-300 text-red-700 text-sm">
                            {error}
                        </div>
                    )}

                    <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
                        <Input
                            label="Nombre completo"
                            name="userFullName"
                            type="text"
                            placeholder="Ej. Isaac Cisneros"
                            isRequired
                            variant="bordered"
                        />
                        <Input
                            label="Correo electrónico"
                            name="userEmail"
                            type="email"
                            placeholder="ejemplo@correo.com"
                            isRequired
                            variant="bordered"
                        />
                        <Input
                            label="Contraseña (mínimo 8 caracteres)"
                            name="userPassword"
                            type="password"
                            placeholder="••••••••"
                            isRequired
                            variant="bordered"
                        />
                        <Input
                            label="Repetir contraseña"
                            name="confirmPassword"
                            type="password"
                            placeholder="••••••••"
                            isRequired
                            variant="bordered"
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

                    <p className="text-sm text-center text-slate-600 mt-5">
                        ¿Ya tienes una cuenta?{" "}
                        <Link href="/login" className="text-amber-500 hover:text-amber-600 font-bold hover:underline">
                            Inicia sesión
                        </Link>
                    </p>
                </CardBody>
            </Card>
        </div>
    );
}
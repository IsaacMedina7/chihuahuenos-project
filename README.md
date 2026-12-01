# Transportes Chihuahueños S.A. de C.V. — Sistema de Reservación y Venta de Boletos

Plataforma web full-stack para la búsqueda de viajes, selección interactiva de asientos con bloqueo temporal, compra de boletos, verificación de identidad oficial en AWS S3 y gestión operativa de flota.

## Stack Tecnológico

* **Frontend:** Next.js 14 (App Router), TypeScript, Tailwind CSS, NextUI, React Icons.
* **Backend:** NestJS, TypeORM, PostgreSQL 16, Passport JWT, Class-Validator, Swagger.
* **Almacenamiento en la Nube:** AWS S3 (carga y validación de identificaciones oficiales INE).
* **Infraestructura:** Docker & Docker Compose.

## Despliegue Rápido con Docker

1. Clonar el repositorio y ubicarse en la raíz `chihuahuenos-project`.
2. Configurar las variables de entorno tomando como base `.env.example` en `chihuahuenos-back` y `chihuahuenos-front`.
3. Levantar los servicios:
   ```bash
   docker compose up -d --build

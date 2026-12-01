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

4. Accesos locales:
   * **Portal Web:** `http://localhost:3001`
   * **API Backend:** `http://localhost:4000`
   * **Documentación Swagger:** `http://localhost:4000/api`

## Credenciales de Prueba (Seeder Automático)

* **Operador Administrador:** `admin@chihuahuenos.com` / `Admin1234!`
* **Pasajero de Prueba:** `cliente@chihuahuenos.com` / `Cliente1234!`

## Funcionalidades Principales

* **Cartelera y Búsqueda:** Filtrado por estado de origen, destino y fecha de salida (precarga automática de rutas como Oaxaca - Puebla, Chihuahua - Nuevo León, Baja California Norte - Baja California Sur y Chihuahua - CDMX).
* **Mapa Interactivo de 32 Asientos:** Apartado temporal de 5 minutos contra compras simultáneas y compra atómica.
* **Perfil de Pasajero (`/my-tickets`):** Historial de boletos emitidos y subida de identificación oficial (INE) a AWS S3.
* **Panel Administrativo (`/admin`):** Métricas de ingresos y ocupación, aprobación/rechazo de INE, gestión de roles de administrador, altas/bajas de rutas y programación de viajes.

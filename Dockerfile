# =============================================================================
# Imagen de la aplicación Cafetería Origen
# =============================================================================
FROM node:22-alpine

# Descripción de la imagen y usuario no root para reducir privilegios.
LABEL org.opencontainers.image.title="Cafetería Origen" \
      org.opencontainers.image.description="Sitio web + API para el práctico de Ciberseguridad"

WORKDIR /app

# Dependencias primero (capa cacheable). Se instalan también las de desarrollo
# porque `npm test` se ejecuta DENTRO del contenedor (npm test debe quedar en
# verde tal como se pide en la consigna del parcial).
COPY package.json package-lock.json tsconfig.json vitest.config.mts ./
RUN npm ci --no-audit --no-fund

# Código de la aplicación (TypeScript: lo ejecuta tsx, sin paso de compilación)
COPY src ./src
COPY scripts ./scripts
COPY tests ./tests
# Esquema de la base: los tests lo cargan en PGlite (base en memoria).
COPY docker/initdb ./docker/initdb

# Archivos de infraestructura: el checklist de seguridad los revisa también
# (configuración de Docker, mínimos privilegios en la base de datos).
COPY docker-compose.yml Dockerfile ./

# CFG-05: crear uploads con dueño node y ejecutar la app sin root.
RUN mkdir -p /app/uploads && chown -R node:node /app/uploads
USER node

EXPOSE 3000

# Liveness del contenedor: /api/salud
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://127.0.0.1:3000/api/salud || exit 1

CMD ["node", "--import", "tsx", "src/server.ts"]

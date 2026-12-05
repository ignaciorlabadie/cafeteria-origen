# 📚 Sesiones exportadas — Plantilla

> **Estado: plantilla.** El PDF exige **al menos 3 sesiones** exportadas o enlazadas: una de
> especificación, una de implementación con TDD y una de seguridad. Esta carpeta deja el índice, el
> método de exportación y las fichas listas para completar.
>
> Antes de la entrega: completar cada ficha, reemplazar los placeholders por el log o el link real y
> borrar este aviso.

## Qué se entrega

| Sesión | Archivo | Tipo | Estado |
|---|---|---|---|
| 01 | [`sesion-01-especificacion.md`](./sesion-01-especificacion.md) | Especificación con SDD | ⬜ Plantilla |
| 02 | [`sesion-02-tdd.md`](./sesion-02-tdd.md) | Implementación con TDD | ⬜ Plantilla |
| 03 | [`sesion-03-seguridad.md`](./sesion-03-seguridad.md) | Fallas 25 a 32 | ⬜ Plantilla |

## Cómo exportar

### OpenCode

1. Abrir la sesión que se quiere entregar.
2. Usar el comando de exportación o el link de `/share` de la sesión.
3. Guardar el log como `docs/sesiones/sesion-NN-<tema>.md` o pegar el link en la ficha.
4. Revisar el log antes de guardarlo (ver “Datos sensibles”).

### Claude Code

1. Abrir la sesión.
2. Ejecutar `/export`.
3. Guardar el archivo en `docs/sesiones/` con el nombre de la ficha correspondiente.

## Datos sensibles

Antes de guardar o enlazar un log, verificar que no contenga:

- tokens, cookies, `sid` ni `csrf` reales;
- contraseñas o hashes;
- datos personales de terceros;
- rutas absolutas con el nombre de usuario del sistema;
- contenido de `.env` o credenciales de la base.

Si el log es muy largo, se enlaza el share y se resume en la ficha la decisión principal, el test en
rojo y la corrección.

## Qué debe mostrar cada ficha

- La spec que se estaba trabajando y su enlace.
- La decisión principal tomada en la sesión.
- Evidencia de TDD: el test en rojo y el commit en verde (o el nombre del test).
- Un error del agente detectado y cómo se corrigió.
- El enlace o el archivo del log completo.

Estas fichas se complementan con [`USO-DE-IA.md`](../../USO-DE-IA.md), que contiene la bitácora
crítica de al menos 5 entradas.

# proyectosinmobiliarios

App para buscar vivienda en Manizales: un mapa con proyectos de vivienda nueva, propiedades publicadas y arriendos, con herramientas para comparar y decidir entre arrendar, comprar con crédito o con leasing habitacional.

Publicada en https://proyectosinmobiliarios.vercel.app

## Cómo está armada

| Parte | Dónde | Qué hace |
|---|---|---|
| Frente (Next.js 15, React, Tailwind) | `Prueba/FRONT/propital` en este repo, desplegado en Vercel | Mapa, páginas y calculadoras |
| Backend (FastAPI + MongoDB) | Repo [`juandiegou/backprop`](https://github.com/juandiegou/backprop), desplegado en Render (`propital-back`) | Datos, usuarios, ingreso de las búsquedas |
| Búsquedas programadas | Tareas programadas de Claude | Cada mañana buscan arriendos y cada viernes proyectos, condiciones de leasing y subsidios; los envían al backend con una clave que solo sirve para `/ingesta` |
| Tasas de leasing en vivo | `src/pages/api/tasas-leasing.ts` | Consulta el reporte semanal de la Superfinanciera (datos.gov.co, `qzsc-9esp`) |

## Páginas

- **Mapa** (`/viewer`): ofertas, propiedades y, con sesión de administrador, arriendos; filtros Compra/Arriendo y precio, lista al lado, popup al tocar un punto, lugar de referencia y orden por cercanía.
- **Ofertas** (`/ofertas`): proyectos encontrados por la búsqueda semanal, exportables a Excel.
- **Mis arriendos** (`/arriendos`, administrador y clientes): anuncios de la búsqueda diaria, marcas ⭐/descartado, tope, barrios preferidos, presupuesto total, historial de precio, visitas y notas. Cada cliente tiene su propia búsqueda (tope, barrios, marcas y seguimiento, en `/mis-arriendos` del backend): ve los anuncios encontrados para él y los que caben en su tope (mientras no define su tope, ve todos y la app le avisa que lo defina). Sus arriendos también salen en el mapa. Marcar duplicados, ocultar y borrar anuncios es solo del administrador.
- **Novedades** (`/novedades`): lo nuevo desde la última revisión, con alertas.
- **Comparar** (`/comparar`): hasta 3 opciones lado a lado.
- **Calculadora** (`/calculadora`): ¿arriendo o compro? y simulador de subsidios.
- **Leasing** (`/leasing`): simulador, condiciones por entidad, tasas de la semana y beneficio tributario.
- Marketplace original: inmobiliarias, asesores, clientes, favoritos y separaciones (`/admin/gestion`, `/inmobiliaria`, `/asesor`, `/cuenta`).

## Desarrollo del frente

```bash
cd Prueba/FRONT/propital
npm install
cp .env.example .env.local   # y completa el token de Mapbox
npm run dev                  # http://localhost:3000
npm test                     # pruebas de cálculos y alertas
npm run build
```

Variables de entorno:

| Variable | Uso |
|---|---|
| `NEXT_PUBLIC_API` | URL del backend (por ejemplo `https://propital-back.onrender.com`) |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Token público de Mapbox para el mapa y los tiempos de desplazamiento |

Lo que cada usuario configura para sí (lugar de referencia, ingreso, gastos, elementos para comparar) se guarda solo en su navegador.

## Análisis de código

El workflow `.github/workflows/codacy.yml` analiza el código con Codacy (ESLint para el frente). `pmd-ruleset.xml` queda para Codacy; si el proyecto no tiene Java, PMD se puede deshabilitar en la configuración de Codacy. Dependabot revisa las dependencias de `Prueba/FRONT/propital`.

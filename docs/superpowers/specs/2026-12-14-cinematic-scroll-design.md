# Hero cinemático — diseño (fase 1: prototipo)

Fecha: 2026-12-14 · Rama: `feat/cinematic-scroll-3d` · PR destino: `develop`

## Intención y por qué

Eduardo quiere que su portafolio se sienta vivo, interactivo y hermoso. El sitio ya tiene un objetivo (ver `docs/hiring-conversion-2026-10-27.md`): que un reclutador o cliente identifique a Em3rc0d = Eduardo Merino, sepa qué proyecto abrir y lo contacte. La primera fase es **solo un prototipo del hero 3D**. Sirve para decidir con evidencia si la escena mejora esa primera impresión frente a la versión estática actual.

**Criterio de decisión:** se comparan lado a lado la versión estática y la cinemática, con el mismo contenido. La escena se queda si ayuda a entender más rápido **qué hace Eduardo, qué proyecto vale la pena abrir y cómo contactarlo**, sin entorpecer esas acciones. Completar fases posteriores es secundario a ese resultado.

Esto revierte de forma consciente la decisión anterior de retirar el WebGL de la portada (`tests/scene.spec.ts`, `scripts/payload-budget.mjs`). Esas reglas se reescriben con el nuevo contrato; no se desactivan.

## La historia de la escena: cada estado tiene una función

La secuencia *Field → System → Product* debe contar cómo Eduardo convierte una señal del mundo real en algo útil, no solo cambiar la forma de las partículas.

| Estado | Función | Qué se ve | Pie (EN / ES / PT) |
|---|---|---|---|
| **Campo** (scroll 0–0,3) | **Recoge una señal** | Lecturas dispersas y ruidosas; algunas faltan (huecos tenues que parpadean). Una línea de escaneo cobre recorre la nube y las lecturas que cruza quedan "capturadas" (se encienden). | Raw signal: scattered, noisy, incomplete. / Señal cruda: dispersa, ruidosa, incompleta. / Sinal bruto: disperso, ruidoso, incompleto. |
| **Sistema** (0,3–0,65) | **La organiza** | Las lecturas capturadas fluyen por aristas hacia nodos de una red que se enciende con pulsos. Las lecturas faltantes no se inventan: quedan como huecos marcados aparte (*MISSING ≠ ZERO*). | Organized: sources connected, gaps kept visible. / Organizada: fuentes conectadas, vacíos visibles. / Organizado: fontes conectadas, lacunas visíveis. |
| **Producto** (0,65–1) | **Muestra qué decisión permite tomar** | La red converge en el Build Core (27 módulos, núcleo cobre) y de él sale un único haz hacia un marcador **DECISION**, con el mismo lenguaje visual de la constelación de evidencia de PlacaClara. | A decision you can act on — and what is still unknown. / Una decisión accionable, y lo que aún no se sabe. / Uma decisão acionável — e o que ainda não se sabe. |

Las etiquetas `FIELD / SYSTEM / PRODUCT` del hero se iluminan en sincronía. El pie del estado activo se muestra junto a la escena: es HTML real, `aria-live="off"`, y por defecto muestra el pie de Campo.

## Objetivos (fase 1)

1. Hero 3D en escritorio con los tres estados anteriores, conducido por el scroll nativo y con una leve reacción al cursor.
2. **El titular, el texto y los tres CTA son visibles y usables desde el primer pintado**, antes de que cargue la escena, y nunca quedan tapados por ella.
3. Versión estática comparable: la misma página con `?scene=off`, o con "reducir movimiento", muestra el hero actual con la foto.
4. Capturas y video lado a lado (estática vs. cinemática) para la decisión.

## Fuera de esta fase

- Revelados con scroll, tilt y botones magnéticos: se decidirá cuáles merecen existir después de evaluar el hero.
- Transiciones tarjeta → caso: serán una **prueba independiente** más adelante. Antes hay que verificar tipos, build, navegación y regreso con el lockfile actual: el repo fija `react@19.2.8` y la App Router usa el React que trae Next.
- Escena en móvil: **en móvil se mantiene la foto estática**. Solo se activará si una prueba en un dispositivo real demuestra que el texto se lee bien y el CTA responde.
- Arreglos de interfaz (menú del CV, borde de la sección clara, respaldo de imágenes rotas) y migración de imágenes de Drive.
- Cambios de textos existentes, rutas, idiomas, proyectos destacados o afirmaciones. Lo único que se añade son los tres pies de estado.

## Anti-objetivos

- Scroll secuestrado: nada se pinea ni se frena; la escena sigue el scroll nativo.
- Contenido oculto o retrasado por la escena; titular o CTA tapados.
- LCP o CLS peores que la línea base.
- Tirones al hacer scroll (frames largos) causados por la escena.

## Restricciones

- Stack actual: Next.js 16 App Router, React 19, TypeScript, Three.js directo. Sin dependencias nuevas.
- Escena con carga diferida y solo en escritorio (`min-width: 761px` y puntero fino). Chunk ≤ **180 000 bytes gzip**; JS total < 1,5 MB gzip; 0 modelos o texturas descargados.
- Reutilizar el ciclo de vida de `scene-runtime.ts`: DPR adaptativo, pausa fuera de pantalla, degradación BALANCED → LOW → STATIC, pérdida de contexto y `dispose`.
- Reducir movimiento o `?scene=off` → sin canvas.
- EN/ES/PT funcionan igual.

## Enfoques considerados

| Enfoque | Qué es | Veredicto |
|---|---|---|
| **A. Cinemático con scroll** | Hero 3D que se transforma con el scroll, más interacciones | **Elegido**, empezando solo por el hero |
| B. Mundo 3D completo | Portada como espacio 3D navegable | Descartado: pesado, peor en móvil y SEO |
| C. Microinteracciones casi sin 3D | Revelados y hovers | Descartado como base; sus piezas se reevaluarán tras el prototipo |

## Verificación del prototipo

- **Recorrido del visitante:** en escritorio con escena, el h1 es visible y legible (contraste del área de texto sin cambios, sin elementos encima). Se puede abrir un caso desde la portada y volver al inicio, y la escena se recupera.
- **Escena:** un canvas en la portada de escritorio, cero en móvil, en otras rutas, con reducir movimiento y con `?scene=off`. Los estados cambian con el scroll y el pie coincide con el estado.
- **Fluidez:** durante un scroll programado de arriba abajo se registran los intervalos entre frames y las tareas largas como evidencia. Ninguna tarea larga supera 100 ms.
- **Rendimiento:** LCP y CLS de laboratorio no peores que la línea base. Gate de peso de la escena.
- Lint, typecheck, build y la suite completa de Playwright (incluido axe).
- Capturas y video: estática vs. cinemática.

## Línea base (2026-12-14, antes de cambios)

Prueba de laboratorio existente (390×844, 150 ms de latencia, 1,6 Mbps, CPU 4× más lenta, Chromium), tres corridas: LCP 1120 / 964 / 976 ms (mediana 976 ms), CLS 0,0036, 426 elementos DOM. Límites derivados para el prototipo: LCP ≤ 1232 ms (máximo × 1,1) y CLS ≤ 0,024 (línea base + 0,02).

## Entrega

Commits en la rama y un PR borrador hacia `develop` con la evidencia, para que corran CI y la preview de Vercel. Sin merge hasta que Eduardo decida.

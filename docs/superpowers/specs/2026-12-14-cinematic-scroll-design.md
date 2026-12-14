# Portafolio cinemático con scroll — diseño

Fecha: 2026-12-14 · Rama: `feat/cinematic-scroll-3d`

## Intención y por qué

Eduardo quiere que su portafolio se sienta **vivo, interactivo, con transiciones y hermoso**. El objetivo del sitio no cambia (ver `docs/hiring-conversion-2026-10-27.md`): que un reclutador o cliente identifique a Em3rc0d = Eduardo Merino, revise su trabajo y lo contacte. La capa cinemática debe reforzar ese mensaje (*Field → System → Product*), no competir con él.

Esto revierte de forma consciente la decisión anterior de retirar el WebGL de la portada (`tests/scene.spec.ts`, `scripts/payload-budget.mjs`). Esas reglas se reescriben con el nuevo contrato; no se desactivan.

## Objetivos

1. **Hero 3D vivo.** Una pieza 3D en la portada que reacciona al cursor y se transforma con el scroll en tres estados:
   - **Campo:** nube de partículas sueltas que respira y se mueve un poco (la señal del mundo real).
   - **Sistema:** las partículas se ordenan en una red de nodos conectados por líneas finas (la ingeniería).
   - **Producto:** la red converge en la forma sólida del "Build Core" existente (`src/lib/scene/core-model.ts`, 27 módulos con núcleo cobre).
   Las etiquetas `FIELD / SYSTEM / PRODUCT` del hero se iluminan en sincronía con el estado actual.
2. **Revelado de secciones con el scroll.** Títulos (por líneas), imágenes de proyectos (máscara/parallax suave) y tarjetas (escalonadas) entran al aparecer en pantalla.
3. **Transición de proyecto.** Al hacer clic en una tarjeta de proyecto (destacados de la portada, "Deeper systems" e índice `/systems`), la imagen y el título de la tarjeta se expanden hasta la portada del caso, sin pantallazo. También al volver atrás.
4. **Detalles finos.** Botones principales con leve efecto magnético; imágenes de proyecto con inclinación/profundidad al pasar el cursor.
5. **Pulido de interfaz.** El "CV" y su flecha en el menú son un solo elemento; la sección clara "Trust has a source" del caso entra con una transición de color en vez de un corte brusco; las tarjetas "Deeper systems" no muestran imágenes rotas (si la imagen falla, se usa el artefacto SVG existente).

## No objetivos

- No se cambian textos, rutas, idiomas, proyectos destacados ni límites de lo que se afirma.
- No se añaden páginas, formularios, analíticas ni backend.
- No se migran las imágenes de Google Drive en este trabajo (requiere que Eduardo entregue los archivos). Solo se añade el respaldo ante fallo del punto 5.

## Anti-objetivos (fracaso aunque "funcione")

- **Scroll secuestrado:** el scroll nunca se bloquea, se ralentiza ni se "pinea" contenido; la animación sigue al scroll nativo.
- Contenido invisible sin JavaScript, sin WebGL o con "reducir movimiento": todo debe verse completo y bonito en esos casos.
- Que el hero tarde más en mostrar el titular (LCP) o que la página salte (CLS) respecto a hoy.
- Que en móvil gama media se sienta trabado o caliente el teléfono.
- Animaciones que tapan o retrasan los botones "Explorar el trabajo", "Descargar CV" y "Hablar de un puesto".

## Restricciones

- Stack actual: Next.js 16 App Router, React 19, TypeScript, Three.js directo (ya en dependencias), `motion` (ya en dependencias, sin uso hoy). Sin dependencias nuevas salvo que el plan justifique alguna diminuta.
- Escena 3D: carga diferida tras el HTML; chunk ≤ **180 000 bytes gzip** (gate histórico); JS total < 1,5 MB gzip (gate actual); 0 modelos/texturas descargados (todo procedural).
- Reutilizar el runtime existente (`scene-runtime.ts`): DPR adaptativo, pausa fuera de pantalla, degradación BALANCED → LOW → STATIC, manejo de pérdida de contexto, `dispose`.
- `prefers-reduced-motion: reduce` → sin canvas, sin revelados, sin transiciones de página; se ve el diseño estático actual.
- Tres idiomas (EN/ES/PT): todo funciona igual en rutas localizadas.
- Accesibilidad: lo decorativo es `aria-hidden`; foco y teclado intactos; los tests axe siguen pasando.

## Enfoques considerados

| Enfoque | Qué es | A favor | En contra |
|---|---|---|---|
| **A. Cinemático con scroll** (elegido) | Hero 3D que se transforma con el scroll + revelados + transición de tarjeta a caso + microinteracciones | "Wow" claro sin sacrificar lectura rápida, SEO ni móvil | Más trabajo que C |
| B. Mundo 3D completo | Portada como espacio 3D navegable | Lo más espectacular | Pesado, peor en móvil y SEO, confunde a reclutadores |
| C. Microinteracciones casi sin 3D | Revelados y hovers, 3D mínimo | Ligero y seguro | No llega al impacto que se pide |

Eduardo eligió **A**.

## Decisiones del cómo (llamadas mías, corregibles)

**Hero.** En escritorio la pieza 3D ocupa la mitad derecha del hero, sobre la foto actual. La foto queda en el HTML como respaldo (sin JS/WebGL/reducir movimiento) y se atenúa cuando la escena está lista. En móvil la pieza va detrás del texto, atenuada, con menos partículas y sin reacción al cursor (sí al scroll y a una leve deriva automática).

**Mapeo del scroll.** El progreso va de 0 (hero arriba del todo) a 1 (hero a punto de salir de pantalla). Campo en 0–0,3, Sistema en 0,3–0,65 y Producto en 0,65–1, con transiciones suavizadas. Sin pinning: con un scroll normal se ve la historia completa en el primer pantallazo y medio.

**3D técnico.** Un único `Points` con shader propio que interpola entre tres posiciones objetivo por partícula (nube, nodos de red, superficie del core), más `LineSegments` para las aristas de la red con opacidad ligada al estado. En "Producto" aparecen los 27 módulos sólidos. Presupuesto orientativo: ~3 000 partículas en escritorio y ~1 200 en móvil; ≤ 80 draw calls. Paleta: cobre `--copper` para el núcleo y la red, gris-azulado para la nube.

**Revelados.** Se usa la API vanilla de `motion` (`inView`, `animate`, `scroll`) desde un componente cliente pequeño. El estado oculto inicial solo se aplica cuando JS añade la clase `motion-ready` a `<html>`; sin JS no se oculta nada.

**Transición tarjeta → caso.** Navegación del App Router envuelta en View Transitions (`document.startViewTransition` o el soporte experimental de Next/React, lo que resulte más estable en la versión instalada), con `view-transition-name` por slug en la imagen y el título de la tarjeta y en el hero del caso. En navegadores sin soporte la navegación es normal.

**Microinteracciones.** Solo con `(hover: hover) and (pointer: fine)`. Magnetismo ≤ 6 px. Inclinación ≤ 6°.

## Verificación

- Reescribir `tests/scene.spec.ts`:
  - Portada en escritorio y en móvil: hay canvas y llega a `data-scene-ready="true"`.
  - Con reducir movimiento: sin canvas, con foto/fallback visible.
  - Con el scroll: el estado cambia (`data-scene-stage` = field/system/product).
  - Sin desbordamiento horizontal en móvil.
- Actualizar `scripts/payload-budget.mjs`: exige que la escena exista y pese ≤ 180 KB gzip.
- Test de transición: clic en una tarjeta → el caso carga con el título correcto; atrás → la portada vuelve.
- Lint, typecheck, build, todos los tests de Playwright (incluido axe) y la prueba de laboratorio de LCP/CLS: no peores que la línea base medida hoy en esta rama antes de cambiar nada.
- Capturas y un video corto del hero para que Eduardo lo vea.

## Entrega

1. **Primer hito: prototipo del hero 3D** en la rama, con capturas y video para la reacción de Eduardo antes de seguir.
2. Luego revelados, transiciones, microinteracciones y pulido.
3. PR desde `feat/cinematic-scroll-3d` con la evidencia. No se hace merge sin el visto bueno de Eduardo.

## Queda a criterio de quien lo construya

Curvas de easing exactas, número fino de partículas tras medir, la forma exacta de la red (siempre que se lea como "sistema"), duración de los revelados (300–700 ms) y la API concreta de View Transitions según lo que soporte la versión instalada.

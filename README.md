# Mandala de Disciplina

PWA de seguimiento de hábitos mensual, con dos vistas: un mandala radial (como
la plantilla de papel) y una bitácora tipo tabla. Sin backend, sin build step:
HTML + CSS + JS puro. Todo se guarda en `localStorage` del navegador.

## Cómo usarla

- **Añadir hábitos**: escribe el nombre y da "Añadir". Cada hábito se convierte
  en un anillo del mandala (o una fila en la bitácora).
- **Marcar un día**: toca una celda para ciclar entre vacío → cumplido (verde)
  → fallido (rojo) → vacío otra vez.
- **Cambiar de vista**: pestañas "Mandala" / "Bitácora" arriba.
- **Navegar meses**: flechas junto al mes/año. Cada mes guarda su propio
  historial, observaciones y metas — los hábitos son los mismos en todos los
  meses.
- **Racha y % de cumplimiento**: se calculan solos, se muestran junto a cada
  hábito y en la barra de estadísticas.
- **Instalar como app**: desde el navegador (menú "Agregar a pantalla de
  inicio" en móvil, o el ícono de instalar en la barra de direcciones en
  escritorio). Funciona offline una vez cargada la primera vez.

## Estructura

```
index.html      — estructura de la página
styles.css      — estilos (tema oscuro "bitácora de disciplina")
app.js          — toda la lógica: estado, mandala SVG, bitácora, hábitos
manifest.json   — metadata de instalación PWA
sw.js           — service worker (cache offline)
icons/          — íconos de la app (192, 512, 512 maskable)
```

## Desplegar en Vercel

No requiere build. Dos formas:

**Opción A — CLI:**
```bash
npm i -g vercel
cd mandala-disciplina
vercel --prod
```

**Opción B — Drag & drop:**
1. Ve a https://vercel.com/new
2. Arrastra la carpeta completa (o conéctala desde un repo de GitHub).
3. Framework preset: "Other" (no build command, no output directory especial —
   sirve los archivos tal cual).

Una vez desplegado, ábrelo desde el celular y agrégalo a tu pantalla de
inicio para usarlo como app nativa.

## Notas técnicas

- Los datos viven solo en el navegador donde lo uses (localStorage). No hay
  sincronización entre dispositivos — si lo instalas en el celular y en la
  compu, son dos historiales separados. Si más adelante quieres sincronizar
  entre dispositivos, se puede agregar una capa con Supabase, similar a como
  ya lo has hecho en otros proyectos.
- El mandala se dibuja como SVG generado en tiempo real (sectores anulares
  calculados con trigonometría), así que se adapta automáticamente a meses
  de 28, 29, 30 o 31 días.
# Mandala-diciplina

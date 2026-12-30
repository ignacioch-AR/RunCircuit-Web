# Calendario público de RunCircuit

30/12 · Retirado el texto explicativo «Distancia aproximada en línea recta… No requiere GPS» del panel de filtros a pedido del titular. Se mantiene el cálculo y Limpiar filtros. Recursos filters4.

## Filtros compactos y distancias clásicas ·30/12/2026

Se retiraron los rótulos visibles de distancia/localidad/cercanía, conservando labels accesibles; campos38px, separación menor y placeholder «Tu localidad (3 letras o más)». Mantiene todas las opciones anteriores y suma Media Maratón (21km:21–21,1) y Maratón (42km:42–42,195), aceptando distancias redondeadas/oficiales del catálogo. Lógica compartida calendar.mjs igual en ambos repositorios; la publicación web no implica nueva OTA móvil. Pruebas de límites, filtros reales, resumen y panel320/367/1280 correctas. Recursos filters3.

## Ajuste compacto ·30/12/2026

Subtítulo continuo «Calle, Trail y Ultra. Explorá…», botón a la derecha, buscador38px sin rótulo visible (etiqueta accesible conservada). Tarjetas104px con miniatura contenida y espacios constantes para título/badges/localidad/distancias; títulos largos con máximo dos líneas y texto completo disponible al abrir la carrera. Al mostrar cercanía, todas pasan a120px para conservar esa línea. Miniatura móvil46×60px, sin alterar la altura por proporciones del flyer. Pruebas320/367/1280px: igualdad de alturas, buscador/etiqueta, encabezado, imágenes y navegación correctos; actualización automática sin cambios. Versión de recursos compact2.

## Encabezado y flyers ·30/12/2026

Título en una línea con tamaño adaptable incluso a320px; «¿Falta una carrera?» integrado a la derecha de «Calle, Trail y Ultra», sin fila independiente. Aviso de actualización al pie, conservando role=status y mensajes de error. Se mantiene navegación y contacto al pie.

Las tarjetas incorporan miniatura junto a la fecha, flyer completo ampliable en el detalle y recuadro por categoría cuando falta imagen. Sólo se aceptan URLs HTTPS del almacenamiento público moderation-approved de RunCircuit. Imágenes con carga diferida, tamaño reservado y fallback ante error, sin scripts inline. No se descargan flyers desde calendarios externos ni se aprueban imágenes nuevas.

El nuevo RPC aditivo get_public_race_calendar_with_images conserva la selección y paginación del RPC original con RLS/security invoker y sólo agrega flyer_url aprobado; el RPC anterior sigue intacto para clientes existentes. Migración remota20261230114842, preparada en el repositorio privado de app. Catálogo regenerado:25 carreras y5flyers (Villa del Dique, Reyes, Pinamar, Alturas de Punilla, Carlos Paz). Otros20 aún sin flyer aprobado; no se presentan imágenes genéricas como fotos del evento. Nuevas imágenes aprobadas se incorporan con la reconsulta automática normal. Regenerar HTML cuando corresponda para lectura sin JS.

Pruebas: check-calendar-images.mjs en320/367/1280px, imágenes reales cargadas, detalle, CTA, fallback, URLs rechazadas y lectura sin JS; check-calendar-refresh.mjs y batería de filtros/navegación con API pública real desde repositorio app. Capturas y evidencia en docs/qa/calendar-images-20261230* del repositorio privado. Cambio de web pública; no OTA ni compilación móvil o envío a tiendas.

Publicado28/12/2026 desde main, fuente de funciones bc4bd5f; GitHub Pages52334397126 completó success. Sitio https://runcircuit.com.ar/carreras/. La rama codex/race-calendar conserva la preparación original.

- `/carreras/`: calendario sin login, categorías Calle/Trail/Ultra, distancia deportiva y cercanía por localidad. Datos públicos consultados con la clave anon/publishable del navegador; nunca usar service-role.
- `/carreras/<uuid>/`: ficha HTML indexable para cada carrera incluida al generar el sitio.
- `/carreras/detalle/?id=<uuid>`: acceso funcional para nuevas carreras aprobadas después de generar el sitio. La lista viva usa esta ruta hasta la próxima generación estática; evita enlaces rotos.
- La lista y las fichas consultan `get_public_race_calendar` en Supabase; sólo devuelve carreras aprobadas y seleccionadas para publicación por un administrador. No participantes ni perfiles.
- El HTML inicial permite leer el catálogo sin JavaScript. Si no se logra actualizar, muestra la fecha de la copia disponible y un aviso. Georef sólo recibe nombres de localidades y datos técnicos de conexión; no GPS.

## Actualizar páginas indexables antes de publicar

```powershell
node scripts/build-calendar.mjs
```

Sólo lee el catálogo aprobado. Genera HTML, catalog.json y sitemap.xml; no agrega carreras. Después revisar y guardar esos archivos. Las aprobaciones nuevas ya se ven con JavaScript y tienen el detalle alternativo, pero conviene regenerar HTML para que también tengan ficha propia indexable. Retirar páginas estáticas publicadas antiguas si se retira definitivamente una carrera; el cliente comprueba disponibilidad y oculta fichas retiradas al actualizar, pero el HTML sin JavaScript requiere regeneración/retiro de archivos.

El módulo `assets/calendar/calendar.mjs` es una copia exacta de `src/features/races/calendar.mjs` del repositorio de la app (rama codex/portable-workspace). Mantener la igualdad de bytes al modificar filtros. Las carreras por etapas no se clasifican automáticamente como Ultra por sumar kilómetros.

## Verificación

Pruebas ejecutadas desde el repositorio de app: TypeScript, filtros, SQL con RLS y navegador 1280/320px, fichas y catálogo sin JavaScript. Evidencia en docs/qa/calendar-web-check.json y capturas del repositorio privado de app. Publicación comprobada:7 rutas servidas idénticas a los blobs Git (índice, JS/CSS, detalle alternativo, privacidad, sitemap). Prueba física móvil todavía pendiente; la verificación pública no es una instalación en teléfono.

## Actualización automática · 29/12/2026

El calendario y las fichas consultan el catálogo público al abrir, cada60 segundos mientras la pestaña está visible y al regresar a ella. Retorno con límite de15 segundos y una única consulta en curso; recuperación de internet fuerza un intento. No hay consultas periódicas en segundo plano. Se conservan filtros/localidad, datos de la última consulta exitosa y DOM si no cambió el catálogo. Una falla informa sin vaciar la lista y se reintenta automáticamente. El módulo de entrada lleva versión de caché refresh1; recargar una vez las pestañas abiertas antes de esta publicación.

Prueba local `node scripts/check-calendar-refresh.mjs`: nuevos datos por intervalo y retorno, filtros conservados, DOM intacto sin cambios, falla conserva datos, recuperación online, eventos de retorno limitados y pestaña oculta sin consultas. API simulada; no escrituras en Supabase. Cambio exclusivo del calendario público web; no requiere compilación ni OTA móvil.

## Presentación compacta · 29/12/2026

Categorías con emoji y color: Calle🏃azul, Trail⛰️verde, Ultra🔥naranja. Etiquetas siempre visibles además del color, incluyendo eventos mixtos. Listado centrado de una columna, ancho máximo880px y tarjetas compactas (prueba escritorio: menos120px de alto). Categorías fuera del panel plegable; distancia/localidad/radio dentro de details/summary nativo, cerrado inicialmente y operable con teclado. El resumen informa distancia/radio activos aun cerrado. No se pierden filtros al plegar ni durante autoactualización.

Invitación destacada «Proponé una carrera» enlaza al formulario existente de RunCircuit; conserva sus requisitos normales de cuenta/moderación, sin crear un formulario público inseguro. También hay acceso al pie. No nuevas carreras, cambios Supabase, permisos, dependencias ni cambios móviles.

Regenerados índice/fichas/sitemap desde13 carreras públicas; versiones de CSS/entrada/import del módulo de presentación evitan mezclar caché antigua. Pruebas `check-calendar-refresh.mjs` y navegador desde repositorio app: categorías, filtros combinados, panel plegable/resumen, columna compacta, CTA, detalle,320px sin desbordar y lectura sin JavaScript. Capturas/evidencia calendar-personality-20261229 en docs/qa del repositorio privado de app.

## Propuestas/contacto y búsqueda ·29/12

El CTA «Proponé una carrera» lleva a una sección con tres alternativas: ficha de carrera, formulario breve existente de comentarios en contexto calendario (ambos con cuenta RunCircuit), o correo a soporte@runcircuit.com.ar sin cuenta. Los enlaces de app incorporan from=calendar-web para volver al calendario público. No se agregaron APIs anónimas ni nuevos permisos. No envío automático de mails desde la web: el enlace mailto abre el cliente elegido por la persona.

Buscador por nombre, localidad o provincia, sin distinguir mayúsculas/tildes, combinado con categoría/distancia/radio y conservado durante autoactualización. Limpiar filtros también limpia búsqueda. Sin carga de carreras ni descarga/publicación automática de imágenes.

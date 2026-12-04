# Guía de tareas

Cada persona trabaja **solo en sus archivos**. Cada tarea es una rama y un Pull Request (ver `GIT_PASO_A_PASO.md`).

**Cómo está pensado:** las tareas de abajo están ordenadas por prioridad. Las marcadas **(domingo)** son las que conviene tener listas para la presentación. El resto se hace después.

**Cómo saber que una tarea terminó:** cada una trae un "Listo cuando…". Si se cumple y no aparece ningún error rojo en la consola del navegador (F12), se abre el Pull Request.

**Cómo ver errores:** abre `index.html`, presiona **F12** y ve a la pestaña *Console*. Un error en rojo significa que algo se rompió.

---

## Colaborador A – Salón y cobro

Tus archivos: `js/salon.js`, `css/salon.css`, `js/caja.js`, `css/caja.css`.
Puedes **usar** (pero no editar) `js/estado.js`: ahí están `A.api.enviarPedido`, `pedirCuenta`, `cobrar`, `cerrarCaja`, `anular`.

### A1 (domingo) · Dividir la cuenta
**Qué:** en Caja, poder cobrar una mesa en partes (por persona o por platos elegidos).
**Cómo:** en `caja.js`, dentro de `modalCobro`, agrega checkboxes por plato. Solo cobra los marcados. Para que `cobrar` acepte una lista de ítems, pide a líder el parámetro `ids` en `A.api.cobrar` (Issue) o propónlo en tu Pull Request.
**Listo cuando:** una mesa con 4 platos se cobra en 2 boletas distintas y la mesa queda libre solo al pagar todo.

### A2 (domingo) · Validar DNI y RUC de verdad
**Qué:** hoy solo se revisa la cantidad de dígitos. El RUC tiene un dígito verificador.
**Cómo:** crea una función `validarRUC(ruc)` en `caja.js` con el algoritmo módulo 11 (busca "validar RUC módulo 11 SUNAT"). Úsala antes de llamar a `A.api.cobrar` y muestra el error en `#err`.
**Listo cuando:** el RUC `20100070970` pasa y `20100070971` no.

### A3 · Alergias como campo propio
**Qué:** hoy la alergia va como nota libre. Debe ser un campo marcado y visible para cocina.
**Cómo:** en el panel de `salon.js`, agrega una casilla "Alergia" por línea y guárdala como `alergia: true` junto a la nota. Coordina con B3 (B la muestra en rojo en el ticket). Como el ítem se crea en `estado.js`, pide a líder que `enviarPedido` copie `l.alergia`.
**Listo cuando:** una línea con alergia aparece resaltada en el ticket de cocina.

### A4 · Orden de salida (entrada, fondo, postre)
**Qué:** el mozo marca "tiempo" 1, 2 o 3 y cocina recibe el fondo solo cuando se pide "Salir".
**Cómo:** agrega un selector en cada línea del borrador (`salon.js`) y un botón "Pedir fondo" por mesa. Guarda el campo `tiempo` en la línea.
**Listo cuando:** el fondo no aparece en cocina hasta que el mozo lo pide.

### A5 · Descuentos y anulación de comprobante con PIN
**Qué:** descuento con motivo y PIN de supervisor; anular un comprobante emitido (nota de crédito simulada).
**Cómo:** en `caja.js`, usa `A.pedirPin(titulo, cb)` (ya existe en `app.js`). El motivo es obligatorio. Todo se registra con `A.audit(...)`.
**Listo cuando:** el descuento queda en la lista de auditoría con motivo.

### A6 · Imprimir precuenta y comprobante
**Qué:** botón "Imprimir" que abre una vista tipo ticket de 80 mm.
**Cómo:** crea una función que arme el HTML del ticket en una ventana nueva y llame a `window.print()`. Estilos de impresión con `@media print` en `caja.css`.
**Listo cuando:** al imprimir se ve solo el ticket, sin menús.

### A7 · Arqueo por denominaciones
**Qué:** en el cierre, contar billetes y monedas (S/ 200, 100, 50, 20, 10, y monedas) y que el total se calcule solo.
**Cómo:** reemplaza el campo "Efectivo contado" de `modalCierre` por una lista de cantidades.
**Listo cuando:** el total contado se suma solo y sigue siendo ciego.

---

## Colaborador B – Cocina, barra, producción, recetas e inventario

Tus archivos: `js/kds.js`, `css/kds.css`, `js/cocina.js`, `js/barra.js`, `js/produccion.js`, `css/produccion.css`, `js/inventario.js`.

### B1 (domingo) · Recetas de todos los platos
**Qué:** hoy solo el lomo saltado descuenta stock. Faltan ají de gallina, ceviche, arroz con mariscos, huancaína y los tragos.
**Cómo:** en `js/inventario.js`, agrega los insumos que falten a `A.INSUMOS` y una entrada por plato en `A.RECETAS` con el mismo formato que `lomo`. Las cantidades son **brutas** (ya incluyen la merma). Usa las fichas técnicas de tu informe.
**Listo cuando:** al empezar cualquier plato en Cocina baja el stock de sus insumos en Producción.

### B2 (domingo) · Costo y margen de cada plato
**Qué:** la tarjeta "Costo del lomo saltado" en Producción debe mostrarse para **todos** los platos.
**Cómo:** en `produccion.js`, recorre `A.MENU`; para cada plato con receta calcula costo = suma de `cant × costo del insumo`, y compara contra el precio **sin IGV** (`A.desglose(precio).base`). Muestra una tabla.
**Listo cuando:** la tabla muestra costo, precio sin IGV y porcentaje; los platos sin receta dicen "Falta receta".

### B3 (domingo) · Alergias y notas visibles
**Qué:** en el ticket, la alergia se ve en rojo y arriba.
**Cómo:** en `kds.js`, si `i.alergia` es verdadero, agrega una franja roja "ALERGIA" (coordina con A3). Hoy las notas ya salen con ⚠.
**Listo cuando:** un ticket con alergia se distingue a 2 metros de distancia.

### B4 · Estaciones de cocina
**Qué:** separar cocina fría (ceviches), caliente y parrilla; cada estación ve solo lo suyo.
**Cómo:** agrega el campo `subestacion` a cada plato en `A.MENU` (pide a líder, o hazlo y avísale) y un filtro de botones arriba de las columnas en `kds.js`.
**Listo cuando:** al elegir "Fría" solo se ven ceviches.

### B5 · Aviso sonoro y de demora
**Qué:** sonido cuando llega un ticket nuevo y mensaje cuando uno pasa a rojo.
**Cómo:** en `kds.js`, guarda cuántos tickets nuevos había y, si aumentan, reproduce un sonido corto (`new Audio(...)` o `AudioContext`). Los navegadores exigen un clic previo antes de permitir sonido.
**Listo cuando:** suena al llegar un pedido.

### B6 · Mermas
**Qué:** registrar desperdicio (se cayó, se quemó) con motivo; descuenta stock.
**Cómo:** agrega un botón "Registrar merma" en `produccion.js` con un modal (`A.modal`). Para que descuente stock necesitas una función nueva en `estado.js`; pídela por Issue con este nombre: `A.api.registrarMerma(insumoId, cantidad, motivo)`.
**Listo cuando:** la merma aparece en "Últimos movimientos".

### B7 · Producción consume insumos
**Qué:** al registrar una tanda de "Leche de tigre", bajar los insumos que usa.
**Cómo:** en `inventario.js`, agrega a cada preparación su lista de insumos (como una receta). Pide a líder que `registrarTanda` la use.
**Listo cuando:** registrar una tanda baja el stock de sus insumos.

### B8 · Lista de compras sugerida
**Qué:** botón que lista los insumos bajo el mínimo y cuánto comprar.
**Cómo:** en `produccion.js`, filtra insumos con stock menor al mínimo; sugiere `mínimo × 2 − stock`. Muestra en un modal.
**Listo cuando:** la lista coincide con los chips "Bajo mínimo".

---

## Mejora estética (todos, por pantalla)

Cada uno mejora el aspecto **solo de sus pantallas** y sus CSS. Tarea de cada quien: **E1**.
- **Reglas comunes:** usar los colores de `css/base.css` (`var(--aji)`, `var(--verde)`, `var(--ambar)`), nunca colores sueltos; que se vea bien en celular (ancho 390 px) y en modo oscuro; botones grandes en Salón, Cocina y Barra porque se usan con prisa.
- **A:** `salon.css` y `caja.css` (plano de mesas, comprobante tipo ticket, modal de cobro más claro).
- **B:** `kds.css` y `produccion.css` (tickets legibles a distancia, barras de stock, colores de estado).
- **Líder:** `base.css`, pantalla de acceso, barra superior, logo y tipografía.
- **Listo cuando:** se ve bien con "Cargar demo" en computadora y en celular, sin textos cortados.

---

## Líder (Edinson)

Tus archivos: `js/datos.js`, `js/estado.js`, `js/app.js`, `css/base.css`, `README.md`, `docs/`.

- **L1 · Revisar y unir Pull Requests** a `develop` (ver `GIT_PASO_A_PASO.md`). Antes de aceptar uno: abrirlo, probar el flujo con "Cargar demo", y mirar que no haya errores en la consola.
- **L2 · Atender los Issues** que piden reglas nuevas en `estado.js` (dividir cuenta, alergia, merma, producción con insumos).
- **L3 · Decisiones del equipo** que están marcadas en el código y deben confirmarse: cuándo se descuenta el stock (hoy: al empezar a preparar), el límite de descuadre (hoy S/ 5), los umbrales de alerta (hoy 45 s y 90 s para la demo).
- **L4 · Verificar con fuentes oficiales** lo que la investigación dejó marcado como pendiente: obligación de DNI en boletas desde S/ 700, plazos de envío a SUNAT, precios de PSE/OSE.
- **L6 · Accesos por rol:** revisar quién ve qué en `A.USUARIOS` (`datos.js`) y ajustar con el equipo (por ejemplo, si el mozo también debe ver Caja).
- **L5 · Preparar la presentación del domingo** con el guion de demo del `README.md` y las diapositivas de la Fase 1.

---

## Acuerdos entre los tres

| Tema | Acuerdo |
|---|---|
| Cambios en `estado.js` | Los hace el líder. Quien lo necesite abre un Issue con el nombre de la función que quiere. |
| Estados de un plato | `pendiente → preparando → listo → servido` (y `anulado`). No agregar estados sin hablarlo. |
| Dinero | Los precios incluyen IGV. Siempre usar `A.desglose(total)` y `A.fmt(n)`. |
| Textos del usuario | Siempre pasarlos por `A.esc(...)` antes de ponerlos en HTML. |
| Datos de ejemplo | Nunca poner datos reales de clientes ni RUC reales. |

# Mensaje para el grupo (pegar tal cual)

Equipo, ya tenemos un **prototipo base funcionando** con las 5 áreas: Salón, Cocina, Barra, Producción y Caja. Está en el repositorio: abran `index.html` y den clic en **Cargar demo** para verlo.

**Cómo nos repartimos** (cada uno solo toca sus archivos, así no chocamos):
- **A (salón y cobro):** `salon.js`, `caja.js` y sus CSS. Tareas A1 a A7 en `docs/GUIA_TAREAS.md`.
- **B (cocina, barra, producción, recetas, inventario):** `kds.js`, `cocina.js`, `barra.js`, `produccion.js`, `inventario.js` y sus CSS. Tareas B1 a B8.
- **Edinson:** `estado.js`, `datos.js`, `app.js`, revisión de Pull Requests y presentación.

**Para el domingo** necesitamos las tareas marcadas *(domingo)*: A1, A2, B1, B2, B3.

**Cómo trabajamos con Git** (detalle en `docs/GIT_PASO_A_PASO.md`):
1. `git switch develop` y `git pull`
2. `git switch -c tunombre/tarea` (su rama personal)
3. Prueban en el navegador, `git add .` y `git commit -m "..."`
4. `git push -u origin tunombre/tarea` y abren el **Pull Request hacia `develop`** (no a `main`)
5. Edinson revisa y lo une

Si necesitan una regla nueva en `estado.js`, **abran un Issue** con el nombre de la función que quieren, no la editen.

**Fecha del primer Pull Request:** (Edinson, completa antes de enviar)

Cualquier duda, pregunten aquí antes de tocar archivos que no son suyos.

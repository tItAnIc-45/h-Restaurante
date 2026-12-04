# Git paso a paso

## La idea en 4 líneas

- **`main`**: la rama oficial. Solo recibe cosas ya probadas.
- **`develop`**: la rama de prueba. Aquí se juntan los cambios de todos.
- **Tu rama personal** (una por tarea): ahí trabajas tú. Nadie más la toca.
- Cuando terminas una tarea, abres un **Pull Request** (PR) de tu rama hacia `develop`. Edinson lo revisa y lo une.

```
tu rama  ──PR──▶  develop  ──PR (cuando todo funciona)──▶  main
```

**Nunca trabajes directo en `main` ni en `develop`.**

## Para Edinson: preparar el repositorio (una sola vez)

1. En GitHub: **New repository** (por ejemplo `restaurante-sistema`), sin README, sin .gitignore.
2. Descomprime el zip. En esa carpeta abre una terminal y ejecuta:

```bash
git init -b main
git add .
git commit -m "Prototipo base"
git remote add origin URL-DEL-REPOSITORIO
git push -u origin main
git switch -c develop
git push -u origin develop
```

3. **Invitar al equipo:** Settings → Collaborators → Add people (con permiso *Write*).
4. **Proteger `main` y `develop`** (para que nadie suba directo): Settings → Branches → Add branch ruleset (o *protection rule*), para `main` y `develop`: marcar *Require a pull request before merging* y *Require approvals* (1).
5. **Rama por defecto:** Settings → Branches → cambia la rama por defecto a `develop`, así los Pull Requests de tus compañeros apuntan a `develop` sin que se equivoquen.
6. (Opcional) Crear **Issues** con las tareas del archivo `GUIA_TAREAS.md` (A1, A2, B1…) y asignar a cada persona.

Si no tienes permiso para proteger ramas (depende de tu plan de GitHub), igual funciona: el acuerdo es no subir nunca directo a `main` ni a `develop`.

## Nombres de ramas

`tunombre/tarea-corta`. Ejemplos: `ana/dividir-cuenta`, `luis/recetas-completas`.

## Una sola vez

```bash
git clone URL-DEL-REPOSITORIO
cd nombre-del-repositorio
git switch develop
```

## Cada vez que empiezas una tarea

```bash
git switch develop
git pull                          # trae lo último de los demás
git switch -c tunombre/tarea      # crea TU rama y te pasa a ella
```

## Mientras trabajas

1. Cambia solo tus archivos (ver la lista en `README.md`).
2. Abre `index.html` y prueba. Revisa la consola (F12) sin errores.
3. Guarda tu avance seguido, con mensajes claros:

```bash
git status                        # qué cambió
git add .
git commit -m "Salón: dividir cuenta por platos"
```

## Cuando terminas

```bash
git push -u origin tunombre/tarea       # primera vez
git push                                # las siguientes
```

Luego en GitHub: **Compare & pull request**.
**Importante:** arriba, en *base*, elige **`develop`** (no `main`).
Describe en 2–3 líneas qué hiciste y cómo probarlo, y asígnale la revisión a Edinson.

## Si `develop` cambió mientras trabajabas

```bash
git switch develop
git pull
git switch tunombre/tarea
git merge develop                 # trae los cambios de los demás a tu rama
```

Si Git avisa de un **conflicto**: abre el archivo, busca las marcas `<<<<<<<`, `=======`, `>>>>>>>`, deja la versión correcta, borra las marcas, y haz `git add .` y `git commit`.
Si no sabes cuál versión es la correcta, **no adivines**: avísale a Edinson.
(Como cada uno edita sus propios archivos, esto debería pasar muy poco.)

## Para Edinson: revisar y unir

1. Abrir el PR en GitHub y mirar **Files changed**: ¿solo toca archivos de esa persona?
2. Probar la rama: `git fetch` y `git switch tunombre/tarea`, abrir `index.html`, **Cargar demo**, recorrer el flujo.
3. Si está bien: **Merge pull request** (hacia `develop`). Si no: dejar un comentario y pedir cambios.
4. Cuando `develop` está estable (antes de cada presentación): PR de `develop` a `main`.

## Qué no subir

Contraseñas, llaves, datos reales de clientes o RUC reales.

## Comandos que más se usan

| Para qué | Comando |
|---|---|
| Ver en qué rama estoy | `git branch` |
| Ver qué cambié | `git status` |
| Cambiar de rama | `git switch nombre` |
| Traer lo último | `git pull` |
| Deshacer cambios de un archivo sin guardar | `git restore archivo` |

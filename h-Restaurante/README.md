# Prototipo – Sistema para restaurante

Prototipo **base** para presentar y para que el equipo lo mejore. Cinco áreas conectadas entre sí:
**Salón · Cocina · Barra · Producción · Caja**.

No necesita instalar nada: abre `index.html` con doble clic (o con la extensión *Live Server* de VS Code).

> Todo es de **ejemplo**: los datos son inventados y los comprobantes son **simulados**, sin validez ante SUNAT.

## Qué hace hoy

1. **Salón**: eliges una mesa, tomas el pedido (con notas), lo envías, sirves lo que está listo, anulas y pides la cuenta.
2. **Cocina / Barra**: los pedidos llegan solos como tickets (Nuevos → En preparación → Listos). El cronómetro se pone amarillo y luego rojo.
3. **Producción**: tandas de preparaciones base e inventario de insumos. El stock baja cuando cocina empieza un plato que tiene receta.
4. **Caja**: cobro con boleta o factura, IGV 18 % ya desglosado, propina, vuelto, métodos de pago, cola de comprobantes **sin internet** y **cierre con arqueo ciego**.
5. Botones de arriba: **Cargar demo** (llena mesas de ejemplo), **Simular sin internet**, **Reiniciar**.
6. PIN de supervisor de demostración: **1234** (anular un plato ya en preparación, cierre con descuadre).

## Accesos por rol (PIN de demostración)

| Rol | PIN | Ve |
|---|---|---|
| Mozo | 1111 | Salón |
| Cocinero | 2222 | Cocina |
| Barman | 3333 | Barra |
| Jefe de producción | 4444 | Producción, Cocina y Barra |
| Cajero | 5555 | Caja |
| Administrador | 0000 | Todo + botones de demo |

Es solo para la demo: la seguridad real (login, permisos) irá en el servidor. Los roles se editan en `js/datos.js` (`A.USUARIOS`).

Truco: abre **dos ventanas** del navegador (una en Salón, otra en Cocina). Se sincronizan solas.

## Guion de demo (3 minutos)

0. Entra como **Administrador** (PIN 0000).
1. Clic en **Cargar demo** → se ve el salón con mesas ocupadas.
2. **Salón** → mesa 3 → agrega *Lomo saltado* y *Pisco sour* con nota → **Enviar**.
3. **Cocina** → *Empezar* y *Marcar listo*. **Barra** → lo mismo con el pisco. Muestra el ticket que se pone rojo.
4. **Salón** → aparece "listos para servir" → **Servir** → **Pedir cuenta**.
5. **Producción** → baja el stock del lomo.
6. **Caja** → **Cobrar** → factura con RUC (11 dígitos) → muestra el IGV.
7. Activa **Simular sin internet**, cobra otra mesa: queda **En cola**. Desactívalo: se envía.
8. **Cerrar caja** → escribe un monto distinto → pide PIN y motivo.

## Estructura (una persona por archivo = pocos conflictos en Git)

```
index.html            carga todo (orden de los scripts importa)
css/
  base.css            colores, botones, modal              (líder)
  salon.css           pantalla Salón                       (A)
  caja.css            pantalla Caja                        (A)
  kds.css             tickets de Cocina y Barra            (B)
  produccion.css      pantalla Producción                  (B)
js/
  datos.js            carta (MENU), mesas, constantes      (líder)
  estado.js           estado compartido + reglas A.api.*   (líder)
  app.js              barra superior, pestañas, modal      (líder)
  acceso.js           pantalla de acceso por rol           (líder)
  salon.js            Salón (mozo)                         (A)
  caja.js             Caja                                 (A)
  kds.js              tablero de tickets compartido        (B)
  cocina.js, barra.js Cocina y Barra                       (B)
  produccion.js       Producción e inventario              (B)
  inventario.js       insumos, preparaciones y recetas     (B)
docs/
  GUIA_TAREAS.md      qué hace cada uno y cómo
  GIT_PASO_A_PASO.md  flujo de ramas y Pull Request
  MENSAJE_PARA_EL_GRUPO.md  texto listo para pegar
```

## Regla de oro

Las pantallas **leen** `App.state` y **cambian cosas solo con `App.api.*`** (ver `js/estado.js`).
Si necesitas una regla nueva (por ejemplo "dividir cuenta"), la regla va en `estado.js` y la pantalla solo la llama.
Como `estado.js` es del líder, **abre un Issue en GitHub** pidiéndola o escríbela y avísale en el Pull Request.

## Qué NO es todavía

No hay servidor ni base de datos real: el estado vive en el navegador (`localStorage`).
La arquitectura final (servidor local en el restaurante, base PostgreSQL, impresoras, envío real a SUNAT/OSE) está en el documento de investigación y se construye en la siguiente fase.

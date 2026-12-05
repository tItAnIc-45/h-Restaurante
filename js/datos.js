/*
 * DATOS DE EJEMPLO DEL PROTOTIPO
 * Dueño: líder (carta y mesas). Insumos, preparaciones y recetas están en inventario.js (dueño: B).
 * Los precios INCLUYEN IGV (18%), como en una carta peruana normal.
 */
window.App = window.App || {};

(function (A) {
  A.screens = {}; // cada pantalla se registra aquí (salon.js, cocina.js, barra.js, produccion.js, caja.js)
  A.ui = {};      // estado solo visual (qué panel está abierto, etc.)

  A.IGV = 0.18;
  A.PIN_SUPERVISOR = '1234';   // PIN de demostración
  A.ALERTA_AMARILLA_S = 45;    // segundos (en un restaurante real serían minutos configurables)
  A.ALERTA_ROJA_S = 90;
  A.UMBRAL_DESCUADRE = 5;      // soles de diferencia que se toleran al cerrar caja

  // ACCESOS POR ROL (demo). tabs = pantallas que ese rol puede ver. admin = ve los controles de demo.
  // PIN de demostración: en el sistema real irían cifrados en el servidor, nunca en el código.
  A.USUARIOS = [
    { id: 'mozo',      nombre: 'Mozo',                 detalle: 'Toma pedidos y sirve',            pin: '1111', tabs: ['salon'] },
    { id: 'cocinero',  nombre: 'Cocinero',             detalle: 'Tickets de cocina',               pin: '2222', tabs: ['cocina'] },
    { id: 'barman',    nombre: 'Barman',               detalle: 'Tickets de barra',                pin: '3333', tabs: ['barra'] },
    { id: 'jefeprod',  nombre: 'Jefe de producción',   detalle: 'Producción, recetas e inventario', pin: '4444', tabs: ['produccion', 'cocina', 'barra'] },
    { id: 'cajero',    nombre: 'Cajero',               detalle: 'Cobro y cierre de caja',          pin: '5555', tabs: ['caja'] },
    { id: 'admin',     nombre: 'Administrador',        detalle: 'Ve todo y controla la demo',      pin: '0000', tabs: ['salon', 'cocina', 'barra', 'produccion', 'caja'], admin: true }
  ];

  A.MENU = [
    { id: 'lomo',      nombre: 'Lomo saltado',          precio: 36, estacion: 'cocina', subestacion: 'caliente' },
    { id: 'aji',       nombre: 'Ají de gallina',        precio: 32, estacion: 'cocina', subestacion: 'caliente' },
    { id: 'ceviche',   nombre: 'Ceviche clásico',       precio: 38, estacion: 'cocina', subestacion: 'fria' },
    { id: 'arroz',     nombre: 'Arroz con mariscos',    precio: 42, estacion: 'cocina', subestacion: 'caliente' },
    { id: 'huancaina', nombre: 'Papa a la huancaína',   precio: 18, estacion: 'cocina', subestacion: 'fria' },
    { id: 'pisco',     nombre: 'Pisco sour',            precio: 24, estacion: 'barra' },
    { id: 'chicha',    nombre: 'Chicha morada (jarra)', precio: 14, estacion: 'barra' },
    { id: 'cerveza',   nombre: 'Cerveza',               precio: 10, estacion: 'barra' },
    { id: 'gaseosa',   nombre: 'Gaseosa personal',      precio: 6,  estacion: 'barra' },
    { id: 'limonada',  nombre: 'Limonada',              precio: 10, estacion: 'barra' }
  ];

  A.MESAS = [
    { id: 1,  zona: 'Salón',   sillas: 2 }, { id: 2,  zona: 'Salón',   sillas: 4 },
    { id: 3,  zona: 'Salón',   sillas: 4 }, { id: 4,  zona: 'Salón',   sillas: 4 },
    { id: 5,  zona: 'Salón',   sillas: 6 }, { id: 6,  zona: 'Salón',   sillas: 2 },
    { id: 7,  zona: 'Salón',   sillas: 4 }, { id: 8,  zona: 'Salón',   sillas: 8 },
    { id: 9,  zona: 'Terraza', sillas: 2 }, { id: 10, zona: 'Terraza', sillas: 4 },
    { id: 11, zona: 'Terraza', sillas: 4 }, { id: 12, zona: 'Terraza', sillas: 6 }
  ];
})(window.App);

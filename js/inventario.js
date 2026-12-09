/*
 * INVENTARIO Y RECETAS (datos de ejemplo)
 * Dueño: Colaborador B. Aquí se agregan insumos, preparaciones base y recetas por plato.
 * La receta del lomo saltado sale de la ficha técnica del informe del bloque B.
 * Las demás recetas son cantidades de EJEMPLO: reemplázalas con las fichas técnicas del informe.
 */
(function (A) {
  // Insumos con stock inicial. unidad: g, ml, porción o unidad. costo = soles por unidad.
  A.INSUMOS = [
    { id: 'lomo',      nombre: 'Lomo fino',                 unidad: 'g',       stock: 4000, minimo: 1000, costo: 0.045 },
    { id: 'papa',      nombre: 'Papa amarilla',             unidad: 'g',       stock: 8000, minimo: 2000, costo: 0.004 },
    { id: 'cebolla',   nombre: 'Cebolla roja',              unidad: 'g',       stock: 3000, minimo: 800,  costo: 0.003 },
    { id: 'tomate',    nombre: 'Tomate',                    unidad: 'g',       stock: 2500, minimo: 800,  costo: 0.004 },
    { id: 'aceite',    nombre: 'Aceite',                    unidad: 'ml',      stock: 5000, minimo: 1000, costo: 0.008 },
    { id: 'condim',    nombre: 'Ají, sillao, vinagre y más', unidad: 'porción', stock: 80,   minimo: 20,   costo: 1.10 },
    // --- Nuevos: cocina ---
    { id: 'pollo',     nombre: 'Pechuga de pollo',          unidad: 'g',       stock: 5000, minimo: 1500, costo: 0.016 },
    { id: 'pan',       nombre: 'Pan de molde',              unidad: 'g',       stock: 2000, minimo: 500,  costo: 0.006 },
    { id: 'leche',     nombre: 'Leche evaporada',           unidad: 'ml',      stock: 4000, minimo: 1000, costo: 0.007 },
    { id: 'aji_am',    nombre: 'Ají amarillo (pasta)',      unidad: 'g',       stock: 1500, minimo: 400,  costo: 0.012 },
    { id: 'nuez',      nombre: 'Nuez y parmesano',          unidad: 'g',       stock: 600,  minimo: 150,  costo: 0.060 },
    { id: 'arroz',     nombre: 'Arroz',                     unidad: 'g',       stock: 10000, minimo: 2500, costo: 0.004 },
    { id: 'pescado',   nombre: 'Pescado fresco (corvina)',  unidad: 'g',       stock: 4000, minimo: 1000, costo: 0.035 },
    { id: 'limon',     nombre: 'Limón',                     unidad: 'g',       stock: 3000, minimo: 800,  costo: 0.006 },
    { id: 'camote',    nombre: 'Camote',                    unidad: 'g',       stock: 3000, minimo: 700,  costo: 0.003 },
    { id: 'choclo',    nombre: 'Choclo',                    unidad: 'g',       stock: 2500, minimo: 600,  costo: 0.004 },
    { id: 'mariscos',  nombre: 'Mariscos mixtos',           unidad: 'g',       stock: 3000, minimo: 800,  costo: 0.050 },
    { id: 'queso',     nombre: 'Queso fresco',              unidad: 'g',       stock: 2000, minimo: 500,  costo: 0.025 },
    { id: 'galleta',   nombre: 'Galleta de soda',           unidad: 'g',       stock: 800,  minimo: 200,  costo: 0.012 },
    { id: 'huevo',     nombre: 'Huevo',                     unidad: 'unidad',  stock: 60,   minimo: 20,   costo: 0.50 },
    // --- Nuevos: barra ---
    { id: 'pisco',     nombre: 'Pisco',                     unidad: 'ml',      stock: 6000, minimo: 1500, costo: 0.035 },
    { id: 'jarabe',    nombre: 'Jarabe de goma',            unidad: 'ml',      stock: 3000, minimo: 700,  costo: 0.006 },
    { id: 'maiz',      nombre: 'Maíz morado',               unidad: 'g',       stock: 3000, minimo: 800,  costo: 0.008 },
    { id: 'azucar',    nombre: 'Azúcar',                    unidad: 'g',       stock: 4000, minimo: 1000, costo: 0.004 },
    { id: 'cerveza',   nombre: 'Cerveza (botella)',         unidad: 'unidad',  stock: 96,   minimo: 24,   costo: 3.20 },
    { id: 'gaseosa',   nombre: 'Gaseosa personal',          unidad: 'unidad',  stock: 96,   minimo: 24,   costo: 1.60 }
  ];

  // Preparaciones base de PRODUCCIÓN (se elaboran en tandas antes del servicio).
  // par = cantidad que debería haber al abrir; tanda = porciones que rinde una tanda.
  // insumos = lo que consume UNA tanda completa (cantidades de ejemplo: reemplázalas con las fichas del informe).
  A.PREPARACIONES = [
    { id: 'leche_tigre', nombre: 'Leche de tigre',          par: 30, tanda: 20, stock: 12,
      insumos: [{ insumo: 'limon', cant: 1000 }, { insumo: 'pescado', cant: 400 }, { insumo: 'cebolla', cant: 200 }, { insumo: 'aji_am', cant: 100 }, { insumo: 'condim', cant: 2 }] },
    { id: 'crema_aji',   nombre: 'Crema de ají de gallina', par: 25, tanda: 20, stock: 20,
      insumos: [{ insumo: 'aji_am', cant: 500 }, { insumo: 'leche', cant: 800 }, { insumo: 'pan', cant: 200 }, { insumo: 'nuez', cant: 100 }, { insumo: 'aceite', cant: 100 }] },
    { id: 'chicha_base', nombre: 'Chicha morada (base)',    par: 20, tanda: 10, stock: 5,
      insumos: [{ insumo: 'maiz', cant: 1200 }, { insumo: 'azucar', cant: 1000 }, { insumo: 'limon', cant: 200 }] }
  ];

  // Receta = cantidad BRUTA de cada insumo por plato (ya incluye la merma).
  // La clave es el id del plato en A.MENU (datos.js); 'insumo' es el id en A.INSUMOS.
  A.RECETAS = {
    lomo: [
      { insumo: 'lomo',    cant: 189 },
      { insumo: 'papa',    cant: 235 },
      { insumo: 'cebolla', cant: 67 },
      { insumo: 'tomate',  cant: 54 },
      { insumo: 'condim',  cant: 1 },
      { insumo: 'aceite',  cant: 30 }
    ],
    aji: [
      { insumo: 'pollo',   cant: 180 },
      { insumo: 'pan',     cant: 30 },
      { insumo: 'leche',   cant: 80 },
      { insumo: 'aji_am',  cant: 40 },
      { insumo: 'nuez',    cant: 15 },
      { insumo: 'arroz',   cant: 120 },
      { insumo: 'papa',    cant: 120 },
      { insumo: 'cebolla', cant: 30 },
      { insumo: 'aceite',  cant: 15 },
      { insumo: 'condim',  cant: 1 }
    ],
    ceviche: [
      { insumo: 'pescado', cant: 200 },
      { insumo: 'limon',   cant: 60 },
      { insumo: 'cebolla', cant: 50 },
      { insumo: 'aji_am',  cant: 10 },
      { insumo: 'camote',  cant: 100 },
      { insumo: 'choclo',  cant: 60 },
      { insumo: 'condim',  cant: 1 }
    ],
    arroz: [
      { insumo: 'arroz',    cant: 150 },
      { insumo: 'mariscos', cant: 180 },
      { insumo: 'cebolla',  cant: 50 },
      { insumo: 'tomate',   cant: 40 },
      { insumo: 'aji_am',   cant: 30 },
      { insumo: 'aceite',   cant: 25 },
      { insumo: 'condim',   cant: 1 }
    ],
    huancaina: [
      { insumo: 'papa',    cant: 250 },
      { insumo: 'queso',   cant: 80 },
      { insumo: 'aji_am',  cant: 30 },
      { insumo: 'galleta', cant: 15 },
      { insumo: 'leche',   cant: 40 },
      { insumo: 'huevo',   cant: 1 }
    ],
    pisco: [
      { insumo: 'pisco',  cant: 60 },
      { insumo: 'limon',  cant: 30 },
      { insumo: 'jarabe', cant: 25 }
    ],
    chicha: [
      { insumo: 'maiz',   cant: 120 },
      { insumo: 'azucar', cant: 100 },
      { insumo: 'limon',  cant: 20 }
    ],
    cerveza: [
      { insumo: 'cerveza', cant: 1 }
    ],
    gaseosa: [
      { insumo: 'gaseosa', cant: 1 }
    ],
    limonada: [
      { insumo: 'limon',  cant: 120 },
      { insumo: 'azucar', cant: 40 }
    ]
  };
})(window.App);

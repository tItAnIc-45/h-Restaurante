/*
 * INVENTARIO Y RECETAS (datos de ejemplo)
 * Dueño: Colaborador B. Aquí se agregan insumos, preparaciones base y recetas por plato.
 * La receta del lomo saltado sale de la ficha técnica del informe del bloque B.
 */
(function (A) {
  // Insumos con stock inicial. unidad: g, ml o porción. costo = soles por unidad.
  A.INSUMOS = [
    { id: 'lomo',      nombre: 'Lomo fino',                 unidad: 'g',       stock: 4000, minimo: 1000, costo: 0.045 },
    { id: 'papa',      nombre: 'Papa amarilla',             unidad: 'g',       stock: 8000, minimo: 2000, costo: 0.004 },
    { id: 'cebolla',   nombre: 'Cebolla roja',              unidad: 'g',       stock: 3000, minimo: 800,  costo: 0.003 },
    { id: 'tomate',    nombre: 'Tomate',                    unidad: 'g',       stock: 2500, minimo: 800,  costo: 0.004 },
    { id: 'aceite',    nombre: 'Aceite',                    unidad: 'ml',      stock: 5000, minimo: 1000, costo: 0.008 },
    { id: 'condim',    nombre: 'Ají, sillao, vinagre y más', unidad: 'porción', stock: 80,   minimo: 20,   costo: 1.10 }
  ];

  // Preparaciones base de PRODUCCIÓN (se elaboran en tandas antes del servicio).
  // par = cantidad que debería haber al abrir; tanda = porciones que rinde una tanda.
  A.PREPARACIONES = [
    { id: 'leche_tigre', nombre: 'Leche de tigre',          par: 30, tanda: 20, stock: 12 },
    { id: 'crema_aji',   nombre: 'Crema de ají de gallina', par: 25, tanda: 20, stock: 20 },
    { id: 'chicha_base', nombre: 'Chicha morada (base)',    par: 20, tanda: 10, stock: 5 }
  ];

  // Receta = cantidad BRUTA de cada insumo por plato (ya incluye la merma).
  // Solo el lomo saltado tiene receta: a los demás platos les falta (tarea B3).
  A.RECETAS = {
    lomo: [
      { insumo: 'lomo',    cant: 189 },
      { insumo: 'papa',    cant: 235 },
      { insumo: 'cebolla', cant: 67 },
      { insumo: 'tomate',  cant: 54 },
      { insumo: 'condim',  cant: 1 },
      { insumo: 'aceite',  cant: 30 }
    ]
  };
})(window.App);

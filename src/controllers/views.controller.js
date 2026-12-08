import ServicesService from '../services/services.service.js';

// El controller de vistas usa las MISMAS capas que el de la API: le pide los datos al service.
const servicesService = new ServicesService();

// GET /views/services -> renderiza el listado de servicios
export const renderServices = async (req, res) => {
  // getServices ahora devuelve { payload, total, page, ... }: nos quedamos con el listado.
  // limit: 100 es el máximo permitido: las vistas muestran todo en una sola página.
  const { payload: services } = await servicesService.getServices({ limit: 100 });

  res.render('services', { title: 'Servicios', services });
};

// GET /views/availability -> renderiza los servicios separados en disponibles y no disponibles
export const renderAvailability = async (req, res) => {
  const { payload: available } = await servicesService.getServices({ available: 'true', limit: 100 });
  const { payload: unavailable } = await servicesService.getServices({ available: 'false', limit: 100 });

  res.render('availability', { title: 'Disponibilidad', available, unavailable });
};
import ServicesService from '../services/services.service.js';

// El controller de vistas usa las MISMAS capas que el de la API: le pide los datos al service.
// No toca la base ni tiene lógica propia: solo arma cada vista con lo que le devuelve el service.
const servicesService = new ServicesService();

// GET /views/services -> renderiza el listado de servicios
export const renderServices = async (req, res) => {
  const services = await servicesService.getServices();

  // res.render busca la vista "services" (services.handlebars), la rellena con estos datos
  // y la inserta dentro del layout main.
  res.render('services', { title: 'Servicios', services });
};

// GET /views/availability -> renderiza los servicios separados en disponibles y no disponibles
export const renderAvailability = async (req, res) => {
  // Reutilizamos el filtro "available" que ya sabe aplicar el service.
  // Va como texto ('true' / 'false'), porque así lo espera el filtro (en una URL todo llega como texto).
  // Un filtro admite un solo valor, así que hacen falta dos llamadas: una por grupo.
  const available = await servicesService.getServices({ available: 'true' });
  const unavailable = await servicesService.getServices({ available: 'false' });

  // Los nombres "available" y "unavailable" tienen que coincidir con los de availability.handlebars
  res.render('availability', { title: 'Disponibilidad', available, unavailable });
};
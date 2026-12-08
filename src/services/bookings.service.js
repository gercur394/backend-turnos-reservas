import BookingsRepository from '../repositories/bookings.repository.js';
import ServicesService from './services.service.js';

// Crea un error "no encontrado" con una etiqueta (code) que el controller
// sabe traducir a un 404. El service no habla de códigos HTTP: solo dice QUÉ pasó.
const notFound = (message) => {
  const error = new Error(message);
  error.code = 'NOT_FOUND';
  return error;
};

// Reglas de negocio de las reservas. No conoce req/res ni toca archivos.
class BookingsService {
  // Necesita al service de servicios para comprobar que un servicio exista.
  // Un service puede hablar con otro service; lo que no puede es tocar archivos.
  constructor(repository = new BookingsRepository(), servicesService = new ServicesService()) {
    this.repository = repository;
    this.servicesService = servicesService;
  }

    // Crea una reserva. La forma de los datos ya la validó Zod en la ruta.
  // Acá quedan las reglas del negocio: status arranca en 'pending' y services siempre arranca vacío.
  async createBooking(bookingData) {
    const { clientName, clientEmail, date, time, status } = bookingData;

    return await this.repository.create({
      clientName,
      clientEmail,
      date,
      time,
      status: status ?? 'pending',
      services: [],
    });
  }

   // Devuelve una reserva por id CON los servicios completos, o null si no existe.
  // Es para mostrarla: addServiceToBooking sigue usando repository.getById (sin populate).
  async getBookingById(id) {
    return await this.repository.getByIdPopulated(id);
  }

  // Agrega un servicio a una reserva. Si el servicio ya estaba, suma 1 a su quantity.
  // Lanza un error NOT_FOUND si no existe la reserva o el servicio.
  async addServiceToBooking(bookingId, serviceId) {
    // 1. ¿Existe la reserva?
    const booking = await this.repository.getById(bookingId);
    if (!booking) {
      throw notFound(`Reserva con id ${bookingId} no encontrada`);
    }

    // 2. ¿Existe el servicio? Se lo preguntamos al service de servicios.
    const service = await this.servicesService.getServiceById(serviceId);
    if (!service) {
      throw notFound(`Servicio con id ${serviceId} no encontrado`);
    }

    // 3. REGLA DE NEGOCIO: si el servicio ya estaba en la reserva, no se duplica:
    //    se incrementa quantity. Si no estaba, se agrega con cantidad 1.
    //    Los ids ahora son ObjectId: con === compararíamos objetos en memoria y casi
    //    nunca daría verdadero. Los pasamos a texto para comparar su valor.
    const item = booking.services.find((s) => String(s.service) === String(service._id));

    if (item) {
      item.quantity += 1;
    } else {
      booking.services.push({ service: service._id, quantity: 1 });
    }

    // 4. Guardamos solo lo que cambió: la lista de servicios.
    //    El id de la reserva ahora es booking._id (antes era booking.id).
    return await this.repository.update(booking._id, { services: booking.services });
  }
}

export default BookingsService;
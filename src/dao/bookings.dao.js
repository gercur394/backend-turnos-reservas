import mongoose from 'mongoose';
import BookingModel from '../models/booking.model.js';

// El DAO de reservas: el único que sabe CÓMO se guardan los datos (ahora en MongoDB).
// Sin reglas de negocio: guarda lo que le pasan.
class BookingsDAO {
  // Guarda una reserva nueva y devuelve la reserva creada.
  // El _id lo genera MongoDB.
  async create(data) {
    const created = await BookingModel.create(data);
    return created.toObject(); // de documento de Mongoose a objeto simple
  }

  // Devuelve la reserva con ese id, o null si no existe.
  async getById(id) {
    // Un id sin forma de ObjectId (por ejemplo "abc") haría que Mongoose lance un error.
    // Lo tratamos como "no existe" para seguir respondiendo 404.
    if (!mongoose.isValidObjectId(id)) return null;

    const booking = await BookingModel.findById(id).lean();
    return booking ?? null;
  }

    // Devuelve la reserva con los servicios COMPLETOS en lugar de solo sus ids, o null si no existe.
  // populate es para CONSULTAR: en la base la reserva sigue guardando solo el ObjectId de cada servicio.
  // Este método es solo para mostrar: para modificar una reserva se usa getById (sin populate).
  async getByIdPopulated(id) {
    if (!mongoose.isValidObjectId(id)) return null;

    // 'services.service' es el camino al campo que tiene la referencia (ref: 'Service' en el modelo):
    // dentro de la lista "services", cada elemento tiene un campo "service".
    const booking = await BookingModel.findById(id).populate('services.service').lean();
    return booking ?? null;
  }

  // Actualiza una reserva con los datos recibidos y devuelve la reserva ya actualizada,
  // o null si no existe.
  async update(id, data) {
    if (!mongoose.isValidObjectId(id)) return null;

    const updated = await BookingModel.findByIdAndUpdate(id, data, {
      new: true, // devuelve el documento YA actualizado
      runValidators: true, // aplica las reglas del schema también al actualizar
    }).lean();

    return updated ?? null;
  }
}

export default BookingsDAO;
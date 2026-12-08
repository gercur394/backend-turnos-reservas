import ServicesRepository from '../repositories/services.repository.js';

// Campos por los que se permite ordenar. Cualquier otro valor de sortBy se ignora.
const SORT_FIELDS = ['name', 'price', 'duration', 'category', 'createdAt'];
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100; // tope: nadie puede pedir la colección entera de una sola vez

// El service contiene las reglas de negocio: qué es obligatorio, qué se puede
// modificar, cómo se filtra. No conoce req/res (no sabe de HTTP) y tampoco toca
// archivos: solo habla con el repository.
//
// Cómo avisa que algo salió mal, sin usar res:
//   - devuelve null  -> "ese servicio no existe"   (el controller lo traduce a 404)
//   - lanza un Error -> "el pedido es inválido"    (el controller lo traduce a 400)
class ServicesService {
  constructor(repository = new ServicesRepository()) {
    this.repository = repository;
  }

    // Devuelve una página de servicios con filtros, orden y metadatos de paginación.
  // query es lo que llegó por la URL: category, available, page, limit, sortBy y order.
  async getServices(query = {}) {
    // --- Paginación: valores por defecto y límites. Todo llega como texto desde la URL.
    // "|| 1" cubre los casos en que parseInt da NaN (por ejemplo page=abc).
    const page = Math.max(parseInt(query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(query.limit, 10) || DEFAULT_LIMIT, 1), MAX_LIMIT);

    // --- Orden: solo campos permitidos, y asc por defecto
    const sortBy = SORT_FIELDS.includes(query.sortBy) ? query.sortBy : 'createdAt';
    const order = String(query.order).toLowerCase() === 'desc' ? 'desc' : 'asc';

    // --- Filtros: armamos un objeto simple; el DAO se ocupa de traducirlo a MongoDB.
    // typeof === 'string' evita problemas si alguien manda ?category=a&category=b (llegaría una lista).
    const filter = {};
    if (typeof query.category === 'string' && query.category.trim()) {
      filter.category = query.category.trim();
    }
    const available = String(query.available).toLowerCase();
    if (available === 'true') filter.available = true;
    if (available === 'false') filter.available = false;

    // --- Consulta: el repository devuelve la página y el total de resultados
    const { docs, total } = await this.repository.getAll(filter, { page, limit, sortBy, order });

    // --- Metadatos de paginación
    const totalPages = Math.max(Math.ceil(total / limit), 1);

    return {
      payload: docs,
      total,
      page,
      limit,
      totalPages,
      hasPrevPage: page > 1,
      hasNextPage: page < totalPages,
    };
  }

  // Devuelve un servicio por id, o null si no existe
  async getServiceById(id) {
    return await this.repository.getById(id);
  }

    // Crea un servicio nuevo. La FORMA de los datos (campos obligatorios y tipos) ya la validó
  // Zod en la ruta, antes de llegar acá: este método solo se queda con los campos permitidos.
  async createService(serviceData) {
    const { name, description, duration, price, category, available } = serviceData;
    return await this.repository.create({ name, description, duration, price, category, available });
  }

  // Actualiza un servicio. Devuelve el actualizado, o null si no existe.
  async updateService(id, updatedData = {}) {
    // Regla de negocio: el id NO se puede modificar.
    // Esta desestructuración separa el campo "id" (que guardamos en _ignored y no usamos)
    // y junta todo lo demás en "changes". Así el id nunca llega al repository.
    // El "= {}" evita un error si alguien manda un PUT sin body.
    // Regla de negocio: el id NO se puede modificar ("id" ni "_id"). Se separan y se descartan.
    const { id: _ignoredId, _id: _ignoredMongoId, ...changes } = updatedData;

    return await this.repository.update(id, changes);
  }

  // Elimina un servicio. Devuelve el eliminado, o null si no existe
  async deleteService(id) {
    return await this.repository.delete(id);
  }
}

export default ServicesService;
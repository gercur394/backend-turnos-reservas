import { z } from 'zod';

// Molde de un servicio completo. Cada campo dice su tipo y sus reglas, con un mensaje claro.
// El mensaje dentro de z.string({ message }) se usa cuando el campo falta o no es del tipo esperado.
export const createServiceSchema = z.object({
  name: z
    .string({ message: 'name es obligatorio y debe ser un texto' })
    .trim() // saca espacios al principio y al final
    .min(1, 'name no puede estar vacío'),
  description: z
    .string({ message: 'description es obligatorio y debe ser un texto' })
    .trim()
    .min(1, 'description no puede estar vacío'),
  duration: z
    .number({ message: 'duration es obligatorio y debe ser un número (minutos)' })
    .positive('duration debe ser mayor a 0'),
  price: z
    .number({ message: 'price es obligatorio y debe ser un número' })
    .min(0, 'price no puede ser negativo'),
  category: z
    .string({ message: 'category es obligatorio y debe ser un texto' })
    .trim()
    .min(1, 'category no puede estar vacío'),
  available: z.boolean({ message: 'available es obligatorio y debe ser true o false' }),
});

// Para actualizar: los mismos campos, pero todos opcionales.
// Se puede mandar solo el campo que cambia, y si se manda, tiene que cumplir las mismas reglas.
export const updateServiceSchema = createServiceSchema.partial();
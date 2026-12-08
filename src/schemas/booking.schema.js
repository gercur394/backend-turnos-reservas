import { z } from 'zod';

// Un id de MongoDB son 24 caracteres hexadecimales. Esta función arma el molde para cualquier campo de id.
const objectId = (field) =>
  z
    .string({ message: `${field} es obligatorio` })
    .regex(/^[0-9a-fA-F]{24}$/, `${field} no es un id válido (debe tener 24 caracteres hexadecimales)`);

// Molde para crear una reserva. services e id no figuran: si el cliente los manda, Zod los descarta.
export const createBookingSchema = z.object({
  clientName: z
    .string({ message: 'clientName es obligatorio y debe ser un texto' })
    .trim()
    .min(1, 'clientName no puede estar vacío'),
  clientEmail: z
    .string({ message: 'clientEmail es obligatorio y debe ser un texto' })
    .trim()
    .email('clientEmail no es un email válido'),
  // Formato AAAA-MM-DD. Comprueba el formato y que mes y día estén en rango, no que el día exista en ese mes.
  date: z
    .string({ message: 'date es obligatorio y debe ser un texto' })
    .regex(
      /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/,
      'date debe tener el formato AAAA-MM-DD (por ejemplo 2026-12-20)'
    ),
  // Formato HH:MM de 24 horas
  time: z
    .string({ message: 'time es obligatorio y debe ser un texto' })
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'time debe tener el formato HH:MM (por ejemplo 15:30)'),
  // Opcional: si no se envía, el service lo deja en 'pending'
  status: z
    .enum(['pending', 'confirmed', 'cancelled'], {
      message: 'status debe ser pending, confirmed o cancelled',
    })
    .optional(),
});

// Molde para agregar un servicio a una reserva: no hay body, se validan los dos ids de la URL.
export const addServiceToBookingSchema = z.object({
  bid: objectId('bid'),
  sid: objectId('sid'),
});
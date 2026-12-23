# Backend Turnos y Reservas

**Entrega final:** Sistema Backend de Turnos y Reservas. Reúne lo trabajado en el curso: API REST con MongoDB Atlas, arquitectura en capas, consultas avanzadas, validación, relaciones con `populate`, vistas con Handlebars y tiempo real con Socket.io.

API REST para gestionar los servicios y las reservas de un sistema de turnos, con vistas renderizadas desde el servidor y actualizaciones en tiempo real. Construida con Node.js (ESM), Express, MongoDB Atlas (Mongoose), Zod, Handlebars y Socket.io. La aplicación está organizada en capas (routers, controllers, services, repositories y DAO), y los DAO guardan los datos en MongoDB mediante modelos de Mongoose.

## Funcionalidades

| Funcionalidad | Cómo se usa |
|---|---|
| CRUD de servicios | `GET` y `POST` en `/api/services`; `GET`, `PUT` y `DELETE` en `/api/services/:sid` |
| Reservas y asociación de servicios | `POST /api/bookings`, `GET /api/bookings/:bid` y `POST /api/bookings/:bid/services/:sid` |
| Referencias con `ObjectId` y `quantity` | Las reservas guardan `{ service: ObjectId, quantity }`, nunca el servicio completo |
| Filtros, paginación y ordenamiento | `GET /api/services?category=&available=&page=&limit=&sortBy=&order=` |
| `populate` | `GET /api/bookings/:bid` devuelve los servicios completos |
| Validación | Zod, como middleware, antes de llegar a la base de datos |
| Vistas | `/views/services` y `/views/availability`, con Handlebars |
| Tiempo real | El evento `service:created` de Socket.io actualiza `/views/services` sin recargar |

## Instalación

1. Clonar el repositorio
2. Instalar las dependencias:

```bash
npm install
```

3. Configurar MongoDB Atlas (ver sección siguiente).
4. Crear un archivo `.env` en la raíz a partir de `.env.example` y completar los valores.

## Configuración de MongoDB Atlas

El proyecto necesita una base de datos MongoDB. Para obtenerla:

1. Crear una cuenta y un cluster gratuito en [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Crear un usuario de base de datos (**Database Access**).
3. Permitir el acceso desde la IP donde se ejecuta el proyecto (**Network Access**).
4. Copiar la URI de conexión (**Connect → Drivers → Node.js**) y agregar el nombre de la base de datos antes del `?`. Por ejemplo: `mongodb+srv://<usuario>:<contraseña>@<cluster>.mongodb.net/turnos-reservas?retryWrites=true&w=majority`
5. Pegarla en el archivo `.env` como valor de `MONGO_URI`.

Las colecciones se crean automáticamente al guardar el primer documento. La base empieza vacía: se pueden crear servicios con `POST /api/services`.

## Variables de entorno

| Variable | Descripción | Ejemplo |
|---|---|---|
| `PORT` | Puerto del servidor | `8080` |
| `NODE_ENV` | Entorno de ejecución | `development` |
| `MONGO_URI` | URI de conexión a MongoDB Atlas | `mongodb+srv://<usuario>:<contraseña>@...` |

Si falta alguna, la aplicación no inicia y muestra un mensaje indicando cuáles faltan. El archivo `.env` contiene credenciales y **no se sube al repositorio**.

## Ejecución

```bash
npm start
```

Para desarrollo, con reinicio automático al guardar cambios:

```bash
npm run dev
```

El servidor queda disponible en `http://localhost:8080` (o en el puerto configurado en `.env`). Las vistas se abren en el navegador:

- `http://localhost:8080/views/services`
- `http://localhost:8080/views/availability`

## Estructura del proyecto

```
src/
  config/env.config.js                  # Lectura y validación de variables de entorno
  config/db.config.js                   # Conexión a MongoDB
  models/service.model.js               # Modelo de Mongoose: services
  models/booking.model.js               # Modelo de Mongoose: bookings
  models/message.model.js               # Modelo de Mongoose: messages
  schemas/service.schema.js             # Esquemas de validación (Zod) de servicios
  schemas/booking.schema.js             # Esquemas de validación (Zod) de reservas
  middlewares/validate.middleware.js    # Middleware que aplica un esquema al pedido
  routes/services.router.js             # Endpoints de /api/services
  routes/bookings.router.js             # Endpoints de /api/bookings
  routes/views.router.js                # Rutas de las vistas (/views)
  controllers/services.controller.js    # Controllers de services
  controllers/bookings.controller.js    # Controllers de bookings
  controllers/views.controller.js       # Renderiza las vistas
  services/services.service.js          # Reglas de negocio de services
  services/bookings.service.js          # Reglas de negocio de bookings
  repositories/services.repository.js   # Acceso a datos de services
  repositories/bookings.repository.js   # Acceso a datos de bookings
  dao/services.dao.js                   # Acceso a MongoDB (modelo Service)
  dao/bookings.dao.js                   # Acceso a MongoDB (modelo Booking)
  views/layouts/main.handlebars         # Layout base de las vistas
  views/services.handlebars             # Vista del listado de servicios
  views/availability.handlebars         # Vista de disponibilidad
  public/css/styles.css                 # Estilos
  public/js/socket.js                   # Cliente de Socket.io
  app.js                                # Configuración de Express y Handlebars
  server.js                             # Conexión a la base, Socket.io y arranque del servidor
```

## Arquitectura en capas

Cada petición recorre las capas en este orden. En las rutas que reciben datos, un middleware de validación (Zod) actúa primero y corta el pedido con un `400` si los datos son inválidos:

```
router → validación (Zod) → controller → service → repository → DAO → MongoDB
```

| Capa | Responsabilidad | No hace |
|---|---|---|
| Router | Define los endpoints y los conecta con su middleware y su controller | Lógica |
| Validación | Comprueba que los datos del pedido cumplan el esquema, antes de llegar al controller | Reglas de negocio |
| Controller | Lee `req`, llama al service y responde con `res` | Reglas de negocio |
| Service | Reglas de negocio: valores por defecto, filtros, paginación y regla de `quantity` | Usar `req`/`res` ni acceder a la base |
| Repository | Métodos de acceso a datos | Reglas de negocio |
| DAO | Lee y escribe en MongoDB mediante los modelos de Mongoose | Reglas de negocio |

El controller lee `req.params`, `req.query` y `req.body`, y responde con `res.status().json()`.

### Persistencia con MongoDB

Los datos se guardan en tres colecciones (`services`, `bookings` y `messages`), definidas por los modelos de `src/models/`. En las reservas, cada servicio se guarda como una referencia (`ObjectId`) al servicio, junto con su cantidad.

### Ejemplo: agregar un servicio a una reserva

`POST /api/bookings/:bid/services/:sid`

1. El **middleware de validación** comprueba que `bid` y `sid` sean ids válidos de MongoDB.
2. El **router** deriva el pedido a `addServiceToBooking` del controller.
3. El **controller** lee `bid` y `sid` de `req.params` y llama al service.
4. El **service** comprueba que existan la reserva y el servicio, y aplica la regla de negocio: si el servicio ya estaba en la reserva, incrementa su `quantity`; si no, lo agrega con cantidad 1.
5. El **repository** recibe el pedido de guardar la reserva actualizada y se lo pasa al DAO.
6. El **DAO** guarda el resultado en la colección `bookings`.

### Manejo de resultados y errores

Las capas inferiores no conocen HTTP: avisan lo que pasó y el controller lo traduce a un código de estado.

- Si los datos no cumplen el esquema de validación, el middleware responde `400` antes de llegar al controller.
- Si algo no existe (o el id tiene un formato inválido en una consulta), se devuelve `null` o se lanza un error con el código `NOT_FOUND`, y el controller responde `404`.
- Si los datos llegan a la base y no cumplen el schema de Mongoose, el DAO lanza un error con el código `INVALID_DATA` y el controller responde `400`. Es una segunda red de seguridad: el primer filtro es la validación con Zod.

## Vistas con Handlebars

Las vistas se renderizan en el servidor con Handlebars (`express-handlebars`). Todas comparten el layout `views/layouts/main.handlebars`, que contiene el encabezado, el menú y la carga de los scripts.

| Ruta | Vista | Contenido |
|---|---|---|
| `GET /views/services` | `services.handlebars` | Listado de servicios con nombre, descripción, duración, precio, categoría y disponibilidad |
| `GET /views/availability` | `availability.handlebars` | Servicios separados en disponibles y no disponibles, con su cantidad |

Las plantillas no contienen datos escritos a mano: el controller de vistas (`views.controller.js`) se los pide al mismo service que usa la API, así que los datos recorren la misma arquitectura en capas.

## Tiempo real con Socket.io

Socket.io se configura en `server.js`, sobre el servidor HTTP, y la instancia se guarda en la aplicación (`app.set('io', io)`) para que los controllers puedan emitir eventos. El navegador se conecta mediante `public/js/socket.js`, que el layout carga en todas las vistas.

| Evento | Quién lo emite | Quién lo escucha | Efecto |
|---|---|---|---|
| `service:created` | `createService` del controller de la API, después de guardar el servicio | `public/js/socket.js` | Agrega la tarjeta del servicio nuevo a la lista de `/views/services`, sin recargar la página |

El evento se emite solo cuando el servicio se creó correctamente: un `POST` inválido responde `400` y no emite nada.

**Cómo probarlo:**

1. Abrir `http://localhost:8080/views/services` en dos pestañas del navegador.
2. Crear un servicio con `POST /api/services`.
3. La tarjeta nueva aparece en las dos pestañas sin recargar.

La vista de disponibilidad no se actualiza en vivo: muestra los datos actuales al cargarla.

## Recurso `services`

| Campo | Tipo | Descripción |
|---|---|---|
| `_id` | ObjectId | Identificador generado por MongoDB |
| `name` | string | Nombre del servicio |
| `description` | string | Descripción del servicio |
| `duration` | number | Duración en minutos |
| `price` | number | Precio |
| `category` | string | Categoría |
| `available` | boolean | Si el servicio está disponible |
| `createdAt` | date | Fecha de creación, generada automáticamente |
| `updatedAt` | date | Fecha de modificación, generada automáticamente |

### Endpoints de services

| Método | Ruta | Descripción | Respuestas |
|---|---|---|---|
| GET | `/api/services` | Lista paginada de servicios, con filtros y orden | 200 |
| GET | `/api/services/:sid` | Devuelve un servicio por id | 200, 404 |
| POST | `/api/services` | Crea un servicio con los datos del body | 201, 400 |
| PUT | `/api/services/:sid` | Actualiza un servicio (el id no se puede modificar) | 200, 400, 404 |
| DELETE | `/api/services/:sid` | Elimina un servicio | 200, 404 |

Detalles:

- Al crear un servicio, el `_id` lo genera MongoDB: si se envía en el body, se ignora.
- Al actualizar un servicio, el `_id` no se puede modificar: si se envía en el body, se ignora.

### Consultas avanzadas: filtros, paginación y orden

`GET /api/services` acepta estos parámetros opcionales:

| Parámetro | Descripción | Por defecto |
|---|---|---|
| `category` | Filtra por categoría (no distingue mayúsculas) | sin filtro |
| `available` | Filtra por disponibilidad: `true` o `false` | sin filtro |
| `page` | Número de página | `1` |
| `limit` | Cantidad de resultados por página (máximo `100`) | `10` |
| `sortBy` | Campo de orden: `name`, `price`, `duration`, `category` o `createdAt` | `createdAt` |
| `order` | Sentido del orden: `asc` o `desc` | `asc` |

Los parámetros con valores inválidos (por ejemplo `page=abc` o un `sortBy` no permitido) no producen error: se usa el valor por defecto.

**Ejemplos:**

- Página 2, de a 2 servicios: `/api/services?limit=2&page=2`
- Ordenados por precio, de mayor a menor: `/api/services?sortBy=price&order=desc`
- Por categoría y disponibilidad: `/api/services?category=peluquería&available=true`
- Todo combinado: `/api/services?category=peluquería&available=true&sortBy=price&order=desc&limit=1&page=1`

**Respuesta:** el listado va en `payload`, junto con los metadatos de paginación. Por ejemplo, para el último ejemplo:

```json
{
  "payload": [
    {
      "_id": "64f1a2b3c4d5e6f7a8b9c0d1",
      "name": "Coloración",
      "description": "Tintura completa con productos profesionales",
      "duration": 90,
      "price": 25000,
      "category": "Peluquería",
      "available": true
    }
  ],
  "total": 2,
  "page": 1,
  "limit": 1,
  "totalPages": 2,
  "hasPrevPage": false,
  "hasNextPage": true
}
```

`total` es la cantidad de resultados que cumplen el filtro (no solo los de la página actual).

### Ejemplo de body para `POST /api/services`

```json
{
  "name": "Barba",
  "description": "Perfilado y recorte de barba",
  "duration": 20,
  "price": 5000,
  "category": "Peluquería",
  "available": true
}
```

## Recurso `bookings`

| Campo | Tipo | Descripción |
|---|---|---|
| `_id` | ObjectId | Identificador generado por MongoDB |
| `clientName` | string | Nombre del cliente |
| `clientEmail` | string | Email del cliente |
| `date` | string | Fecha de la reserva (`AAAA-MM-DD`) |
| `time` | string | Hora de la reserva (`HH:MM`) |
| `status` | string | Estado: `pending`, `confirmed` o `cancelled` (por defecto `pending`) |
| `services` | array | Servicios de la reserva (ver detalle abajo) |

En la base, cada elemento de `services` guarda solo una referencia:

```json
{ "service": "ObjectId del servicio", "quantity": 1 }
```

`service` es una referencia al `_id` del servicio, no una copia de sus datos.

### Endpoints de bookings

| Método | Ruta | Descripción | Respuestas |
|---|---|---|---|
| POST | `/api/bookings` | Crea una reserva con `services` vacío | 201, 400 |
| GET | `/api/bookings/:bid` | Devuelve una reserva con los servicios completos | 200, 404 |
| POST | `/api/bookings/:bid/services/:sid` | Agrega un servicio a una reserva existente | 200, 400, 404 |

Detalles:

- Al crear una reserva, `_id` y `services` se generan internamente: si se envían en el body, se ignoran. Si no se envía `status`, queda como `pending`.
- Al agregar un servicio, se valida que existan tanto la reserva como el servicio. Si el servicio ya estaba en la reserva, no se duplica: se incrementa su `quantity`.
- Los parámetros `:sid` y `:bid` son los `_id` que genera MongoDB (24 caracteres). En `GET /api/bookings/:bid` y en los endpoints de services, un id con formato inválido o inexistente responde `404`. En `POST /api/bookings/:bid/services/:sid`, un id con formato inválido responde `400` (validación) y uno con formato válido pero inexistente responde `404`.

### Consultar una reserva con los servicios completos (`populate`)

`GET /api/bookings/:bid` usa `populate` para reemplazar cada referencia por los datos completos del servicio, junto con los datos de la reserva:

```json
{
  "_id": "64f1a2b3c4d5e6f7a8b9c0d2",
  "clientName": "Ana Pérez",
  "clientEmail": "ana@mail.com",
  "date": "2026-12-20",
  "time": "15:30",
  "status": "pending",
  "services": [
    {
      "service": {
        "_id": "64f1a2b3c4d5e6f7a8b9c0d3",
        "name": "Corte de pelo",
        "description": "Corte clásico para adultos con lavado incluido",
        "duration": 30,
        "price": 8000,
        "category": "Peluquería",
        "available": true
      },
      "quantity": 2
    }
  ]
}
```

`populate` solo se usa para **consultar**: en la base la reserva sigue guardando únicamente el `ObjectId` de cada servicio. La respuesta de `POST /api/bookings/:bid/services/:sid` devuelve la reserva con las referencias (sin `populate`). Si un servicio fue eliminado después de agregarse a una reserva, su elemento muestra `"service": null`.

### Ejemplo de body para `POST /api/bookings`

```json
{
  "clientName": "Ana Pérez",
  "clientEmail": "ana@mail.com",
  "date": "2026-12-20",
  "time": "15:30"
}
```

## Validaciones (Zod)

Las validaciones se definen como esquemas en `src/schemas/` y se aplican como middleware en las rutas, antes del controller. Si los datos son inválidos, la API responde `400` y el pedido no llega al service ni a MongoDB.

| Operación | Dónde se valida | Reglas |
|---|---|---|
| Crear servicio | body | `name`, `description` y `category`: texto no vacío. `duration`: número mayor a 0. `price`: número mayor o igual a 0. `available`: `true` o `false` |
| Actualizar servicio | body | Los mismos campos, todos opcionales. Los que se envíen deben cumplir las mismas reglas |
| Crear reserva | body | `clientName`: texto no vacío. `clientEmail`: email válido. `date`: formato `AAAA-MM-DD`. `time`: formato `HH:MM`. `status`: opcional, `pending`, `confirmed` o `cancelled` |
| Agregar servicio a una reserva | params | `bid` y `sid`: ids válidos de MongoDB (24 caracteres hexadecimales) |

Los campos que no figuran en el esquema (por ejemplo `id`, `_id` o `services` al crear una reserva) se descartan. Los tipos son estrictos: un número entre comillas (`"12"`) o un booleano entre comillas (`"true"`) se rechazan.

**Formato de la respuesta de error** (`400`), con un mensaje por cada campo inválido:

```json
{
  "error": "Datos inválidos: price es obligatorio y debe ser un número; available es obligatorio y debe ser true o false"
}
```

## Recurso `messages`

Se define el modelo `Message` (`user`, `message`, y las fechas `createdAt` y `updatedAt` generadas automáticamente). La consigna no incluye endpoints para este recurso.

## Recorrido de prueba rápido

1. Iniciar el servidor con `npm run dev` y abrir `http://localhost:8080/views/services` en dos pestañas.
2. Crear un servicio con `POST /api/services` (ver el ejemplo de body más arriba): la tarjeta aparece en las dos pestañas sin recargar.
3. Listar con filtros y paginación, por ejemplo `GET /api/services?limit=1&page=1&sortBy=price&order=desc`.
4. Crear una reserva con `POST /api/bookings`.
5. Agregarle servicios con `POST /api/bookings/:bid/services/:sid` (al repetir un servicio, sube su `quantity`).
6. Consultarla con `GET /api/bookings/:bid` para ver los servicios completos.
7. Probar una validación: un `POST /api/services` con `"price": "abc"` responde `400` con un mensaje claro.

## Pruebas

El archivo `pruebas.http` contiene pedidos de ejemplo para probar los endpoints. Se puede usar con la extensión REST Client de VS Code.

Antes de usarlo, reemplazar los valores de las variables (`@serviceId`, `@bookingId`, etc., arriba del archivo) por ids reales, que se obtienen de las respuestas de la API.
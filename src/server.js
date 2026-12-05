import { createServer } from 'node:http';
import { Server } from 'socket.io';
import config from './config/env.config.js';
import connectDB from './config/db.config.js';
import app from './app.js';

// Primero abrimos la conexión con la base y esperamos a que esté lista...
await connectDB();

// ...después creamos el servidor HTTP a mano (antes lo hacía app.listen por dentro)
// para poder engancharle Socket.io.
const httpServer = createServer(app);
const io = new Server(httpServer);

// Guardamos io dentro de la app: así los controllers pueden emitir eventos
// con req.app.get('io') sin tener que importar nada del servidor.
app.set('io', io);

// Se ejecuta cada vez que un navegador se conecta. Solo lo usamos para comprobar la conexión:
// el evento de tiempo real de verdad es el que se emite al crear un servicio.
io.on('connection', (socket) => {
  console.log(`Cliente conectado: ${socket.id}`);

  socket.on('disconnect', () => {
    console.log(`Cliente desconectado: ${socket.id}`);
  });
});

// Abrimos el local al público: ahora se escucha desde httpServer, no desde app
httpServer.listen(config.port, () => {
  console.log(`Servidor escuchando en el puerto ${config.port}`);
});
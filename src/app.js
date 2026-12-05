import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { engine } from 'express-handlebars';
import servicesRouter from './routes/services.router.js';
import bookingsRouter from './routes/bookings.router.js';
import viewsRouter from './routes/views.router.js';

// En ESM no existe __dirname: lo reconstruimos para armar rutas a las carpetas views y public
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();

// --- Handlebars: el motor de vistas ---
app.engine('handlebars', engine()); // registra el motor; por defecto busca el layout "main" en views/layouts
app.set('view engine', 'handlebars'); // las vistas son archivos .handlebars
app.set('views', path.join(__dirname, 'views')); // y están en src/views

// Middlewares
app.use(express.json());
// Publica el contenido de src/public: /css/styles.css -> src/public/css/styles.css
app.use(express.static(path.join(__dirname, 'public')));

// API REST (sin cambios) y vistas
app.use('/api/services', servicesRouter);
app.use('/api/bookings', bookingsRouter);
app.use('/views', viewsRouter);

export default app;
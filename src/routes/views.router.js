
import { Router } from 'express';
import { renderServices, renderAvailability } from '../controllers/views.controller.js';

const router = Router();

// app.js monta este router en /views, así que acá las rutas son solo "/services" y "/availability"
router.get('/services', renderServices);
router.get('/availability', renderAvailability);

export default router;
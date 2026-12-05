// io() abre la conexión con el servidor que sirvió esta página
const socket = io();

socket.on('connect', () => {
  console.log('Conectado al servidor, id:', socket.id);
});

// Agrega un renglón "Etiqueta: valor" a una tarjeta
const addField = (parent, label, value) => {
  const p = document.createElement('p');
  const strong = document.createElement('strong');
  strong.textContent = `${label}: `;
  p.append(strong, String(value));
  parent.append(p);
};

// El servidor emitió "service:created": llegó un servicio nuevo. Lo agregamos a la pantalla sin recargar.
socket.on('service:created', (service) => {
  const list = document.getElementById('services-list');
  if (!list) return; // esta página no tiene la lista de servicios (por ejemplo, /views/availability)

  // Si la página mostraba "No hay servicios cargados", ese mensaje ya no corresponde
  document.getElementById('empty-message')?.remove();

  // Armamos la tarjeta igual que la que renderiza Handlebars en el servidor
  const card = document.createElement('li');
  card.className = 'card';
  card.dataset.id = service._id;

  const title = document.createElement('h3');
  title.textContent = service.name;

  const description = document.createElement('p');
  description.textContent = service.description;

  card.append(title, description);
  addField(card, 'Duración', `${service.duration} min`);
  addField(card, 'Precio', `$${service.price}`);
  addField(card, 'Categoría', service.category);

  const availability = document.createElement('p');
  const tag = document.createElement('span');
  tag.className = service.available ? 'tag-ok' : 'tag-no';
  tag.textContent = service.available ? 'Disponible' : 'No disponible';
  availability.append(tag);
  card.append(availability);

  list.append(card);
});
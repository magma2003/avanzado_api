// app.js
require('dotenv').config();
const express = require('express');
const app = express();
const port = process.env.PORT || 3000;

const logger = require('./middleware/logger');
const errorHandler = require('./middleware/errorHandler');

const joyasRouter = require('./routes/joyas');

app.use(express.json());
app.use(logger);

// prefijo para las rutas
app.use('/joyas', joyasRouter);

// ruta raiz
app.get('/', (req, res) => {
  res.send('Servidor Avanzado API REST funcionando ✅');
});

// manejo de errores
app.use(errorHandler);

app.listen(port, () => {
  console.log(`Server arrancado en http://localhost:${port}`);
});
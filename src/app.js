require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./docs/swagger');
const errorHandler = require('./middlewares/errorHandler');

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') || '*' }));
app.use(express.json({ limit: '1mb' }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false }));

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/api/health', (req, res) => res.json({ success: true, message: 'API operacional', data: { status: 'ok' } }));

app.use('/api/alunos', require('./routes/alunos.routes'));
app.use('/api/professores', require('./routes/professores.routes'));
app.use('/api/planos', require('./routes/planos.routes'));
app.use('/api/matriculas', require('./routes/matriculas.routes'));
app.use('/api/exercicios', require('./routes/exercicios.routes'));
app.use('/api/treinos', require('./routes/treinos.routes'));
app.use('/api/pagamentos', require('./routes/pagamentos.routes'));
app.use('/api/frequencias', require('./routes/frequencias.routes'));
app.use('/api/usuarios', require('./routes/usuarios.routes'));
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/dashboard', require('./routes/dashboard.routes'));
app.use('/api/relatorios', require('./routes/relatorios.routes'));

app.use((req, res) => res.status(404).json({ success: false, message: 'Rota não encontrada', errors: [] }));
app.use(errorHandler);

module.exports = app;

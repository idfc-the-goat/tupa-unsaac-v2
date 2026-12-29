'use strict';
const { Router } = require('express');
const { query } = require('../../db/pool');
const { autenticar, requerirRol } = require('../../middlewares/auth');
const { revisarPlazos } = require('../../jobs/plazos.job');
const { procesarCola } = require('../../services/mail');

const r = Router();
r.use(autenticar, requerirRol('ADMIN'));
r.get('/correos', async (_req, res) => res.json(await query('SELECT id, para, asunto, estado, error, fecha FROM correos_salida ORDER BY id DESC LIMIT 100')));
r.post('/correos/procesar', async (_req, res) => res.json({ procesados: await procesarCola() }));
r.post('/jobs/plazos', async (_req, res) => res.json(await revisarPlazos()));
module.exports = r;

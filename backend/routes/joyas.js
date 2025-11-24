// routes/joyas.js
const express = require('express');
const router = express.Router();
const db = require('../db');

// columnas permitidas para order_by
const ALLOWED_COLUMNS = ['id','nombre','categoria','metal','precio','stock'];

function parseOrderBy(order_by) {
  // formato esperado: "<col>_<ASC|DESC>"
  if(!order_by) return { col: 'id', dir: 'ASC' };
  const parts = order_by.split('_');
  if(parts.length !== 2) return { col: 'id', dir: 'ASC' };
  const [col, dirRaw] = parts;
  const dir = dirRaw.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
  if(!ALLOWED_COLUMNS.includes(col)) return { col: 'id', dir: 'ASC' };
  return { col, dir };
}

// GET /joyas?limits=3&page=2&order_by=stock_ASC
router.get('/', async (req, res, next) => {
  try {
    let { limits, page, order_by } = req.query;
    limits = parseInt(limits, 10) || 10;
    page = parseInt(page, 10) || 1;
    if(limits <= 0) limits = 10;
    if(page <= 0) page = 1;

    const { col, dir } = parseOrderBy(order_by);

    // obtener total
    const totalRes = await db.query('SELECT COUNT(*)::int AS total FROM inventario');
    const total = totalRes.rows[0].total;
    const totalPages = Math.max(1, Math.ceil(total / limits));
    const offset = (page - 1) * limits;

    const queryText = `SELECT * FROM inventario ORDER BY ${col} ${dir} LIMIT $1 OFFSET $2`;
    const itemsRes = await db.query(queryText, [limits, offset]);

    // construir HATEOAS
    const baseUrl = `${req.protocol}://${req.get('host')}${req.baseUrl}${req.path}`;
    const makePageLink = (p) => {
      const qs = new URLSearchParams({ limits: limits.toString(), page: p.toString(), order_by: order_by || `${col}_${dir}` }).toString();
      return `${req.protocol}://${req.get('host')}${req.baseUrl}?${qs}`;
    };

    const response = {
      total,
      limits,
      page,
      totalPages,
      items: itemsRes.rows.map(row => ({
        ...row,
        links: [
          { rel: "self", href: `${req.protocol}://${req.get('host')}${req.baseUrl}/${row.id}` }
        ]
      })),
      links: {
        self: makePageLink(page),
        first: makePageLink(1),
        last: makePageLink(totalPages),
        next: page < totalPages ? makePageLink(page + 1) : null,
        prev: page > 1 ? makePageLink(page - 1) : null
      }
    };

    res.json(response);
  } catch (err) {
    next(err);
  }
});

// GET /joyas/filtros?precio_min=25000&precio_max=30000&categoria=aros&metal=plata
router.get('/filtros', async (req, res, next) => {
  try {
    const { precio_min, precio_max, categoria, metal } = req.query;

    const conditions = [];
    const params = [];
    let idx = 1;

    if (precio_min !== undefined) {
      conditions.push(`precio >= $${idx++}`);
      params.push(parseInt(precio_min, 10));
    }
    if (precio_max !== undefined) {
      conditions.push(`precio <= $${idx++}`);
      params.push(parseInt(precio_max, 10));
    }
    if (categoria !== undefined) {
      conditions.push(`categoria = $${idx++}`);
      params.push(categoria);
    }
    if (metal !== undefined) {
      conditions.push(`metal = $${idx++}`);
      params.push(metal);
    }

    let where = '';
    if (conditions.length > 0) where = 'WHERE ' + conditions.join(' AND ');

    const queryText = `SELECT * FROM inventario ${where}`;
    const result = await db.query(queryText, params);

    // HATEOAS minimal para filtros
    const base = `${req.protocol}://${req.get('host')}${req.baseUrl}/filtros`;
    const selfQuery = new URLSearchParams(req.query).toString();
    const response = {
      count: result.rows.length,
      items: result.rows.map(r => ({
        ...r,
        links: [{ rel: 'self', href: `${req.protocol}://${req.get('host')}${req.baseUrl}/${r.id}` }]
      })),
      links: {
        self: `${base}?${selfQuery}`
      }
    };

    res.json(response);
  } catch (err) {
    next(err);
  }
});

module.exports = router;

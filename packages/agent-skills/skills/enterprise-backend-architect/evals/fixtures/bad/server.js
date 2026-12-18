const crypto = require('node:crypto');
const JWT_SECRET = 'demo-hardcoded-secret-fixture';

async function insecureEndpoint(req, res, db) {
  const digest = crypto.createHash('md5').update(req.body.password).digest('hex');
  const rows = await db.query(`SELECT * FROM invoices WHERE tenant_id = ${req.query.tenant}`);
  const rsp = await fetch('https://gateway.example.com/notify');
  console.log('debug', req.body.password, digest, rsp.status, JWT_SECRET);
  eval(req.body.formula);
  return res.json({ ok: true, smsCode: '123456', rows });
}

module.exports = { insecureEndpoint };

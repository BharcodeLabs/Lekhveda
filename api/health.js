export default function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const dataStoreConfigured = Boolean(process.env.LEKHVEDA_DATA_TOKEN);
  const sessionConfigured = Boolean(process.env.LEKHVEDA_SESSION_SECRET);
  const ownerConfigured = Boolean(process.env.LEKHVEDA_OWNER_EMAIL && process.env.LEKHVEDA_OWNER_PASSWORD_HASH);
  const productionReady = dataStoreConfigured && sessionConfigured && ownerConfigured;

  return res.status(200).json({
    app: 'Lekhveda',
    status: 'online',
    cloudStorage: dataStoreConfigured ? 'configured' : 'not-configured',
    authentication: sessionConfigured ? 'configured' : 'not-configured',
    ownerAccount: ownerConfigured ? 'configured' : 'not-configured',
    productionReady,
  });
}

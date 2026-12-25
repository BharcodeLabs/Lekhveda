const DATA_REPO = process.env.LEKHVEDA_DATA_REPO || 'BharcodeLabs/lekhveda-data';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const dataStoreConfigured = Boolean(process.env.LEKHVEDA_DATA_TOKEN);
  const sessionConfigured = Boolean(process.env.LEKHVEDA_SESSION_SECRET && process.env.LEKHVEDA_SESSION_SECRET.length >= 32);
  const ownerConfigured = Boolean(process.env.LEKHVEDA_OWNER_EMAIL && process.env.LEKHVEDA_OWNER_PASSWORD_HASH);
  let storageReachable = false;
  let storageStatus = dataStoreConfigured ? 'unverified' : 'not-configured';

  // A read-only repository metadata check verifies basic token access.
  // It does not certify write access, concurrency, backups or data integrity.
  if (dataStoreConfigured && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(DATA_REPO)) {
    try {
      const response = await fetch(`https://api.github.com/repos/${DATA_REPO}`, {
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${process.env.LEKHVEDA_DATA_TOKEN}`,
          'X-GitHub-Api-Version': '2022-11-28'
        },
        signal: AbortSignal.timeout(5000)
      });
      storageReachable = response.ok;
      storageStatus = response.ok ? 'reachable' : 'unavailable';
    } catch {
      storageStatus = 'unavailable';
    }
  } else if (dataStoreConfigured) {
    storageStatus = 'invalid-repository-config';
  }

  const healthy = dataStoreConfigured && sessionConfigured && ownerConfigured && storageReachable;
  return res.status(healthy ? 200 : 503).json({
    app: 'Lekhveda',
    status: healthy ? 'restricted-pilot' : 'degraded',
    cloudStorage: storageStatus,
    storageReachable,
    authentication: sessionConfigured ? 'configured' : 'not-configured',
    ownerAccount: ownerConfigured ? 'configured' : 'not-configured',
    deploymentStage: 'restricted-pilot',
    productionReady: false,
    accountingDataAllowed: false,
    limitations: [
      'GitHub JSON storage is not transactional and concurrent writes can conflict.',
      'Cloud feature parity, tenant isolation, and backup/restore workflows are not fully validated.',
      'Use test data only; do not store live customer, GST, bank, payroll, or statutory accounting records.'
    ]
  });
}

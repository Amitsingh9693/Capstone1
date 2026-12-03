
const NAGIOS_BASE_URL = process.env.NAGIOS_BASE_URL || 'http://localhost:8080/nagios';

async function getNagiosStatus(query) {
  const username = process.env.NAGIOS_USERNAME;
  const password = process.env.NAGIOS_PASSWORD;

  if (!username || !password) {
    throw new Error('Nagios credentials are not configured');
  }

  const url = new URL(`${NAGIOS_BASE_URL}/cgi-bin/statusjson.cgi`);
  url.searchParams.set('query', query);
  url.searchParams.set('details', 'true');

  const credentials = Buffer
    .from(`${username}:${password}`)
    .toString('base64');

  const response = await fetch(url, {
    headers: {
      Authorization: `Basic ${credentials}`,
      Accept: 'application/json'
    },
    signal: AbortSignal.timeout(10000)
  });

  if (!response.ok) {
    throw new Error(`Nagios returned HTTP ${response.status}`);
  }

  return response.json();
}

async function getServices() {
  return getNagiosStatus('servicelist');
}

async function getHosts() {
  return getNagiosStatus('hostlist');
}

module.exports = { getServices, getHosts };

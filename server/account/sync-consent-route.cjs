'use strict';
// A transport-neutral preference handler; never open a listener or accept a sync payload.
module.exports = function consentRoute(consent) {
  const path = '/v1/account/sync-consent';
  const reply = (status, body, extra = {}) => ({status, headers: {'cache-control':'private, no-store', 'content-type':'application/json', ...extra}, body});
  return function handle(req) {
    if (req?.url !== path) return reply(404, {error:'NOT_FOUND'});
    if (!['GET','PUT','DELETE'].includes(req.method)) return reply(405, {error:'METHOD_NOT_ALLOWED'}, {allow:'GET, PUT, DELETE'});
    const auth = req.headers?.authorization;
    if (typeof auth !== 'string' || auth.length !== 75 || !/^Bearer rm1_[0-9a-f]{64}$/.test(auth)) return reply(401, {error:'AUTH_REQUIRED'});
    if (req.body != null && req.body !== '') return reply(400, {error:'BODY_NOT_ALLOWED'});
    try {
      const token = auth.slice(7);
      const r = req.method === 'GET' ? consent.get(token) : req.method === 'PUT' ? consent.optIn(token) : consent.withdraw(token);
      if (r.status === 'denied') return reply(401, {error:'AUTH_INVALID'});
      if (r.status === 'ineligible') return reply(403, {error:'SYNC_INELIGIBLE'});
      if (req.method === 'PUT' && r.status === 'cleanup_required') return reply(409, {error:'PRIOR_COPY_REQUIRES_CLEANUP'});
      if (r.status === 'ok' && typeof r.enabled === 'boolean') return reply(200, {version:1, enabled:r.enabled});
    } catch {}
    return reply(503, {error:'CONSENT_UNAVAILABLE'});
  };
};

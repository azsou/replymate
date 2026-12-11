'use strict';
// In-process request adapter. No listener, cookie authentication or caller-selected account.
module.exports = function logoutRoute(sessions) {
  if (typeof sessions?.logout !== 'function') throw TypeError('logout adapter required');
  const response = (status, body, extra = {}) => ({status, headers: {'cache-control':'private, no-store', ...extra}, body});
  return async req => {
    if (req?.url !== '/v1/account/logout') return response(404,{error:'NOT_FOUND'});
    if (req.method !== 'POST') return response(405,{error:'METHOD_NOT_ALLOWED'},{allow:'POST'});
    const auth=req.headers?.authorization;
    if (typeof auth !== 'string' || auth.length !== 75 || !/^Bearer rm1_[a-f0-9]{64}$/.test(auth)) return response(401,{error:'AUTH_REQUIRED'});
    if (req.body != null && req.body !== '') return response(400,{error:'BODY_NOT_ALLOWED'});
    try { await sessions.logout(auth.slice(7)); } catch { return response(503,{error:'LOGOUT_UNAVAILABLE'}); }
    return response(204,null);
  };
};

'use strict';
const inbox = require('./notice-inbox.cjs');
const readState = require('./notice-read-state.cjs');
const listRoute = require('./notice-route.cjs');
const actionRoute = require('./notice-actions.cjs');

// The caller provides a provisioned database. This module never opens a listener or migrates storage.
module.exports = function noticeService(db, { now = Date.now } = {}) {
  const list = listRoute(inbox.create(db, { now, includeReadState: true }), inbox.create(db, { now, includeReadState: true, unreadOnly: true }));
  const action = actionRoute(readState.create(db, { now }));
  return function handle(req) {
    const url = req?.url;
    return (typeof url === 'string' && url.startsWith('/v1/account/notices/') ? action : list)(req);
  };
};

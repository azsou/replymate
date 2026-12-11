'use strict';
// Memory-only controller; caller provides transport. No persistence or implicit requests.
module.exports = function logoutClient(send) {
  if (typeof send !== 'function') throw TypeError('transport required');
  let token = null, generation = 0;
  function connect(value) {
    generation++; token = null;
    if (typeof value !== 'string' || value.length !== 68 || !/^rm1_[a-f0-9]{64}$/.test(value)) return false;
    token = value; return true;
  }
  async function logout() {
    if (!token) return 'not_sent';
    const current = token, id = ++generation;
    token = null;
    let res;
    try { res = await send({method:'POST',url:'/v1/account/logout',headers:{authorization:'Bearer '+current}}); } catch {}
    if (id !== generation) return 'discarded';
    return res?.status === 204 && res.body === null ? 'confirmed' : 'unconfirmed';
  }
  return {connect, logout, connected:()=>token!==null, disconnect(){generation++;token=null;}};
};

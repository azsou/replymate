'use strict';
// Pure validation of a decoded JSON preview. No storage, authorization or transport.
const values = {mode:['system','light','dark'], density:['compact','standard','relaxed'], accent:['violet','teal','blue','amber','rose']};
module.exports = function appearancePreview(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const keys = Object.keys(input);
  if (keys.length !== 4 || !['version','mode','density','accent'].every(k => keys.includes(k))) return null;
  if (input.version !== 1 || !Object.entries(values).every(([k, allowed]) => allowed.includes(input[k]))) return null;
  return {version:1,mode:input.mode,density:input.density,accent:input.accent};
};

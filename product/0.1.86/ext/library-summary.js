'use strict';
function rmLibrarySummary(rows){if(!rows.length)return null;const saved=rows.filter(row=>row.star===true).length;return [rows.length,saved,rows.length-saved]}

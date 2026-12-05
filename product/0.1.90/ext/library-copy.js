'use strict';
async function rmCopyLibraryEnglish(trusted,current,en,write){if(!trusted||!current||typeof en!=='string'||!en.trim())return 'ignored';try{await write(en);return 'copied'}catch{return 'failed'}}
function rmPickedEnglish(displayRows,picked){if(!picked.size)return '';const rows=displayRows.filter(row=>picked.has(row.id));if(rows.length!==picked.size||rows.some(row=>typeof row.en!=='string'||!row.en.trim()))return '';return rows.map(row=>row.en).join('\n\n')}

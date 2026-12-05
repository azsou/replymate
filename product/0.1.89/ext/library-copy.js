'use strict';
async function rmCopyLibraryEnglish(trusted,current,en,write){if(!trusted||!current||typeof en!=='string'||!en.trim())return 'ignored';try{await write(en);return 'copied'}catch{return 'failed'}}

'use strict';
function rmLibraryTabKey(id,e){if(!['fav','hist'].includes(id)||e.defaultPrevented||e.isComposing||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey)return null;if(e.key==='Home')return 'fav';if(e.key==='End')return 'hist';if(e.key==='ArrowLeft'||e.key==='ArrowRight')return id==='fav'?'hist':'fav';return null}

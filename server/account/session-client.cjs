'use strict';
const makeLogout=require('./logout-client.cjs');
const makeNotices=require('./notice-client.cjs');
// One owner of connection changes. Expose reads and explicit actions, not the child connect methods.
module.exports=function sessionClient(send){
 if(typeof send!=='function')throw TypeError('transport required');
 const logout=makeLogout(send);let epoch=0;
 const notices=makeNotices(async req=>{const id=epoch;const result=await send(req);if(id===epoch&&result?.status===401)disconnect();return result;});
 function disconnect(){epoch++;notices.disconnect();logout.disconnect();}
 function connect(token){disconnect();if(!logout.connect(token))return false;return notices.connect(token);}
 function signOut(){epoch++;notices.disconnect();return logout.logout();}
 return {connect,disconnect,logout:signOut,connected:logout.connected,snapshot:notices.snapshot,refresh:notices.refresh,more:notices.more,markVisible:notices.markVisible,unreadCount:notices.unreadCount};
};

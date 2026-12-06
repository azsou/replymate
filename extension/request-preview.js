'use strict';function rmRequestPreview(R,text,note,tone,idea=''){return text?JSON.stringify(R.payload(text,note,'x',tone,idea),null,2):''}

const {test}=require('node:test');const assert=require('node:assert/strict');const {latest,key}=require('../data.cjs');
test('latest price per commodity, location and unit',()=>{const a={commodity:'Maize',market:'Lusaka',unit:'kg',price:4,price_date:'2026-01-01'};const b={...a,price:6,price_date:'2026-02-01'};assert.deepEqual(latest([b,a,{...a,price:-1}]),[b]);assert.notEqual(key(a),key({...a,unit:'bag'}))});
test('reject missing commodity and invalid price',()=>assert.deepEqual(latest([{price:8},{commodity:'Maize',price:'unknown'}]),[]));

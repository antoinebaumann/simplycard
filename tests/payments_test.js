const fs=require('fs'); const store={}; let added=0, consumed=[], verifyCalls=0;
global.localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v};
let purchases=[];
global.window={ getDigitalGoodsService: async()=>({ getDetails:async ids=>ids.map(i=>({itemId:i})), listPurchases:async()=>purchases, consume:async t=>{consumed.push(t); purchases=purchases.filter(p=>p.purchaseToken!==t);} }),
  EC_addParties:n=>added+=n, EC_setVIP:()=>{} };
global.document={addEventListener(){}};
global.fetch=async(u,o)=>{verifyCalls++; const b=JSON.parse(o.body); return {ok:true,json:async()=>({active: b.productId==='easycards_parties_10' && !consumed.includes(b.token), expiry:0})};};
global.PaymentRequest=function(){ this.show=async()=>({details:{purchaseToken:'tok1'},complete:async()=>{}}); };
global.setTimeout=()=>{};
new Function(fs.readFileSync(process.argv[2]||require("path").join(__dirname,"..","payments.js"),'utf8'))();
(async()=>{
  const W=global.window;
  console.log('achat', await W.EC_buyParties10(), 'parties', added, 'consomme', consumed);
  // relance : achat non consomme restant d'un crash
  purchases=[{itemId:'easycards_parties_10',purchaseToken:'tok2'}];
  await W.EC_restorePurchases(); console.log('restore1 parties', added);
  await W.EC_restorePurchases(); console.log('restore2 parties (pas de double)', added);
  // cas : deja credite mais pas consomme
  purchases=[{itemId:'easycards_parties_10',purchaseToken:'tok1'}];
  await W.EC_restorePurchases(); console.log('deja credite parties', added, 'consomme', consumed);
})();

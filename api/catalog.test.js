import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanCatalog, loadPublicCatalog, loadPublicImage } from './catalog.js';

test('only passes saleable variants, public pricing and safe image references through',()=>{
 const p=cleanCatalog({success:true,company:'MAKD SHOP',products:[
  {id:'m',name:'New Balance 9060',brand:'New Balance',image:'/api/public/storefront/image/item-36',osto:18,description:'nota privada',
   variants:[{id:'item-36',price:48,stock:2,size:'36',color:'Blanco',sku:'privado',cost:10},{id:'zero',price:0,stock:5},{id:'sold',price:50,stock:0}]},
  {id:'n',name:'Otro',image:'javascript:alert(1)',variants:[{id:'item',price:40,stock:1,size:'37'}]},
 ]},'04240000000');
 assert.equal(p.products.length,2);assert.equal(p.whatsapp,'');
 assert.deepEqual(p.products[0].variants,[{id:'item-36',size:'36',color:'Blanco',stock:2,price:48}]);
 assert.equal(p.products[0].image,'/api/image?id=item-36');
 assert.equal('description' in p.products[0],false);
 assert.equal(p.products[1].image,'');
 assert.throws(()=>cleanCatalog({success:true,company:'FITGURT',products:[]}));
});
test('catalog credential goes only to fixed upstream; malformed image routes do not contact server',async()=>{
 const env={NEXOSS_STOREFRONT_TOKEN:'x'.repeat(40)};let calls=0;
 const request=async(url,opts)=>{
  calls++; assert.equal(url.hostname,'go-exvf.onrender.com');assert.equal(opts.redirect,'error');
  assert.equal(opts.headers.Authorization,'Bearer '+env.NEXOSS_STOREFRONT_TOKEN);
  return Response.json({success:true,company:'MAKD SHOP',products:[]});
 };
 assert.deepEqual((await loadPublicCatalog(env,request)).products,[]);
 assert.equal(await loadPublicImage('../../private',env,request),null);
 assert.equal(calls,1);
});

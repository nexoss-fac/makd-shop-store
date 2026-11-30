/**
 * Vercel serverless catalog gateway.
 * NEXOSS must expose an authenticated, tenant-scoped, read-only storefront endpoint.
 * Do not point NEXOSS_CATALOG_URL at the legacy /api/catalog/products route.
 */
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({success:false,error:'Método no permitido'});}
 const url=process.env.NEXOSS_CATALOG_URL;
 const token=process.env.NEXOSS_STOREFRONT_TOKEN;
 if(!url||!token)return res.status(503).json({success:false,error:'Catálogo pendiente de configuración'});
 let parsed;
 try{parsed=new URL(url);if(parsed.protocol!=='https:')throw Error('HTTPS requerido');}
 catch{return res.status(503).json({success:false,error:'Configuración de catálogo inválida'});}
 try{
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),9000);
  let upstream;
  try{upstream=await fetch(parsed.toString(),{headers:{Authorization:'Bearer '+token,Accept:'application/json'},cache:'no-store',signal:controller.signal,redirect:'error'});}
  finally{clearTimeout(timer);}
  if(!upstream.ok)return res.status(502).json({success:false,error:'NEXOSS no devolvió un catálogo válido'});
  const payload=await upstream.json();
  if(payload?.success!==true||payload?.company!=='MAKD SHOP'||!Array.isArray(payload.products))
   return res.status(502).json({success:false,error:'Catálogo no autorizado o respuesta inválida'});
  const products=payload.products.filter(p=>p&&p.id!=null&&typeof p.name==='string'&&Number.isFinite(Number(p.price))&&Number(p.price)>=0&&Number.isFinite(Number(p.stock))&&Number(p.stock)>0).map(p=>({
   id:String(p.id),name:p.name,category:typeof p.category==='string'?p.category:'Accesorios',price:Number(p.price),
   image:typeof p.image==='string'&&/^https:\/\//.test(p.image)?p.image:'',
   stock:Number(p.stock),variants:Array.isArray(p.variants)?p.variants:[],tag:typeof p.tag==='string'?p.tag:'Disponible'
  }));
  return res.status(200).json({success:true,company:'MAKD SHOP',products});
 }catch{return res.status(502).json({success:false,error:'No fue posible consultar NEXOSS'});}
}

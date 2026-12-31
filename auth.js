const crypto=require('crypto'), bcrypt=require('bcryptjs'), QR=require('qrcode');
const { User }=require('./models'), V=require('./views');
const { SESSION_SECRET, MAIL_URL, MAIL_SECRET, BASE_URL, NODE_ENV }=process.env;
if(NODE_ENV==='production'&&!(MAIL_URL&&MAIL_SECRET&&BASE_URL)) throw new Error('Faltan MAIL_URL, MAIL_SECRET o BASE_URL');
const sha=v=>crypto.createHash('sha256').update(v).digest('hex');
const KEY=crypto.createHash('sha256').update(SESSION_SECRET).digest();
const enc=t=>{const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',KEY,iv),d=Buffer.concat([c.update(t),c.final()]);return [iv,c.getAuthTag(),d].map(b=>b.toString('base64')).join('.')};
const dec=t=>{const [iv,tag,d]=t.split('.').map(x=>Buffer.from(x,'base64')),c=crypto.createDecipheriv('aes-256-gcm',KEY,iv);c.setAuthTag(tag);return Buffer.concat([c.update(d),c.final()]).toString()};
const B32='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const newSecret=()=>Array.from({length:32},()=>B32[crypto.randomInt(32)]).join('');
function totp(secret,counter){
  const bits=[...secret].map(c=>B32.indexOf(c).toString(2).padStart(5,'0')).join('');
  const key=Buffer.from(bits.match(/.{8}/g).map(b=>parseInt(b,2))), msg=Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const h=crypto.createHmac('sha1',key).update(msg).digest();
  return String((h.readUInt32BE(h[19]&15)&0x7fffffff)%1e6).padStart(6,'0');
}
const match=(secret,code,last)=>{const n=Math.floor(Date.now()/30000);return [n-1,n,n+1].find(c=>c>last&&totp(secret,c)===code)};
const validPass=p=>typeof p==='string'&&p.length>=10&&Buffer.byteLength(p)<=72;

const SUBJECT={verify:'Verificá tu cuenta',reset:'Restablecé tu contraseña',email:'Confirmá tu nuevo email'};
async function mail(to,subject,text){
  if(!MAIL_URL) return console.log('[correo de prueba]',to,text);
  const r=await fetch(MAIL_URL,{method:'POST',body:JSON.stringify({secret:MAIL_SECRET,to,subject,text}),signal:AbortSignal.timeout(15000)});
  if((await r.text())!=='ok') throw new Error('El servicio de correo rechazó el envío');
}
async function sendLink(user,kind,to=user.email){
  if(user.mailAt>Date.now()-60000) return;
  const t=crypto.randomBytes(32).toString('hex');
  await User.updateOne({_id:user._id},{tk:{h:sha(t),kind,exp:new Date(Date.now()+36e5)},mailAt:new Date()});
  mail(to,'Blockworks: '+SUBJECT[kind],`${SUBJECT[kind]} (vence en 1 hora):\n${BASE_URL||'http://localhost:3000'}/enlace/${kind}?t=${t}\n\nSi no lo pediste, ignorá este correo.`).catch(e=>console.error(e.message));
}
const full=(req,res,user,next,to='/cuenta')=>req.session.regenerate(e=>{if(e)return next(e);req.session.uid=user.id;req.session.sv=user.sv;res.redirect(to)});
const signIn=(req,res,user,next)=>user.tfaOn?req.session.regenerate(e=>{if(e)return next(e);req.session.pending=user.id;res.redirect('/2fa')}):full(req,res,user,next);

const pass=(label,name,extra='')=>V.input(label,name,'',`type="password" required ${extra}`);
const NEW='minlength="10" maxlength="72" autocomplete="new-password"';
const form=(c,action,title,body,button)=>`<form class="narrow" method="post" action="${action}">${V.csrf(c.token)}<h2>${title}</h2>${body}<button class="btn">${button}</button></form>`;
const code=V.input('Código de 6 dígitos o de recuperación','code','','required autocomplete="one-time-code"');

async function checkCode(user,input){
  if(user.tfaLock>Date.now()) return false;
  const clean=String(input||'').replace(/[\s-]/g,'').toLowerCase();
  const c=match(dec(user.tfa),clean,user.tfaLast);
  const r=c?await User.updateOne({_id:user._id,tfaLast:{$lt:c}},{tfaLast:c,tfaFails:0})
    :await User.updateOne({_id:user._id,recovery:sha(clean)},{$pull:{recovery:sha(clean)},tfaFails:0});
  if(r.modifiedCount) return true;
  const fails=user.tfaFails+1;
  await User.updateOne({_id:user._id},fails>=5?{tfaFails:0,tfaLock:new Date(Date.now()+9e5)}:{tfaFails:fails});
  return false;
}

function routes(app,{w,s,rate,auth}){
  const limited=rate(10,15), mailLimit=rate(5,60);
  const passOk=req=>bcrypt.compare(String(req.body.current||''),req.me.password);
  const bumpSession=(req)=>{req.me.sv++;req.session.sv=req.me.sv};

  app.get('/2fa',w(async(req,res)=>{
    if(req.session.pending) return res.page('Verificación en dos pasos',c=>form(c,'/2fa','Verificación en dos pasos',code,'Entrar'));
    if(!req.me) return res.redirect('/entrar');
    if(req.me.tfaOn) return res.page('2FA',c=>form(c,'/2fa/desactivar','El 2FA está activado',pass('Contraseña','current')+code,'Desactivar 2FA'));
    if(!req.me.tfaTmp){req.me.tfaTmp=enc(newSecret());await req.me.save()}
    const secret=dec(req.me.tfaTmp), qr=await QR.toDataURL(`otpauth://totp/Blockworks:${req.me.username}?secret=${secret}&issuer=Blockworks`);
    res.page('Activar 2FA',c=>form(c,'/2fa/activar','Activar 2FA',`<p>Escaneá el código con Google Authenticator o similar.</p><img src="${qr}" alt="Código QR" width="200"><p class="row">${secret}</p>`+pass('Contraseña','current')+code,'Activar'));
  }));
  app.post('/2fa',limited,w(async(req,res,next)=>{
    const user=req.session.pending&&await User.findById(req.session.pending);
    if(!user||user.suspended) return res.redirect('/entrar');
    if(!await checkCode(user,req.body.code)) return res.fail(401,'Código incorrecto. Tras 5 errores se bloquea 15 minutos.');
    full(req,res,user,next);
  }));
  app.post('/2fa/activar',auth,limited,w(async(req,res)=>{
    const me=req.me, c=!me.tfaOn&&me.tfaTmp&&match(dec(me.tfaTmp),s(req.body.code,10),0);
    if(!c||!await passOk(req)) return res.fail(400,'Contraseña o código incorrecto.');
    const codes=Array.from({length:8},()=>crypto.randomBytes(5).toString('hex'));
    Object.assign(me,{tfa:me.tfaTmp,tfaTmp:undefined,tfaOn:true,tfaLast:c,recovery:codes.map(sha)});
    bumpSession(req); await me.save();
    res.page('2FA activado',()=>V.message('2FA activado. Guardá estos códigos de recuperación ahora, no se vuelven a mostrar: '+codes.join('  ')));
  }));
  app.post('/2fa/desactivar',auth,limited,w(async(req,res)=>{
    if(!req.me.tfaOn||!await passOk(req)||!await checkCode(req.me,req.body.code)) return res.fail(400,'Contraseña o código incorrecto.');
    await User.updateOne({_id:req.me._id},{tfaOn:false,$unset:{tfa:1,recovery:1}});
    res.redirect('/seguridad');
  }));

  app.get('/seguridad',auth,(req,res)=>res.page('Seguridad',c=>
    `<section class="narrow"><h1>Seguridad</h1><p>Email: ${V.e(req.me.email)} (${req.me.verified?'verificado':'sin verificar'})</p><p><a href="/2fa">Verificación en dos pasos: ${req.me.tfaOn?'activada':'desactivada'}</a></p></section>`
    +(req.me.verified?'':form(c,'/verificacion','Verificar email','<p>Revisá también el spam.</p>','Reenviar correo'))
    +form(c,'/seguridad/clave','Cambiar contraseña',pass('Contraseña actual','current')+pass('Nueva contraseña','password',NEW),'Cambiar contraseña')
    +form(c,'/seguridad/email','Cambiar email',V.input('Nuevo email','email','','type="email" required')+pass('Contraseña actual','current'),'Enviar confirmación')));
  app.post('/verificacion',auth,mailLimit,w(async(req,res)=>{
    if(!req.me.verified) await sendLink(req.me,'verify');
    res.page('Correo enviado',()=>V.message('Te enviamos un enlace. Si no llega, probá de nuevo en un minuto.'));
  }));
  app.post('/seguridad/clave',auth,limited,w(async(req,res)=>{
    if(!validPass(req.body.password)||!await passOk(req)) return res.fail(400,'Contraseña actual incorrecta o la nueva no tiene de 10 a 72 caracteres.');
    req.me.password=await bcrypt.hash(req.body.password,12); req.me.tk=undefined; bumpSession(req); await req.me.save();
    res.page('Listo',()=>V.message('Contraseña cambiada. Cerramos tus otras sesiones.'));
  }));
  app.post('/seguridad/email',auth,mailLimit,w(async(req,res)=>{
    const email=s(req.body.email,120).toLowerCase();
    if(!/^\S+@\S+\.\S+$/.test(email)||!await passOk(req)) return res.fail(400,'Email o contraseña incorrectos.');
    if(!await User.exists({email})){
      await User.updateOne({_id:req.me._id},{pendingEmail:email});
      await sendLink(req.me,'email',email);
    }
    res.page('Revisá tu correo',()=>V.message('Si ese email está disponible, vas a recibir un enlace de confirmación.'));
  }));

  app.get('/olvide',(req,res)=>res.page('Recuperar contraseña',c=>form(c,'/olvide','Recuperar contraseña',V.input('Email','email','','type="email" required'),'Enviar enlace')));
  app.post('/olvide',mailLimit,w(async(req,res)=>{
    const user=await User.findOne({email:s(req.body.email,120).toLowerCase()});
    if(user&&!user.suspended) await sendLink(user,'reset');
    res.page('Revisá tu correo',()=>V.message('Si existe una cuenta con ese email, te enviamos un enlace.'));
  }));
  app.get('/enlace/:kind',(req,res)=>{
    const {kind}=req.params;
    if(!Object.hasOwn(SUBJECT,kind)) return res.fail(404,'Enlace no válido.');
    res.page(SUBJECT[kind],c=>form(c,'/enlace/'+kind,SUBJECT[kind],`<input type="hidden" name="t" value="${V.e(s(req.query.t,64))}">`+(kind==='reset'?pass('Nueva contraseña','password',NEW):''),'Confirmar'));
  });
  app.post('/enlace/:kind',limited,w(async(req,res)=>{
    const {kind}=req.params;
    if(kind==='reset'&&!validPass(req.body.password)) return res.fail(400,'La contraseña debe tener de 10 a 72 caracteres.');
    const user=Object.hasOwn(SUBJECT,kind)&&await User.findOneAndUpdate({'tk.h':sha(s(req.body.t,64)),'tk.kind':kind,'tk.exp':{$gt:new Date()}},{$unset:{tk:1}});
    if(!user) return res.fail(400,'El enlace venció o ya se usó.');
    const change={verified:true};
    if(kind==='reset') change.password=await bcrypt.hash(req.body.password,12);
    if(kind==='email') change.email=user.pendingEmail;
    try{ await User.updateOne({_id:user._id},{...change,$unset:{pendingEmail:1},$inc:{sv:kind==='verify'?0:1}}); }
    catch(e){ if(e.code===11000) return res.fail(409,'Ese email no está disponible.'); throw e; }
    res.page('Listo',()=>V.message(kind==='verify'?'Cuenta verificada.':'Cambio guardado. Volvé a iniciar sesión.'));
  }));
}
module.exports={routes,sendLink,signIn,full};

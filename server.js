const express=require('express'), mongoose=require('mongoose'), session=require('express-session'),
  MongoStore=require('connect-mongo'), bcrypt=require('bcryptjs'), helmet=require('helmet'),
  limit=require('express-rate-limit'), crypto=require('crypto');
const { User, Report, Log, ROLES, BADGES, ACCENTS }=require('./models'), V=require('./views'), A=require('./auth');
const { MONGODB_URI, SESSION_SECRET, ADMIN_USER, ADMIN_PASSWORD, NODE_ENV, PORT=3000 }=process.env;
if(!MONGODB_URI || !SESSION_SECRET || SESSION_SECRET.length<32) throw new Error('Falta MONGODB_URI o SESSION_SECRET (32+ caracteres)');

const s=(v,n=100)=>typeof v==='string'?v.trim().slice(0,n):'';
const url=v=>{try{const u=new URL(s(v,500));return u.protocol==='https:'?u.href:''}catch{return ''}};
const w=f=>(req,res,next)=>f(req,res,next).catch(next);
const rate=(max,min)=>limit({windowMs:min*60000,limit:max,message:'Demasiados intentos. Probá más tarde.'});
const DUMMY=bcrypt.hashSync('no-existe',12);

const app=express();
app.set('trust proxy',1);
app.use(helmet({contentSecurityPolicy:{directives:{imgSrc:["'self'",'https:','data:'],styleSrc:["'self'"],fontSrc:["'self'"]}}}));
app.get('/health',(req,res)=>res.send('ok'));
app.use(express.static('public'));
app.use(rate(300,15));
app.use(express.urlencoded({extended:false,limit:'20kb'}));
mongoose.set('strictQuery',true);
const connected=mongoose.connect(MONGODB_URI);
app.use(session({
  name:'bw.sid', secret:SESSION_SECRET, resave:false, saveUninitialized:false,
  store:MongoStore.create({clientPromise:connected.then(m=>m.connection.getClient())}),
  cookie:{httpOnly:true,sameSite:'lax',secure:NODE_ENV==='production',maxAge:7*864e5}
}));

app.use(w(async(req,res,next)=>{
  if(req.session.uid){
    req.me=await User.findById(req.session.uid);
    if(!req.me||req.me.suspended||req.session.sv!==req.me.sv){delete req.session.uid;req.me=null}
  }
  const token=()=>req.session.csrf??=crypto.randomBytes(24).toString('hex');
  res.page=(title,body)=>res.send(V.layout(title,body({me:req.me,token}),req.me,token));
  res.fail=(code,msg)=>res.status(code).page('Aviso',()=>V.message(msg));
  if(req.method==='POST' && (!req.session.csrf || req.body._csrf!==req.session.csrf))
    return res.fail(403,'El formulario venció. Volvé atrás y recargá la página.');
  next();
}));
const auth=(req,res,next)=>req.me?next():res.redirect('/entrar');
const staff=(req,res,next)=>['admin','owner'].includes(req.me?.role)?(req.me.tfaOn?next():res.redirect('/2fa')):res.fail(404,'Página no encontrada.');
A.routes(app,{w,s,rate,auth});
app.get('/',w(async(req,res)=>{
  const q=s(req.query.q,40), role=ROLES.includes(req.query.rol)?req.query.rol:'', verified=req.query.verificados==='1',
    free=req.query.disponibles==='1', sort=['nombre','actualizados'].includes(req.query.orden)?req.query.orden:'';
  const page=Math.min(Math.max(parseInt(req.query.p)||1,1),500);
  const filter={suspended:false,verified:true,'roles.0':{$exists:true}};
  if(role) filter.roles=role;
  if(verified) filter.badges='verificado';
  if(free) filter.available=true;
  const words=q.split(/\s+/).filter(Boolean).slice(0,4);
  if(words.length) filter.$and=words.map(x=>{const r=new RegExp(x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i');
    return {$or:['username','headline','bio','roles','langs','works.title'].map(f=>({[f]:r}))}});
  const order={nombre:{username:1},actualizados:{updatedAt:-1}}[sort]||{createdAt:-1};
  const [users,total]=await Promise.all([User.find(filter).sort(order).skip((page-1)*24).limit(24),User.countDocuments(filter)]);
  res.page('Developers de Minecraft',()=>V.home({users,total,q,role,verified,free,sort,page,more:page*24<total}));
}));

app.get('/registro',(req,res)=>res.page('Crear cuenta',c=>V.authForm(c,true)));
app.post('/registro',rate(10,60),w(async(req,res,next)=>{
  const username=s(req.body.username,20).toLowerCase(), email=s(req.body.email,120).toLowerCase(), pass=req.body.password;
  if(!/^[a-z0-9_]{3,20}$/.test(username)||!/^\S+@\S+\.\S+$/.test(email)||typeof pass!=='string'||pass.length<10||Buffer.byteLength(pass)>72||!req.body.accept)
    return res.fail(400,'Revisá los datos: usuario de 3 a 20 caracteres (letras, números, _), contraseña de 10 a 72 y aceptar los términos.');
  try{
    const user=await User.create({username,email,password:await bcrypt.hash(pass,12),acceptedAt:new Date()});
    await A.sendLink(user,'verify'); A.full(req,res,user,next,'/seguridad');
  }catch(e){ if(e.code===11000) return res.fail(409,'No se pudo crear la cuenta con ese usuario o email.'); throw e; }
}));
app.get('/entrar',(req,res)=>res.page('Entrar',c=>V.authForm(c,false)));
app.post('/entrar',rate(10,15),w(async(req,res,next)=>{
  const user=await User.findOne({username:s(req.body.username,20).toLowerCase()});
  const ok=await bcrypt.compare(s(req.body.password,0)||String(req.body.password||''),user?.password||DUMMY);
  if(!user||!ok||user.suspended) return res.fail(401,'Usuario o contraseña incorrectos, o cuenta suspendida.');
  A.signIn(req,res,user,next);
}));
app.post('/salir',(req,res)=>req.session.destroy(()=>res.clearCookie('bw.sid').redirect('/')));

app.get('/u/:name',w(async(req,res)=>{
  const u=await User.findOne({username:req.params.name,suspended:false,verified:true});
  if(!u) return res.fail(404,'Ese perfil no existe.');
  res.page(u.username,c=>V.profile(c,u));
}));
app.post('/u/:name/reportar',rate(5,60),w(async(req,res)=>{
  const u=await User.findOne({username:req.params.name}), reason=s(req.body.reason,500);
  if(u&&reason) await Report.create({target:u._id,reason});
  res.page('Reporte enviado',()=>V.message('Gracias. El equipo va a revisar el reporte.'));
}));

app.get('/cuenta',auth,(req,res)=>res.page('Mi perfil',c=>V.account(c)));
app.post('/cuenta',auth,w(async(req,res)=>{
  const b=req.body, me=req.me;
  me.roles=[].concat(b.roles||[]).filter(r=>ROLES.includes(r));
  Object.assign(me,{headline:s(b.headline,80),avatar:url(b.avatar),banner:url(b.banner),website:url(b.website),youtube:url(b.youtube),langs:s(b.langs,60),
    accent:ACCENTS.includes(b.accent)?b.accent:'piedra',bio:s(b.bio,600),discord:s(b.discord,40),price:s(b.price,40),available:!!b.available});
  me.works=[0,1,2,3,4,5].map(i=>({title:s(b['title'+i],60),desc:s(b['desc'+i],140),image:url(b['image'+i]),link:url(b['link'+i])})).filter(x=>x.title);
  await me.save(); res.redirect(me.verified?'/u/'+me.username:'/seguridad');
}));
app.get('/cuenta/datos',auth,(req,res)=>{
  const data=req.me.toObject(); for(const k of ['password','tk','tfa','tfaTmp','recovery']) delete data[k];
  res.attachment('mis-datos.json').json(data);
});
app.post('/cuenta/eliminar',auth,rate(5,15),w(async(req,res)=>{
  if(req.me.role==='owner'||!await bcrypt.compare(String(req.body.password||''),req.me.password))
    return res.fail(400,'Contraseña incorrecta (la cuenta propietaria no se puede eliminar).');
  await Report.deleteMany({target:req.me._id}); await req.me.deleteOne();
  req.session.destroy(()=>res.redirect('/'));
}));

app.get('/admin',staff,w(async(req,res)=>{
  const q=s(req.query.q,20).toLowerCase().replace(/[^a-z0-9_]/g,'');
  const [users,reports,logs,total]=await Promise.all([
    User.find(q?{username:new RegExp(q)}:{}).sort({createdAt:-1}).limit(30),
    Report.find({open:true}).populate('target','username').limit(30),
    Log.find().sort({createdAt:-1}).limit(20), User.countDocuments()]);
  res.page('Administración',c=>V.admin(c,{users,reports,logs,total,q}));
}));
app.post('/admin/u/:id',staff,w(async(req,res)=>{
  const t=mongoose.isValidObjectId(req.params.id)&&await User.findById(req.params.id);
  const {action}=req.body, owner=req.me.role==='owner';
  if(!t || !(owner ? (t.role!=='owner'||action==='badges') : t.role==='user')) return res.fail(403,'No tenés permiso sobre esa cuenta.');
  if(action==='badges') t.badges=[].concat(req.body.badges||[]).filter(k=>Object.hasOwn(BADGES,k));
  else if(action==='suspend') t.suspended=!t.suspended;
  else if(action==='works') {t.works=[];t.avatar='';t.banner=''}
  else if(action==='role'&&owner) t.role=t.role==='admin'?'user':'admin';
  else if(action==='reset2fa'&&owner){t.tfaOn=false;t.tfa=undefined;t.recovery=[];t.sv++}
  else if(action!=='delete') return res.fail(400,'Acción no válida.');
  if(action==='delete'){await Report.deleteMany({target:t._id});await t.deleteOne()} else await t.save();
  await Log.create({admin:req.me.username,target:t.username,action:action==='badges'?'insignias: '+(t.badges.join(', ')||'ninguna'):action});
  res.redirect('/admin?q='+t.username);
}));
app.post('/admin/reportes/:id',staff,w(async(req,res)=>{
  if(mongoose.isValidObjectId(req.params.id)) await Report.findByIdAndUpdate(req.params.id,{open:false});
  res.redirect('/admin');
}));
app.get(['/privacidad','/terminos','/cookies'],(req,res)=>res.page('Legal',()=>V.legal(req.path.slice(1))));
app.use((req,res)=>res.fail(404,'Página no encontrada.'));
app.use((err,req,res,next)=>{console.error(err);res.status(500).send('Algo salió mal.')});

connected.then(async()=>{
  await User.updateMany({role:'owner'},{verified:true});
  if(ADMIN_USER&&ADMIN_PASSWORD?.length>=12&&!await User.exists({role:'owner'})){
    const username=ADMIN_USER.toLowerCase();
    if(await User.exists({username})) console.warn('ADMIN_USER ya está en uso: elegí otro.');
    else await User.create({username,email:username+'@owner.invalid',password:await bcrypt.hash(ADMIN_PASSWORD,12),role:'owner',verified:true});
  }
  app.listen(PORT,()=>console.log('Blockworks en puerto '+PORT));
}).catch(e=>{console.error(e);process.exit(1)});

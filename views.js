const { ROLES, BADGES }=require('./models');
const e=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const csrf=t=>`<input type="hidden" name="_csrf" value="${t()}">`;
const badges=u=>u.badges.filter(k=>BADGES[k]).map(k=>`<span class="badge ${k}">${BADGES[k]}</span>`).join('');
const check=(name,value,label,on)=>`<label class="check"><input type="checkbox" name="${name}" value="${e(value)}" ${on?'checked':''}> ${e(label)}</label>`;
const input=(label,name,value='',extra='')=>`<label>${label}<input name="${name}" value="${e(value)}" ${extra}></label>`;
const img=w=>w?.image?`<img src="${e(w.image)}" alt="${e(w.title)}" loading="lazy">`:'';

exports.layout=(title,body,me,t)=>`<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(title)} | Blockworks</title>
<link rel="stylesheet" href="/style.css"><script src="/app.js"></script></head><body>
<header><a class="logo" href="/">Blockworks</a><nav>
<button type="button" id="theme" title="Cambiar tema">Cambiar tema</button>
${me?`<a href="/cuenta">Mi perfil</a>${me.role!=='user'?'<a href="/admin">Admin</a>':''}<form method="post" action="/salir">${csrf(t)}<button>Salir</button></form>`:'<a href="/entrar">Entrar</a><a class="btn" href="/registro">Crear perfil</a>'}
</nav></header><main>${body}</main>
<footer><a href="/privacidad">Privacidad</a><a href="/terminos">Términos</a><a href="/cookies">Cookies</a><p>No afiliado a Mojang ni a Microsoft.</p></footer>
<div id="cookies" hidden>Usamos solo una cookie necesaria para la sesión. <a href="/cookies">Más información</a> <button type="button">Entendido</button></div></body></html>`;

exports.message=m=>`<section class="narrow"><p>${e(m)}</p><a href="/">Volver al inicio</a></section>`;

exports.home=({users,q,role,verified,page,more})=>`<section class="hero"><h1>Encontrá quién construya tu servidor</h1>
<p>Portfolios de builders, programadores, modeladores, animadores y voces para Minecraft.</p></section>
<form class="filters">${input('Buscar usuario','q',q)}<label>Especialidad<select name="rol"><option value="">Todas</option>${ROLES.map(r=>`<option ${r===role?'selected':''}>${r}</option>`).join('')}</select></label>
${check('verificados','1','Solo verificados',verified)}<button class="btn">Buscar</button></form>
<nav class="chips" aria-label="Especialidades">${['',...ROLES].map(x=>`<a href="/?${e(new URLSearchParams({q,rol:x,verificados:verified?1:''}))}" ${x===role?'aria-current="true"':''}>${e(x||'Todas')}</a>`).join('')}</nav>
<div class="grid">${users.map(u=>`<a class="card" href="/u/${u.username}"><div class="cover">${img(u.works.find(w=>w.image))}</div>
<div class="body"><div class="who"><span class="avatar" aria-hidden="true">${e(u.username[0])}</span><h2>${e(u.username)}</h2></div>
<div>${badges(u)}</div><p class="roles">${e(u.roles.join(', '))}</p>${u.bio?`<p class="clamp">${e(u.bio)}</p>`:''}
<div class="meta"><span class="status ${u.available?'on':''}">${u.available?'Disponible':'Sin cupos'}</span>${u.price?`<b>${e(u.price)}</b>`:''}</div></div></a>`).join('')||'<p>No hay perfiles con esos filtros. <a href="/registro">Creá el tuyo</a>.</p>'}</div>
${more?`<p><a href="?${new URLSearchParams({q,rol:role,verificados:verified?1:'',p:page+1})}">Ver más</a></p>`:''}`;

exports.profile=({token},u)=>`<section class="profile"><span class="avatar" aria-hidden="true">${e(u.username[0])}</span><h1>${e(u.username)}</h1>${badges(u)}<p>${e(u.roles.join(', '))}</p>
<p class="bio">${e(u.bio)}</p><p><span class="status ${u.available?'on':''}">${u.available?'Disponible':'Sin cupos'}</span>${u.price?' · '+e(u.price):''}</p>${u.discord?`<p>Discord: <b>${e(u.discord)}</b></p>`:''}</section>
<div class="grid">${u.works.map(w=>`<article class="card"><div class="cover">${img(w)}</div><div class="body"><h2>${e(w.title)}</h2>${w.link?`<a href="${e(w.link)}" rel="noopener noreferrer nofollow ugc" target="_blank">Ver trabajo</a>`:''}</div></article>`).join('')}</div>
<details class="narrow"><summary>Reportar perfil</summary><form method="post" action="/u/${u.username}/reportar">${csrf(token)}<label>Motivo<textarea name="reason" maxlength="500" required></textarea></label><button>Enviar reporte</button></form></details>`;

exports.authForm=({token},reg)=>`<form class="narrow" method="post">${csrf(token)}<h1>${reg?'Crear cuenta':'Entrar'}</h1>
${input('Usuario','username','','required autocomplete="username"')}${reg?input('Email','email','','type="email" required'):''}
${input('Contraseña','password','',`type="password" required ${reg?'minlength="10" maxlength="72"':''}`)}
${reg?'<label class="check"><input type="checkbox" name="accept" required> Tengo 13 años o más (si soy menor, con permiso de un adulto) y acepto los <a href="/terminos">Términos</a> y la <a href="/privacidad">Privacidad</a></label>':''}
<button class="btn">${reg?'Crear cuenta':'Entrar'}</button>${reg?'':'<p><a href="/olvide">Olvidé mi contraseña</a></p>'}</form>`;

exports.account=({me,token})=>`<form class="narrow" method="post">${csrf(token)}<h1>Mi perfil</h1><p><a href="/seguridad">Seguridad: email, contraseña y 2FA</a></p>${me.verified?'':'<p>Verificá tu email para que tu perfil sea público.</p>'}
<fieldset><legend>Especialidades</legend>${ROLES.map(r=>check('roles',r,r,me.roles.includes(r))).join('')}</fieldset>
<label>Sobre vos<textarea name="bio" maxlength="600">${e(me.bio)}</textarea></label>
${input('Usuario de Discord','discord',me.discord)}${input('Precio orientativo','price',me.price,'placeholder="Desde USD 10"')}
${check('available','1','Disponible para trabajos',me.available)}
${[0,1,2,3,4,5].map(i=>{const w=me.works[i]||{};return `<fieldset><legend>Trabajo ${i+1}</legend>${input('Título','title'+i,w.title)}${input('Imagen (URL https)','image'+i,w.image,'type="url"')}${input('Enlace (URL https)','link'+i,w.link,'type="url"')}</fieldset>`}).join('')}
<button class="btn">Guardar perfil</button></form>
<section class="narrow"><h2>Tus datos</h2><a href="/cuenta/datos">Descargar mis datos</a>
<form method="post" action="/cuenta/eliminar" data-confirm="¿Eliminar tu cuenta para siempre?">${csrf(token)}${input('Contraseña','password','','type="password" required')}<button class="danger">Eliminar cuenta</button></form></section>`;

exports.admin=({me,token},{users,reports,logs,total,q})=>{
const act=(u,a,label)=>`<button name="action" value="${a}" class="${a==='delete'?'danger':''}">${label}</button>`;
return `<h1>Administración</h1><p>${total} cuentas, ${reports.length} reportes abiertos</p>
<h2>Reportes</h2>${reports.map(r=>`<form class="row" method="post" action="/admin/reportes/${r.id}">${csrf(token)}<a href="/admin?q=${e(r.target?.username)}">${e(r.target?.username)}</a><span>${e(r.reason)}</span><button>Resolver</button></form>`).join('')||'<p>Sin reportes pendientes.</p>'}
<h2>Usuarios</h2><form class="filters">${input('Buscar','q',q)}<button>Buscar</button></form>
${users.map(u=>`<form class="row" method="post" action="/admin/u/${u.id}" data-confirm="¿Aplicar este cambio a ${u.username}?">${csrf(token)}
<a href="/u/${u.username}">${u.username}</a><small>${u.role}${u.suspended?', suspendido':''}</small>
${Object.entries(BADGES).map(([k,l])=>check('badges',k,l,u.badges.includes(k))).join('')}
${act(u,'badges','Guardar insignias')}${act(u,'suspend',u.suspended?'Reactivar':'Suspender')}${act(u,'works','Borrar portafolio')}${me.role==='owner'?act(u,'role',u.role==='admin'?'Quitar admin':'Hacer admin'):''}${me.role==='owner'?act(u,'reset2fa','Quitar 2FA'):''}${act(u,'delete','Eliminar')}</form>`).join('')}
<h2>Actividad del equipo</h2><ul>${logs.map(l=>`<li>${e(l.admin)} → ${e(l.target)}: ${e(l.action)} (${l.createdAt.toLocaleDateString('es-AR')})</li>`).join('')}</ul>`};

exports.legal=require('./legal');
exports.e=e; exports.csrf=csrf; exports.input=input;

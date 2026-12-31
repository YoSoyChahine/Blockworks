const { ROLES, BADGES, ACCENTS }=require('./models');
const e=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const csrf=t=>`<input type="hidden" name="_csrf" value="${t()}">`;
const badges=u=>u.badges.filter(k=>BADGES[k]).map(k=>`<span class="badge ${k}">${BADGES[k]}</span>`).join('');
const check=(name,value,label,on)=>`<label class="check"><input type="checkbox" name="${name}" value="${e(value)}" ${on?'checked':''}> ${e(label)}</label>`;
const input=(label,name,value='',extra='')=>`<label>${label}<input name="${name}" value="${e(value)}" ${extra}></label>`;
const av=u=>u.avatar?`<img class="avatar" src="${e(u.avatar)}" alt="">`:`<span class="avatar" aria-hidden="true">${e(u.username[0])}</span>`;
const state=u=>`<span class="status ${u.available?'on':''}">${u.available?'Disponible':'Sin cupos'}</span>`;
const ext=(href,label)=>href?`<a class="btn ghost" href="${e(href)}" target="_blank" rel="noopener noreferrer nofollow ugc">${label}</a>`:'';
const img=w=>w?.image?`<img src="${e(w.image)}" alt="${e(w.title)}" loading="lazy">`:'';

exports.layout=(title,body,me,t)=>`<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(title)} | Blockworks</title>
<link rel="stylesheet" href="/style.css"><script src="/app.js"></script></head><body>
<header><a class="logo" href="/">Blockworks</a><nav class="main"><a href="/#explorar">Explorar</a><a href="/#como">Cómo funciona</a><a href="/cuenta">Publicar portfolio</a></nav><nav>
<button type="button" id="theme" title="Cambiar tema">Cambiar tema</button>
${me?`<a href="/cuenta">Mi perfil</a>${me.role!=='user'?'<a href="/admin">Admin</a>':''}<form method="post" action="/salir">${csrf(t)}<button>Salir</button></form>`:'<a href="/entrar">Entrar</a><a class="btn" href="/registro">Crear perfil</a>'}
</nav></header><main>${body}</main>
<footer><div><b>Blockworks</b><p>Portfolios de creadores para Minecraft.</p></div><div><b>Plataforma</b><a href="/#explorar">Explorar perfiles</a><a href="/cuenta">Publicar portfolio</a></div><div><b>Legal</b><a href="/privacidad">Privacidad</a><a href="/terminos">Términos</a><a href="/cookies">Cookies</a></div><p class="note">No afiliado a Mojang ni a Microsoft.</p></footer>
<div id="cookies" hidden>Usamos solo una cookie necesaria para la sesión. <a href="/cookies">Más información</a> <button type="button">Entendido</button></div></body></html>`;

exports.message=m=>`<section class="narrow"><p>${e(m)}</p><a href="/">Volver al inicio</a></section>`;

exports.home=({users,total,q,role,verified,free,sort,page,more})=>{
const qs=o=>e(new URLSearchParams({q,rol:role,verificados:verified?1:'',disponibles:free?1:'',orden:sort,...o}));
const active=q||role||verified||free;
return `<section class="hero"><div class="inner">
<div class="switch"><a class="on" href="#explorar">Buscar talento</a><a href="/cuenta">Ofrecer servicios</a></div>
<h1>Tu servidor merece el mejor equipo</h1>
<p>Encontrá builders, programadores, modeladores, artistas y voces para Minecraft. Mirá sus trabajos y contactalos directo.</p>
<form class="search" action="/#explorar"><input name="q" value="${e(q)}" placeholder="Probá “spawn”, “plugins” o un usuario" aria-label="Buscar">
<select name="rol" aria-label="Especialidad"><option value="">Todas las especialidades</option>${ROLES.map(r=>`<option ${r===role?'selected':''}>${r}</option>`).join('')}</select>
<select name="orden" aria-label="Orden">${[['','Más nuevos'],['actualizados','Actualizados'],['nombre','Nombre A–Z']].map(([k,l])=>`<option value="${k}" ${k===sort?'selected':''}>${l}</option>`).join('')}</select>
${check('verificados','1','Verificados',verified)}${check('disponibles','1','Disponibles',free)}<button class="btn">Buscar</button></form></div></section>
<div class="heading" id="explorar"><h2>${active?'Resultados':'Talento destacado por explorar'}</h2><small>${total} ${total===1?'perfil':'perfiles'}${active?' · <a href="/#explorar">Limpiar filtros</a>':''}</small></div>
<nav class="chips" aria-label="Especialidades">${['',...ROLES].map(x=>`<a href="/?${qs({rol:x})}#explorar" ${x===role?'aria-current="true"':''}>${x||'Todas'}</a>`).join('')}</nav>
<div class="grid">${users.map(u=>`<a class="card ac-${e(u.accent||'piedra')}" href="/u/${u.username}"><div class="cover">${img(u.works.find(w=>w.image)||{image:u.banner,title:''})}</div>
<div class="body"><div class="who">${av(u)}<div><h3>${e(u.username)}</h3><small>${e(u.headline||u.roles[0])}</small></div></div>
<div>${badges(u)}</div><p class="roles">${e(u.roles.slice(0,3).join(' · '))}</p><div class="meta">${state(u)}${u.price?`<b>${e(u.price)}</b>`:''}</div></div></a>`).join('')||'<div class="empty"><h3>No encontramos a nadie así</h3><p>Probá con menos filtros o <a href="/registro">sé el primero en publicar</a>.</p></div>'}</div>
${more?`<p class="more"><a class="btn" href="/?${qs({p:page+1})}#explorar">Página siguiente</a></p>`:''}
<div class="heading"><h2 id="como">Cómo funciona</h2></div>
<ol class="steps"><li><h3>Creá tu cuenta</h3><p>Es gratis. Solo tenés que verificar tu email.</p></li><li><h3>Hacé tuyo el perfil</h3><p>Elegí color, foto y portada, y mostrá hasta seis trabajos.</p></li><li><h3>Conseguí proyectos</h3><p>Quien te encuentre te escribe directo por Discord. Sin comisiones.</p></li></ol>
<section class="cta"><div><h2>¿Creás para Minecraft?</h2><p>Juntá tus mejores trabajos en un solo enlace.</p></div><a class="btn" href="/cuenta">Crear mi portfolio</a></section>`};

exports.profile=({token},u)=>`<div class="ac-${e(u.accent||'piedra')}"><section class="banner">${u.banner?`<img src="${e(u.banner)}" alt="">`:''}</section>
<section class="profile"><div class="intro">${av(u)}<h1>${e(u.username)}</h1>${u.headline?`<p class="headline">${e(u.headline)}</p>`:''}<div>${badges(u)}</div>
<div class="tags">${u.roles.map(r=>`<span>${e(r)}</span>`).join('')}</div><p class="bio">${e(u.bio)}</p></div>
<aside class="panel"><p>${state(u)}</p>${[['Precio orientativo',u.price],['Discord',u.discord],['Idiomas',u.langs]].filter(x=>x[1]).map(([k,x])=>`<p><small>${k}</small><br><b>${e(x)}</b></p>`).join('')}${ext(u.website,'Sitio web')}${ext(u.youtube,'YouTube')}</aside></section>
<div class="heading"><h2>Trabajos</h2></div>
<div class="grid wide">${u.works.map(w=>`<article class="card"><div class="cover">${img(w)}</div><div class="body"><h3>${e(w.title)}</h3>${w.desc?`<p>${e(w.desc)}</p>`:''}${w.link?`<a href="${e(w.link)}" rel="noopener noreferrer nofollow ugc" target="_blank">Ver trabajo</a>`:''}</div></article>`).join('')||'<div class="empty"><p>Todavía no hay trabajos publicados.</p></div>'}</div></div>
<details class="narrow"><summary>Reportar perfil</summary><form method="post" action="/u/${u.username}/reportar">${csrf(token)}<label>Motivo<textarea name="reason" maxlength="500" required></textarea></label><button>Enviar reporte</button></form></details>`;

exports.authForm=({token},reg)=>`<form class="narrow" method="post">${csrf(token)}<h1>${reg?'Crear cuenta':'Entrar'}</h1><p><small>${reg?'Publicá tu portfolio de forma gratuita.':'Accedé para editar tu portfolio.'}</small></p>
${input('Usuario','username','','required autocomplete="username"')}${reg?input('Email','email','','type="email" required'):''}
${input('Contraseña','password','',`type="password" required ${reg?'minlength="10" maxlength="72"':''}`)}
${reg?'<label class="check"><input type="checkbox" name="accept" required> Tengo 13 años o más (si soy menor, con permiso de un adulto) y acepto los <a href="/terminos">Términos</a> y la <a href="/privacidad">Privacidad</a></label>':''}
<button class="btn">${reg?'Crear cuenta':'Entrar'}</button>${reg?'':'<p><a href="/olvide">Olvidé mi contraseña</a></p>'}</form>`;

exports.account=({me,token})=>{
const link=(l,n,x)=>input(l,n,x,'type="url" placeholder="https://"');
return `<div class="account ac-${e(me.accent||'piedra')}"><div class="top">${av(me)}<div><h1>Editar perfil</h1><small>${e(me.username)}</small></div>${me.verified?`<a class="btn ghost" href="/u/${me.username}">Ver perfil</a>`:''}<a class="btn ghost" href="/seguridad">Seguridad</a></div>
${me.verified?'':'<p class="notice">Verificá tu email para que tu perfil sea público.</p>'}
<form method="post">${csrf(token)}
<section class="panel"><h2>Apariencia</h2><fieldset class="swatches"><legend>Color de tu perfil</legend>${ACCENTS.map(a=>`<label class="check ac-${a}"><input type="radio" name="accent" value="${a}" ${a===(me.accent||'piedra')?'checked':''}> ${a}</label>`).join('')}</fieldset>
<div class="two">${link('Foto de perfil (URL)','avatar',me.avatar)}${link('Portada, ideal 1600×500 (URL)','banner',me.banner)}</div></section>
<section class="panel"><h2>Sobre vos</h2>${input('Título profesional','headline',me.headline,'maxlength="80" placeholder="Builder de spawns medievales"')}
<fieldset class="pick"><legend>Especialidades</legend>${ROLES.map(r=>check('roles',r,r,me.roles.includes(r))).join('')}</fieldset>
<label>Presentación<textarea name="bio" maxlength="600" placeholder="Qué hacés, tu experiencia y qué proyectos buscás">${e(me.bio)}</textarea></label>
<div class="two">${input('Idiomas','langs',me.langs,'placeholder="Español, inglés"')}${input('Precio orientativo','price',me.price,'placeholder="Desde USD 10"')}${input('Usuario de Discord','discord',me.discord)}${link('Sitio web','website',me.website)}${link('YouTube','youtube',me.youtube)}</div>
${check('available','1','Disponible para trabajos',me.available)}</section>
<section class="panel"><h2>Portfolio</h2><div class="works">${[0,1,2,3,4,5].map(i=>{const w=me.works[i]||{};return `<fieldset><legend>Trabajo ${i+1}</legend>${input('Título','title'+i,w.title)}${input('Descripción corta','desc'+i,w.desc,'maxlength="140"')}${link('Imagen','image'+i,w.image)}${link('Enlace','link'+i,w.link)}</fieldset>`}).join('')}</div></section>
<div class="save"><button class="btn">Guardar cambios</button></div></form>
<section class="panel"><h2>Tus datos</h2><p><a href="/cuenta/datos">Descargar mis datos</a></p>
<form method="post" action="/cuenta/eliminar" data-confirm="¿Eliminar tu cuenta para siempre?">${csrf(token)}${input('Contraseña','password','','type="password" required')}<button class="danger">Eliminar cuenta</button></form></section></div>`};

exports.admin=({me,token},{users,reports,logs,total,q})=>{
const act=(u,a,label)=>`<button name="action" value="${a}" class="${a==='delete'?'danger':''}">${label}</button>`;
return `<h1>Administración</h1><div class="stats"><p class="panel"><b>${total}</b> cuentas</p><p class="panel"><b>${reports.length}</b> reportes abiertos</p></div>
<h2>Reportes</h2>${reports.map(r=>`<form class="row" method="post" action="/admin/reportes/${r.id}">${csrf(token)}<a href="/admin?q=${e(r.target?.username)}">${e(r.target?.username)}</a><span>${e(r.reason)}</span><button>Resolver</button></form>`).join('')||'<p>Sin reportes pendientes.</p>'}
<h2>Usuarios</h2><form class="filters">${input('Buscar','q',q)}<button>Buscar</button></form>
${users.map(u=>`<form class="row" method="post" action="/admin/u/${u.id}" data-confirm="¿Aplicar este cambio a ${u.username}?">${csrf(token)}
<a href="/u/${u.username}">${u.username}</a><small>${u.role}${u.suspended?', suspendido':''}</small>
${Object.entries(BADGES).map(([k,l])=>check('badges',k,l,u.badges.includes(k))).join('')}
${act(u,'badges','Guardar insignias')}${act(u,'suspend',u.suspended?'Reactivar':'Suspender')}${act(u,'works','Borrar portafolio')}${me.role==='owner'?act(u,'role',u.role==='admin'?'Quitar admin':'Hacer admin'):''}${me.role==='owner'?act(u,'reset2fa','Quitar 2FA'):''}${act(u,'delete','Eliminar')}</form>`).join('')}
<h2>Actividad del equipo</h2><ul>${logs.map(l=>`<li>${e(l.admin)} → ${e(l.target)}: ${e(l.action)} (${l.createdAt.toLocaleDateString('es-AR')})</li>`).join('')}</ul>`};

exports.legal=require('./legal');
exports.e=e; exports.csrf=csrf; exports.input=input;

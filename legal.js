const e=v=>String(v).replace(/[<>&]/g,'');
const DATE='30 de diciembre de 2026';
module.exports=kind=>{
const who=e(process.env.LEGAL_NAME||'el equipo de Blockworks'), mail=e(process.env.CONTACT_EMAIL||'(pendiente de configurar)');
const D={
privacidad:['Política de privacidad',[
['Responsable',`${who}. Contacto: ${mail}.`],
['Datos que tratamos','Usuario, email, contraseña (solo su hash), datos de seguridad de la cuenta, el contenido de tu perfil, reportes y registros de moderación. La IP se usa para limitar abusos y el hosting puede registrarla.'],
['Finalidad y base','Crear y proteger tu cuenta, mostrar tu portafolio, moderar y enviarte correos de verificación y seguridad. Nos basamos en tu consentimiento, en la prestación del servicio y en el interés legítimo de prevenir abusos. No vendemos datos ni hacemos publicidad.'],
['Qué es público','Tu usuario, insignias y todo lo que cargues en el perfil, incluido tu usuario de Discord. Tu email no se publica.'],
['Proveedores y transferencias','Render (hosting), MongoDB Atlas (base de datos) y Google (envío de correos) procesan datos por nosotros y pueden hacerlo fuera de tu país. Las imágenes de los portfolios se cargan desde sitios externos, que reciben tu IP.'],
['Conservación','Mientras exista tu cuenta. Al eliminarla se borran tu perfil y los reportes sobre él. Los registros de moderación conservan el nombre de usuario por seguridad, y las copias de los proveedores pueden tardar en borrarse.'],
['Tus derechos','Podés acceder, rectificar, actualizar y suprimir tus datos desde Mi perfil o por correo. El acceso es gratuito a intervalos no menores a seis meses, salvo interés legítimo; respondemos pedidos de acceso en 10 días corridos y de rectificación o supresión en 5 días hábiles (Ley 25.326). Si te alcanza el RGPD, también tenés portabilidad, oposición, limitación y reclamo ante tu autoridad.'],
['Autoridad de control','La Agencia de Acceso a la Información Pública, órgano de control de la Ley 25.326, atiende las denuncias y reclamos de quienes resulten afectados en sus derechos por incumplimiento de las normas de protección de datos personales.'],
['Menores','No admitimos menores de 13 años. De 13 a 17 se requiere permiso de un adulto responsable, que puede pedirnos la baja de la cuenta.'],
['Seguridad y cambios','Usamos cifrado en tránsito, contraseñas con hash y 2FA opcional; ningún sistema es infalible. Avisaremos en el sitio los cambios importantes.']]],
terminos:['Términos de uso',[
['Aceptación',`Blockworks es un directorio gratuito administrado por ${who}. Al crear una cuenta aceptás estos términos y la política de privacidad. Requiere 13 años o más, y permiso de un adulto si sos menor de 18.`],
['Tu cuenta','Una persona no puede hacerse pasar por otra. Sos responsable de tu contraseña y de tu actividad.'],
['Tu contenido','Sigue siendo tuyo. Nos autorizás a mostrarlo en el sitio mientras esté publicado. Declarás tener los derechos o permisos necesarios.'],
['Prohibido','Estafas, acoso, discriminación, malware, contenido sexual o ilegal, violencia gráfica, datos personales ajenos, spam y eludir sanciones.'],
['Acuerdos entre usuarios','Blockworks no es parte de los acuerdos, pagos ni entregas, y no garantiza la calidad ni la identidad de nadie.'],
['Insignias','Son un reconocimiento del equipo, no una garantía, y pueden retirarse.'],
['Moderación y apelación','Podemos quitar contenido, retirar insignias, suspender o eliminar cuentas. Podés pedir revisión por correo.'],
['Derechos de autor',`Para denunciar una infracción, escribí a ${mail} indicando el enlace, la obra y tu relación con ella.`],
['Responsabilidad','El servicio se ofrece tal como está y puede interrumpirse. En la medida que permita la ley, no respondemos por daños derivados de acuerdos entre usuarios. Nada de esto limita derechos irrenunciables de consumidores.'],
['Ley aplicable','Leyes de la República Argentina, sin perjuicio de las normas obligatorias de tu país. Avisaremos en el sitio los cambios importantes. Blockworks no está afiliado a Mojang ni a Microsoft.']]],
cookies:['Política de cookies',[
['bw.sid','Cookie propia y necesaria: mantiene tu sesión y protege los formularios. Dura hasta 7 días.'],
['Almacenamiento local','theme guarda tu modo claro u oscuro y cookies recuerda que cerraste el aviso. Quedan en tu navegador.'],
['Terceros','No usamos cookies de publicidad ni analítica. Podés borrar las cookies desde el navegador, pero se cerrará tu sesión.']]]};
const [title,parts]=D[kind];
return `<article class="narrow"><h1>${title}</h1><p><small>Última actualización: ${DATE}</small></p>${parts.map(([h,t])=>`<h2>${h}</h2><p>${t}</p>`).join('')}<p>Contacto: ${mail}</p></article>`;
};

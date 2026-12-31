const $=id=>document.getElementById(id),modal=$('modal'),states=['Disponible','Apartada','Vendida','Por confirmar'],live=!!(config.url||config.key),fb='https://www.facebook.com/VaneSalazarJust'
const seed=[
['1886200716178206','Zapatos con moño','Rachel Shoes','7',199,'Niña'],
['1886199912844953','Camisa de pana',"Levi’s",'10-12 (M)',199,'Niño'],
['1886199639511647','Túnica de conejito','Gymboree','5-6 (S)',199,'Niña'],
['1886198856178392','Chamarra con capucha','OshKosh','7',249,'Niño'],
['1886199056178372','Traje de baño','Gap Kids','6-7',249,'Niño'],
['1886200302844914','Playera de manga larga','Polo Ralph Lauren','10-12 (M)',149,'Niño']
].map(([id,name,brand,size,price,cat])=>({id,name,brand,size,price,cat,state:states[3],photo:id+'.jpg'}))
let rows=[],admin=false,token='',only=false,likes=JSON.parse(localStorage.rbFav||'[]'),busy=false,timer
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),opts=(a,v)=>a.map(x=>'<option '+(x===v?'selected':'')+'>'+esc(x)+'</option>').join(''),money=n=>'$'+Number(n).toLocaleString('es-MX')+' MXN'
function message(s){$('msg').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('msg').textContent='',4500)}
function dialog(title,html){$('title').textContent=title;$('body').innerHTML=html;$('error').textContent='';modal.showModal()}
function reset(){only=false;for(const k of ['cat','size','search','state'])$(k).value='';render();$('catalogo').scrollIntoView()}
function category(v){reset();$('cat').value=v;render()}
function render(){
let size=$('size').value
$('size').innerHTML='<option value="">Todas las tallas</option>'+opts([...new Set(rows.map(x=>x.size))],size)
$('heading').textContent=admin?'Inventario de Vane':only?'Mis favoritos':'El catálogo'
$('admin').classList.toggle('hide',!admin)
$('fav').textContent=(only?'♥ ':'♡ ')+likes.length
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
let list=rows.filter(r=>(!only||likes.includes(r.id))&&['size','cat','state'].every(k=>!$(k).value||$(k).value===r[k])&&norm(r.brand+' '+r.name).includes(norm($('search').value.trim())))
$('summary').textContent=admin?list.length+' de '+rows.length+' prendas · '+states.map(s=>s+': '+rows.filter(r=>r.state===s).length).join(' · '):''
$('grid').innerHTML=list.map(r=>'<article><button class="product" data-open="'+r.id+'"><img src="'+esc(r.photo)+'" alt="'+esc(r.name)+'"><span class=meta>'+esc(r.brand)+' · Talla '+esc(r.size)+'</span><span class=name>'+esc(r.name)+'</span><b>'+money(r.price)+'</b></button><span class="status s'+states.indexOf(r.state)+'">'+r.state+'</span><button aria-label="Favorito" aria-pressed="'+likes.includes(r.id)+'" class="heart '+(likes.includes(r.id)?'liked':'')+'" data-like="'+r.id+'">'+(likes.includes(r.id)?'♥':'♡')+'</button>'+(admin?'<div class=actions><select aria-label="Cambiar estado" data-id="'+r.id+'">'+opts(states,r.state)+'</select><button class=outline data-edit="'+r.id+'">Editar</button></div>':'')+'</article>').join('')||'<div>Sin prendas para mostrar. <button class=outline onclick="reset()">Ver todo</button></div>'
}
$('grid').onclick=e=>{
let d=e.target.closest('button')?.dataset;if(!d)return
if(d.like){likes=likes.includes(d.like)?likes.filter(x=>x!==d.like):[...likes,d.like];localStorage.rbFav=JSON.stringify(likes);return render()}
let r=rows.find(x=>x.id===(d.edit||d.open));if(d.edit)return edit(r)
let url=config.whatsapp?'https://wa.me/'+config.whatsapp+'?text='+encodeURIComponent('Hola Vane, me interesa '+r.name+' '+r.brand+' talla '+r.size+' ('+r.id+')'):fb
dialog(r.name,'<img src="'+esc(r.photo)+'" alt=""><p>'+esc(r.brand)+' · Talla '+esc(r.size)+'<br><b>'+money(r.price)+'</b> · '+r.state+'</p>'+(r.state==='Vendida'?'Esta prenda ya se vendió.':'<a class=cta target=_blank rel=noopener href="'+esc(url)+'">Consultar en '+(config.whatsapp?'WhatsApp':'Facebook')+' ↗</a>')+(r.photo===r.id+'.jpg'?'<p>Precio de la publicación original. Confirma los datos con Vane.</p>':''))
}
$('fav').onclick=()=>{let next=!only;reset();only=next;render()}
for(let k of ['size','cat','search','state'])$(k).oninput=render
async function api(path,method='GET',data){
if(!config.url||!config.key)throw Error('Revisa la configuración de la tienda.')
let res=await fetch(config.url+path,{method,headers:{apikey:config.key,...(token?{Authorization:'Bearer '+token}:{}),'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify(data)})
if(!res.ok)throw Error(path.includes('auth/')?'Revisa el usuario y la contraseña.':'No se completó la operación. Revisa la conexión y vuelve a iniciar sesión.')
return res.status===204?null:res.json()
}
async function load(){
if(busy||modal.open)return
try{let data=live?await api('/rest/v1/prendas?select=*&order=created_at.desc'):seed
if(busy||modal.open||document.activeElement.matches('select'))return
if(JSON.stringify(data)!==JSON.stringify(rows)||!$('grid').children.length){rows=data;render()}
$('notice').textContent=live?'Ropa nueva · Sistema de apartado disponible':'Vista de prueba · Los cambios solo se guardan en este dispositivo'
}catch{$('notice').textContent='No se pudo actualizar el catálogo. Confirma con Vane antes de comprar.'}}
async function save(r,newItem){
if(!live||busy||!admin)return;busy=true
try{
let next=newItem?[r,...rows]:rows.map(x=>x.id===r.id?r:x)
if(live){let changed=await api('/rest/v1/prendas'+(newItem?'':'?id=eq.'+r.id),newItem?'POST':'PATCH',r);if(!changed.length)throw Error('Sin permiso para guardar.')}
else localStorage.rbItems=JSON.stringify(next)
rows=next;modal.close();if(newItem)reset();message(live?'Guardado':'Guardado en este dispositivo')
}catch(e){let s=e.name==='QuotaExceededError'?'Almacenamiento local lleno.':e.message;if(modal.open)$('error').textContent=s;else message(s)}
finally{busy=false;render()}}
$('grid').onchange=e=>{let r=rows.find(x=>x.id===e.target.dataset.id);if(r){if(e.target.value==='Vendida'&&!confirm('¿Marcar como vendida la prenda '+r.name+'?'))return render();save({...r,state:e.target.value},false)}}
function enter(){modal.close();admin=true;reset()}
$('manage').onclick=()=>{
if(admin)return reset()
if(!live)return message('Administración pendiente de configuración.')
dialog('Acceso de Vane','<form><label>Usuario<input type=text autocapitalize=none required autocomplete=username></label><label>Contraseña<input type=password required autocomplete=current-password></label><button class=cta>Entrar</button></form>')
$('body').querySelector('form').onsubmit=async e=>{e.preventDefault();let f=e.target;try{token=(await api('/auth/v1/token?grant_type=password','POST',{email:f[0].value.trim().toLowerCase()+"@ropita-bonita.invalid",password:f[1].value})).access_token;if(await api('/rest/v1/rpc/es_vane','POST',{})!==true){token='';throw Error('Cuenta sin permisos.')}f.reset();enter()}catch(err){$('error').textContent=err.message}}}
$('logout').onclick=()=>{if(token)api('/auth/v1/logout?scope=local','POST').catch(()=>{});token='';admin=false;reset()}
async function compress(file){let img=await createImageBitmap(file),c=document.createElement('canvas'),scale=Math.min(1,950/Math.max(img.width,img.height));c.width=img.width*scale;c.height=img.height*scale;c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();return c.toDataURL('image/jpeg',.78)}
function edit(r={}){
dialog(r.id?'Editar prenda':'Nueva prenda','<form><label>Foto de la prenda<input id=photo type=file accept="image/*" '+(r.id?'':'required')+'></label><img id=preview '+(r.photo?'src="'+esc(r.photo)+'"':'class=hide')+' alt="">'+[['name','Prenda'],['brand','Marca'],['size','Talla'],['price','Precio en pesos']].map(([k,v])=>'<label>'+v+'<input name="'+k+'" required maxlength=80 '+(k==='price'?'type=number min=1 step=0.01':'pattern=".*\\S.*"')+' value="'+esc(r[k])+'"></label>').join('')+'<label>Categoría<select name=cat>'+opts(['Bebé','Niña','Niño'],r.cat)+'</select></label><label>Estado<select name=state>'+opts(states,r.state)+'</select></label><button class=cta>Guardar prenda</button></form>')
let photo=r.photo,f=$('body').querySelector('form')
$('photo').onchange=async e=>{if(!e.target.files.length)return;f.querySelector('button').disabled=true;try{photo=await compress(e.target.files[0]);$('preview').src=photo;$('preview').className='';$('error').textContent='';f.querySelector('button').disabled=false}catch{$('error').textContent='Intenta con una foto JPG o PNG.'}}
f.onsubmit=e=>{e.preventDefault();if(photo)save({...Object.fromEntries(new FormData(f)),photo,id:r.id||crypto.randomUUID()},!r.id)}}
$('add').onclick=()=>edit()
load();if(live)setInterval(()=>{if(!document.hidden)load()},60000)

const change=document.createElement('button')
change.textContent='Cambiar contraseña'
change.className='outline'
$('admin').append(change)
change.onclick=()=>{
dialog('Cambiar contraseña','<form><label>Nueva contraseña<input type=password minlength=12 required autocomplete=new-password></label><label>Repetir contraseña<input type=password required autocomplete=new-password></label><button class=cta>Actualizar contraseña</button></form>')
$('body').querySelector('form').onsubmit=async e=>{
e.preventDefault()
const f=e.target
if(f[0].value!==f[1].value){$('error').textContent='Las contraseñas no coinciden.';return}
try{await api('/auth/v1/user','PUT',{password:f[0].value});f.reset();modal.close();$('logout').click();message('Contraseña actualizada. Vuelve a entrar.')}catch(err){$('error').textContent=err.message}
}}

import {createServer} from 'node:http'
import {randomBytes,createHash} from 'node:crypto'
import {readFileSync,existsSync,createReadStream} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const sessions=new Map()
const root='https://jrvpugoehunyfzlnonbv.supabase.co/auth/v1/'
const apikey='sb_publishable_AVHBS46owf3YD4gcRG-b1A_3aPWb3tp'
async function api(route,body,jwt){
 const response=await fetch(root+route,{
  method:body?'POST':'GET',signal:AbortSignal.timeout(12000),
  headers:{apikey,'Content-Type':'application/json',...(jwt?{Authorization:'Bearer '+jwt}:{})},
  body:body?JSON.stringify(body):undefined
 })
 if(response.status>=500)throw Error('Supabase unavailable')
 const data=await response.json().catch(()=>({}))
 return {ok:response.ok,status:response.status,data}
}
setInterval(()=>{for(const [key,s] of sessions)if(s.until<Date.now())sessions.delete(key)},60000).unref()
const token=()=>randomBytes(32).toString('hex'),file='releases/AirClient.zip', attempts=new Map()
const view=readFileSync('index.html','utf8')
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
createServer(async(req,res)=>{
 try{
 const path=req.url.split('?')[0],sid=req.headers.cookie?.match(/(?:^|; *)air=([a-f0-9]{64})\b/)?.[1]||''
 const cookie=(key,value,age)=>key+'='+value+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+age+(process.env.SECURE==='1'?'; Secure':'')
 function enter(data){
  if(!data.access_token||!data.refresh_token)throw Error('Invalid session')
  const id=token()
  sessions.delete(sid)
  sessions.set(id,{access:data.access_token,refresh:data.refresh_token,until:Date.now()+604800000})
  res.setHeader('Set-Cookie',[cookie('air',id,604800),cookie('verify','',0)])
  return redirect('/profile')
 }
 let user=null
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'")
 function send(data,status=200,type='text/html; charset=utf-8'){res.writeHead(status,{'Content-Type':type});res.end(data)}
 function redirect(where){res.writeHead(303,{Location:where});res.end()}
 if(['/air.svg','/sky.png','/ui.js'].includes(path))return send(readFileSync('static'+path),200,path.endsWith('js')?'text/javascript':path.endsWith('png')?'image/png':'image/svg+xml')
 if(path==='/confirm'){
  const code=new URL(req.url,'http://localhost').searchParams.get('code')
  const verifier=req.headers.cookie?.match(/(?:^|; *)verify=([a-f0-9]{64})/)?.[1]
  if(code&&verifier){
   const result=await api('token?grant_type=pkce',{auth_code:code,code_verifier:verifier})
   if(result.ok)return enter(result.data)
  }
  return redirect('/login')
 }
 const session=sessions.get(sid)
 if(session&&session.until>Date.now()&&path!=='/logout'){
  let result=await api('user',null,session.access)
  if([401,403].includes(result.status)){
   session.pending??=api('token?grant_type=refresh_token',{refresh_token:session.refresh}).finally(()=>delete session.pending)
   result=await session.pending
   if(result.ok){
    session.access=result.data.access_token
    session.refresh=result.data.refresh_token
    result=await api('user',null,session.access)
   }
  }
  if(result.ok){
   const u=result.data
   user={name:esc(String(u.user_metadata?.nickname||u.email.split('@')[0])),id:esc(u.id),email:u.email,created:u.created_at}
  }else if([400,401,403].includes(result.status))sessions.delete(sid)
  else throw Error('Auth unavailable')
 }
 if(!['/','/register','/login','/profile','/download','/logout'].includes(path))return send('Страница не найдена',404)
 if(['/profile','/download'].includes(path)&&!user)return redirect('/login')
 if(path==='/download'){
 if(!existsSync(file))return redirect('/profile')
 res.writeHead(200,{'Content-Type':'application/zip','Content-Disposition':'attachment; filename="AirClient.zip"'})
 return createReadStream(file).on('error',()=>res.destroy()).pipe(res)
 }
 const reg=path==='/register',auth=reg||path==='/login'
 if(auth&&user)return redirect('/profile')
 function page(error=''){
 const title=reg?'Регистрация':'Вход'
 const password=(name,label)=>`<label>${label}<span class="field"><input required type="password" minlength="8" maxlength="128" name="${name}" autocomplete="${reg?'new-password':'current-password'}"><button type="button" aria-label="Показать пароль" class="eye"><svg><use href="#eye"/></svg></button></span></label>`
 const html=auth?`<form class="panel" method="post"><img src="/air.svg" width="42"><h1>${title}</h1><p>${reg?'Создайте аккаунт, чтобы скачать Air Client бесплатно.':'Войдите в личный кабинет Air Client.'}</p>
 ${reg?'<label>Никнейм<input required name="name" pattern="[a-zA-Z0-9_]{3,24}" autocomplete="username" placeholder="От 3 до 24 символов"></label>':''}
 <label>Почта<input required name="email" type="email" autocomplete="${reg?'email':'username'}"></label>
 ${password('pass','Пароль · от 8 символов')}${reg?password('repeat','Повторите пароль'):''}
 <strong role="alert">${error}</strong><button class="primary">${reg?'Создать аккаунт':'Войти'}</button>
 ${reg?'Уже есть аккаунт? <a href="/login">Войти</a>':'Нет аккаунта? <a href="/register">Регистрация</a>'}</form>`:path==='/profile'?`<section class="panel"><div class="banner"><img src="/air.svg" width="58"></div><h1>${user.name}</h1><p>Личный кабинет</p><dl><dt>Почта</dt><dd>${esc(user.email)}</dd><dt>Дата регистрации</dt><dd>${user.created.slice(0,10).split('-').reverse().join('.')}</dd><dt>ID аккаунта</dt><dd>#${user.id}</dd></dl>${existsSync(file)?'<a class="primary" href="/download">Скачать Air Client ↓</a>':'<button disabled>Скачать Air Client</button><p>Сборка пока недоступна.</p>'}<form action="/logout" method="post"><button>Выйти из аккаунта</button></form></section>`:''
 send(view.replace('@state',user?'signed':'guest').replaceAll('@account' ,user?'Личный кабинет':'Регистрация').replaceAll('@link',user?'/profile':'/register').replaceAll('@login',user?'Мой профиль':'Войти').replaceAll('@enter',user?'/profile':'/login').replace('@mode',html?'inner':'home').replace('@content',()=>html),error?400:200)
 }
 if(req.method==='POST'){
 if(req.headers['sec-fetch-site']==='cross-site'||(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host))return send('Недопустимый запрос',403)
 if(path==='/logout'){
  sessions.delete(sid)
  res.setHeader('Set-Cookie',cookie('air','',0))
  if(session)await api('logout?scope=local',{},session.access).catch(()=>{})
  return redirect('/')
 }
 if(!auth)return send('',405)
 const ip=req.socket.remoteAddress,now=Date.now()
 for(const [k,v] of attempts)if(v.until<now)attempts.delete(k)
 if(!attempts.has(ip))attempts.set(ip,{count:0,until:now+60000})
 if(++attempts.get(ip).count>30)return page('Повторите через минуту.')
 let body=''
 for await(const chunk of req){body+=chunk;if(body.length>8192)return send('',413)}
 const {email='',name='',pass='',repeat}=Object.fromEntries(new URLSearchParams(body)),mail=email.trim().toLowerCase()
 if(pass.length<8||pass.length>128)return page('Введите от 8 до 128 символов.')
 if(reg){
 if(!/^[a-z0-9_]{3,24}$/i.test(name))return page('Для ника используйте латиницу, цифры и _.')
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)||mail.length>254)return page('Проверьте почту.')
 if(pass!==repeat)return page('Пароли не совпадают.')
 }
 const payload={email:mail,password:pass}
 let route='token?grant_type=password'
 if(reg){
  payload.data={nickname:name}
  route='signup'
  if(process.env.SITE_URL){
   const verifier=token()
   payload.code_challenge=createHash('sha256').update(verifier).digest('base64url')
   payload.code_challenge_method='s256'
   res.setHeader('Set-Cookie',cookie('verify',verifier,3600))
   route+='?redirect_to='+encodeURIComponent(new URL('/confirm',process.env.SITE_URL).href)
  }
 }
 const {ok,data,status}=await api(route,payload)
 if(status===429)return page('Слишком много запросов. Попробуйте позже.')
 if(!ok){
  if(data.code==='email_not_confirmed'||data.error_code==='email_not_confirmed')return page('Подтвердите почту по ссылке из письма.')
  return page(reg?'Не удалось создать аккаунт. Проверьте почту и сложность пароля.':'Неверная почта или пароль.')
 }
 if(reg&&!data.access_token)return send(view.replace('@mode','inner').replace('@state','guest').replaceAll('@link','/register').replaceAll('@account','Регистрация').replaceAll('@enter','/login').replaceAll('@login','Войти').replace('@content','<section class="panel"><h1>Проверьте почту</h1><p>Для нового аккаунта откройте ссылку из письма Supabase. Если вы уже зарегистрированы, войдите по почте и паролю.</p><a class="primary" href="/login">Войти</a></section>'))
 return enter(data)
 }
 if(path==='/logout')return redirect('/')
 page()
 }catch(e){console.error(e.message);res.writeHead(503,{'Content-Type':'text/plain; charset=utf-8'});res.end('Сервис временно недоступен. Повторите попытку позже.')}
}).listen(Number(process.env.PORT||3000),'0.0.0.0')

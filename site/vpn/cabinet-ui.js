(() => {
 'use strict';
 const $=s=>document.querySelector(s),node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 const locale=()=>window.FPi18n?.lang==='en'?'en-US':'ru-RU';
 const money=n=>new Intl.NumberFormat(locale(),{style:'currency',currency:'RUB'}).format(n/100);
 const orderMoney=o=>o.currency==='XTR'?new Intl.NumberFormat(locale()).format(o.payment_amount)+' Stars':money(o.price_minor);
 const when=n=>new Date(n).toLocaleString(locale());
 const recoverySettings='#settings?section=recovery-email';
 const recoveryReminder='family-vpn-recovery-reminder';
 const checkoutDraftKey='family-vpn-checkout-draft';
 function button(text,action,secondary=false){const b=node('button',text,'btn'+(secondary?' secondary':''));b.type='button';b.addEventListener('click',async()=>{b.disabled=true;try{await action();}catch(e){status(e.name==='TimeoutError'?'Сервис не ответил. Проверь соединение и повтори вход.':e.message,'error');}finally{b.disabled=b.dataset.locked==='true';}});return b;}
 function status(text,tone='info'){let n=$('#account-message');if(!n){n=node('p',undefined,'cab-status');n.id='account-message';n.setAttribute('role','status');$('#main')?.prepend(n);}n.classList.add('cab-status');n.dataset.tone=['info','success','error'].includes(tone)?tone:'info';n.textContent=text;}
 function speedSaber(){
  const root=node('div',undefined,'speed-saber'),visual=node('div',undefined,'speed-saber-visual'),hilt=node('span',undefined,'speed-saber-hilt'),blade=node('span',undefined,'speed-saber-blade'),label=node('p','Готов к проверке','speed-saber-label');
  visual.setAttribute('aria-hidden','true');visual.append(hilt,blade);root.append(visual,label);root.dataset.state='idle';
  root.setAttribute('role','progressbar');root.setAttribute('aria-label','Проверка сети');root.setAttribute('aria-valuemin','0');root.setAttribute('aria-valuemax','100');root.setAttribute('aria-valuenow','0');root.setAttribute('aria-valuetext','Готов к проверке');
  let timer,frame,started=0,floor=0,amount=0;
  const stop=()=>{clearInterval(timer);cancelAnimationFrame(frame);};
  const describe=text=>{label.textContent=text;root.setAttribute('aria-valuetext',text);};
  const paint=value=>{amount=value;root.style.setProperty('--saber-fill',String(value));};
  return {element:root,
   start(){stop();root.removeAttribute('aria-valuenow');floor=0;started=performance.now();root.dataset.state='idle';paint(0);describe('Проверяем задержку…');frame=requestAnimationFrame(()=>{root.dataset.state='running';paint(.025);});timer=setInterval(()=>{if(document.hidden||!root.isConnected||!root.getClientRects().length)return;paint(Math.max(amount,floor,.9*(1-Math.exp(-(performance.now()-started)/9000))));},150);},
   stage(text,value){floor=value;describe(text);},
   finish(){stop();root.setAttribute('aria-valuenow','100');root.dataset.state='done';paint(1);describe('Проверка завершена');},
   fail(){stop();root.dataset.state='error';describe('Проверка прервана. Попробуй ещё раз.');}
  };
 }
 function field(form,title,type='text',value=''){const l=node('label',title,'form-row'),i=node('input');i.type=type;i.value=value;i.setAttribute('aria-label',title);l.append(i);form.append(l);return i;}
 function section(title,copy){const s=node('section',undefined,'panel cab-section');s.append(node('h2',title));if(copy)s.append(node('p',copy,'muted'));return s;}
 function emailContact(){const contact=node('div',undefined,'support-email');contact.dataset.emailSupport='';const address=node('a','support@family-pie.ru','support-email-address');address.href='mailto:support@family-pie.ru';address.setAttribute('data-fp-no-i18n','');contact.append(address);return contact;}
 function screen(key,title,copy){const s=$(`[data-screen="${key}"]`);s.replaceChildren();const h=node('div',undefined,'cab-head');h.append(node('h1',title));if(copy)h.append(node('p',copy));s.append(h);return s;}
 async function formAction(form,action){form.addEventListener('submit',async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{await action();}catch(err){status(err.message,'error');}finally{b.disabled=false;}});}
 function setupRecoveryEmail(settings,api,accountId,mail){
  const panel=section('Восстановление доступа');panel.id='recovery-email';
  const title=panel.querySelector('h2');title.tabIndex=-1;settings.querySelector('.cab-head').after(panel);
  let reminder=null;
  function dismissReminder(){
   reminder?.remove();reminder=null;
   try{if(sessionStorage.getItem(recoveryReminder)===String(accountId))sessionStorage.removeItem(recoveryReminder);}catch{/* The reminder is optional. */}
  }
  function routeRecovery(){
   if(reminder){
    const active=$('[data-screen]:not([hidden])');
    if(active&&active!==settings)active.querySelector('.cab-head').after(reminder);
    else reminder.remove();
   }
   if(location.hash===recoverySettings){
    title.focus({preventScroll:true});panel.scrollIntoView({block:'start'});
   }
  }
  window.addEventListener('hashchange',routeRecovery);
  requestAnimationFrame(routeRecovery);
  if(!mail.available){
   panel.append(node('p','Подтверждение почты сейчас недоступно. Попробуй позже.','muted'));
   return;
  }
  let showReminder,verifiedEmail=mail.email,challenge;
  try{showReminder=sessionStorage.getItem(recoveryReminder)===String(accountId);}catch{showReminder=true;}
  if(showReminder&&verifiedEmail)dismissReminder();
  if(showReminder&&!verifiedEmail){
   reminder=section('Добавь почту для восстановления','С подтверждённой почтой можно войти без логина и восстановить пароль.');
   const link=node('a','Подключить почту','btn small');link.href=recoverySettings;
   const actions=node('div',undefined,'cab-actions');
   actions.append(link,button('Позже',()=>{
    const heading=reminder.previousElementSibling?.querySelector('h1');
    dismissReminder();
    if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
   },true));reminder.append(actions);
  }
  const state=node('p',undefined,'muted');state.setAttribute('role','status');
  function showEmailState(){
   state.textContent=verifiedEmail?'Почта подтверждена':'Почта для восстановления не подтверждена';
   if(verifiedEmail){
    const email=node('bdi',verifiedEmail);email.dataset.fpNoI18n='';state.append(' · ',email);
   }
  }
  showEmailState();
  panel.append(state,node('p','Подтверди почту кодом из письма. Email для чека сохраняется отдельно.','muted'));
  const address=field(panel,'Email для входа и восстановления','email',verifiedEmail||'');
  address.autocomplete='email';address.required=true;address.maxLength=254;
  const code=field(panel,'Код из письма');code.inputMode='numeric';code.autocomplete='one-time-code';code.maxLength=8;
  const pending=node('p','Проверь входящие и спам. Если кода нет, проверь написание адреса.','muted');
  const reauth=node('a','Повтори вход, чтобы продолжить','btn secondary');
  reauth.href='/vpn/cabinet/auth/?reauth=1&next='+encodeURIComponent('/vpn/cabinet/'+recoverySettings);
  reauth.hidden=true;
  function showPending(){
   code.parentElement.hidden=confirmEmail.hidden=pending.hidden=!challenge;
   code.value='';
  }
  function handleEmailError(error){
   if(error.message==='Повтори вход перед изменением способов входа')reauth.hidden=false;
   throw error;
  }
  address.addEventListener('input',()=>{
   if(challenge&&address.value.trim().toLowerCase()!==challenge.address){challenge=undefined;showPending();}
  });
  const send=button('Отправить код',async()=>{
   address.value=address.value.trim();
   if(!address.reportValidity())return;
   const requestedAddress=address.value.toLowerCase();
   confirmEmail.disabled=true;reauth.hidden=true;
   try{
    const {challengeId}=await api('email','POST',{email:requestedAddress});
    if(address.value.trim().toLowerCase()!==requestedAddress)return;
    challenge={id:challengeId,address:requestedAddress};showPending();code.focus();
    status('Запрос на подтверждение принят. Проверь входящие и папку «Спам».');
   }catch(error){handleEmailError(error);}
   finally{confirmEmail.disabled=false;}
  },true);
  const confirmEmail=button('Подтвердить email',async()=>{
   if(!challenge)return;
   if(!/^[0-9]{8}$/.test(code.value.trim())){code.focus();throw new Error('Введи 8 цифр из письма.');}
   send.disabled=address.disabled=unlink.disabled=true;reauth.hidden=true;
   try{
    await api('email/confirm','POST',{challengeId:challenge.id,code:code.value.trim()});
    address.value=verifiedEmail=challenge.address;challenge=undefined;showPending();showEmailState();
    unlink.hidden=false;dismissReminder();title.focus();
    status('');
   }catch(error){handleEmailError(error);}
   finally{send.disabled=address.disabled=unlink.disabled=false;}
  },true);
  const unlink=button('Отвязать email',async()=>{
   reauth.hidden=true;
   try{await api('email','DELETE',{});location.reload();}catch(error){handleEmailError(error);}
  },true);
  unlink.hidden=!verifiedEmail;
  const actions=node('div',undefined,'cab-actions');actions.append(send,confirmEmail,unlink,reauth);
  showPending();panel.append(actions,pending);
 }
 window.addEventListener('hashchange',()=>status(''));
 const rawApi=async(path,method='GET',body)=>{const r=await fetch('/vpn/api/'+path,{signal:AbortSignal.timeout(15000),method,headers:{'Content-Type':'application/json'},credentials:'same-origin',...(body?{body:JSON.stringify(body)}:{})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Не удалось выполнить запрос');return d;};
 const decode=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
 const encode=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 async function credential(options,registration){const o=structuredClone(options);o.challenge=decode(o.challenge);if(registration){o.user.id=decode(o.user.id);o.excludeCredentials=o.excludeCredentials?.map(c=>({...c,id:decode(c.id)}));}else o.allowCredentials=o.allowCredentials?.map(c=>({...c,id:decode(c.id)}));let c;const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),registration?120000:60000);try{c=await navigator.credentials[registration?'create':'get']({publicKey:o,signal:controller.signal});}catch(e){if(e.name==='AbortError')throw new Error('Подтверждение ключа не завершено. Повтори вход или войди по паролю.');if(e.name==='SecurityError')throw new Error('Ключ входа недоступен на этом адресе. Открой https://family-pie.ru/vpn/cabinet/auth/ или войди по паролю.');if(e.name==='NotAllowedError')throw new Error('Подтверждение ключа отменено или ключ не найден. Войди по паролю; новый ключ можно добавить в настройках.');throw e;}finally{clearTimeout(timer);}if(!c)throw new Error('Вход отменён. Попробуй снова или войди по паролю.');if(c.toJSON)return c.toJSON();const response={clientDataJSON:encode(c.response.clientDataJSON)};for(const key of ['attestationObject','authenticatorData','signature','userHandle'])if(c.response[key])response[key]=encode(c.response[key]);if(registration)response.transports=c.response.getTransports?.()||[];return {id:c.id,rawId:encode(c.rawId),type:c.type,response,clientExtensionResults:c.getClientExtensionResults(),authenticatorAttachment:c.authenticatorAttachment};}
 if($('#login-form')){
  if(new URLSearchParams(location.search).has('google_error'))status('Вход через Google не завершён. Повтори попытку или войди по логину и паролю.');
  const authPanel=$('#login-form').parentElement,target=node('div',undefined,'auth-methods'),flow=window.vpnAuthFlow?.read()||{mode:'login',period:null};let mode=flow.mode;
  authPanel.insertBefore(target,$('#account-message'));
  const form=node('form',undefined,'auth-register');form.id='register-form';
  const login=field(form,'Логин'),loginHelp=node('small','3–40 латинских букв, цифр, точек, дефисов или _.','auth-hint');loginHelp.id='register-login-help';login.parentElement.append(loginHelp);login.setAttribute('aria-describedby',loginHelp.id);login.autocomplete='username';login.required=true;login.minLength=3;login.maxLength=40;login.pattern='[A-Za-z0-9][A-Za-z0-9_.\\-]{2,39}';
  const password=field(form,'Пароль','password'),passwordHelp=node('small','От 12 до 128 символов.','auth-hint');passwordHelp.id='register-password-help';password.parentElement.append(passwordHelp);password.setAttribute('aria-describedby',passwordHelp.id);const repeat=field(form,'Повтори пароль','password');password.required=repeat.required=true;password.minLength=repeat.minLength=12;password.autocomplete=repeat.autocomplete='new-password';password.maxLength=repeat.maxLength=128;
  const consent=node('label',undefined,'auth-consent'),accepted=node('input'),consentCopy=node('span','Принимаю '),terms=node('a','условия доступа и обработку данных');accepted.type='checkbox';accepted.required=true;terms.href='/vpn/terms/';terms.target='_blank';terms.rel='noopener';consentCopy.append(terms);consent.append(accepted,consentCopy);form.append(consent);const submit=node('button','Создать аккаунт','btn');submit.type='submit';form.append(submit);target.append(form);
  formAction(form,async()=>{
   if(password.value!==repeat.value)throw new Error('Пароли не совпадают');
   status('Создаём аккаунт…');
   const {user}=await rawApi('register','POST',{login:login.value,password:password.value,ref:new URLSearchParams(location.search).get('ref'),acceptedTerms:accepted.checked});
   try{if(user?.account_id)sessionStorage.setItem(recoveryReminder,user.account_id);}catch{/* Account creation works without browser storage. */}
   await window.vpnFinishLogin();
  });
  const switchMode=button('',()=>setMode(mode==='register'?'login':'register',true),true);switchMode.classList.add('auth-switch');target.append(switchMode);
  const alternatives=node('details',undefined,'auth-alternatives');alternatives.append(node('summary','Другие способы входа'));target.append(alternatives);
  const passkey=button('Войти с ключом входа',async()=>{status('Подтверди ключ входа на устройстве. Если ключа ещё нет, войди по паролю и добавь его в настройках.');const d=await rawApi('passkeys/login/options','POST',{});await rawApi('passkeys/login','POST',{challengeId:d.challengeId,response:await credential(d.options,false)});await window.vpnFinishLogin();},true);passkey.disabled=!window.PublicKeyCredential;alternatives.append(passkey,node('p',window.PublicKeyCredential?'Ключ входа сначала добавляют в кабинете: Настройки → Способы входа. Затем можно входить без пароля.':'Этот браузер не поддерживает ключи входа. Используй логин и пароль.','muted'));
  const google=node('a','Войти через Google','btn secondary');google.href='/vpn/api/google/start?next='+encodeURIComponent(window.vpnLoginDestination?.({role:'user'})||'/vpn/cabinet/');google.hidden=true;alternatives.append(google);
  const emailForm=node('form'),email=field(emailForm,'Email для входа','email'),send=node('button','Получить код','btn secondary');send.type='submit';email.required=true;email.maxLength=254;email.autocomplete='email';emailForm.append(send,node('p','Для входа сначала подтверди email в настройках кабинета.','muted'));emailForm.hidden=true;let emailChallenge;formAction(emailForm,async()=>{const d=await rawApi('email/login/request','POST',{email:email.value});emailChallenge=d.challengeId;confirmForm.hidden=false;status('Запрос принят. Если почта подтверждена, проверь входящие и папку «Спам». Код действует 5 минут.');});const confirmForm=node('form'),code=field(confirmForm,'Код из письма'),confirm=node('button','Подтвердить код','btn');code.inputMode='numeric';code.required=true;code.pattern='[0-9]{8}';code.maxLength=8;code.autocomplete='one-time-code';confirm.type='submit';confirmForm.append(confirm);confirmForm.hidden=true;formAction(confirmForm,async()=>{await rawApi('email/login/confirm','POST',{challengeId:emailChallenge,code:code.value});await window.vpnFinishLogin();});alternatives.append(emailForm,confirmForm);rawApi('auth-options').then(o=>{google.hidden=!o.google;emailForm.hidden=!o.email;}).catch(()=>status('Не удалось загрузить способы входа. Обнови страницу или напиши в поддержку.','error'));
  const intro=$('.auth-layout > div > p'),label=authPanel.querySelector('.demo-label');
  function setMode(value,focus=false){
   if($('#telegram-login-confirm')?.hidden===false){target.hidden=true;$('#login-form').hidden=true;return;}
   mode=value==='register'?'register':'login';const changing=!$('#password-form').hidden;window.vpnPasswordRecovery?.setAuthMode(mode,changing);target.hidden=changing||Boolean(window.vpnPasswordRecovery?.active);if(changing||window.vpnPasswordRecovery?.active)return;
   const registering=mode==='register';form.hidden=!registering;$('#login-form').hidden=registering;alternatives.hidden=registering;
   $('#auth-title').textContent=registering?'Создать аккаунт':'Вход в аккаунт';document.title=registering?'Регистрация — Family VPN':'Вход — Family VPN';switchMode.textContent=registering?'Уже есть аккаунт? Войти':'Нет аккаунта? Создать аккаунт';switchMode.hidden=Boolean(flow.order);
   if(intro)intro.textContent=flow.order?'Войди в аккаунт, с которого начал оплату. После входа откроется тот же заказ.':registering?(flow.period?'Создай аккаунт, затем переходи к оплате выбранной подписки.':'Создай аккаунт, чтобы выбрать подписку и подключить устройства.'):'Войди, чтобы открыть свою подписку и настройки.';
   if(label)label.textContent=registering?'Подключение появится после подтверждения оплаты.':'Ключ входа и подтверждённая почта доступны в других способах входа.';
   if(focus){const q=new URLSearchParams(location.search);q.set('mode',mode);history.replaceState(null,'',location.pathname+'?'+q+location.hash);status('');(registering?login:$('#login')).focus();}
  }
  const observer=new MutationObserver(()=>setMode(mode));observer.observe($('#password-form'),{attributes:true,attributeFilter:['hidden']});window.addEventListener('vpn-auth-login-view',()=>setMode('login'));setMode(mode);
  const selected=$('#auth-selected-plan');let planData,planError=false;
  const changePlan=node('a','Изменить тариф'),retry=button('Повторить загрузку цены',loadPlan,true);changePlan.className='auth-plan-change';retry.classList.add('auth-plan-retry');
  function renderPlan(){
   if(!selected||!flow.period)return;selected.hidden=false;selected.replaceChildren(node('h2','Выбранная подписка'));
   const priceLine=node('p',undefined,'auth-plan-price');priceLine.append(node('strong',flow.period+' дней'));
   const plan=planData?.plans?.find(p=>p.days===flow.period&&Number.isSafeInteger(p.priceMinor)&&p.priceMinor>0);if(plan)priceLine.append(node('span',new Intl.NumberFormat(window.FPi18n?.lang==='en'?'en-US':'ru-RU',{style:'currency',currency:'RUB',minimumFractionDigits:0,maximumFractionDigits:2}).format(plan.priceMinor/100)));
   selected.append(priceLine);if(plan){selected.append(node('p','Любое количество устройств','muted'));if(!planData.available)selected.append(node('p','Оплата сейчас недоступна. Попробуй позже или напиши в поддержку.','auth-plan-notice'));}
   else selected.append(node('p',planError?'Не удалось загрузить цену. Попробуй ещё раз.':planData?'Этот тариф сейчас недоступен. Выбери другой период.':'Загружаем цену…','muted'));
   changePlan.href='/vpn/?lang='+(window.FPi18n?.lang||flow.lang||'ru')+'#vpn-pricing';selected.append(changePlan);if(planError)selected.append(retry);
  }
  async function loadPlan(){planError=false;renderPlan();try{planData=await rawApi('plans');if(!Array.isArray(planData.plans))throw new Error('Invalid plans');}catch{planError=true;planData=undefined;}renderPlan();}
  window.addEventListener('fp-languagechange',()=>{const q=new URLSearchParams(location.search);q.set('lang',window.FPi18n.lang);history.replaceState(null,'',location.pathname+'?'+q+location.hash);setMode(mode);if(!flow.order)renderPlan();google.href='/vpn/api/google/start?next='+encodeURIComponent(window.vpnLoginDestination?.({role:'user'})||'/vpn/cabinet/');});if(flow.period&&!flow.order)loadPlan();
 }
 let cabinetStarted=false;
 async function cabinetReady(event){
  if(cabinetStarted)return;cabinetStarted=true;
  const {api,me}=event.detail;let profile,plans;
  try{
   if($('#admin-users')){await admin(api);return;}
   profile=(await api('profile')).profile;plans=await api('plans');
   function deviceConnection(s){window.vpnConnectionSetup?.update({subscription:s,accountId:me.user.account_id,api,refresh:()=>subscription(),status});}
   async function subscription(cached=false){const fresh=cached?me:await api('me');me.subscription=fresh.subscription;const s=fresh.subscription,panel=$('.subscription'),expired=!s.active&&!s.unlimited&&s.expires_at&&s.expires_at<=Date.now();deviceConnection(s);const expiry=node('p');if(s.expires_at&&!s.unlimited)expiry.append(node('span','До'),document.createTextNode(' '+when(s.expires_at)));else expiry.textContent=s.unlimited?'Подписка без ограничения срока':s.payment_confirmed?'Оплата подтверждена. Готовим подключение; повторно платить не нужно.':'Подключение появится после подтверждения оплаты';panel.replaceChildren(node('h2',expired?'Подписка закончилась':s.active?'Твоя подписка':s.payment_required?'Выбери подписку':s.payment_confirmed&&s.sync_state!=='synced'?'Оплата подтверждена':'Доступ приостановлен'),expiry,node('p',expired?'Продли подписку, чтобы снова подключиться.':s.sync_state==='synced'?(s.active&&s.profile_url?'Подключение готово':'Доступ отключён. Напиши в поддержку'):s.sync_state==='awaiting_payment'?'Ожидаем оплату':s.sync_state==='error'?'Не удалось применить настройки. Напиши в поддержку':'Готовим подключение','muted'));
    if(s.active&&s.profile_url&&s.sync_state==='synced'){panel.append(node('p','Подключение готово. Открой настройку устройства, чтобы установить приложение и добавить подписку.'));const actions=node('div',undefined,'cab-actions');const setup=node('a','Настроить VPN','btn');setup.href='#devices?platform='+(window.vpnDevicePlatform?.()||'android');actions.append(setup);actions.append(button('Скопировать подключение',async()=>{await navigator.clipboard.writeText(s.profile_url);status('Подключение скопировано. Добавь его в VPN-приложение.','success');},true));const open=node('a','Добавить в Happ','btn secondary');open.href='happ://add/'+s.profile_url;actions.append(open);panel.append(actions);const qr=node('details');qr.append(node('summary','QR-код для другого устройства'));const image=node('img');image.src='/vpn/api/subscription/qr';image.width=image.height=240;image.alt='Личный QR-код подключения';qr.append(image,node('p','Не публикуй этот код: он даёт доступ к твоей подписке.','muted'));panel.append(qr);}else {if(s.payment_confirmed&&s.sync_state!=='synced'){panel.append(button('Проверить подключение',async()=>{await subscription();status(me.subscription.active&&me.subscription.sync_state==='synced'?'Подключение готово':'Оплата подтверждена. Готовим подключение; повторная оплата не нужна.');},true));const help=node('a','Написать в поддержку','btn secondary');help.href='/vpn/help/';panel.append(help);}else{const link=node('a','Выбрать тариф','btn');link.href='#plans';panel.append(link);}}
   }
   await subscription();
   const home=$('[data-screen="home"]'),routes=home.querySelector('.cab-section');if(routes){routes.replaceChildren(node('h2','Маршруты в твоём профиле'),node('p','Личная подписка содержит доступные пути подключения. После импорта выбери маршрут в VPN-приложении. Проверить свою сеть можно в разделе «Диагностика».'));}

   const intent=window.vpnPurchaseIntent,account=me.user.account_id,savedPeriod=intent.bind(account),incomingParams=new URLSearchParams(location.hash.split('?')[1]||''),returnedOrder=window.vpnAuthFlow.orderFromHash(location.hash);
   const checkoutOrder=returnedOrder||intent.order;
   const requestedPeriod=Number(incomingParams.get('period')||new URLSearchParams(location.search).get('period')),explicitPeriod=[30,90,180,365].includes(requestedPeriod)?requestedPeriod:null;
   const planScreen=screen('plans','Подписка','Выбери период. Новый срок добавится к действующему после подтверждения оплаты.');
   const grid=node('div',undefined,'plans'),checkout=section('Оплата','Карту или СБП выбираешь на защищённой странице ЮKassa. Автоматических списаний нет.');
   const telegramInfo=node('p','Подписка, продление и помощь доступны в Telegram. Подключи бота после оплаты.','checkout-telegram muted');checkout.append(telegramInfo);
   const promoFields=node('div',undefined,'checkout-promo');
   const email=field(checkout,'Email для чека','email',profile.receipt_email),promo=field(promoFields,'Промокод'),selection=node('p'),message=node('p'),pendingNotice=node('div',undefined,'pending-checkout');
   const promoMessage=node('p',undefined,'checkout-promo-message');promoMessage.setAttribute('role','status');promoMessage.hidden=true;
   email.maxLength=254;email.autocomplete='email';
   function setPromoMessage(text){promoMessage.textContent=text;promoMessage.hidden=!text;}
   const promoCheck=button('Проверить промокод',async()=>{
    setPromoMessage('');
    const code=promo.value.trim();
    if(!code){promo.focus();setPromoMessage('Введи промокод');return;}
    try{const result=await api('promo','POST',{code});if(code===promo.value.trim())setPromoMessage('Скидка '+result.percent+'%. Сумма будет сохранена в заказе.');}
    catch(error){if(code===promo.value.trim())setPromoMessage(error.message);}
   },true);
   promoFields.append(promoCheck,promoMessage);checkout.append(promoFields);
   try{
    const value=sessionStorage.getItem(checkoutDraftKey);
    sessionStorage.removeItem(checkoutDraftKey);
    const saved=JSON.parse(value);
    if(saved?.account===account){
     if(typeof saved.email==='string')email.value=saved.email.slice(0,254);
     if(typeof saved.promo==='string')promo.value=saved.promo;
    }
   }catch{/* Without session storage the checkout still works. */}
   window.addEventListener('pageshow',event=>{
    if(event.persisted)try{sessionStorage.removeItem(checkoutDraftKey);}catch{/* The restored page already has its fields. */}
   });
   message.setAttribute('role','status');pendingNotice.setAttribute('role','status');
   let selected=null,key=null,pendingOrders=[],ordersKnown=false,userSelected=false,checkoutBusy=false,newOrderFields=false,lastOrders=[];const resumeUnavailable=new Set();
   const pay=button('Перейти к оплате',()=>beginCheckout());
   async function beginCheckout(approvedPending=null){
    if(checkoutBusy)return;checkoutBusy=true;refreshCheckout();
    try{const freshOrders=await orders();
    if(approvedPending&&freshOrders.some(o=>approvedPending.has(o.id)&&o.state==='paid')){await subscription();location.hash='devices?platform='+(window.vpnDevicePlatform?.()||'android');throw new Error('Оплата уже подтверждена. Добавь подписку в приложении.');}
    if(pendingOrders.some(o=>!approvedPending?.has(o.id)))throw new Error('У тебя есть незавершённый платёж. Продолжи его или проверь статус перед новой покупкой.');
    if(!selected)throw new Error('Выбери период');
    if(!plans.available||me.subscription.unlimited)throw new Error('Оплата сейчас недоступна. Попробуй позже или напиши в поддержку.');
    if(!email.value||!email.checkValidity()){email.reportValidity();throw new Error('Укажи корректный email для чека');}
    const checkoutDays=selected.days;key=key||crypto.randomUUID();const r=await api('checkout','POST',{days:checkoutDays,email:email.value,promo:promo.value.trim()||undefined,requestKey:key,lang:window.FPi18n?.lang||'ru'});
    try{sessionStorage.removeItem(checkoutDraftKey);}catch{/* Optional draft. */}
    window.vpnRememberCheckout(r.orderId,checkoutDays);location.href=r.url;
    }catch(error){checkoutBusy=false;refreshCheckout();throw error;}
   }
   pay.disabled=true;email.required=true;email.addEventListener('input',()=>key=null);promo.addEventListener('input',()=>{key=null;setPromoMessage('');});checkout.append(selection,pendingNotice,pay,message);
   function paymentHelpLink(className){
    const link=node('a','Помощь с оплатой',className);
    link.href='/vpn/help/#payment-help-return';
    link.addEventListener('click',()=>{
     if(checkout.isConnected)try{sessionStorage.setItem(checkoutDraftKey,JSON.stringify({account,email:email.value,promo:promo.value}));}catch{/* Optional draft. */}
    });
    return link;
   }
   checkout.append(paymentHelpLink('support-nav-link'));
   function rememberSelection(days){
    intent.select(days);const query=new URLSearchParams(location.search);query.set('period',days);
    history.replaceState(null,'',location.pathname+'?'+query+location.hash);
   }
   function refreshCheckout(){
    pay.disabled=checkoutBusy||!selected||!plans.available||Boolean(me.subscription.unlimited)||!ordersKnown||pendingOrders.length>0;pay.dataset.locked=String(pay.disabled);
    pay.hidden=pendingOrders.length>0;email.parentElement.hidden=promoFields.hidden=pendingOrders.length>0&&!newOrderFields;email.disabled=promo.disabled=promoCheck.disabled=checkoutBusy;promoCheck.dataset.locked=String(checkoutBusy);grid.querySelectorAll('button').forEach(b=>b.disabled=checkoutBusy);
    pendingNotice.replaceChildren();pendingNotice.hidden=!pendingOrders.length;
    if(pendingOrders.length){
     const order=pendingOrders.find(o=>!userSelected&&o.id===checkoutOrder)||pendingOrders.find(o=>o.days===selected?.days)||pendingOrders[0];
     pendingNotice.append(node('h3','Незавершённая оплата'),node('p',order.days+' дней · '+orderMoney(order)),node('p',order.currency==='XTR'?'Оплата Stars ожидает подтверждения в Telegram.':'У тебя есть незавершённый платёж. Продолжи его или проверь статус перед новой покупкой.','muted'));
     if(order.currency==='XTR'){resumeUnavailable.add(order.id);const bot=node('a','Открыть оплату в Telegram','btn');bot.href='https://t.me/family_pie_vpn_bot';bot.target='_blank';bot.rel='noopener noreferrer';pendingNotice.append(bot);}else pendingNotice.append(button('Продолжить оплату',()=>resumeOrder(order.id)));
     if(selected&&selected.days!==order.days)pendingNotice.append(node('p','Выбран другой тариф. Для него нужен отдельный заказ.','muted'));
     if(selected&&(resumeUnavailable.has(order.id)||selected.days!==order.days)){
      pendingNotice.append(button('Создать другой заказ',async()=>{
       newOrderFields=true;refreshCheckout();
       if(!email.value||!email.checkValidity()){email.focus();email.reportValidity();throw new Error('Укажи email для чека. Затем снова нажми «Создать другой заказ».');}
       const t=text=>window.FPi18n?.t(text)||text;
       if(!confirm(t('Создать другой заказ?')+'\n\n'+t(selected.days+' дней · '+money(selected.priceMinor))+'\n\n'+t('Предыдущий платёж не отменится. Оплати только один заказ, чтобы избежать двойной покупки.')))return;
       const approved=new Set(pendingOrders.map(o=>o.id));key=crypto.randomUUID();await beginCheckout(approved);
      },true));
     }
     pendingNotice.querySelectorAll('button').forEach(b=>b.disabled=checkoutBusy);
    }
   }
   function selectPlan(p,explicit='route'){
    if(explicit===true||explicit==='route'&&selected?.days!==p.days)userSelected=true;
    if(selected?.days!==p.days)key=null;selected=p;rememberSelection(p.days);
    selection.replaceChildren(node('span',p.days+' дней · '+money(p.priceMinor)),document.createTextNode(' · '),node('span','Любое количество устройств'));
    grid.querySelectorAll('[data-selected]').forEach(c=>c.removeAttribute('data-selected'));grid.querySelector('[data-days="'+p.days+'"]')?.setAttribute('data-selected','true');refreshCheckout();
   }
   function recoverOrder(order){
    if(order?.id!==returnedOrder||userSelected)return;
    if(order.state==='pending'&&intent.order!==order.id)intent.rememberOrder(order.id,order.days);
    if(selected?.days!==order.days){const plan=plans.plans.find(p=>p.days===order.days);if(plan)selectPlan(plan,false);}
   }
   window.addEventListener('vpn-plan-selection',e=>{const p=plans.plans.find(p=>p.days===e.detail.days);if(p)selectPlan(p);});
   for(const p of plans.plans){
    const card=node('article',undefined,'plan');card.dataset.days=p.days;const pricing=node('div',undefined,'plan-pricing'),before=node('div',undefined,'price-before'),base=plans.plans.find(p=>p.days===30),fullPrice=base?Math.round(base.priceMinor*(p.days===365?12:p.days/30)/10000)*10000:p.priceMinor,discount=Math.round((1-p.priceMinor/fullPrice)*1000)/10,price=n=>new Intl.NumberFormat(locale(),{style:'currency',currency:'RUB',maximumFractionDigits:0}).format(n/100);
    if(p.days>30&&discount>0){const original=node('s',price(fullPrice));original.setAttribute('aria-label','Цена без скидки');before.append(original,node('span','≈ −'+new Intl.NumberFormat(locale(),{maximumFractionDigits:1}).format(discount)+'%','discount'));}else before.setAttribute('aria-hidden','true');
    pricing.append(before,node('div',price(p.priceMinor),'price'));card.append(node('h3',p.days+' дней'),pricing,node('p','Любое количество устройств'));
    card.append(button('Выбрать',()=>{selectPlan(p,true);location.hash='plans?period='+p.days;checkout.scrollIntoView({block:'center',behavior:'smooth'});},true));grid.append(card);
   }
   const initial=plans.plans.find(p=>p.days===(explicitPeriod||savedPeriod));if(initial)selectPlan(initial,false);
   if(!plans.plans.length)grid.append(node('p','Тарифы сейчас недоступны. Попробуй позже или напиши в поддержку.','muted'));
   if(!plans.available)message.textContent='Оплата сейчас недоступна. Попробуй позже или напиши в поддержку.';
   if(me.subscription.unlimited){message.textContent='У тебя подписка без ограничения срока. Продление не требуется.';const current=section('Подписка без ограничения срока','Продление не требуется.'),connection=node('a','Открыть моё подключение','btn');connection.href='#home';current.append(connection);planScreen.append(current);}else planScreen.append(grid,checkout);
   const historyPanel=section('История платежей');planScreen.append(historyPanel);
   async function checkedOrder(order){
    recoverOrder(order);await orders();await subscription();
    if(order.state==='paid'){
     intent.forgetOrder(order.id);location.hash='devices?platform='+(window.vpnDevicePlatform?.()||'android');status(me.subscription.active&&me.subscription.sync_state==='synced'?'Подключение готово':'Оплата подтверждена. Готовим подключение; повторно платить не нужно.','success');
    }else if(order.state==='canceled'){intent.forgetOrder(order.id);status('Платёж отменён. Можно оплатить выбранный тариф ещё раз.');}
    else if(order.state==='refunded'){intent.forgetOrder(order.id);status('Возврат подтверждён. Подписка пересчитана.');}
    else status('Ждём подтверждение платежа от ЮKassa. После оплаты подключение появится автоматически.');
   }
   async function resumeOrder(id){
    if(checkoutBusy)return;const result=await api('orders/'+id+'/resume','POST',{});await checkedOrder(result.order);
    if(result.order.state==='pending'){
     if(result.url){window.vpnRememberCheckout(result.order.id,result.order.days);location.href=result.url;}
     else{resumeUnavailable.add(id);refreshCheckout();throw new Error('Ссылка оплаты больше недоступна. Проверь статус заказа или напиши в поддержку перед новой покупкой.');}
    }
   }
   async function orders(){
    const data=await api('orders');lastOrders=data.orders;pendingOrders=data.orders.filter(o=>o.state==='pending');ordersKnown=true;
    for(const order of data.orders)recoverOrder(order);
    refreshCheckout();renderOrderHistory(data.orders);return data.orders;
   }
   function renderOrderHistory(items){
    historyPanel.replaceChildren(node('h2','История платежей'));if(!items.length)historyPanel.append(node('p','Оплат пока нет.'));
    for(const o of items){
     const row=node('div',undefined,'row payment-order');row.append(node('span',o.days+' дней · '+orderMoney(o)+' · '+when(o.created_at)),node('span',{paid:'Оплачен',pending:'Оплата не подтверждена',canceled:'Отменён',refunded:'Возврат'}[o.state]||o.state));
     if(o.state==='pending'){
      if(o.currency==='XTR'){const bot=node('a','Открыть оплату в Telegram','btn secondary');bot.href='https://t.me/family_pie_vpn_bot';bot.target='_blank';bot.rel='noopener noreferrer';row.append(bot);}else row.append(button('Продолжить оплату',()=>resumeOrder(o.id)));
      row.append(button('Проверить',async()=>{const checked=await api('orders/'+o.id+'/check','POST',{});await checkedOrder(checked.order);},true));
      row.append(paymentHelpLink('btn secondary small'));
     }
     historyPanel.append(row);
    }
   }
   window.addEventListener('fp-languagechange',()=>{subscription(true).catch(error=>status(error.message,'error'));renderOrderHistory(lastOrders);if(selected)selection.replaceChildren(node('span',selected.days+' дней · '+money(selected.priceMinor)),document.createTextNode(' · '),node('span','Любое количество устройств'));refreshCheckout();});
   await orders();window.vpnPaymentReturn({api,refreshOrders:orders,refreshSubscription:subscription,getSubscription:()=>me.subscription,status,onOrder:recoverOrder});
   const friends=screen('friends','Приглашения','Личная ссылка учитывает приглашения, зарегистрированные аккаунты и подтверждённые покупки.');async function renderFriends(){const f=await api('friends'),s=section('Твоя ссылка'),i=field(s,'Ссылка приглашения','text',f.url);i.readOnly=true;s.append(button('Скопировать ссылку',async()=>{await navigator.clipboard.writeText(f.url);status('Ссылка приглашения скопирована','success');}),node('p','Зарегистрировались: '+f.registered+' · Оплатили: '+f.paid));const image=node('img');image.src='/vpn/api/friends/qr';image.width=image.height=180;image.alt='QR-код приглашения';s.append(image);friends.querySelectorAll('section').forEach(n=>n.remove());friends.append(s);if(f.rewardsEnabled){const balance=section('Бонусы','Бонус начисляется с оплаченной подписки. Возврат отменяет начисление.');balance.append(node('p','Доступно: '+money(f.balance)+' · Минимум вывода: '+money(f.policy.withdrawMinimum)),button('Запросить вывод',async()=>{await api('friends/withdraw','POST',{amount:f.balance});await renderFriends();},true));for(const w of f.withdrawals)balance.append(node('p',money(w.amount)+' · '+({pending:'На рассмотрении',paid:'Перевод выполнен',declined:'Отклонена'}[w.state]||w.state)));friends.append(balance);}}await renderFriends();
   const support=screen('support','Поддержка'),contacts=node('div',undefined,'support-options'),telegram=node('a','Telegram','btn secondary support-channel');telegram.href='https://t.me/family_pie_vpn_bot?start=support_vpn';telegram.target='_blank';telegram.rel='noopener noreferrer';contacts.append(emailContact(),telegram);support.append(contacts);
   const previous=node('details',undefined,'support-disclosure'),summary=node('summary'),action=node('span',undefined,'support-disclosure-action');action.append(node('span','Открыть','support-open-label'),node('span','Скрыть','support-close-label'));summary.append(node('span','Обращения в кабинете'),action);previous.append(summary);contacts.append(previous);try{await supportUI(api,previous,false,false);}catch{previous.append(node('p','Не удалось загрузить прежние обращения. Обнови страницу или напиши на почту.','muted'));}
   const news=screen('news','Новости','Обновления сервиса и полезная информация.');const posts=await api('news');if(!posts.posts.length)news.append(section('Пока нет новостей','Опубликованные сообщения появятся здесь.'));for(const p of posts.posts){const card=section(p.title);card.append(node('p',p.body,'text-body'),node('p',when(p.created_at),'muted'));if(p.read_at!==p.updated_at)card.append(button('Прочитано',async()=>{await api('news/read','POST',{id:p.id});status('Новость отмечена прочитанной');card.querySelector('button')?.remove();},true));news.append(card);}
   const settings=$('[data-screen="settings"]');const reauth=settings.querySelector('a[href="/vpn/cabinet/auth/"]');if(reauth){reauth.textContent='Повторить вход';reauth.addEventListener('click',async e=>{e.preventDefault();try{await api('logout','POST',{});location.href='/vpn/cabinet/auth/?next='+encodeURIComponent('/vpn/cabinet/#settings');}catch(err){status(err.message);}});}settings.querySelector('.cab-head p').textContent='Профиль, способы входа и уведомления.';const form=section('Профиль'),name=field(form,'Имя','text',profile.display_name),receipt=field(form,'Email для чека','email',profile.receipt_email);form.append(button('Сохранить профиль',async()=>{profile=(await api('profile','PATCH',{displayName:name.value,receiptEmail:receipt.value})).profile;status('Профиль сохранён');}));const accountLabel=node('p',undefined,'profile-account'),accountLogin=node('code',me.user.login);accountLogin.dataset.fpNoI18n='';accountLabel.append(node('span','Логин'),accountLogin);form.prepend(accountLabel);settings.append(form);const preference=$('#news-preference');if(preference){preference.checked=Boolean(profile.news);$('[data-route="news"]').hidden=!profile.news;preference.addEventListener('change',async()=>{try{profile=(await api('profile','PATCH',{news:preference.checked})).profile;$('[data-route="news"]').hidden=!profile.news;status('Настройка новостей сохранена');}catch(e){preference.checked=Boolean(profile.news);status(e.message);}});}
   settings.querySelectorAll('.demo-label').forEach(n=>{if(n.textContent.includes('Настройка отображения'))n.textContent='Настройка новостей сохраняется в аккаунте.';});const methods=section('Способы входа','Ключ входа хранится на твоём устройстве и подтверждается системой.');methods.append(button('Добавить ключ входа',async()=>{if(!window.PublicKeyCredential)throw new Error('Браузер не поддерживает ключи входа');const d=await api('passkeys/options','POST',{});await api('passkeys','POST',{challengeId:d.challengeId,response:await credential(d.options,true),name:'Ключ входа'});await keys();},true));const keyList=node('div');methods.append(keyList);async function keys(){keyList.replaceChildren();for(const p of (await api('passkeys')).passkeys){const row=node('div',undefined,'row');row.append(node('span',p.name+' · '+when(p.created_at)),button('Удалить ключ',async()=>{await api('passkeys','DELETE',{id:p.id});await keys();},true));keyList.append(row);}}await keys();const g=await api('google');if(g.available){const a=node('a',g.linked?'Подтвердить вход Google':'Привязать Google','btn secondary');a.href='/vpn/api/google/start?next='+encodeURIComponent('/vpn/cabinet/#settings');methods.append(a);if(g.linked)methods.append(button('Отвязать Google',async()=>{await api('google','DELETE',{});location.reload();},true));}const mail=await api('email');settings.append(methods);const sessions=section('Активные сессии');sessions.append(button('Завершить другие сессии',async()=>{await api('sessions','DELETE',{});await sessionList();status('Другие сессии завершены. Текущий вход сохранён');},true));const list=node('div');sessions.append(list);async function sessionList(){list.replaceChildren();for(const s of (await api('sessions')).sessions)list.append(node('p',(s.current?'Текущая сессия':'Другая сессия')+' · до '+when(s.expires)));}await sessionList();settings.append(sessions);
   const pushCard=section('Push на этом устройстве','Напоминания об окончании подписки. Разрешение выдаётся отдельно в браузере.'),pushState=await api('push');pushCard.append(button('Включить уведомления',async()=>{if(!pushState.available||!('PushManager' in window))throw new Error('Push недоступен в этом браузере');if(await Notification.requestPermission()!=='granted')throw new Error('Разрешение не выдано');const registration=await navigator.serviceWorker.ready,subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decode(pushState.publicKey)});await api('push','POST',{subscription:subscription.toJSON()});status('Push подключён');},true));if(!pushState.available)pushCard.querySelector('button').disabled=true;for(const d of pushState.devices)pushCard.append(button('Отключить устройство от '+when(d.created_at),async()=>{await api('push','DELETE',{id:d.id});status('Уведомления на этом устройстве отключены');},true));settings.append(pushCard);
   const install=section('Приложение кабинета','Добавь кабинет на главный экран через меню браузера: «Установить приложение» или «На экран Домой».');settings.append(install);
   const setPassword=section('Установить пароль','Перед установкой повтори вход: подтверждение действует5 минут. Другие сессии завершатся.'),next=field(setPassword,'Новый пароль','password'),repeat=field(setPassword,'Повтори новый пароль','password');next.autocomplete=repeat.autocomplete='new-password';setPassword.append(button('Установить новый пароль',async()=>{if(next.value!==repeat.value)throw new Error('Пароли не совпадают');await api('password/set','POST',{next:next.value});location.href=window.vpnLoginDestination?.(me.user)||'/vpn/cabinet/';},true));settings.append(setPassword);settings.querySelectorAll('p').forEach(p=>{if(p.textContent.includes('Войди по логину и паролю или используй добавленный ключ входа'))p.textContent='Пароль и ключи входа доступны. Список подключённых способов — ниже.';});
   const technical=screen('technical','Что с подключением?','Измеряем текущий канал браузер → наш сервер. Это HTTP-задержка и скорость тестовой передачи, не ICMP и не отдельная проверка каждого VPN-маршрута.');const diagnostic=section('Проверка сети'),metrics=node('div'),saber=speedSaber(),test=button('Начать проверку',async()=>{saber.start();diagnostic.setAttribute('aria-busy','true');metrics.replaceChildren();try{const times=[];let d;for(let n=0;n<5;n++){const start=performance.now();d=await api('diagnostics?t='+Date.now());times.push(performance.now()-start);}const average=times.reduce((a,b)=>a+b,0)/times.length,jitter=times.slice(1).reduce((sum,x,n)=>sum+Math.abs(x-times[n]),0)/(times.length-1);saber.stage('Проверяем загрузку…',.35);const start=performance.now(),r=await fetch('/vpn/api/diagnostics/download',{credentials:'same-origin',cache:'no-store'});if(!r.ok)throw new Error('Тест передачи недоступен');const bytes=(await r.arrayBuffer()).byteLength,download=bytes*8/(performance.now()-start)/1000;saber.stage('Проверяем отправку…',.7);const data='x'.repeat(16384),upStart=performance.now();await api('diagnostics/upload','POST',{data});const upload=data.length*8/(performance.now()-upStart)/1000;saber.finish();metrics.replaceChildren(node('p','Задержка HTTP: '+Math.round(average)+' мс · Джиттер: '+Math.round(jitter)+' мс'),node('p','Загрузка теста: '+download.toFixed(2)+' Мбит/с · Отправка: '+upload.toFixed(2)+' Мбит/с'),node('p',d.exitRequest===null?'Определить VPN по адресу этого запроса нельзя. Проверь подключение в приложении.':d.exitRequest?'Этот запрос пришёл с адреса нашего VPN-выхода.':'Запрос пришёл с другого адреса. Проверь подключение в VPN-приложении.'));}catch(error){saber.fail();throw error;}finally{diagnostic.setAttribute('aria-busy','false');}});diagnostic.append(test,saber.element,metrics);technical.append(diagnostic);
   setupRecoveryEmail(settings,api,me.user.account_id,mail);
   if(returnedOrder||incomingParams.get('checkout')==='1')requestAnimationFrame(()=>{
    if(planScreen.hidden||!checkout.isConnected)return;
    const target=returnedOrder&&pendingOrders.some(o=>o.id===returnedOrder)?pendingNotice:!returnedOrder?checkout:null;
    const focusTarget=target===pendingNotice?target:target?.querySelector('h2');
    if(focusTarget){focusTarget.tabIndex=-1;focusTarget.focus({preventScroll:true});target.scrollIntoView({block:'start'});}
   });
  }catch(e){status(e.message);}finally{document.body.classList.remove('account-loading');}
 }
 window.addEventListener('vpn-ready',cabinetReady);
 if(window.vpnAccountReady)cabinetReady({detail:window.vpnAccountReady});
 async function supportUI(api,target,adminMode,allowCreate=true){const base=adminMode?'admin/support':'support',threads=section(adminMode?'Обращения пользователей':'Твои обращения'),detail=section('Переписка');if(adminMode){threads.className=detail.className='cab-subsection';}target.append(threads,detail);async function show(id){const d=await api(base+'/'+id);detail.replaceChildren(node('h2',d.thread.subject),node('p',d.thread.status==='closed'?'Обращение закрыто':'Обращение открыто','muted'));for(const m of d.messages){const row=node('article',undefined,'chat-message');row.append(node('strong',m.role==='admin'?'Поддержка':'Пользователь'),node('p',m.body,'text-body'),node('small',when(m.created_at)));for(const f of m.files){const a=node('a',f.name+' · '+Math.ceil(f.size/1024)+'КБ');a.href='/vpn/api/support/files/'+f.id;row.append(a);}detail.append(row);}if(d.thread.status==='open'){const form=node('form'),label=node('label','Сообщение'),body=node('textarea');body.rows=4;body.maxLength=5000;body.required=true;label.append(body);const file=node('input');file.type='file';file.accept='image/png,image/jpeg,image/webp,text/plain';file.setAttribute('aria-label','Вложение до1МБ');const send=node('button','Отправить','btn');send.type='submit';form.append(label,file,send);detail.append(form);form.append(node('p','Вложение: PNG, JPEG, WebP или текст, не более1МБ.','muted'));let requestKey=crypto.randomUUID();body.addEventListener('input',()=>requestKey=crypto.randomUUID());formAction(form,async()=>{const f=file.files[0];let attachment;if(f){const mime=f.type||'text/plain';if(f.size>1048576||!['image/png','image/jpeg','image/webp','text/plain'].includes(mime))throw new Error('Выбери изображение или текст не больше1МБ. Сообщение ещё не отправлено');const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=()=>reject(new Error('Не удалось прочитать файл. Сообщение ещё не отправлено'));reader.readAsDataURL(f);});attachment={name:f.name,mime,data};}const m=await api(base+'/'+id,'POST',{message:body.value,requestKey});body.value='';file.value='';requestKey=crypto.randomUUID();await show(id);if(attachment){async function upload(){await api('support/attachment','POST',{messageId:m.id,...attachment});await show(id);status('Вложение сохранено');}try{await upload();}catch(e){detail.append(button('Повторить отправку вложения',upload,true));status('Сообщение сохранено. Вложение не отправлено: '+e.message+' Повтори отправку файла отдельной кнопкой.');}}else status('Сообщение отправлено');});}detail.append(button(d.thread.status==='closed'?'Открыть снова':'Закрыть обращение',async()=>{await api(base+'/'+id,'PATCH',{closed:d.thread.status!=='closed'});await refresh();await show(id);},true));}
  async function refresh(){threads.replaceChildren(node('h2',adminMode?'Обращения пользователей':'Твои обращения'));const d=await api(base);if(!d.threads.length)threads.append(node('p','Обращений пока нет.'));for(const t of d.threads)threads.append(button((adminMode?t.login+' · ':'')+t.subject+' · '+(t.status==='closed'?'Закрыто':'Открыто'),()=>show(t.id),true));}await refresh();if(!adminMode&&allowCreate){const create=section('Новое обращение','Не добавляй личный VPN-ключ. Для скриншотов используй вложения в переписке.'),form=node('form'),subject=field(form,'Тема'),label=node('label','Сообщение'),body=node('textarea'),send=node('button','Отправить в поддержку','btn');body.rows=4;body.required=true;body.maxLength=5000;label.append(body);send.type='submit';form.append(label,send);create.append(form);target.append(create);let threadKey=crypto.randomUUID();subject.addEventListener('input',()=>threadKey=crypto.randomUUID());body.addEventListener('input',()=>threadKey=crypto.randomUUID());formAction(form,async()=>{const d=await api('support','POST',{subject:subject.value,message:body.value,requestKey:threadKey});threadKey=crypto.randomUUID();body.value='';subject.value='';await refresh();await show(d.thread.id);status('Обращение отправлено');});}}
 async function admin(api){const main=$('#main');const nav=node('nav',undefined,'admin-tabs');for(const [id,title]of [['users','Пользователи'],['billing','Оплата'],['support','Поддержка'],['news','Новости'],['referrals','Приглашения']]){const a=node('a',title,'btn secondary small');a.href='#admin-'+id;nav.append(a);}main.prepend(nav);$('#admin-users').closest('section').id='admin-users';
  const billing=section('Тарифы VPN','Цены в рублях. Сохранение включает только указанные тарифы; пустые строки исключаются. Ключ выдаётся после подтверждённой оплаты.');billing.id='admin-billing';const data=await api('plans'),form=node('form'),inputs=[];for(const days of [30,90,180,365]){const p=data.plans.find(x=>x.days===days),row=node('div',undefined,'admin-plan-row');row.append(node('strong',days+' дней'));const price=field(row,'Цена, ₽','number',p?p.priceMinor/100:'');price.min=1;price.step='.01';row.append(node('span','Без ограничений по устройствам','muted'));inputs.push({days,price});form.append(row);}const save=node('button','Сохранить тарифы','btn');save.type='submit';form.append(save);billing.append(form);formAction(form,async()=>{await api('admin/plans','PUT',{plans:inputs.filter(i=>i.price.value).map(i=>({days:i.days,priceMinor:Math.round(Number(i.price.value)*100),devices:0}))});status('Тарифы сохранены');});const promoForm=node('form'),code=field(promoForm,'Новый промокод'),percent=field(promoForm,'Скидка, %','number'),max=field(promoForm,'Количество использований','number','100'),expires=field(promoForm,'Действует до','date'),promoSave=node('button','Добавить промокод','btn secondary');promoSave.type='submit';promoForm.append(promoSave);billing.append(node('h3','Промокоды'),promoForm);formAction(promoForm,async()=>{await api('admin/promos','POST',{code:code.value,percent:Number(percent.value),maxUses:Number(max.value),expires:Date.parse(expires.value+'T23:59:59Z')});status('Промокод сохранён');});main.append(billing);
  const orders=section('Оплаты пользователей');orders.className='cab-subsection';billing.append(orders);async function orderList(){orders.replaceChildren(node('h2','Оплаты пользователей'));const data=await api('admin/orders');if(!data.orders.length)orders.append(node('p','Заказов пока нет.'));for(const o of data.orders){const row=node('div',undefined,'row');row.append(node('span',o.login+' · '+o.days+' дней · '+orderMoney(o)+' · '+o.state));if(o.state==='paid')row.append(button('Вернуть оплату',async()=>{if(!confirm(o.currency==='XTR'?'Запросить полный возврат этого заказа через Telegram Stars? Подписка будет пересчитана после подтверждения возврата.':'Вернуть всю сумму этого заказа через ЮKassa? Подписка и бонусы будут пересчитаны после подтверждения возврата.'))return;const result=await api('admin/refund','POST',{orderId:o.id,requestKey:crypto.randomUUID()});await orderList();status(o.currency==='XTR'?(result.state==='confirmed'?'Возврат Stars подтверждён.':result.state==='uncertain'?'Статус возврата Stars неоднозначен. Проверь платёж перед повторной отправкой.':'Возврат Stars запрошен. Дождись подтверждения Telegram.'):'Возврат проверен через ЮKassa');},true));orders.append(row);}}await orderList();
  const support=section('Поддержка');support.id='admin-support';main.append(support);await supportUI(api,support,true);
  const news=section('Новости');news.id='admin-news';const newsForm=node('form'),title=field(newsForm,'Заголовок'),label=node('label','Текст новости'),body=node('textarea');body.rows=6;body.maxLength=20000;label.append(body);const published=field(newsForm,'Опубликовать','checkbox');published.checked=true;newsForm.append(label);const publish=node('button','Сохранить новость','btn');publish.type='submit';newsForm.append(publish);let editing=null;news.append(newsForm);formAction(newsForm,async()=>{await api('admin/news','POST',{id:editing||undefined,title:title.value,body:body.value,published:published.checked});editing=null;title.value=body.value='';await posts();status('Новость сохранена');});const postList=node('div');news.append(postList);async function posts(){postList.replaceChildren();for(const p of (await api('admin/news')).posts){postList.append(button(p.title+(p.published?' · Опубликовано':' · Черновик'),()=>{editing=p.id;title.value=p.title;body.value=p.body;published.checked=Boolean(p.published);newsForm.scrollIntoView({block:'center'});},true));}}await posts();main.append(news);
  const referrals=section('Правила приглашений','Бонусы выключены по умолчанию. Выплаты выполняются администратором отдельно; здесь учитываются заявки и подтверждения переводов.');referrals.id='admin-referrals';const policy=await api('admin/referrals'),rf=node('form'),discount=field(rf,'Скидка другу, %','number',policy.discount),reward=field(rf,'Бонус пригласившему, %','number',policy.rewardBp/100),minimum=field(rf,'Минимум вывода, ₽','number',policy.withdrawMinimum?policy.withdrawMinimum/100:''),rs=node('button','Сохранить правила','btn');rs.type='submit';rf.append(rs);referrals.append(rf);formAction(rf,async()=>{await api('admin/referrals','PUT',{discount:Number(discount.value),rewardBp:Math.round(Number(reward.value)*100),withdrawMinimum:Math.round(Number(minimum.value)*100)});status('Правила сохранены. Они применятся к новым заказам');});const withdrawals=node('div');referrals.append(withdrawals);async function payouts(){withdrawals.replaceChildren();for(const w of (await api('admin/withdrawals')).withdrawals){const row=section(w.login+' · '+money(w.amount),w.state);row.className='cab-subsection';if(w.state==='pending'){const proof=field(row,'Подтверждение выполненного перевода');row.append(button('Отметить выполненный перевод',async()=>{await api('admin/withdrawals','PATCH',{id:w.id,state:'paid',proof:proof.value});await payouts();},true),button('Отклонить заявку',async()=>{await api('admin/withdrawals','PATCH',{id:w.id,state:'declined'});await payouts();},true));}withdrawals.append(row);}}await payouts();main.append(referrals);
 }
})();

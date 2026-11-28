import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('../site/vpn/password-recovery.js',import.meta.url),'utf8');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function fixture({fragment='',passkeys=true,respond=()=>({})}={}){
 const elements=new Map(),calls=[],events=[];
 class Element{constructor(){this.hidden=false;this.value='';this.dataset={};this.events=new Map();this.children=[];}addEventListener(name,fn){this.events.set(name,fn);}focus(){this.focused=true;}append(child){this.children.push(child);}}
 for(const id of ['password-recovery','recovery-message','login-form','password-form','auth-title','account-message','login','password','forgot-password','forgot-identifiers','recovery-help','recovery-passkey','recovery-start','recovery-reset','recovery-success','recovery-identifier','recovery-title','recovery-code-row','recovery-code','recovery-resend','recovery-edit','recovery-code-actions','recovery-code-help','recovery-instructions','recovery-password','recovery-repeat','recovery-back','recovery-sign-in','recovery-request','recovery-email-unavailable','recovery-telegram','recovery-telegram-hint'])elements.set('#'+id,new Element());
 for(const selector of ['#recovery-help','.auth-alternatives']){
  const details=elements.get(selector)||new Element(),summary=new Element();
  details.querySelector=key=>key==='summary'?summary:null;elements.set(selector,details);
 }
 elements.set('.auth-methods',new Element());elements.set('.demo-label',new Element());elements.get('#password-recovery').hidden=true;
 const location=new URL('https://family-spy.ru/vpn/cabinet/auth/?lang=en&next='+encodeURIComponent('/vpn/cabinet/#devices?platform=ios')+fragment);
 const window={PublicKeyCredential:passkeys?class{}:undefined,FPi18n:{t:x=>x},dispatchEvent:event=>events.push(event.type),addEventListener(){}},history={replaceState:(_a,_b,path)=>{location.href=new URL(path,location).href;}};
 runInNewContext(source,{document:{querySelector:key=>elements.get(key),createElement:()=>new Element()},window,location,history,URLSearchParams,AbortSignal,Date,CustomEvent:class{constructor(type){this.type=type;}},fetch:async(path,options={})=>{
  const call={path,options,hash:location.hash,body:options.body?JSON.parse(options.body):null};calls.push(call);
  const result=path.endsWith('auth-options')?{body:{recoveryEmail:true,recoveryTelegram:true}}:await respond(call);
  if(result instanceof Error)throw result;
  return {ok:result.status?result.status<400:true,json:async()=>result.body||result};
 }});
 return {elements,calls,events,window,location,get:key=>elements.get('#'+key),click:async key=>elements.get('#'+key).events.get('click')({preventDefault(){}}),submit:async key=>elements.get('#'+key).events.get('submit')({preventDefault(){},submitter:new Element()})};
}
test('visible recovery preserves the intended setup and ends in sign-in without requesting the old password',async()=>{
 const f=fixture({respond:call=>call.path.endsWith('/request')?{challengeId:'fixture',retryAfter:60}:{ok:true,login:'fixture-user'}});await flush();f.get('login').value='fixture-user';await f.click('forgot-password');
 assert.equal(f.get('recovery-identifier').value,'fixture-user');assert.equal(f.window.vpnPasswordRecovery.active,true);assert.equal(f.get('login-form').hidden,true);
 await f.submit('recovery-request');assert.equal(f.get('recovery-reset').hidden,false);assert.equal(f.get('recovery-code').required,true);
 assert.match(f.get('recovery-instructions').textContent,/^Запрос принят\./);assert.doesNotMatch(f.get('recovery-instructions').textContent,/отправили|отправлен/);
 assert.equal(f.get('recovery-help').hidden,false);assert.equal(f.get('recovery-help').open,true);assert.match(f.get('recovery-help').querySelector('summary').textContent,/Не приходит код/);
 await f.click('recovery-code-help');assert.equal(f.get('recovery-help').querySelector('summary').focused,true);
 f.get('recovery-code').value='12345678';f.get('recovery-password').value=f.get('recovery-repeat').value='Synthetic-new-password!';await f.submit('recovery-reset');
 const request=f.calls.find(c=>c.path.endsWith('/confirm'));assert.deepEqual(request.body,{challengeId:'fixture',code:'12345678',password:'Synthetic-new-password!'});assert.equal(f.get('recovery-success').hidden,false);assert.equal(f.get('recovery-help').hidden,true);assert.equal(f.get('recovery-password').value,'');
 await f.click('recovery-sign-in');assert.equal(f.get('login').value,'fixture-user');assert.equal(f.get('password').value,'');assert.equal(f.window.vpnPasswordRecovery.active,false);assert.ok(f.events.includes('vpn-auth-login-view'));assert.equal(new URLSearchParams(f.location.search).get('next'),'/vpn/cabinet/#devices?platform=ios');assert.equal(f.calls.some(c=>c.path.endsWith('/login')),false);
});
test('forgotten login and email open help without requesting a code and can return to passkey sign-in',async()=>{
 const f=fixture();await flush();await f.click('forgot-identifiers');
 const help=f.get('recovery-help');assert.equal(help.open,true);assert.equal(help.querySelector('summary').focused,true);assert.equal(f.get('recovery-identifier').value,'');
 assert.equal(f.calls.some(c=>c.options.method==='POST'),false);assert.equal(f.get('recovery-telegram').hidden,false);assert.equal(f.get('recovery-passkey').hidden,false);
 await f.click('recovery-passkey');const alternatives=f.elements.get('.auth-alternatives');
 assert.equal(f.get('password-recovery').hidden,true);assert.equal(alternatives.open,true);assert.equal(alternatives.querySelector('summary').focused,true);
 const unsupported=fixture({passkeys:false});await flush();assert.equal(unsupported.get('recovery-passkey').hidden,true);
});
test('fragment recovery scrubs before all requests, previews the account, and consumes only on explicit submit',async()=>{
 const token='a'.repeat(43),f=fixture({fragment:'#recovery='+token,respond:()=>({login:'fixture-legacy'})});await flush();
 assert.equal(f.location.hash,'');assert.equal(f.window.vpnRecoveryEntry,true);assert.ok(f.calls.every(c=>c.hash===''));assert.equal(f.get('recovery-code').required,false);assert.equal(f.get('recovery-code-actions').hidden,true);assert.equal(f.calls.some(c=>c.path.endsWith('/reset')),false);
 f.get('recovery-password').value=f.get('recovery-repeat').value='Synthetic-new-password!';await f.submit('recovery-reset');const reset=f.calls.find(c=>c.path.endsWith('/reset'));assert.equal(reset.body.token,token);assert.equal(reset.options.referrerPolicy,'no-referrer');assert.equal(reset.options.cache,'no-store');assert.equal(f.get('recovery-success').hidden,false);
});
test('invalid link and mismatching password never submit a password mutation',async()=>{
 const invalid=fixture({fragment:'#recovery=invalid'});await flush();assert.equal(invalid.calls.filter(c=>c.options.method==='POST').length,0);assert.match(invalid.get('recovery-message').textContent,/Ссылка устарела/);
 const f=fixture({respond:()=>({challengeId:'fixture'})});await flush();await f.click('forgot-password');f.get('recovery-identifier').value='fixture';await f.submit('recovery-request');f.get('recovery-password').value='Synthetic-new-password!';f.get('recovery-repeat').value='different';await f.submit('recovery-reset');assert.equal(f.calls.some(c=>c.path.endsWith('/confirm')),false);assert.match(f.get('recovery-message').textContent,/не совпадают/);
});
test('canceling a pending token preview cannot reopen recovery or replace the sign-in form',async()=>{
 let release;const pending=new Promise(resolve=>release=resolve),f=fixture({fragment:'#recovery='+'b'.repeat(43),respond:()=>pending});await f.click('recovery-back');release({login:'fixture'});await flush();assert.equal(f.window.vpnPasswordRecovery.active,false);assert.equal(f.get('password-recovery').hidden,true);assert.equal(f.calls.some(c=>c.path.endsWith('/reset')),false);
});
test('request failure remains recoverable and immediate resend cannot generate another code',async()=>{
 const f=fixture({respond:()=>({challengeId:'fixture',retryAfter:60})});await flush();await f.click('forgot-password');f.get('recovery-identifier').value='fixture';await f.submit('recovery-request');await f.click('recovery-resend');assert.equal(f.calls.filter(c=>c.path.endsWith('/request')).length,1);assert.match(f.get('recovery-message').textContent,/через минуту/);assert.equal(f.get('recovery-resend').disabled,false);
 const failed=fixture({respond:()=>new Error('network')});await flush();await failed.click('forgot-password');failed.get('recovery-identifier').value='fixture';await failed.submit('recovery-request');assert.match(failed.get('recovery-message').textContent,/Сервис не ответил/);assert.equal(failed.get('recovery-start').hidden,false);
});

test('correction clears reset fields, retains the cooldown for the same identifier and starts a new challenge',async()=>{
 const f=fixture({respond:call=>call.path.endsWith('/request')?{challengeId:`challenge-${call.body.identifier}`,retryAfter:60}:{ok:true,login:'fixture-user'}});
 await flush();await f.click('forgot-password');f.get('recovery-identifier').value='mistyped';await f.submit('recovery-request');
 f.get('recovery-code').value='12345678';f.get('recovery-password').value=f.get('recovery-repeat').value='Synthetic-new-password!';
 assert.equal(f.get('recovery-code-actions').hidden,false);await f.click('recovery-edit');
 assert.equal(f.get('recovery-reset').hidden,true);assert.equal(f.get('recovery-start').hidden,false);assert.equal(f.get('recovery-identifier').focused,true);
 assert.deepEqual(['recovery-code','recovery-password','recovery-repeat'].map(id=>f.get(id).value),['','','']);
 f.get('recovery-identifier').value=' Mistyped ';await f.submit('recovery-request');
 assert.equal(f.calls.filter(c=>c.path.endsWith('/request')).length,1);assert.match(f.get('recovery-message').textContent,/через минуту/);
 f.get('recovery-identifier').value='fixture@example.invalid';await f.submit('recovery-request');
 const requests=f.calls.filter(c=>c.path.endsWith('/request'));
 assert.equal(requests.length,2);assert.deepEqual(requests[1].body,{identifier:'fixture@example.invalid'});
 assert.equal(f.get('recovery-reset').hidden,false);
 f.get('recovery-code').value='87654321';f.get('recovery-password').value=f.get('recovery-repeat').value='Synthetic-corrected-password!';await f.submit('recovery-reset');
 assert.equal(f.calls.find(c=>c.path.endsWith('/confirm')).body.challengeId,'challenge-fixture@example.invalid');
});


test('reopening recovery while the same identifier is in flight cannot issue a second request',async()=>{
 let release;
 const pending=new Promise(resolve=>release=resolve),f=fixture({respond:()=>pending});await flush();
 f.get('login').value='fixture-user';await f.click('forgot-password');const first=f.submit('recovery-request');
 await f.click('recovery-back');await f.click('forgot-password');await f.submit('recovery-request');
 assert.equal(f.calls.filter(c=>c.path.endsWith('/request')).length,1);assert.match(f.get('recovery-message').textContent,/через минуту/);
 release({challengeId:'fixture',retryAfter:60});await first;
 assert.equal(f.get('recovery-start').hidden,false);assert.equal(f.get('recovery-reset').hidden,true);
});

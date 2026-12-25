/* LNE Voice Mode 2 - shared full-screen voice assistant (pearl-grey / champagne-gold).
   Usage: LNE_VOICE2.init({ ask: async(said)=>answerText, histLen:()=>n, trim:(n)=>{}, clear:()=>{}, refresh:()=>{} }); LNE_VOICE2.open();
   Speech-to-text is done by the phone's own speech service; nothing is recorded by us. No keys live here. */
(function(){
  'use strict';
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var CSS = `  #voiceMode{position:fixed;inset:0;z-index:200;display:none;flex-direction:column;align-items:center;justify-content:space-between;padding:18px 16px 26px;background:linear-gradient(170deg,#F4F1EA,#D9D6D0 55%,#BEBAB2);color:#3A3630;text-align:center;--gold:#B8923A;--gold2:#E3C57A}
  #voiceMode .vtop{width:100%;display:flex;justify-content:space-between;align-items:center;gap:8px}
  #voiceMode .vbtn{white-space:nowrap;border:1.5px solid rgba(184,146,58,.55);background:rgba(255,255,255,.55);color:#5A4A22;border-radius:999px;padding:9px 14px;font:700 14px Inter,sans-serif;cursor:pointer;min-height:44px}
  #voiceMode .vmid{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:safe center;min-height:0;padding:6px 0;width:100%;overflow-y:auto}
  #voiceMode.conf #vWave{display:none}
  #vPill{flex:none}
  #vPill{white-space:nowrap;display:inline-flex;align-items:center;gap:7px;border-radius:999px;padding:6px 13px;font:700 13px Inter,sans-serif;background:rgba(255,255,255,.6);border:1.5px solid rgba(0,0,0,.12);color:#5b564c}
  #vPill i{width:9px;height:9px;border-radius:50%;background:#9a958a;display:inline-block}
  #voiceMode.listening #vPill{border-color:#2E9E6A;color:#1d6f49}#voiceMode.listening #vPill i{background:#2E9E6A;animation:vblink 1s infinite}
  #voiceMode.thinking #vPill,#voiceMode.speaking #vPill{border-color:var(--gold);color:#7a5d17}#voiceMode.thinking #vPill i,#voiceMode.speaking #vPill i{background:var(--gold)}
  @keyframes vblink{50%{opacity:.25}}
  #vBot{flex:none;width:100px;height:100px;border-radius:50%;margin:16px 0 4px;background:radial-gradient(circle at 35% 30%,#FFF6DC,var(--gold2) 40%,var(--gold) 78%,#8a6a22);box-shadow:0 0 0 8px rgba(184,146,58,.18),0 18px 36px rgba(60,45,10,.28);animation:vfloat 3.4s ease-in-out infinite;cursor:pointer}
  #voiceMode.listening #vBot{box-shadow:0 0 0 12px rgba(46,158,106,.22),0 0 46px rgba(184,146,58,.7);animation:vlisten 1.4s ease-in-out infinite}
  #voiceMode.speaking #vBot{animation:vtalk .55s ease-in-out infinite alternate}
  #voiceMode.thinking #vBot{animation:vthink 1.2s linear infinite}
  @keyframes vfloat{50%{transform:translateY(-7px)}}
  @keyframes vlisten{50%{transform:scale(1.07)}}
  @keyframes vtalk{to{transform:scale(1.05)}}
  @keyframes vthink{50%{opacity:.65}}
  #vWave{flex:none;display:flex;gap:5px;align-items:center;height:36px;margin:2px 0 6px}
  #vWave span{flex:none;width:5px;height:8px;border-radius:3px;background:linear-gradient(var(--gold2),var(--gold));opacity:.45}
  #voiceMode.listening #vWave span,#voiceMode.speaking #vWave span{opacity:1;animation:vbar .9s ease-in-out infinite}
  #vWave span:nth-child(2n){animation-delay:.15s!important}#vWave span:nth-child(3n){animation-delay:.3s!important}#vWave span:nth-child(5n){animation-delay:.45s!important}
  @keyframes vbar{0%,100%{height:8px}50%{height:38px}}
  #vState{flex:none;font-size:17px;font-weight:800;margin:4px 0 6px;color:#3A3630}
  body.lne-voice #lneSearchBtn{display:none!important}
  #vText{flex:0 1 auto;min-height:2.6em;font-size:15px;line-height:1.55;max-width:460px;overflow:auto;color:#4a453c;padding:0 6px}
  #vConfirm{flex:none;display:none;gap:10px;margin-top:10px}#vConfirm button{min-width:96px}
  #vConfirm .yes{background:linear-gradient(150deg,#E3C57A,#B8923A);color:#3a2d08}
  #vMic{width:84px;height:84px;border-radius:50%;border:0;font-size:34px;color:#3a2d08;cursor:pointer;background:linear-gradient(150deg,#F1DB9E,#B8923A);box-shadow:0 0 0 8px rgba(184,146,58,.2),0 12px 24px rgba(60,45,10,.3)}
  #voiceMode.listening #vMic{background:linear-gradient(150deg,#59C48F,#2E9E6A);color:#fff;box-shadow:0 0 0 10px rgba(46,158,106,.25)}
  .vbar{display:flex;gap:10px;margin-top:14px;justify-content:center}
  #vSheet{position:absolute;left:0;right:0;bottom:0;background:#FBF9F4;border-radius:22px 22px 0 0;padding:16px 18px 24px;text-align:left;box-shadow:0 -10px 30px rgba(0,0,0,.25);display:none;z-index:3}
  #vSheet h3{margin:0 0 8px;font:800 17px Inter,sans-serif;color:#3A3630}
  #vSheet label{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:11px 0;border-bottom:1px solid rgba(0,0,0,.08);font:600 15px Inter,sans-serif;color:#3A3630}
  #vSheet input[type=checkbox]{appearance:none;-webkit-appearance:none;width:46px;height:27px;border-radius:99px;background:#c9c4b8;position:relative;flex:none;cursor:pointer;transition:.2s}
  #vSheet input[type=checkbox]::after{content:"";position:absolute;top:3px;left:3px;width:21px;height:21px;border-radius:50%;background:#fff;transition:.2s}
  #vSheet input[type=checkbox]:checked{background:var(--gold)}#vSheet input[type=checkbox]:checked::after{left:22px}
  [dir=rtl] #vSheet input[type=checkbox]::after{left:auto;right:3px}[dir=rtl] #vSheet input[type=checkbox]:checked::after{right:22px;left:auto}
  #vSheet .vclear{margin-top:12px;width:100%;border:1.5px solid #c0564a;color:#a23b30;background:#fff;border-radius:12px;padding:11px;font:700 14px Inter,sans-serif;cursor:pointer}
  #vSheet .vdone{margin-top:10px;width:100%;border:0;background:linear-gradient(150deg,#E3C57A,#B8923A);color:#3a2d08;border-radius:12px;padding:12px;font:800 15px Inter,sans-serif;cursor:pointer}
  #vSheet small{display:block;margin-top:10px;color:#6b665b;font:500 12.5px/1.5 Inter,sans-serif}
`;
  var HTML = `<div id="voiceMode" role="dialog" aria-modal="true" aria-label="Live voice">
  <div class="vtop"><button class="vbtn" type="button" id="vText2">Text chat</button><button class="vbtn" type="button" id="vEnd">End</button></div>
  <div class="vmid">
    <span id="vPill" aria-live="polite"><i></i><span id="vPillT">Mic off</span></span>
    <div id="vBot" role="button" aria-label="AI"></div>
    <div id="vWave" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>
    <div id="vState">Tap the microphone and speak</div>
    <div id="vText">Hello! I'm your AI Teacher. What would you like to learn today?</div>
    <div id="vConfirm" class="vbar"><button class="vbtn yes" type="button" id="vYes">Yes</button><button class="vbtn" type="button" id="vNo">No</button></div>
  </div>
  <div>
    <button id="vMic" type="button" aria-label="Microphone">🎤</button>
    <div class="vbar"><button class="vbtn" type="button" id="vSet">⚙ Settings</button></div>
  </div>
  <div id="vSheet">
    <h3 id="vSetT">Voice settings</h3>
    <label><span id="vSetA">Keep listening after each answer</span><input type="checkbox" id="pAuto"></label>
    <label><span id="vSetR">Remember this conversation</span><input type="checkbox" id="pRem"></label>
    <label><span id="vSetS">Reply out loud</span><input type="checkbox" id="pSpk"></label>
    <button class="vclear" type="button" id="vClr">Clear memory now</button>
    <small id="vSetP">Speech-to-text is done by your phone's speech service (usually Google). We do not record your voice. The microphone is only on while the "Microphone on" label is showing.</small>
    <button class="vdone" type="button" id="vSetOk">Done</button>
  </div>
</div>
`;
  window.LNE_VOICE2 = { supported: !!SR, init: function(){}, open: function(){ return false; } };
  if(!SR) return;
  var canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  const $ = id => document.getElementById(id);
  const LANGS = { en:'en-US', ar:'ar-SA', fr:'fr-FR', es:'es-ES', zh:'zh-CN' };
  const L0 = () => (window.LNE_I18N && LNE_I18N.lang) || localStorage.getItem('language') || 'en';
  const lang = () => LANGS[L0()] || 'en-US';
  const LOC = {
    en:{idle:'Tap the microphone and speak',listening:'Listening…',thinking:'Thinking…',speaking:'Speaking… tap the circle to interrupt',on:'Microphone on',paused:'Mic paused',off:'Mic off',text:'Text chat',end:'End',set:'⚙ Settings',setT:'Voice settings',auto:'Keep listening after each answer',rem:'Remember this conversation',spk:'Reply out loud',clr:'Clear memory now',priv:'Speech-to-text is done by your phone\'s speech service (usually Google). We do not record your voice. The microphone is only on while the "Microphone on" label is showing.',ok:'Done',yes:'Yes',no:'No',hello:'Hello! I\'m your AI Teacher. What would you like to learn today?',blocked:'Microphone is blocked. Allow it in your browser settings.',nohear:'I could not hear you. Tap the microphone to try again.',offline:'No internet. Voice needs a connection. Please try again later.',netErr:'The speech service could not be reached. Tap the microphone to retry.',wrong:'Something went wrong. Please try again.',cleared:'Memory cleared.',sleep:'Mic is off. Tap the microphone when you want to talk.',open:'Open the {x} page?',opening:'Opening…',cancel:'Okay, I will stay here.',pickYN:'Please say yes or no.'},
    ar:{idle:'اضغط على الميكروفون وتحدث',listening:'أستمع…',thinking:'أفكر…',speaking:'أتحدث… اضغط على الدائرة للمقاطعة',on:'الميكروفون يعمل',paused:'الميكروفون متوقف مؤقتاً',off:'الميكروفون مغلق',text:'محادثة نصية',end:'إنهاء',set:'⚙ الإعدادات',setT:'إعدادات الصوت',auto:'استمر في الاستماع بعد كل إجابة',rem:'تذكر هذه المحادثة',spk:'الرد بصوت عالٍ',clr:'مسح الذاكرة الآن',priv:'تحويل الكلام إلى نص يتم بواسطة خدمة الكلام في هاتفك (غالباً Google). نحن لا نسجل صوتك. الميكروفون يعمل فقط عندما تظهر عبارة "الميكروفون يعمل".',ok:'تم',yes:'نعم',no:'لا',hello:'مرحباً! أنا معلمك الذكي. ماذا تريد أن تتعلم اليوم؟',blocked:'الميكروفون محظور. اسمح به من إعدادات المتصفح.',nohear:'لم أسمعك. اضغط على الميكروفون للمحاولة مجدداً.',offline:'لا يوجد إنترنت. الصوت يحتاج إلى اتصال. حاول لاحقاً.',netErr:'تعذر الوصول إلى خدمة الكلام. اضغط على الميكروفون لإعادة المحاولة.',wrong:'حدث خطأ. حاول مرة أخرى.',cleared:'تم مسح الذاكرة.',sleep:'الميكروفون مغلق. اضغط عليه عندما تريد التحدث.',open:'هل تريد فتح صفحة {x}؟',opening:'جارٍ الفتح…',cancel:'حسناً، سأبقى هنا.',pickYN:'من فضلك قل نعم أو لا.'},
    fr:{idle:'Touchez le micro et parlez',listening:'J\'écoute…',thinking:'Je réfléchis…',speaking:'Je parle… touchez le cercle pour interrompre',on:'Micro activé',paused:'Micro en pause',off:'Micro coupé',text:'Chat texte',end:'Fin',set:'⚙ Réglages',setT:'Réglages vocaux',auto:'Continuer à écouter après chaque réponse',rem:'Se souvenir de cette conversation',spk:'Répondre à voix haute',clr:'Effacer la mémoire maintenant',priv:'La reconnaissance vocale est faite par le service vocal de votre téléphone (souvent Google). Nous n\'enregistrons pas votre voix. Le micro n\'est actif que lorsque « Micro activé » est affiché.',ok:'OK',yes:'Oui',no:'Non',hello:'Bonjour ! Je suis votre professeur IA. Que voulez-vous apprendre aujourd\'hui ?',blocked:'Le micro est bloqué. Autorisez-le dans les réglages du navigateur.',nohear:'Je ne vous ai pas entendu. Touchez le micro pour réessayer.',offline:'Pas d\'internet. La voix nécessite une connexion.',netErr:'Le service vocal est injoignable. Touchez le micro pour réessayer.',wrong:'Une erreur s\'est produite. Réessayez.',cleared:'Mémoire effacée.',sleep:'Le micro est coupé. Touchez-le pour parler.',open:'Ouvrir la page {x} ?',opening:'Ouverture…',cancel:'D\'accord, je reste ici.',pickYN:'Dites oui ou non, s\'il vous plaît.'},
    es:{idle:'Toca el micrófono y habla',listening:'Escuchando…',thinking:'Pensando…',speaking:'Hablando… toca el círculo para interrumpir',on:'Micrófono activado',paused:'Micrófono en pausa',off:'Micrófono apagado',text:'Chat de texto',end:'Terminar',set:'⚙ Ajustes',setT:'Ajustes de voz',auto:'Seguir escuchando después de cada respuesta',rem:'Recordar esta conversación',spk:'Responder en voz alta',clr:'Borrar la memoria ahora',priv:'El reconocimiento de voz lo hace el servicio de voz de tu teléfono (normalmente Google). No grabamos tu voz. El micrófono solo está activo cuando se muestra "Micrófono activado".',ok:'Listo',yes:'Sí',no:'No',hello:'¡Hola! Soy tu profesor de IA. ¿Qué quieres aprender hoy?',blocked:'El micrófono está bloqueado. Permítelo en los ajustes del navegador.',nohear:'No te oí. Toca el micrófono para intentarlo de nuevo.',offline:'Sin internet. La voz necesita conexión.',netErr:'No se pudo acceder al servicio de voz. Toca el micrófono para reintentar.',wrong:'Algo salió mal. Inténtalo de nuevo.',cleared:'Memoria borrada.',sleep:'El micrófono está apagado. Tócalo cuando quieras hablar.',open:'¿Abrir la página {x}?',opening:'Abriendo…',cancel:'Vale, me quedo aquí.',pickYN:'Di sí o no, por favor.'},
    zh:{idle:'点击麦克风并说话',listening:'正在听…',thinking:'思考中…',speaking:'正在说话… 点击圆圈可打断',on:'麦克风已开启',paused:'麦克风已暂停',off:'麦克风已关闭',text:'文字聊天',end:'结束',set:'⚙ 设置',setT:'语音设置',auto:'每次回答后继续聆听',rem:'记住本次对话',spk:'朗读回答',clr:'立即清除记忆',priv:'语音转文字由手机的语音服务完成（通常是 Google）。我们不会录制你的声音。只有显示“麦克风已开启”时麦克风才在工作。',ok:'完成',yes:'是',no:'否',hello:'你好！我是你的 AI 老师。今天想学什么？',blocked:'麦克风被禁用。请在浏览器设置中允许。',nohear:'我没听到。点击麦克风重试。',offline:'没有网络。语音需要联网。',netErr:'无法连接语音服务。点击麦克风重试。',wrong:'出错了，请重试。',cleared:'记忆已清除。',sleep:'麦克风已关闭。想说话时请点击它。',open:'要打开{x}页面吗？',opening:'正在打开…',cancel:'好的，我留在这里。',pickYN:'请说“是”或“否”。'}
  };
  const L = k => (LOC[L0()] || LOC.en)[k] || LOC.en[k] || k;
  /* voice navigation: needs an opening verb + a page word, then asks Yes/No */
  const NAV = [
    {u:'skillstream-home.html', n:{en:'Home',ar:'الرئيسية',fr:'Accueil',es:'Inicio',zh:'主页'}, k:['home','الرئيسية','accueil','inicio','主页','首页']},
    {u:'skillstream-library.html', n:{en:'Library',ar:'المكتبة',fr:'Bibliothèque',es:'Biblioteca',zh:'图书馆'}, k:['library','المكتبة','bibliothèque','bibliotheque','biblioteca','图书馆']},
    {u:'skillstream-games.html', n:{en:'Games',ar:'الألعاب',fr:'Jeux',es:'Juegos',zh:'游戏'}, k:['games','game','الألعاب','jeux','juegos','游戏']},
    {u:'skillstream-profile.html', n:{en:'Profile',ar:'الملف الشخصي',fr:'Profil',es:'Perfil',zh:'个人资料'}, k:['profile','الملف','profil','perfil','个人资料']},
    {u:'skillstream-settings.html', n:{en:'Settings',ar:'الإعدادات',fr:'Réglages',es:'Ajustes',zh:'设置'}, k:['settings','الإعدادات','الاعدادات','réglages','paramètres','ajustes','设置']},
    {u:'skillstream-school-fees.html', n:{en:'Fees',ar:'الرسوم',fr:'Frais',es:'Cuotas',zh:'学费'}, k:['fees','الرسوم','frais','cuotas','学费']}
  ];
  const VERB = /(\bopen\b|go to|take me|افتح|اذهب|خذني|\bouvre|ouvrir|aller à|\bva à|\babre\b|abrir|ve a\b|llévame|打开|前往|去)/i;
  const YES = /(\byes\b|\byeah\b|\bok\b|\bsure\b|نعم|أجل|ايوه|أيوه|\boui\b|\bsí\b|\bsi\b|是|好|对)/i;
  const NO = /(\bno\b|\bnope\b|\bcancel\b|لا\b|\bnon\b|不|否)/i;
  const PK = 'lne_voice2';
  let prefs = {auto:true, rem:true, spk:true};
  try{ Object.assign(prefs, JSON.parse(localStorage.getItem(PK) || '{}')); }catch(e){}
  const savePrefs = () => { try{ localStorage.setItem(PK, JSON.stringify(prefs)); }catch(e){} };
  let cfg = null, built = false, rec = null, state = 'idle', token = 0, silence = 0, startLen = 0, pending = null, mode = 'ask';

  function paint(){
    const set = {vText2:'text', vEnd:'end', vSet:'set', vSetT:'setT', vSetA:'auto', vSetR:'rem', vSetS:'spk', vClr:'clr', vSetP:'priv', vSetOk:'ok', vYes:'yes', vNo:'no'};
    for(const id in set) $(id).textContent = L(set[id]);
    document.getElementById('voiceMode').dir = L0() === 'ar' ? 'rtl' : 'ltr';
    $('pAuto').checked = prefs.auto; $('pRem').checked = prefs.rem; $('pSpk').checked = prefs.spk;
  }
  function set(st, text){
    state = st; $('voiceMode').className = st + (pending ? ' conf' : '');
    $('vState').textContent = L(st);
    $('vPillT').textContent = st === 'listening' ? L('on') : (st === 'idle' ? L('off') : L('paused'));
    if(text != null) $('vText').textContent = text;
    $('vMic').textContent = st === 'listening' ? '⏹' : '🎤';
    $('vMic').setAttribute('aria-label', st === 'listening' ? 'Stop microphone' : 'Start microphone');
  }
  function stopSpeech(){ token++; try{ speechSynthesis.cancel(); }catch(e){} }
  function stopRec(){ const r = rec; rec = null; try{ if(r) r.abort ? r.abort() : r.stop(); }catch(e){} }
  function show(t){ return String(t||'').replace(/\*\*|__|`/g,'').replace(/^#+\s*/gm,'').trim(); }
  function clean(t){ return String(t||'').replace(/[*_#`>|-]+/g,' ').replace(/\s+/g,' ').trim(); }
  function showConfirm(on){ $('vConfirm').style.display = on ? 'flex' : 'none'; }
  function afterTalk(){
    if(prefs.auto && $('voiceMode').style.display === 'flex' && !pending){ listen(); }
    else if(pending){ listen('confirm'); }
    else set('idle');
  }
  function speak(text){
    const my = ++token;
    if(!canSpeak || !prefs.spk){ afterTalk(); return; }
    const parts = clean(text).slice(0, 2500).split(/(?<=[.!?؟。！？])\s+/);
    let i = 0;
    set('speaking');
    (function next(){
      if(my !== token) return;
      if(i >= parts.length){ afterTalk(); return; }
      const u = new SpeechSynthesisUtterance(parts[i++]); u.lang = lang(); u.rate = 0.95;
      u.onend = next; u.onerror = () => { if(my === token) afterTalk(); };
      speechSynthesis.speak(u);
    })();
  }
  function findNav(said){
    if(!VERB.test(said)) return null;
    const s = said.toLowerCase();
    return NAV.find(p => p.k.some(w => s.includes(w.toLowerCase()))) || null;
  }
  function askConfirm(p){
    pending = p;
    const q = L('open').replace('{x}', p.n[L0()] || p.n.en);
    set('idle', q); $('vText').textContent = q; showConfirm(true);
    speak(q);
  }
  function resolveConfirm(yes){
    const p = pending; pending = null; showConfirm(false);
    if(!p) return;
    if(yes){ set('idle', L('opening')); setTimeout(() => { location.href = p.u; }, 300); }
    else { set('idle', L('cancel')); }
  }
  async function handle(said){
    if(pending){
      if(YES.test(said) && !NO.test(said)) return resolveConfirm(true);
      if(NO.test(said)) return resolveConfirm(false);
      set('idle', L('pickYN')); speak(L('pickYN')); return;
    }
    const nav = findNav(said);
    if(nav){ $('vText').textContent = said; return askConfirm(nav); }
    set('thinking', said);
    let ans = null;
    try{ ans = await cfg.ask(said); }catch(e){ ans = null; }
    if(state !== 'thinking') return;
    if(ans && !/^Error:/.test(ans)){ $('vText').textContent = show(ans); speak(ans); }
    else { set('idle', L('wrong')); }
  }
  function listen(m){
    mode = m || 'ask';
    stopSpeech(); stopRec();
    if(!navigator.onLine){ set('idle', L('offline')); return; }
    const r = new SR(); r.lang = lang(); r.interimResults = false; r.maxAlternatives = 1; r.continuous = false;
    rec = r; let got = '';
    r.onresult = e => { got = ''; for(let k = 0; k < e.results.length; k++) got += e.results[k][0].transcript; got = got.trim(); };
    r.onerror = e => {
      if(rec !== r) return; rec = null;
      const er = e && e.error;
      if(er === 'not-allowed' || er === 'service-not-allowed'){ set('idle', L('blocked')); }
      else if(er === 'network'){ set('idle', L('netErr')); }
      else if(er === 'no-speech' || er === 'aborted'){ r._silent = true; }
      else set('idle', L('nohear'));
    };
    r.onend = () => {
      if(rec === r) rec = null;
      else if(!r._silent) return;
      if(state !== 'listening') return;
      if(got){ silence = 0; handle(got); return; }
      silence++;
      if(prefs.auto && silence < 2 && $('voiceMode').style.display === 'flex'){ listen(mode); }
      else { silence = 0; set('idle', L(prefs.auto ? 'sleep' : 'nohear')); }
    };
    try{ r.start(); set('listening'); }catch(e){ set('idle', L('wrong')); }
  }
  function open(){
    build(); paint(); startLen = cfg.histLen(); pending = null; silence = 0; showConfirm(false);
    $('voiceMode').style.display = 'flex'; document.body.classList.add('lne-voice'); set('idle', L('hello'));
  }
  function close(){
    stopSpeech(); stopRec(); pending = null; showConfirm(false); $('vSheet').style.display = 'none';
    if(!prefs.rem && cfg.histLen() > startLen) cfg.trim(startLen);
    state = 'idle'; $('voiceMode').style.display = 'none'; document.body.classList.remove('lne-voice'); try{ cfg.refresh && cfg.refresh(); }catch(e){}
  }
  function bind(){
  $('vEnd').onclick = close;
  $('vText2').onclick = () => { if(!prefs.rem){ /* keep what was said so the text chat can continue */ startLen = cfg.histLen(); } close(); };
  $('vMic').onclick = () => { if(state === 'listening'){ stopRec(); silence = 0; set('idle'); } else { silence = 0; listen(pending ? 'confirm' : 'ask'); } };
  $('vBot').onclick = () => { if(state === 'speaking'){ stopSpeech(); set('idle'); } };
  $('vYes').onclick = () => { stopSpeech(); stopRec(); resolveConfirm(true); };
  $('vNo').onclick = () => { stopSpeech(); stopRec(); resolveConfirm(false); };
  $('vSet').onclick = () => { if(state === 'listening'){ stopRec(); set('idle'); } $('vSheet').style.display = 'block'; };
  $('vSetOk').onclick = () => { $('vSheet').style.display = 'none'; };
  $('pAuto').onchange = e => { prefs.auto = e.target.checked; savePrefs(); };
  $('pRem').onchange = e => { prefs.rem = e.target.checked; savePrefs(); };
  $('pSpk').onchange = e => { prefs.spk = e.target.checked; savePrefs(); if(!prefs.spk && state === 'speaking'){ stopSpeech(); set('idle'); } };
  $('vClr').onclick = () => { cfg.clear(); startLen = 0; try{ cfg.refresh && cfg.refresh(); }catch(e){} $('vSheet').style.display = 'none'; set('idle', L('cleared')); };
  }
  function late(){
  document.addEventListener('visibilitychange', () => { if(document.hidden && $('voiceMode').style.display === 'flex'){ stopSpeech(); stopRec(); set('idle'); } });
  document.addEventListener('keydown', e => { if(e.key === 'Escape' && $('voiceMode').style.display === 'flex') close(); });
  }

  function build(){
    if(built) return; built = true;
    var st = document.createElement('style'); st.id = 'lneVoice2Css'; st.textContent = CSS; document.head.appendChild(st);
    var w = document.createElement('div'); w.innerHTML = HTML; document.body.appendChild(w.firstElementChild);
    bind(); late();
  }
  window.LNE_VOICE2.init = function(c){ cfg = c; };
  window.LNE_VOICE2.open = function(){ if(!cfg) return false; open(); return true; };
})();

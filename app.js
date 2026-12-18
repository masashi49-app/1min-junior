(() => {
  'use strict';
  const C = Junior, KEY = 'oneMinJunior.v1';
  const labels = ['運動','ピアノ','絵本'], emoji = ['💃','🎹','📚'];
  const $ = id => document.getElementById(id);
  const status = text => { $('status').textContent = text; };
  let state = C.empty(), blocked = false;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = C.validate(JSON.parse(raw));
  } catch {
    blocked = true;
    status('記録を読み込めませんでした。端末の保存設定を確認するか、JSONバックアップから復元してください。元の記録は上書きしていません。');
  }
  const PROFILE_KEY = 'oneMinJunior.profile.v1';
  let profile = {name:'',configured:false}, profileUnreadable = false;
  try {
    const stored = localStorage.getItem(PROFILE_KEY);
    if(stored) {
      const parsed = JSON.parse(stored);
      if(!parsed || typeof parsed.name !== 'string' || typeof parsed.configured !== 'boolean') throw Error('invalid profile');
      profile = {name:parsed.name.slice(0,20),configured:parsed.configured};
    }
  } catch { profileUnreadable=true; }
  let previousGiftCount = C.giftProgress(C.stats(state.records).total).unlocked;
  function saveProfile(name) {
    const next={name:name.trim().slice(0,20),configured:true};
    try {localStorage.setItem(PROFILE_KEY,JSON.stringify(next));profile=next;profileUnreadable=false;return true;}
    catch {$('name-error').textContent='名前を保存できませんでした。端末の保存設定を確認してね。';return false;}
  }
  function openName() {
    $('display-name').value=profile.name;$('name-error').textContent='';$('name-dialog').showModal();
  }
  $('name-button').addEventListener('click',openName);
  $('name-form').addEventListener('submit',e=>{
    e.preventDefault();
    if(saveProfile($('display-name').value)){$('name-dialog').close();render();}
  });
  $('skip-name').addEventListener('click',()=>{
    if(!profile.configured && !profileUnreadable && !saveProfile(''))return;
    $('name-dialog').close();
  });
  function showGift(index,celebrating=false) {
    if(index<0 || index>=C.giftProgress(C.stats(state.records).total).unlocked)return;
    const [title,message]=C.gifts[index];
    $('gift-days').textContent=celebrating ? `${(index+1)*10}日できたね！` : `${(index+1)*10}日のたからもの`;
    $('gift-title').textContent=title;$('gift-message').textContent=message;
    $('gift-art').innerHTML=C.giftArt(index);
    if(!$('gift-dialog').open)$('gift-dialog').showModal();
  }
  function renderGifts(total) {
    const progress=C.giftProgress(total);
    $('next-gift').textContent=total>=100 ? '10このたからものが集まったよ！' : `あと${progress.remaining}日でプレゼント 🎁`;
    $('gift-meter').value=total>=100?10:total%10;
    $('gift-meter').setAttribute('aria-valuetext',total>=100?'100日達成':`あと${progress.remaining}日`);
    $('gift-count').textContent=`${progress.unlocked} / 10`;
    $('gift-grid').replaceChildren();
    C.gifts.forEach(([title],i)=>{
      const unlocked=i<progress.unlocked,b=document.createElement('button');
      b.type='button';b.className='gift-tile';b.disabled=!unlocked;
      b.setAttribute('aria-label',unlocked?`${(i+1)*10}日 ${title}`:`${(i+1)*10}日で開くカード`);
      b.innerHTML=(unlocked?C.giftArt(i):'<span class="card-back" aria-hidden="true">✧</span>')+`<span class="gift-day">${(i+1)*10}日</span><span class="gift-label">${unlocked?title:'おたのしみ'}</span>`;
      b.addEventListener('click',()=>showGift(i));$('gift-grid').append(b);
    });
    if(progress.unlocked>previousGiftCount && !document.querySelector('dialog[open]'))showGift(progress.unlocked-1,true);
    previousGiftCount=progress.unlocked;
  }
  $('open-collection').addEventListener('click',()=>$('collection-dialog').showModal());
  let today = C.key(), displayed = C.date(today), editing = null, draft = null;
  displayed.setDate(1);
  function persist(next, restoring = false) {
    if (blocked && !restoring) { status('保存を再開するには、端末の保存設定を確認して再起動するか、JSONから復元してください。'); return false; }
    try { localStorage.setItem(KEY,JSON.stringify(next)); state = next; blocked = false; status(''); return true; }
    catch { status('保存できませんでした。変更は保存していません。端末の空き容量やブラウザの設定を確認してください。'); return false; }
  }
  function saveRecord(k, r) {
    if (k > C.key()) return false;
    const next = {...state,records:{...state.records}};
    if (C.count(r)) next.records[k] = {...r}; else delete next.records[k];
    return persist(next);
  }
  function mark(n) {
    if (n === 3) { const img = document.createElement('img'); img.src = './assets/tiara.png'; img.alt = 'ティアラ'; img.className = 'tiara'; return img; }
    const span = document.createElement('span'); span.textContent = ['', '⭐','🌸'][n] || ''; return span;
  }
  const pretty = k => `${C.date(k).getMonth()+1}月${C.date(k).getDate()}日（${'日月火水木金土'[C.date(k).getDay()]}）`;
  C.subjects.forEach((s,i) => {
    const b = document.createElement('button'); b.className='activity'; b.type='button'; b.dataset.subject=s;
    b.innerHTML=`<span class="emoji" aria-hidden="true">${emoji[i]}</span><span class="label">${labels[i]}</span><span class="check"></span>`;
    b.addEventListener('click', () => {
      const k = C.key(), r = {...C.blank(),...state.records[k]}; r[s] = !r[s];
      if (saveRecord(k,r)) render();
    });
    $('activities').append(b);
    const label = document.createElement('label');
    label.innerHTML=`<span aria-hidden="true">${emoji[i]}</span> ${labels[i]}<input type="checkbox" data-subject="${s}">`;
    label.querySelector('input').addEventListener('change', e => { draft[s] = e.target.checked; });
    $('edit-activities').append(label);
  });
  function render() {
    today = C.key();
    $('greeting').textContent=profile.name ? `${profile.name}さん、今日も1分から！` : '今日も、あなたのペースで。';
    $('name-button').textContent=profile.name ? '名前をかえる' : '名前をつける';
    $('today-label').textContent = `きょうは ${pretty(today)}`;
    const r = state.records[today] || C.blank(), n = C.count(r);
    document.querySelectorAll('.activity').forEach(b => {
      const done = r[b.dataset.subject]; b.setAttribute('aria-pressed',String(done));
      b.querySelector('.check').textContent = done ? '✓ できた！' : 'タップして記録';
    });
    const messages = ['すこしだけ、やってみよう。','ひとつできた！ 今日もはなまる。','ふたつできた！ いい感じ。','みっつできた！ 特別な一日。'];
    $('encouragement').replaceChildren();
    if (n) $('encouragement').append(mark(n));
    $('encouragement').append(document.createTextNode(messages[n]));
    const stats = C.stats(state.records,today);
    $('streak').textContent = stats.streak ? `${stats.streak}日つづいてる！` : '0日・今日の1分から！';
    $('total').innerHTML = `これまで <strong>${stats.total}日</strong> できたよ`;
    renderCalendar();
    renderGifts(stats.total);
  }
  function renderCalendar() {
    const y = displayed.getFullYear(), m = displayed.getMonth();
    $('month-title').textContent = `${y}年 ${m+1}月`;
    $('calendar').replaceChildren();
    C.monthCells(y,m).forEach(k => {
      if (!k) { const empty = document.createElement('div'); empty.setAttribute('aria-hidden','true'); $('calendar').append(empty); return; }
      const b = document.createElement('button'), n = C.count(state.records[k]);
      b.className = 'day' + (k===today ? ' today' : ''); b.type='button'; b.dataset.date=k;
      b.disabled = k > today;
      if (k===today) b.setAttribute('aria-current','date');
      b.setAttribute('aria-label',`${pretty(k)}、${n}項目できた${k > today ? '、未来の日付' : '、編集'}`);
      const number = document.createElement('span'); number.className='number'; number.textContent=String(C.date(k).getDate());
      const badge = document.createElement('span'); badge.className='mark'; badge.setAttribute('aria-hidden','true'); badge.append(mark(n));
      b.append(number,badge); b.addEventListener('click',()=>openEdit(k)); $('calendar').append(b);
    });
  }
  function openEdit(k) {
    if (k > C.key()) return;
    editing=k; draft={...C.blank(),...state.records[k]};
    $('edit-title').textContent=pretty(k);
    $('edit-activities').querySelectorAll('input').forEach(input => { input.checked=draft[input.dataset.subject]; });
    $('edit-dialog').showModal();
  }
  $('save-edit').addEventListener('click', () => {
    if (editing && saveRecord(editing,draft)) { $('edit-dialog').close(); render(); }
    else { $('edit-dialog').close(); }
  });
  $('edit-dialog').addEventListener('close', () => { editing=null; draft=null; });
  function changeMonth(delta) { displayed.setMonth(displayed.getMonth()+delta); renderCalendar(); }
  $('prev').addEventListener('click',()=>changeMonth(-1));
  $('next').addEventListener('click',()=>changeMonth(1));
  let touch=null;
  $('calendar-swipe').addEventListener('touchstart',e=>{ touch=e.touches.length===1 ? {x:e.touches[0].clientX,y:e.touches[0].clientY} : null; },{passive:true});
  $('calendar-swipe').addEventListener('touchend',e=>{
    if (!touch) return;
    const dx=e.changedTouches[0].clientX-touch.x,dy=e.changedTouches[0].clientY-touch.y; touch=null;
    if (Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.5) changeMonth(dx>0?-1:1);
  },{passive:true});
  $('calendar-swipe').addEventListener('touchcancel',()=>{touch=null;},{passive:true});
  async function exportFile(text,filename,type) {
    if (blocked) { status('記録を読み込めていないため、書き出しできません。'); return; }
    const file = new File([text],filename,{type});
    try {
      if (navigator.share && navigator.canShare?.({files:[file]})) {
        await navigator.share({files:[file],title:filename}); status('共有先で保存を確認してください。'); return;
      }
    } catch(e) { if(e.name==='AbortError') return; }
    const url = URL.createObjectURL(file), a = document.createElement('a'); a.href=url; a.download=filename;
    document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),60000);
    status('書き出しました。ダウンロード先を確認してください。');
  }
  $('backup').addEventListener('click',()=>exportFile(JSON.stringify({...state,exportedAt:new Date().toISOString()},null,2),`1min-junior-backup-${C.key()}.json`,'application/json'));
  $('csv').addEventListener('click',()=>exportFile(C.csv(state.records),`1min-junior-records-${C.key()}.csv`,'text/csv;charset=utf-8'));
  $('restore').addEventListener('click',()=>$('restore-file').click());
  $('restore-file').addEventListener('change',async e=>{
    const file=e.target.files[0]; e.target.value=''; if(!file)return;
    try {
      if(file.size>5*1024*1024) throw Error('ファイルが大きすぎます。5MB以下のJSONを選んでください。');
      const next=C.validate(JSON.parse(await file.text()));
      if(!confirm(`バックアップの${C.stats(next.records).total}日分の記録で、現在の記録を置き換えます。よろしいですか？\n必要なら先に今の記録をバックアップしてください。`))return;
      if(persist(next,true)){render();status('記録を復元しました。');}
    } catch(e){status(e instanceof SyntaxError ? 'JSONを読み込めませんでした。記録は変更していません。' : e.message);}
  });
  // Book photos have their own storage and backup, independent of daily checkmarks.
  if ('indexedDB' in window) initShelf();
  else $('shelf-note').textContent='この環境では表紙を保存できません。';
  function initShelf(){
    const modal=$('book-dialog'), note=$('shelf-note'), err=$('book-error');
    let db, books=[], current=null, cover='', serial=0;
    const actions=['new-book','books-in','books-out'];
    function busy(value){for(const id of actions)$(id).disabled=value;}
    busy(true);
    function fail(){note.textContent='本棚を開けませんでした。端末の保存設定を確認してください。';}
    let req;
    try{req=indexedDB.open('oneMinJunior.books.v1',1);}catch{fail();return;}
    req.onupgradeneeded=()=>req.result.createObjectStore('books',{keyPath:'id'});
    req.onerror=fail;
    req.onsuccess=async()=>{
      db=req.result;
      db.onversionchange=()=>db.close();
      try{await refresh();busy(false);}catch{fail();}
    };
    function run(mode,fn){
      return new Promise((resolve,reject)=>{
        const tx=db.transaction('books',mode);
        let request;
        tx.oncomplete=()=>resolve(request?.result);
        tx.onabort=()=>reject(tx.error);
        try{request=fn(tx.objectStore('books'));}catch(e){tx.abort();reject(e);}
      });
    }
    const format=k=>k.replaceAll('-','/');
    async function refresh(){
      books=await run('readonly',s=>s.getAll());
      books.sort((a,b)=>b.day.localeCompare(a.day)||b.id.localeCompare(a.id));
      $('volume').textContent=books.length+'冊';
      const rows=$('rows');rows.replaceChildren();
      let row;
      for(let i=0;i<Math.max(books.length,1);i++){
        if(i%3===0){row=document.createElement('div');row.className='plank';rows.append(row);}
        const book=books[i];
        if(!book){row.innerHTML='<p>読み終わった本の表紙を<br>ここにならべよう。</p>';break;}
        const b=document.createElement('button'),img=document.createElement('img'),date=document.createElement('time');
        b.className='spine';img.src=book.cover;img.alt=book.title||'本の表紙';img.loading='lazy';
        date.dateTime=book.day;date.textContent=format(book.day);
        b.setAttribute('aria-label',img.alt+'、'+date.textContent+'に読み終わった本を編集');
        b.append(img,date);b.onclick=()=>edit(book);row.append(b);
      }
    }
    function edit(book){
      current=book;cover=book?.cover||'';serial++;
      $('book-name').value=book?.title||'';
      $('finished').max=C.key();$('finished').value=book?.day||C.key();
      $('preview').hidden=!cover;if(cover)$('preview').src=cover;
      $('remove-book').hidden=!book;$('keep').textContent=book?'保存する':'本棚におく';
      $('keep').disabled=false;err.textContent=note.textContent='';modal.showModal();
    }
    $('new-book').onclick=()=>edit(null);
    $('dismiss').onclick=()=>modal.close();
    $('choose').onclick=()=>$('photo').click();
    $('photo').onchange=async e=>{
      const file=e.target.files[0];e.target.value='';if(!file)return;
      const token=++serial,url=URL.createObjectURL(file);
      $('keep').disabled=true;err.textContent='表紙を準備しています…';
      try{
        const img=new Image();img.src=url;await img.decode();
        if(token!==serial)return;
        const c=document.createElement('canvas'),scale=Math.min(1,640/Math.max(img.naturalWidth,img.naturalHeight));
        c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale));
        const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
        const jpeg=c.toDataURL('image/jpeg',.8);
        if(!jpeg.startsWith('data:image/jpeg;base64,'))throw Error();
        cover=jpeg;$('preview').src=cover;$('preview').hidden=false;err.textContent='';
      }catch{if(token===serial)err.textContent='写真を読み込めませんでした。別の写真を選んでね。';}
      finally{URL.revokeObjectURL(url);if(token===serial)$('keep').disabled=false;}
    };
    async function commit(fn){
      $('keep').disabled=$('remove-book').disabled=true;
      try{await run('readwrite',fn);modal.close();await refresh();}
      catch{err.textContent='保存できませんでした。空き容量を確認してね。';}
      finally{$('keep').disabled=$('remove-book').disabled=false;}
    }
    $('book-form').onsubmit=e=>{
      e.preventDefault();if($('keep').disabled)return;
      const day=$('finished').value;
      if(!C.valid(day)||day>C.key()){err.textContent='今日か、それより前の日を選んでね。';return;}
      const title=$('book-name').value.trim();
      if(!cover){err.textContent='表紙の写真を選んでね。';return;}
      const id=current?.id||Date.now()+'-'+Math.random().toString(36).slice(2);
      commit(s=>s.put({id,day,title,cover}));
    };
    $('remove-book').onclick=()=>{if(current&&confirm('この本を本棚からはずしますか？　毎日の記録は残ります。'))commit(s=>s.delete(current.id));};
    $('books-out').onclick=()=>exportFile(JSON.stringify({app:'1min-junior-books',version:1,books}),'1min-junior-books-'+C.key()+'.json','application/json');
    $('books-in').onclick=()=>$('shelf-file').click();
    $('shelf-file').onchange=async e=>{
      const file=e.target.files[0];e.target.value='';if(!file)return;
      try{
        const data=JSON.parse(await file.text());
        if(data.app!=='1min-junior-books'||data.version!==1||!Array.isArray(data.books))throw Error();
        const ids=new Set(),list=[];
        for(const {id,title,day,cover} of data.books){
          if(typeof id!=='string'||!id||ids.has(id)||typeof title!=='string'||title.length>80||typeof day!=='string'||!C.valid(day)||day>C.key()||typeof cover!=='string'||!/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/.test(cover))throw Error();
          const img=new Image();img.src=cover;await img.decode();
          if(Math.max(img.naturalWidth,img.naturalHeight)>640)throw Error();
          ids.add(id);list.push({id,title,day,cover});
        }
        if(!confirm('本棚の'+books.length+'冊をバックアップの'+list.length+'冊に置きかえますか？　毎日の記録は変わりません。'))return;
        await run('readwrite',s=>{s.clear();for(const book of list)s.add(book);});await refresh();status('本棚を復元しました。');
      }catch{status('本棚を復元できませんでした。本棚用のJSONと空き容量を確認してください。');}
    };
  }
  function refreshDate(){ if(today!==C.key()){ displayed=C.date(C.key()); displayed.setDate(1); if($('edit-dialog').open)$('edit-dialog').close(); render(); } }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDate();});
  window.addEventListener('focus',refreshDate);setInterval(refreshDate,30000);
  window.addEventListener('storage',e=>{
    if(e.key===PROFILE_KEY){try{const p=e.newValue?JSON.parse(e.newValue):{name:'',configured:false};if(typeof p.name==='string' && typeof p.configured==='boolean'){profile={name:p.name.slice(0,20),configured:p.configured};render();}}catch{}return;}
    if(e.key!==KEY)return;
    try{state=e.newValue?C.validate(JSON.parse(e.newValue)):C.empty();blocked=false;if($('edit-dialog').open)$('edit-dialog').close();render();}catch{blocked=true;status('別の画面の記録を読み込めません。再起動してください。');}
  });
  render();
  if(!profile.configured && !profileUnreadable && !blocked)openName();
  if('serviceWorker' in navigator) navigator.serviceWorker.register('./service-worker.js',{scope:'./'}).catch(()=>status('オフラインの準備ができませんでした。オンラインで開き直してください。'));
})();

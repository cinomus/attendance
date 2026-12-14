(function () {
  "use strict";

  var KEY="attendance_v1",S={classes:{},marks:{}};
  try{var raw=localStorage.getItem(KEY);if(raw)S=JSON.parse(raw)}catch(e){}
  if(!S.classes)S.classes={};if(!S.marks)S.marks={};
  var cur=S.last||"";
  function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
  function today(){var d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
  var $=function(i){return document.getElementById(i)};
  $("date").value=today();
  function mk(){return cur+"|"+$("date").value}
  function drawClasses(){
    var names=Object.keys(S.classes);
    if(!names.length){S.classes["Мой класс"]=[];names=["Мой класс"];save()}
    if(!S.classes[cur])cur=names[0];
    $("cls").innerHTML=names.map(function(n){return '<option>'+esc(n)+'</option>'}).join("");
    $("cls").value=cur;S.last=cur;save();
  }
  function esc(t){return String(t).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
  function searchNorm(s){return String(s).replace(/\u00A0/g," ").trim().toLowerCase().replace(/ё/g,"е")}
  function draw(){
    drawClsList();
    var list=S.classes[cur]||[],m=S.marks[mk()]||{},p=0,a=0,q=searchNorm($("search").value),html="";
    if(sortList(list))save();
    for(var i=0;i<list.length;i++){
      var n=list[i],v=m[n];if(v==1)p++;if(v==2)a++;
      if(q&&searchNorm(n).indexOf(q)<0)continue;
      html+='<tr><td class="n"><button type="button" class="stname" data-e="'+i+'" aria-label="Изменить ученика '+esc(n)+'">'+esc(n)+'<span class="editicon" aria-hidden="true">✎</span></button></td><td class="s '+(v==1?'p':v==2?'a':'')+'" data-i="'+i+'"><span class="mk">'+(v==1?'+':v==2?'н':'')+'</span></td><td class="x'+(pend===String(i)?' c':'')+'" data-d="'+i+'">'+(pend===String(i)?'Удалить?':'✕')+'</td></tr>';
    }
    $("rows").innerHTML=list.length?(html||'<tr><td class="empty" colspan="3">По запросу никого не найдено</td></tr>'):'<tr><td class="empty" colspan="3">Добавьте учеников ниже</td></tr>';
    $("sum").innerHTML='<span>Приехали: <b>'+p+'</b></span><span>Оповестили: <b>'+a+'</b></span><span>Нет отметки: <b>'+(list.length-p-a)+'</b></span>';
  }
  function setMark(name,v){
    var k=mk();S.marks[k]=S.marks[k]||{};
    if(v==0)delete S.marks[k][name];else S.marks[k][name]=v;
    save();draw();
  }
  var timer=null,tapI=null,pend=null;
  function editDialog(title,old,onSave){
    var o=document.createElement("div");o.className="ov";
    o.innerHTML='<div class="ovc"><div>'+esc(title)+'</div><input type="text" aria-label="'+esc(title)+'"><div class="editerr" role="alert"></div><div class="editactions"><button type="button" class="g" data-cancel>Отмена</button><button type="button" data-save>Сохранить</button></div></div>';
    var input=o.querySelector("input"),err=o.querySelector(".editerr");
    input.value=old;
    function close(){o.remove()}
    function submit(){
      var result=onSave(input.value.trim());
      if(result){err.textContent=result;return}
      close();
    }
    o.querySelector("[data-save]").onclick=submit;
    o.querySelector("[data-cancel]").onclick=close;
    o.addEventListener("click",function(e){if(e.target===o)close()});
    input.onkeydown=function(e){if(e.key==="Enter")submit();if(e.key==="Escape")close()};
    document.body.appendChild(o);input.focus();input.select();
  }
  function renameSt(i){
    var list=S.classes[cur],old=list&&list[i];if(!old)return;
    editDialog("Изменить ученика",old,function(v){
      if(!v)return "Введите имя ученика";
      if(v===old)return;
      if(list.some(function(n,j){return j!==i&&n===v}))return "Такой ученик уже есть";
      list[i]=v;
      Object.keys(S.marks).forEach(function(k){
        if(k.indexOf(cur+"|")!==0)return;
        var m=S.marks[k];
        if(Object.prototype.hasOwnProperty.call(m,old)){
          if(!Object.prototype.hasOwnProperty.call(m,v))m[v]=m[old];
          delete m[old];
        }
      });
      pend=null;save();draw();
    });
  }
  document.addEventListener("dblclick",function(e){e.preventDefault()});
  $("rows").addEventListener("click",function(e){
    var edit=e.target.closest("[data-e]");if(edit){renameSt(+edit.getAttribute("data-e"));return}
    var del=e.target.closest("[data-d]");
    if(del){var d=del.getAttribute("data-d");if(pend===d){S.classes[cur].splice(+d,1);pend=null;save();draw()}else{pend=d;draw();setTimeout(function(){if(pend===d){pend=null;draw()}},3000)}return}pend=null;
    var cell=e.target.closest("[data-i]");if(!cell)return;var i=cell.getAttribute("data-i");
    var name=S.classes[cur][+i];
    if(timer&&tapI===i){clearTimeout(timer);timer=null;setMark(name,2);return}
    if(timer){clearTimeout(timer);timer=null}
    tapI=i;
    var m=S.marks[mk()]||{},v=m[name]||0;
    setMark(name,v==1?2:v==2?0:1);
    timer=setTimeout(function(){timer=null},280);
  });
  $("cls").onchange=function(){cur=this.value;S.last=cur;save();draw()};
  $("date").onchange=draw;
  $("search").addEventListener("input",draw);
  function normName(s){return String(s).replace(/\u00A0/g," ").replace(/[\u200B\uFEFF]/g,"").replace(/[.!?…]+$/g,"").trim().toLowerCase()}
  function byName(a,b){return String(a).localeCompare(b,"ru",{sensitivity:"base"})}
  function sortList(list){
    if(!list||list.length<2)return false;
    var prev=list.slice();
    list.sort(byName);
    for(var i=0;i<list.length;i++)if(list[i]!==prev[i])return true;
    return false;
  }
  function addSt(){
    var v=$("newst").value.trim();if(!v)return;var cw=null;Object.keys(LOVE.codes).forEach(function(k){if(normName(k)===normName(v))cw=LOVE.codes[k]});if(cw){$("newst").value="";var note=Array.isArray(cw)?cw[1]:null;egg("code",Array.isArray(cw)?cw[0]:cw,true,note,!!note);return}
    var l=S.classes[cur];if(l.indexOf(v)<0)l.push(v);
    $("newst").value="";$("search").value="";save();draw();
  }
  $("addst").onclick=addSt;
  $("newst").onkeydown=function(e){if(e.key==="Enter")addSt()};
  $("addcls").onclick=function(){
    var v=$("newcls").value.trim();if(!v)return;
    if(!S.classes[v])S.classes[v]=[];
    cur=v;$("newcls").value="";save();drawClasses();draw();
  };
  var pendC=null;
  function renameClass(old){
    editDialog("Изменить класс",old,function(v){
      if(!v)return "Введите название класса";
      if(v===old)return;
      if(S.classes[v])return "Такой класс уже есть";
      var classes={};Object.keys(S.classes).forEach(function(n){classes[n===old?v:n]=S.classes[n]});S.classes=classes;
      var marks={};Object.keys(S.marks).forEach(function(k){
        var nk=k.indexOf(old+"|")===0?v+"|"+k.slice(old.length+1):k;
        marks[nk]=S.marks[k];
      });S.marks=marks;
      if(cur===old)cur=v;
      pendC=null;save();drawClasses();draw();
    });
  }
  function drawClsList(){
    $("clslist").innerHTML=Object.keys(S.classes).map(function(n){
      var c=S.classes[n].length,on=n===cur,p=pendC===n;
      return '<div class="cr'+(on?' on':'')+'" data-n="'+esc(n)+'"><span class="cn">'+esc(n)+' <i>'+c+' уч.</i></span><button class="g cd" data-e="1" aria-label="Переименовать класс '+esc(n)+'">Изменить</button><button class="g cd'+(p?' c':'')+'" data-x="1">'+(p?'Удалить «'+esc(n)+'»?':'Удалить')+'</button></div>';
    }).join("");
  }
  $("clslist").addEventListener("click",function(e){
    var row=e.target.closest(".cr");if(!row)return;
    var n=row.getAttribute("data-n");
    if(e.target.getAttribute("data-e")){renameClass(n);return}
    if(e.target.getAttribute("data-x")){
      if(pendC===n){
        delete S.classes[n];
        Object.keys(S.marks).forEach(function(k){if(k.indexOf(n+"|")===0)delete S.marks[k]});
        pendC=null;if(cur===n)cur="";save();drawClasses();draw();
      }else{
        pendC=n;drawClsList();
        setTimeout(function(){if(pendC===n){pendC=null;drawClsList()}},3000);
      }
      return;
    }
    pendC=null;cur=n;drawClasses();draw();
  });
  function msg(t){$("bkm").textContent=t}
  $("bksave").onclick=async function(){
    var name="poseshchaemost-"+today()+".json";
    var text=JSON.stringify({v:1,classes:S.classes,marks:S.marks});
    try{
      var file=new File([text],name,{type:"application/json"});
      if(navigator.canShare&&navigator.canShare({files:[file]})){
        await navigator.share({files:[file],title:name});msg("Файл отправлен");return;
      }
    }catch(e){if(e&&e.name==="AbortError"){msg("Отменено");return}}
    try{
      var a=document.createElement("a");
      a.href=URL.createObjectURL(new Blob([text],{type:"application/json"}));
      a.download=name;document.body.appendChild(a);a.click();
      setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1000);
      msg("Файл сохранён (проверьте загрузки)");
    }catch(e){msg("Не удалось сохранить")}
  };
  $("bkload").onchange=function(){
    var inp=this,f=inp.files[0];if(!f)return;
    var r=new FileReader();
    r.onload=function(){
      try{var d=JSON.parse(r.result);if(!d.classes||typeof d.classes!=="object")throw 0;
        var added=0;Object.keys(d.classes).forEach(function(c){var l=Array.isArray(d.classes[c])?d.classes[c]:[];if(!S.classes[c]){S.classes[c]=[];added++}l.forEach(function(n){if(S.classes[c].indexOf(n)<0)S.classes[c].push(n)})});var dm=d.marks||{};Object.keys(dm).forEach(function(k){var t=S.marks[k]=S.marks[k]||{};Object.keys(dm[k]).forEach(function(n){if(!(n in t))t[n]=dm[k][n]})});save();drawClasses();draw();msg("Данные добавлены из файла. Новых классов: "+added)}
      catch(e){msg("Файл не подходит")}
      inp.value="";
    };
    r.readAsText(f);
  };
  /* ===== Тёплые сюрпризы: тексты можно менять здесь ===== */
  var LOVE={
    sign:"Сделано с заботой 💛",
    secret:"Ты делаешь очень важное дело, и это не остаётся незамеченным 💛",
    codes:{"секрет":["Ты замечательная 💛","Это был самый сложный секрет. Ты выиграла букет цветов и поход в ресторан 💐"]},
    dates:{},
    fri:["Пятница! Неделя была длинной, а ты её выдержала 🎉","Ещё один тяжёлый день позади. Ты справилась 💪","Пятница. Отдых сегодня точно заслужен ☕️"],
    eve:["Рабочий день закончился. Можно отпустить этот день 🌙","На сегодня достаточно. Ты сделала много 💛","Хорошего вечера. Пусть он будет только твоим ✨"],
    day:["Ты сегодня уже сделала больше, чем замечаешь сама 💛","Столько дел, и ты всё равно замечаешь каждого 🌷","Даже обычный день с тобой становится теплее ☀️","Рядом с тобой сразу спокойнее ☺️","Тобой легко восхищаться, даже после долгого дня ✨","Ты умеешь делать обычное особенным\u00A0✨","Такая работа выматывает. Ты с ней справляешься прекрасно 💪","Можно выдохнуть. Ты и так уже молодец 🌿","От тебя хочется улыбаться. Само как-то получается 😊","О тебе думают с теплом. Прямо сейчас 💛","Иногда секрет прячется среди новых учеников 🤫"],
    nag:["Всё уже готово. Не нажимай ещё раз","Серьёзно: ещё одно нажатие ни к чему","Лучше остановись и больше не нажимай","Последний раз прошу — не нажимай"],
    prize:"Ты выиграла Kinder Bueno 🍫",
    prizeNote:"(к кому обратиться за наградой ты знаешь ☺️)"
  };
  var MORNING=[
    "Пусть это утро станет началом хорошего и не слишком сложного дня ☀️",
    "Доброе утро. Пусть даже привычные моменты сегодня приносят радость 🌷",
    "Доброе утро. Пусть день начнётся без спешки и лишних тревог 💛",
    "Пусть тебя окружает забота так же, как ты заботишься о других ✨",
    "Ты справляешься лучше, чем иногда кажется. Хорошего утра 💛",
    "Доброе утро. Пусть сегодня найдётся время для чего-то приятного лично для тебя 🌞",
    "С новым днём. Береги себя и не забывай о маленьких паузах ☕️",
    "Пусть сегодня ученики радуют, дела решаются, а время для себя остаётся 🌼",
    "Доброе утро. Твоё тепло и забота значат больше, чем ты думаешь 💛",
    "Хорошего утра. Пусть день пройдёт легко и порадует тебя улыбками 😊",
    "С добрым утром. Пусть сегодня случится что-то, что согреет тебя 🌸",
    "Ты мне очень сильно нравишься 🤫"
  ];
  var EGGS=["ttl","sum","code","off","sel","swl","swp"];
  function foundN(){var f=S.found||{};return EGGS.reduce(function(n,k){return n+(k==="off"?(f.off||S.kb?1:0):(f[k]?1:0))},0)}
  function drawFound(){var el=$("found");if(el)el.textContent="Секретики: "+foundN()+" из "+EGGS.length}
  function markFound(k){S.found=S.found||{};if(S.found[k])return;S.found[k]=1;save();drawFound()}
  function seenEgg(k){var f=S.found||{};return k==="off"?(f.off||S.kb):!!f[k]}
  function egg(k,t,stay,sub,wrap){if(seenEgg(k))return;overlay(t,stay,sub,wrap);markFound(k)}
  function overlay(t,stay,sub,wrap){
    var o=document.createElement("div");o.className="ov";
    o.innerHTML='<div class="ovc">'+esc(t)+(sub?'<small'+(wrap?' class="wrap"':'')+'>'+esc(sub)+'</small>':'')+'</div>';
    o.onclick=function(){o.remove()};
    document.body.appendChild(o);
    if(!stay)setTimeout(function(){o.remove()},9000);
  }
  var tp=[];
  $("sum").addEventListener("click",function(){
    var n=Date.now();tp=tp.filter(function(t){return n-t<2000});tp.push(n);
    if(tp.length>=5){tp=[];egg("sum",LOVE.secret)}
  });
  var lp=null;
  ["touchstart","mousedown"].forEach(function(ev){$("ttl").addEventListener(ev,function(){
    clearTimeout(lp);lp=setTimeout(function(){
      var notes=[LOVE.sign].concat(LOVE.day);
      egg("ttl",notes[Math.floor(Math.random()*notes.length)]);
    },700);
  })});
  ["touchend","touchcancel","touchmove","mouseup","mouseleave"].forEach(function(ev){$("ttl").addEventListener(ev,function(){clearTimeout(lp)})});
  var tlX=0,tlY=0,tl=0;
  $("ttl").addEventListener("touchstart",function(e){
    if(e.touches.length!==1)return;
    tlX=e.touches[0].clientX;tlY=e.touches[0].clientY;tl=1;
  },{passive:true});
  $("ttl").addEventListener("touchend",function(e){
    if(!tl||!e.changedTouches.length)return;
    var t=e.changedTouches[0],dx=t.clientX-tlX,dy=t.clientY-tlY;tl=0;
    if(dx<-72&&Math.abs(dy)<36)egg("swl","Ой, а что это ты делаешь? Решила все секретики найти? 😏");
  },{passive:true});
  var swX=0,swY=0,swN=null;
  $("rows").addEventListener("touchstart",function(e){
    var n=e.target.closest&&e.target.closest("td.n");
    if(!n||e.touches.length!==1){swN=null;return}
    swX=e.touches[0].clientX;swY=e.touches[0].clientY;swN=n;
  },{passive:true});
  $("rows").addEventListener("touchend",function(e){
    if(!swN||!e.changedTouches.length)return;
    var t=e.changedTouches[0],dx=t.clientX-swX,dy=t.clientY-swY;swN=null;
    if(dx>72&&Math.abs(dy)<36)egg("swp","Все любят, когда их гладят 🐱");
  },{passive:true});
  var ghost=$("ghost");
  function bindGhost(){
    if(!ghost)return;
    ghost.onclick=function(){
      if(!ghost.classList.contains("on"))return;
      egg("sel","Вот ты и нашла то, чего не было видно 💛");
      dropGhost();
    };
  }
  function dropGhost(){if(!ghost)return;ghost.remove();ghost=null}
  function showGhost(){
    if(ghost)return;
    ghost=document.createElement("div");
    ghost.className="ghost";ghost.id="ghost";
    ghost.textContent="ты всё-таки заглянула сюда";
    document.querySelector(".hint").insertAdjacentElement("afterend",ghost);
    bindGhost();
  }
  if(S.found&&S.found.sel)dropGhost();else bindGhost();
  document.addEventListener("selectionchange",function(){
    if(!ghost||ghost.classList.contains("on"))return;
    var sel=window.getSelection();
    if(!sel||sel.isCollapsed||!sel.rangeCount)return;
    if(ghost.contains(sel.anchorNode)||ghost.contains(sel.focusNode))ghost.classList.add("on");
  });
  var rst=null,rstX=0,rstY=0;
  function resetEggs(){
    S.found={};S.kb=0;offStep=0;offLock=false;save();drawFound();showGhost();
    if(offBase)offStatus(offBase,offOk);
    overlay("Секретики сброшены");
  }
  function rstMove(e){if(rst&&(Math.abs(e.clientX-rstX)>28||Math.abs(e.clientY-rstY)>28))stopRst()}
  function rstTouch(e){if(!rst||!e.touches.length)return;var t=e.touches[0];if(Math.abs(t.clientX-rstX)>28||Math.abs(t.clientY-rstY)>28)stopRst()}
  function clearRst(){
    document.removeEventListener("mousemove",rstMove);
    document.removeEventListener("touchmove",rstTouch);
    document.removeEventListener("mouseup",stopRst);
    document.removeEventListener("touchend",stopRst);
    document.removeEventListener("touchcancel",stopRst);
  }
  function armRst(x,y){
    stopRst();rstX=x;rstY=y;
    rst=setTimeout(function(){clearRst();rst=null;resetEggs()},10000);
    document.addEventListener("mousemove",rstMove);
    document.addEventListener("touchmove",rstTouch,{passive:true});
    document.addEventListener("mouseup",stopRst);
    document.addEventListener("touchend",stopRst);
    document.addEventListener("touchcancel",stopRst);
  }
  function stopRst(){clearTimeout(rst);rst=null;clearRst()}
  $("found").addEventListener("touchstart",function(e){
    if(e.touches.length!==1)return;
    e.preventDefault();
    armRst(e.touches[0].clientX,e.touches[0].clientY);
  },{passive:false});
  $("found").addEventListener("mousedown",function(e){if(e.button===0)armRst(e.clientX,e.clientY)});
  $("found").addEventListener("contextmenu",function(e){e.preventDefault()});
  function dailyPhrase(){
    var d=new Date(),k=today(),h=d.getHours();
    if(S.ph===k||h<6||h>=12)return;
    var pool=MORNING;
    var t=pool[Math.floor(d.getTime()/864e5)%pool.length];
    var el=$("ph");el.textContent=t;el.hidden=false;
    S.ph=k;save();
    el.onclick=function(){el.hidden=true};
  }
  dailyPhrase();
  drawClasses();draw();
  var offBase="",offOk=false,offStep=0,offLock=false;
  function offStatus(t,ok){
    offBase=t;offOk=!!ok;
    if(offLock)return;
    var o=$("off");
    o.textContent=t;
    o.style.color=ok?"var(--ok)":"var(--mut)";
    document.querySelector(".side").style.cursor=(ok&&!S.kb)?"pointer":"default";
  }
  document.querySelector(".side").onclick=function(){
    if(S.kb||!offOk)return;
    var o=$("off");
    if(offStep<4){
      offLock=true;
      o.textContent=LOVE.nag[offStep];
      o.style.color="var(--ab)";
      offStep++;
      return;
    }
    egg("off",LOVE.prize,true,LOVE.prizeNote);
    S.kb=1;save();
    offLock=false;offStatus(offBase,offOk);
  };
  drawFound();
  if("serviceWorker"in navigator){
    var had=!!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange",function(){if(had){had=false;location.reload()}});
    navigator.serviceWorker.register("sw.js").then(function(){return navigator.serviceWorker.ready}).then(function(){
      setTimeout(function(){
        caches.match("index.html",{ignoreSearch:true}).then(function(r){
          offStatus(r?"Офлайн-режим: готов ✓":"Офлайн-режим: не готов. Откройте приложение при включённом интернете",!!r);
        });
      },1500);
    }).catch(function(){offStatus("Офлайн-режим недоступен в этом браузере",false)});
  }else offStatus("Офлайн-режим недоступен в этом браузере",false);
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
})();

"use strict";
/* ============================================================
   阿花日语 · 闯关引擎（五十音 + N5 汉字 Quiz）
   数据：game-data.js (window.GAME_DATA)；音频：audio-kana.js / audio-n5.js
   （window.PACK_AUDIO，text -> data URI，懒加载；缺文件时降级 speechSynthesis）
   进度：localStorage，与登录密码尾号绑定。
   ============================================================ */
(function(){
var D = window.GAME_DATA || {gojuon:null, n5:[]};

/* ---------------- audio ---------------- */
var curAudio = null, packLoaded = {};
function ensurePack(zone){
  if(packLoaded[zone]) return;
  packLoaded[zone] = true;
  var s = document.createElement("script");
  s.src = zone === "n5" ? "audio-n5.js" : "audio-kana.js";
  s.async = true;
  document.body.appendChild(s);
}
function speakFallback(text){
  try{
    var u = new SpeechSynthesisUtterance(text);
    u.lang = "ja-JP"; u.rate = 0.82;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }catch(e){}
}
function playJP(text){
  if(!text) return;
  var src = (window.PACK_AUDIO || {})[text];
  if(src){
    try{
      if(curAudio){ curAudio.pause(); curAudio.currentTime = 0; }
      curAudio = new Audio(src);
      var p = curAudio.play();
      if(p && p.catch) p.catch(function(){ speakFallback(text); });
      return;
    }catch(e){}
  }
  speakFallback(text);
}
window.playJP = playJP;

/* ---------------- progress ---------------- */
function progKey(){ return "hana_game_v1_" + (window.PACK_LAST4 || "anon"); }
function loadProg(){ try{ return JSON.parse(localStorage.getItem(progKey())) || {}; }catch(e){ return {}; } }
function saveProg(p){ try{ localStorage.setItem(progKey(), JSON.stringify(p)); }catch(e){} }
function zoneProg(zone){ var p = loadProg(); return p[zone] || {}; }
function setStars(zone, lv, stars){
  var p = loadProg(); if(!p[zone]) p[zone] = {};
  if(!p[zone][lv] || p[zone][lv] < stars) p[zone][lv] = stars;
  saveProg(p);
}

/* ---------------- helpers ---------------- */
function $(id){ return document.getElementById(id); }
function shuffle(a){ a = a.slice(); for(var i=a.length-1;i>0;i--){ var j = Math.floor(Math.random()*(i+1)); var t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
function sample(a, n){ return shuffle(a).slice(0, Math.min(n, a.length)); }
function esc(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;"); }
function rubyHtml(segs){
  return segs.map(function(s){
    return s.r ? "<ruby>"+esc(s.t)+"<rt>"+esc(s.r)+"</rt></ruby>" : esc(s.t);
  }).join("");
}
function starsStr(n){ var s=""; for(var i=0;i<3;i++) s += i<n ? "★" : "☆"; return s; }

/* ---------------- data pools ---------------- */
var romajiOf = {};   // kana char -> romaji
var allKanaH = [], allKanaK = [];
(function buildPools(){
  if(!D.gojuon) return;
  D.gojuon.rows.forEach(function(row){ row.items.forEach(function(it){
    romajiOf[it.h] = it.r; romajiOf[it.k] = it.r;
    allKanaH.push({disp:it.h, romaji:it.r, audio:it.h, ex:it.ex, exCn:it.exCn, mate:it.k});
    allKanaK.push({disp:it.k, romaji:it.r, audio:it.k, ex:it.ex, exCn:it.exCn, mate:it.h});
  });});
  D.gojuon.dakuten.forEach(function(row){ row.items.forEach(function(it){
    romajiOf[it.h] = it.r; romajiOf[it.k] = it.r;
  });});
  D.gojuon.yoon.forEach(function(row){ row.items.forEach(function(it){
    romajiOf[it.h] = it.r; romajiOf[it.k] = it.r;
  });});
})();
function kanaItems(rowNames, script){
  var out = [];
  D.gojuon.rows.forEach(function(row){
    if(rowNames.indexOf(row.name) < 0) return;
    row.items.forEach(function(it){
      out.push(script === "k"
        ? {disp:it.k, romaji:it.r, audio:it.k, ex:it.ex, exCn:it.exCn, mate:it.h}
        : {disp:it.h, romaji:it.r, audio:it.h, ex:it.ex, exCn:it.exCn, mate:it.k});
    });
  });
  return out;
}
function dakutenItems(){
  var out = [];
  D.gojuon.dakuten.forEach(function(row){ row.items.forEach(function(it){
    out.push({disp:it.h, romaji:it.r, audio:it.h, group:row.name});
  });});
  return out;
}
function yoonItems(){
  var out = [];
  D.gojuon.yoon.forEach(function(row){ row.items.forEach(function(it){
    out.push({disp:it.h, romaji:it.r, audio:it.h, group:"拗音 "+row.base});
  });});
  return out;
}
function confusableItems(){
  var out = [];
  D.gojuon.confusables.forEach(function(g){
    g.chars.forEach(function(ch){
      out.push({disp:ch, romaji:romajiOf[ch] || "", audio:ch, group:g, pool:g.chars});
    });
  });
  return out;
}
function loanItems(){
  return D.gojuon.loanwords.map(function(w){
    return {disp:w.w, audio:w.w, cn:w.cn, isWord:true};
  });
}

/* ---------------- level definitions ---------------- */
function gojuonLevels(){
  return [
    {id:1, title:"あ行・か行", sub:"入门关", items:function(){ return kanaItems(["あ行","か行"],"h"); }},
    {id:2, title:"さ行・た行", sub:"", items:function(){ return kanaItems(["さ行","た行"],"h"); }},
    {id:3, title:"な行・は行", sub:"", items:function(){ return kanaItems(["な行","は行"],"h"); }},
    {id:4, title:"ま・や・ら・わ行", sub:"＋ ん", items:function(){ return kanaItems(["ま行","や行","ら行","わ行"],"h"); }},
    {id:5, title:"片假名冲刺", sub:"46 音片假名", items:function(){ return kanaItems(["あ行","か行","さ行","た行","な行","は行","ま行","や行","ら行","わ行"],"k"); }, sprint:true},
    {id:6, title:"易认错大作战", sub:"双胞胎假名", confusable:true, items:confusableItems},
    {id:7, title:"浊音・拗音", sub:"浊点与小假名", items:function(){ return dakutenItems().concat(yoonItems()); }, grouped:true},
    {id:8, title:"外来语单词营", sub:"30 个片假名词", items:loanItems, words:true},
    {id:9, title:"BOSS 毕业考", sub:"混合 20 题 · 80% 过关", boss:true, items:function(){
        return allKanaH.concat(allKanaK).concat(dakutenItems(), yoonItems(), loanItems());
      }}
  ];
}
function n5Levels(){
  var lv = [], n = Math.ceil(D.n5.length / 10);
  for(var i=0;i<n;i++){
    (function(idx){
      lv.push({id:idx+1, title:"第 "+(idx+1)+" 关", sub:"汉字 "+(idx*10+1)+"–"+Math.min(idx*10+10, D.n5.length),
        kanji:true, items:function(){ return D.n5.slice(idx*10, idx*10+10); }});
    })(i);
  }
  lv.push({id:n+1, title:"BOSS 毕业考", sub:"混合 20 题 · 80% 过关", boss:true, kanji:true,
    items:function(){ return D.n5; }});
  return lv;
}
function levelsOf(zone){ return zone === "n5" ? n5Levels() : gojuonLevels(); }
var ZONE_META = {
  gojuon: {title:"五十音闯关", sub:"跟着路线一关一关打：学卡 → 听音选字 → 配对 → 描红，错题会换个样子再考你一次。"},
  n5: {title:"汉字 Quiz 闯关 · N5", sub:"全部 N5 汉字 102 字，和阿花老师的 Quiz 视频同一个出题路子：看词选读音，错题当关重现。"}
};

/* ---------------- map ---------------- */
var curZone = "gojuon";
window.openGameMap = function(zone){
  curZone = zone;
  ensurePack(zone);
  var meta = ZONE_META[zone];
  $("gmap-title").textContent = meta.title;
  $("gmap-sub").textContent = meta.sub;
  var extra = $("gmap-extra");
  if(zone === "gojuon"){
    extra.innerHTML = '<button class="btn ghost big" id="btn-goto-text">先看图文版第 1 部分</button>';
    $("btn-goto-text").addEventListener("click", function(){ openChapter("gojuon"); });
  } else extra.innerHTML = "";
  renderPath(zone);
  show("view-gamemap");
};
function renderPath(zone){
  var levels = levelsOf(zone), prog = zoneProg(zone);
  var H = levels.length * 118 + 30;
  var xs = [50, 26, 68, 38, 62, 28, 55, 34, 66, 44, 58, 30];
  var pts = levels.map(function(lv, i){ return {x: xs[i % xs.length], y: 66 + i * 118}; });
  var path = "M " + pts.map(function(p){ return p.x*4.3 + " " + p.y; }).join(" L ");
  var html = '<svg viewBox="0 0 430 ' + H + '" preserveAspectRatio="none"><path d="' + path +
    '" fill="none" stroke="#F6CDD8" stroke-width="7" stroke-dasharray="1 14" stroke-linecap="round"/></svg>';
  levels.forEach(function(lv, i){
    var stars = prog[lv.id] || 0;
    var unlocked = i === 0 || (prog[levels[i-1].id] || 0) > 0;
    var cls = stars ? "done" : (unlocked ? "open" : "locked");
    html += '<div class="gnode ' + cls + '" style="left:' + pts[i].x + '%; top:' + pts[i].y + 'px;">' +
      '<div class="ball' + (lv.boss ? " boss" : "") + '" data-lv="' + lv.id + '">' + (lv.boss ? "BOSS" : lv.id) + '</div>' +
      '<div class="stars">' + (stars ? starsStr(stars) : "") + '</div>' +
      '<div class="lb">' + esc(lv.title) + (lv.sub ? '<br><span style="color:var(--faint); font-weight:400;">' + esc(lv.sub) + '</span>' : "") + '</div></div>';
  });
  var box = $("gpath");
  box.style.height = H + "px";
  box.innerHTML = html;
  Array.prototype.forEach.call(box.querySelectorAll(".gnode.open .ball, .gnode.done .ball"), function(el){
    el.addEventListener("click", function(){ startLevel(zone, parseInt(el.getAttribute("data-lv"), 10)); });
  });
}
$("btn-gmap-back").addEventListener("click", function(){ show("view-catalog"); });

/* ---------------- step builders ---------------- */
function opts4(correct, pool, key){
  var seen = {}, uniq = [];
  pool.forEach(function(x){ if(x !== correct && !seen[x]){ seen[x] = 1; uniq.push(x); } });
  var others = shuffle(uniq).slice(0, 3);
  return shuffle(others.concat([correct]).map(function(v){ return {v:v, ok:v===correct}; }));
}
function qListen(item, poolDisp){
  return {type:"choice", kind:"listen", item:item,
    options: opts4(item.disp, poolDisp, "disp"), answer:item.disp};
}
function qSee(item, poolRomaji){
  return {type:"choice", kind:"see", item:item,
    options: opts4(item.romaji, poolRomaji, "r"), answer:item.romaji};
}
function qRead(e, all){ // kanji: 看词选读音 — use the bank's curated confusable distractors
  var ds = (e.distractors || []).filter(function(d){ return d !== e.reading; }).slice(0, 3);
  if(ds.length < 3){ // fallback only if bank data is short: top up from the global pool
    var pool = shuffle(all.map(function(x){ return x.reading; })
      .filter(function(r){ return r !== e.reading && ds.indexOf(r) < 0; }));
    while(ds.length < 3 && pool.length) ds.push(pool.pop());
  }
  return {type:"choice", kind:"read", item:e,
    options: shuffle(ds.concat([e.reading]).map(function(v){ return {v:v, ok:v===e.reading}; })),
    answer:e.reading};
}
function qWord(e, all){ // kanji: 看读音选词
  var pool = all.map(function(x){ return x.word; });
  return {type:"choice", kind:"word", item:e,
    options: opts4(e.word, pool, "w"), answer:e.word};
}
function qMean(item, poolCn){ // loanword: 看词选中文
  return {type:"choice", kind:"mean", item:item,
    options: opts4(item.cn, poolCn, "cn"), answer:item.cn};
}
function qListenWord(item, poolDisp){ // loanword: 听音选词
  return {type:"choice", kind:"listenword", item:item,
    options: opts4(item.disp, poolDisp, "disp"), answer:item.disp};
}

function buildSteps(zone, lv){
  var items = lv.items(), steps = [];
  if(lv.boss){
    var pool = items, picked;
    if(lv.kanji){
      picked = sample(pool, 20);
      picked.forEach(function(e, i){ steps.push(i % 3 === 2 ? qWord(e, pool) : qRead(e, pool)); });
    } else {
      var kanaPool = pool.filter(function(x){ return !x.isWord; });
      var wordPool = pool.filter(function(x){ return x.isWord; });
      picked = sample(kanaPool, 16).concat(sample(wordPool, 4));
      shuffle(picked).forEach(function(it){
        if(it.isWord) steps.push(Math.random() < 0.5 ? qMean(it, wordPool.map(function(w){return w.cn;})) : qListenWord(it, wordPool.map(function(w){return w.disp;})));
        else steps.push(Math.random() < 0.5
          ? qListen(it, kanaPool.map(function(x){return x.disp;}))
          : qSee(it, kanaPool.map(function(x){return x.romaji;})));
      });
    }
    return steps;
  }
  if(lv.kanji){
    items.forEach(function(e){ steps.push({type:"learn", item:e}); });
    var qs = [];
    sample(items, 7).forEach(function(e){ qs.push(qRead(e, D.n5)); });
    sample(items, 5).forEach(function(e){ qs.push(qWord(e, D.n5)); });
    return steps.concat(shuffle(qs));
  }
  if(lv.words){
    items.forEach(function(it){ steps.push({type:"learn", item:it}); });
    var qs2 = [], disps = items.map(function(x){return x.disp;}), cns = items.map(function(x){return x.cn;});
    sample(items, 8).forEach(function(it){ qs2.push(qListenWord(it, disps)); });
    sample(items, 8).forEach(function(it){ qs2.push(qMean(it, cns)); });
    steps = steps.concat(shuffle(qs2));
    steps.push({type:"match", pairs: sample(items, 5).map(function(it){ return {l:it.disp, r:it.cn, audio:it.audio, small:true}; })});
    steps.push({type:"match", pairs: sample(items, 5).map(function(it){ return {l:it.disp, r:it.cn, audio:it.audio, small:true}; })});
    return steps;
  }
  if(lv.confusable){
    // learn cards per group, then focused choices inside each group
    D.gojuon.confusables.forEach(function(g){ steps.push({type:"learn", item:{groupCard:g}}); });
    var qs3 = [];
    items.forEach(function(it){
      var poolD = it.pool, poolR = it.pool.map(function(c){ return romajiOf[c] || ""; });
      qs3.push(qListen(it, poolD.concat(sample(allKanaH.map(function(x){return x.disp;}), 2))));
      qs3.push(qSee(it, poolR.concat(sample(allKanaH.map(function(x){return x.romaji;}), 2))));
    });
    return steps.concat(shuffle(qs3).slice(0, 18));
  }
  if(lv.grouped){
    // learn by rows (dakuten rows + yoon rows), quiz sampled
    D.gojuon.dakuten.forEach(function(row){ steps.push({type:"learn", item:{rowCard:row}}); });
    D.gojuon.yoon.forEach(function(row){ steps.push({type:"learn", item:{rowCard:{name:"拗音 "+row.base, items:row.items}}}); });
    var disps = items.map(function(x){return x.disp;}), roms = items.map(function(x){return x.romaji;});
    var qs4 = [];
    sample(items, 7).forEach(function(it){ qs4.push(qListen(it, disps)); });
    sample(items, 7).forEach(function(it){ qs4.push(qSee(it, roms)); });
    steps = steps.concat(shuffle(qs4));
    steps.push({type:"match", pairs: sample(items, 5).map(function(it){ return {l:it.disp, r:it.romaji, audio:it.audio}; })});
    sample(items, 3).forEach(function(it){ steps.push({type:"trace", item:it}); });
    return steps;
  }
  // standard kana level
  items.forEach(function(it){ steps.push({type:"learn", item:it}); });
  var disps2 = items.map(function(x){return x.disp;}), roms2 = items.map(function(x){return x.romaji;});
  var nQ = lv.sprint ? 12 : Math.min(7, items.length);
  var qs5 = [];
  sample(items, nQ).forEach(function(it){ qs5.push(qListen(it, disps2.length >= 4 ? disps2 : allKanaH.map(function(x){return x.disp;}))); });
  sample(items, nQ).forEach(function(it){ qs5.push(qSee(it, roms2.length >= 4 ? roms2 : allKanaH.map(function(x){return x.romaji;}))); });
  steps = steps.concat(shuffle(qs5));
  steps.push({type:"match", pairs: sample(items, 5).map(function(it){ return {l:it.disp, r:it.romaji, audio:it.audio}; })});
  if(items.length > 6) steps.push({type:"match", pairs: sample(items, 5).map(function(it){ return {l:it.disp, r:it.romaji, audio:it.audio}; })});
  sample(items, lv.sprint ? 2 : 3).forEach(function(it){ steps.push({type:"trace", item:it}); });
  return steps;
}

/* ---------------- runner ---------------- */
var run = null;
function startLevel(zone, lvId){
  ensurePack(zone);
  var lv = levelsOf(zone).filter(function(x){ return x.id === lvId; })[0];
  if(!lv) return;
  run = {zone:zone, lv:lv, steps:buildSteps(zone, lv), idx:0,
         choiceTotal:0, choiceFirst:0, matchErr:0, requeued:{}, done:false};
  $("play-lvname").textContent = lv.title;
  show("view-play");
  nextStep();
}
$("btn-play-x").addEventListener("click", function(){
  run = null;
  if(window.speechSynthesis) try{ window.speechSynthesis.cancel(); }catch(e){}
  window.openGameMap(curZone);
});
function setBar(){
  if(!run) return;
  var total = run.steps.length;
  $("pbar-fill").style.width = Math.min(100, Math.round(run.idx / Math.max(1, total) * 100)) + "%";
}
function nextStep(){
  if(!run) return;
  setBar();
  if(run.idx >= run.steps.length){ finishLevel(); return; }
  var st = run.steps[run.idx];
  if(st.type === "learn") renderLearn(st);
  else if(st.type === "choice") renderChoice(st);
  else if(st.type === "match") renderMatch(st);
  else if(st.type === "trace") renderTrace(st);
}
function advance(){ if(run){ run.idx++; nextStep(); } }

function learnCardInner(it){
  if(it.groupCard){
    var g = it.groupCard;
    return '<div class="big" style="font-size:40px;">' + esc(g.pair) + '</div>' +
      '<div class="ex" style="text-align:left;">' + esc(g.point) + '</div>' +
      g.words.map(function(w){ return '<div class="ex">' + esc(w.w) + ' <span class="cn">' + esc(w.cn) + '</span> <button class="spk" data-say="' + esc(w.w) + '">🔊 听发音</button></div>'; }).join("");
  }
  if(it.rowCard){
    var r = it.rowCard;
    return '<div class="romaji" style="margin-bottom:6px;">' + esc(r.name || "") + '</div>' +
      r.items.map(function(x){ return '<div style="display:inline-block; margin:4px 7px;"><div style="font-size:40px; font-weight:800;">' + esc(x.h) + '</div><div style="color:#2E9E7B; font-weight:700;">' + esc(x.r) + '</div></div>'; }).join("") +
      '<div><button class="spk" data-say="' + esc(r.items.map(function(x){return x.h;}).join("、")) + '">🔊 整行读一遍</button></div>';
  }
  if(it.word && it.reading){ // kanji entry
    return '<div class="big word">' + esc(it.word) + '</div>' +
      '<div class="romaji">' + esc(it.reading) + '</div>' +
      '<div class="ex">' + esc(it.meaning) + '</div>' +
      '<button class="spk" data-say="' + esc(it.word) + '">🔊 听发音</button>' +
      '<div class="sent">' + rubyHtml(it.sentence) + '<span class="cn">' + esc(it.sentenceCn) + '</span></div>';
  }
  if(it.isWord){ // loanword
    return '<div class="big word">' + esc(it.disp) + '</div>' +
      '<div class="ex">' + esc(it.cn) + '</div>' +
      '<button class="spk" data-say="' + esc(it.audio) + '">🔊 听发音</button>';
  }
  var h = '<div class="big">' + esc(it.disp) + '</div><div class="romaji">' + esc(it.romaji) + '</div>';
  if(it.mate) h += '<div class="ex" style="color:var(--faint); font-size:14px;">对应' + (curZone === "gojuon" && run && run.lv.id === 5 ? "平假名" : "片假名") + "：" + esc(it.mate) + '</div>';
  h += '<button class="spk" data-say="' + esc(it.audio) + '">🔊 听发音</button>';
  if(it.ex) h += '<div class="ex">例词：' + esc(it.ex) + ' <span class="cn">' + esc(it.exCn || "") + '</span> <button class="spk" data-say="' + esc(it.ex) + '">🔊</button></div>';
  return h;
}
function renderLearn(st){
  var body = $("play-body");
  body.innerHTML = '<div class="q-tip">先认识一下，点 🔊 听发音</div><div class="learn-card">' + learnCardInner(st.item) +
    '</div><button class="btn big" id="btn-next-step" style="margin-top:14px;">下一个 →</button>';
  Array.prototype.forEach.call(body.querySelectorAll("[data-say]"), function(b){
    b.addEventListener("click", function(){ playJP(b.getAttribute("data-say")); });
  });
  $("btn-next-step").addEventListener("click", advance);
  var it = st.item;
  if(it.audio) setTimeout(function(){ playJP(it.audio); }, 250);
  if(it.word) setTimeout(function(){ playJP(it.word); }, 250);
}

function choicePrompt(st){
  var it = st.item;
  if(st.kind === "listen") return '<div class="q-tip">听一听，这是哪个假名？</div><div class="q-prompt"><button class="spk" id="q-spk" style="font-size:19px; padding:16px 34px;">🔊 点我听发音</button></div>';
  if(st.kind === "listenword") return '<div class="q-tip">听一听，这是哪个词？</div><div class="q-prompt"><button class="spk" id="q-spk" style="font-size:19px; padding:16px 34px;">🔊 点我听发音</button></div>';
  if(st.kind === "see") return '<div class="q-tip">这个假名读什么？</div><div class="q-prompt"><div class="qbig">' + esc(it.disp) + '</div></div>';
  if(st.kind === "read") return '<div class="q-tip">这个词读什么？</div><div class="q-prompt"><div class="qbig word">' + esc(it.word) + '</div></div>';
  if(st.kind === "word") return '<div class="q-tip">读「' + esc(it.reading) + '」的是哪个词？</div><div class="q-prompt"><div class="qread">' + esc(it.reading) + '</div></div>';
  if(st.kind === "mean") return '<div class="q-tip">这个词是什么意思？</div><div class="q-prompt"><div class="qbig word">' + esc(it.disp) + '</div><button class="spk" id="q-hint">🔊 听发音</button></div>';
  return "";
}
function altForm(st){
  // build the alternate-form re-queue step for a missed item
  var it = st.item;
  if(st.kind === "listen" || st.kind === "see"){
    var pool = (run.lv.items() || []);
    var disps = pool.map(function(x){ return x.disp; }), roms = pool.map(function(x){ return x.romaji; });
    if(disps.length < 4){ disps = allKanaH.map(function(x){return x.disp;}); roms = allKanaH.map(function(x){return x.romaji;}); }
    return st.kind === "listen" ? qSee(it, roms) : qListen(it, disps);
  }
  if(st.kind === "read") return qWord(it, D.n5);
  if(st.kind === "word") return qRead(it, D.n5);
  if(st.kind === "mean" || st.kind === "listenword"){
    var ws = loanItems();
    return st.kind === "mean" ? qListenWord(it, ws.map(function(w){return w.disp;})) : qMean(it, ws.map(function(w){return w.cn;}));
  }
  return null;
}
function renderChoice(st){
  var body = $("play-body");
  var small = (st.kind === "read" || st.kind === "word" || st.kind === "mean" || st.kind === "listenword");
  body.innerHTML = choicePrompt(st) +
    '<div class="opts2">' + st.options.map(function(o, i){
      return '<button class="opt2' + (small ? " small" : "") + '" data-i="' + i + '">' + esc(o.v) + '</button>';
    }).join("") + '</div><div class="feedback" id="fb"></div>';
  var spk = $("q-spk");
  if(spk){
    var t = st.item.audio || st.item.word;
    spk.addEventListener("click", function(){ playJP(t); });
    setTimeout(function(){ playJP(t); }, 300);
  }
  var hint = $("q-hint");
  if(hint) hint.addEventListener("click", function(){ playJP(st.item.audio || st.item.word); });
  var answered = false;
  Array.prototype.forEach.call(body.querySelectorAll(".opt2"), function(btn){
    btn.addEventListener("click", function(){
      if(answered) return;
      answered = true;
      var picked = st.options[parseInt(btn.getAttribute("data-i"), 10)];
      var fb = $("fb");
      Array.prototype.forEach.call(body.querySelectorAll(".opt2"), function(b){ b.disabled = true; });
      run.choiceTotal++;
      if(picked.ok){
        btn.classList.add("right");
        run.choiceFirst++;
        fb.className = "feedback ok";
        fb.innerHTML = '答对啦！<button class="btn" id="fb-next">继续 →</button>';
      } else {
        btn.classList.add("wrong");
        Array.prototype.forEach.call(body.querySelectorAll(".opt2"), function(b){
          if(st.options[parseInt(b.getAttribute("data-i"), 10)].ok) b.classList.add("right");
        });
        var key = (st.item.disp || st.item.word || "") + st.kind;
        if(!run.requeued[key]){
          run.requeued[key] = 1;
          var alt = altForm(st);
          if(alt) run.steps.push(alt);
        }
        fb.className = "feedback ng";
        fb.innerHTML = '正确答案是「' + esc(st.answer) + '」，记一下，等会儿再考你一次。<button class="btn" id="fb-next">继续 →</button>';
      }
      $("fb-next").addEventListener("click", advance);
    });
  });
}

function renderMatch(st){
  var body = $("play-body");
  var lefts = shuffle(st.pairs), rights = shuffle(st.pairs);
  body.innerHTML = '<div class="q-tip">' + (st.pairs[0].small ? "把单词和中文意思配成一对（点左边，再点右边）" : "把假名和它的读音配成一对（点左边，再点右边）") + '</div>' +
    '<div class="match-wrap"><div class="match-col">' +
    lefts.map(function(p, i){ return '<button class="mbtn' + (p.small ? " small" : "") + '" data-side="l" data-i="' + i + '">' + esc(p.l) + '</button>'; }).join("") +
    '</div><div class="match-col">' +
    rights.map(function(p, i){ return '<button class="mbtn small" data-side="r" data-i="' + i + '">' + esc(p.r) + '</button>'; }).join("") +
    '</div></div><div class="feedback" id="fb"></div>';
  var selL = null, hit = 0;
  Array.prototype.forEach.call(body.querySelectorAll(".mbtn"), function(btn){
    btn.addEventListener("click", function(){
      if(btn.classList.contains("hit")) return;
      var side = btn.getAttribute("data-side"), idx = parseInt(btn.getAttribute("data-i"), 10);
      if(side === "l"){
        Array.prototype.forEach.call(body.querySelectorAll('.mbtn[data-side="l"]'), function(b){ b.classList.remove("sel"); });
        btn.classList.add("sel");
        selL = {btn:btn, pair:lefts[idx]};
        if(lefts[idx].audio) playJP(lefts[idx].audio);
        return;
      }
      if(!selL) return;
      var rp = rights[idx];
      if(rp.l === selL.pair.l && rp.r === selL.pair.r){
        btn.classList.add("hit"); selL.btn.classList.add("hit"); selL.btn.classList.remove("sel");
        if(rp.audio) playJP(rp.audio);
        selL = null; hit++;
        if(hit >= st.pairs.length){
          var fb = $("fb");
          fb.className = "feedback ok";
          fb.innerHTML = '全部配对成功！<button class="btn" id="fb-next">继续 →</button>';
          $("fb-next").addEventListener("click", advance);
        }
      } else {
        run.matchErr++;
        btn.classList.add("shake");
        setTimeout(function(){ btn.classList.remove("shake"); }, 350);
      }
    });
  });
}

function renderTrace(st){
  var body = $("play-body"), it = st.item;
  body.innerHTML = '<div class="q-tip">用手指跟着浅色的字描一遍：' + esc(it.disp) + '（' + esc(it.romaji) + '）— 笔顺：先横后竖、先左后右</div>' +
    '<div class="trace-box"><div class="ghost">' + esc(it.disp) + '</div><canvas id="trace-cv" width="264" height="264"></canvas></div>' +
    '<div style="display:flex; gap:9px;"><button class="btn ghost" id="btn-trace-clear" style="flex:1;">清除重描</button>' +
    '<button class="btn" id="btn-trace-done" style="flex:1;">描好了 →</button></div>';
  playJP(it.audio);
  var cv = $("trace-cv"), ctx = cv.getContext("2d");
  var dpr = window.devicePixelRatio || 1;
  cv.width = 264 * dpr; cv.height = 264 * dpr; cv.style.width = "264px"; cv.style.height = "264px";
  ctx.scale(dpr, dpr); ctx.lineWidth = 7; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#B04A68";
  var drawing = false, last = null;
  function pos(e){
    var r = cv.getBoundingClientRect();
    var t = e.touches ? e.touches[0] : e;
    return {x: t.clientX - r.left, y: t.clientY - r.top};
  }
  function start(e){ drawing = true; last = pos(e); e.preventDefault(); }
  function move(e){
    if(!drawing) return;
    var p = pos(e);
    ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    last = p; e.preventDefault();
  }
  function end(){ drawing = false; }
  cv.addEventListener("pointerdown", start);
  cv.addEventListener("pointermove", move);
  cv.addEventListener("pointerup", end);
  cv.addEventListener("pointerleave", end);
  $("btn-trace-clear").addEventListener("click", function(){ ctx.clearRect(0, 0, 264, 264); });
  $("btn-trace-done").addEventListener("click", advance);
}

function finishLevel(){
  if(!run) return;
  run.done = true;
  var acc = run.choiceTotal ? run.choiceFirst / run.choiceTotal : 1;
  var score = Math.max(0, acc - Math.min(0.15, run.matchErr * 0.03));
  var stars = score >= 0.9 ? 3 : (score >= 0.7 ? 2 : 1);
  var lv = run.lv, zone = run.zone;
  var passed = !lv.boss || acc >= 0.8;
  if(passed) setStars(zone, lv.id, stars);
  var body = $("play-body");
  var confetti = "";
  if(passed){
    var colors = ["#E56B8C","#4EAF91","#E8A020","#A78BD4","#5B8DEF"];
    for(var i=0;i<26;i++){
      confetti += '<span class="confetti" style="left:' + (Math.random()*96) + '%; background:' + colors[i%5] +
        '; animation-duration:' + (1.1 + Math.random()*1.3) + 's; animation-delay:' + (Math.random()*0.5) + 's;"></span>';
    }
  }
  var title, desc;
  if(lv.boss && passed && zone === "gojuon"){
    title = "五十音毕业啦！";
    desc = "BOSS 考正确率 " + Math.round(acc*100) + "%，五十音正式通关。下一步去第 2 部分，用汉字读音全集继续闯。";
  } else if(lv.boss && passed){
    title = "N5 汉字全通关！";
    desc = "BOSS 考正确率 " + Math.round(acc*100) + "%，102 个 N5 汉字全部拿下，可以回目录继续学其他部分了。";
  } else if(lv.boss){
    title = "就差一点点";
    desc = "BOSS 考正确率 " + Math.round(acc*100) + "%（需要 80%）。回地图把前面几关再刷一遍，回来一定能过。";
  } else {
    title = "过关啦！";
    desc = "选择题正确率 " + Math.round(acc*100) + "%" + (run.matchErr ? "，配对错了 " + run.matchErr + " 次" : "") + "。";
  }
  body.innerHTML = '<div class="result-card">' + confetti +
    '<div class="rstars">' + (passed ? starsStr(stars).split("").map(function(c){ return c === "★" ? "★" : '<span class="off">★</span>'; }).join("") : '<span class="off">★★★</span>') + '</div>' +
    '<h3>' + title + '</h3><p>' + desc + '</p>' +
    (lv.boss && passed && zone === "gojuon" ? '<button class="btn big" id="btn-grad-next" style="margin-bottom:9px;">去学第 2 部分 →</button>' : "") +
    '<button class="btn big" id="btn-result-map" style="margin-bottom:9px;">回地图</button>' +
    '<button class="btn ghost big" id="btn-result-retry">再打一遍</button></div>';
  $("pbar-fill").style.width = "100%";
  $("btn-result-map").addEventListener("click", function(){ var z = run.zone; run = null; window.openGameMap(z); });
  $("btn-result-retry").addEventListener("click", function(){ startLevel(run.zone, run.lv.id); });
  var gn = $("btn-grad-next");
  if(gn) gn.addEventListener("click", function(){ run = null; openChapter("kanji"); });
}
})();

"use strict";
/* ============================================================
   阿花日语 · 闯关引擎（五十音 + N5 汉字 Quiz）
   数据：game-data.js (window.GAME_DATA)；音频：audio-kana.js / audio-n5.js
   （window.PACK_AUDIO，text -> data URI，懒加载；缺文件时降级 speechSynthesis）
   英文释义：n5-en.js (window.N5_EN / window.GOJUON_EN)
   效果音：WebAudio 现场合成（无外部文件）；每题 5 秒答题倒计时（选择题 5 秒、配对题每对 5 秒、描红 5 秒；2026-12-05 用户指示统一）；
   双模式：学习（只看学卡）/ 测试（答题计分）；积分 = 各关最佳分之和；
   排行榜走 Supabase RPC（pack_submit_score / pack_leaderboard），缺失时降级本地显示。
   进度/积分：localStorage，与登录密码尾号绑定。
   ============================================================ */
(function(){
var D = window.GAME_DATA || {gojuon:null, n5:[]};

/* ---------------- i18n ---------------- */
var GI = {
zh: {
  zone_gojuon_title:"五十音闯关",
  zone_gojuon_sub:"跟着路线一关一关打：先「学习」看学卡，再「测试」答题拿分。错题会换个样子再考你一次。",
  zone_n5_title:"汉字 Quiz 闯关 · N5",
  zone_n5_sub:"全部 N5 汉字 102 字，和阿花老师的 Quiz 视频同一个出题路子：看词选读音，错题当关重现。",
  goto_text:"先看图文版第 1 部分",
  lv_boss:"BOSS 毕业考", lv_n:"第 {n} 关", lv_kanji_sub:"汉字 {a}–{b}",
  sub_boss:"混合 20 题 · 80% 过关",
  mode_learn:"学习", mode_test:"测试",
  learn_tip:"先认识一下，点 🔊 听发音", learn_next:"下一个 →", learn_prev:"← 上一个", learn_done_btn:"看完啦 ✓",
  learn_done_t:"这一关的内容看完啦", learn_done_d:"随时可以回来再看。准备好了就去测试，答对能拿积分哦。",
  learn_start_test:"开始测试 →",
  listen_btn:"🔊 听发音", row_listen_btn:"🔊 整行读一遍",
  mate_kata:"对应片假名：", mate_hira:"对应平假名：", example_label:"例词：",
  tag_hira:"平假名", tag_kata:"片假名",
  q_pair_k:"看平假名，选出对应的片假名", q_pair_h:"看片假名，选出对应的平假名",
  q_listen_kana:"听一听，这是哪个假名？", q_listen_word:"听一听，这是哪个词？",
  q_see:"这个假名读什么？", q_read:"这个词读什么？", q_word:"读「{r}」的是哪个词？", q_mean:"这个词是什么意思？",
  q_speaker:"🔊 点我听发音",
  q_a2f:"这个缩略语的全称是？", q_f2a:"这个全称的缩略语是？", q_trap:"哪个不是缩略语？",
  abbr_full_label:"全称：", abbr_flip:"点我看全称 →", abbr_back:"收起 ↑",
  abbr_trap_note:"⚠ 这个本身就是完整词，不是缩略语",
  fb_correct:"答对啦！", fb_wrong:"正确答案是「{a}」，记一下，等会儿再考你一次。",
  fb_timeout:"时间到！正确答案是「{a}」，记一下，等会儿再考你一次。", fb_continue:"继续 →", score_pts:"{n} 分",
  match_tip_words:"把单词和意思配成一对（点左边，再点右边）",
  match_tip_kana:"把假名和它的读音配成一对（点左边，再点右边）",
  match_done:"全部配对成功！",
  match_review:"这几对没配上，先记一下正确答案：",
  res_low_note:"正确率低于 50%，这一关还没吃透 — 先去学习模式把卡片过一遍，再回来打会顺很多。",
  btn_study:"📚 先去学习复习", btn_study_boss:"📚 回地图复习前面的关",
  trace_tip:"用手指跟着浅色的字描一遍：{d}（{r}）— 笔顺：先横后竖、先左后右",
  trace_clear:"清除重描", trace_done:"描好了 →",
  res_gojuon_boss_t:"五十音毕业啦！",
  res_gojuon_boss_d:"BOSS 考正确率 {p}%，五十音正式通关。下一步去第 2 部分，用汉字读音全集继续闯。",
  res_n5_boss_t:"N5 汉字全通关！",
  res_n5_boss_d:"BOSS 考正确率 {p}%，102 个 N5 汉字全部拿下，可以回目录继续学其他部分了。",
  res_boss_fail_t:"就差一点点",
  res_boss_fail_d:"BOSS 考正确率 {p}%（需要 80%）。回地图把前面几关再刷一遍，回来一定能过。",
  res_pass_t:"过关啦！",
  res_pass_d:"本关正确率 {p}%{extra}。", res_pass_extra:"，配对错了 {n} 次",
  res_score:"本关得分 {s} 分（答题 {q} + 星级奖 {b}{boss}）",
  res_score_boss:" + BOSS 通关奖 {b}",
  res_new_record:" · 🎉 新纪录！", res_total:"<br>我的总积分：{t} 分",
  res_not_counted:"<br>未通关，本关得分不计入总积分。",
  btn_grad_next:"去学第 2 部分 →", btn_map:"回地图", btn_retry:"再打一遍",
  nick_default:"学员·{last4}", nick_prompt:"给自己起个上榜昵称（最多 12 个字）：",
  board_loading:"正在加载排行榜…",
  board_soon:"🏆 排行榜即将开启<br>你的积分已经在本机保存好（当前 {t} 分），排行榜开启后会自动上榜，不用重新打。",
  board_my:"我的名次：第 {r} 名 · {s} 分",
  board_not_ranked:"我还没有上榜（本机积分 {t} 分）— 打通更多关卡就能上榜啦。",
  board_empty:"暂时还没有人上榜，来做第一个吧！"
},
en: {
  zone_gojuon_title:"Kana Challenge",
  zone_gojuon_sub:"Work your way along the path: Learn the cards first, then take the Test to score points. Missed items come back in a different form.",
  zone_n5_title:"Kanji Quiz Challenge · N5",
  zone_n5_sub:"All 102 N5 kanji, in the same style as Hana's Quiz videos: pick the right reading — missed words come back within the level.",
  goto_text:"Read Part 1 (text version) first",
  lv_boss:"BOSS Final Exam", lv_n:"Level {n}", lv_kanji_sub:"Kanji {a}–{b}",
  sub_boss:"20 mixed questions · 80% to pass",
  mode_learn:"Learn", mode_test:"Test",
  learn_tip:"Meet it first — tap 🔊 to listen", learn_next:"Next →", learn_prev:"← Prev", learn_done_btn:"Done ✓",
  learn_done_t:"You've seen all the cards in this level", learn_done_d:"Come back and review any time. When you're ready, take the Test — correct answers earn points.",
  learn_start_test:"Start the Test →",
  listen_btn:"🔊 Listen", row_listen_btn:"🔊 Hear the whole row",
  mate_kata:"Katakana: ", mate_hira:"Hiragana: ", example_label:"Example: ",
  tag_hira:"Hiragana", tag_kata:"Katakana",
  q_pair_k:"Pick the matching katakana", q_pair_h:"Pick the matching hiragana",
  q_listen_kana:"Listen — which kana is this?", q_listen_word:"Listen — which word is this?",
  q_see:"How do you read this kana?", q_read:"How do you read this word?", q_word:"Which word is read \"{r}\"?", q_mean:"What does this word mean?",
  q_speaker:"🔊 Tap to listen",
  q_a2f:"What's the full form of this abbreviation?", q_f2a:"What's the abbreviation for this full form?", q_trap:"Which one is NOT an abbreviation?",
  abbr_full_label:"Full form: ", abbr_flip:"Tap to see the full form →", abbr_back:"Hide ↑",
  abbr_trap_note:"⚠ This is a complete word, not an abbreviation",
  fb_correct:"Correct!", fb_wrong:"The answer is \"{a}\" — remember it, it'll come back.",
  fb_timeout:"Time's up! The answer is \"{a}\" — remember it, it'll come back.", fb_continue:"Continue →", score_pts:"{n} pts",
  match_tip_words:"Match each word with its meaning (tap left, then right)",
  match_tip_kana:"Match each kana with its reading (tap left, then right)",
  match_done:"All matched!",
  match_review:"These pairs didn't match up — here are the right answers:",
  res_low_note:"Under 50% — this level hasn't sunk in yet. Run through the cards in Learn mode first, then come back and it'll feel much easier.",
  btn_study:"📚 Review in Learn mode first", btn_study_boss:"📚 Back to the map to review",
  trace_tip:"Trace the pale character with your finger: {d} ({r}) — stroke order: horizontal before vertical, left before right",
  trace_clear:"Clear", trace_done:"Done →",
  res_gojuon_boss_t:"You graduated from Kana!",
  res_gojuon_boss_d:"BOSS score {p}% — kana officially cleared! Next: head to Part 2 and keep going with the kanji readings.",
  res_n5_boss_t:"All N5 kanji cleared!",
  res_n5_boss_d:"BOSS score {p}% — all 102 N5 kanji mastered. Back to the contents to keep learning.",
  res_boss_fail_t:"So close!",
  res_boss_fail_d:"BOSS score {p}% (you need 80%). Replay a few earlier levels and come back — you've got this.",
  res_pass_t:"Level cleared!",
  res_pass_d:"Level accuracy {p}%{extra}.", res_pass_extra:", {n} matching mistakes",
  res_score:"Level score: {s} pts (quiz {q} + star bonus {b}{boss})",
  res_score_boss:" + BOSS bonus {b}",
  res_new_record:" · 🎉 New record!", res_total:"<br>My total: {t} pts",
  res_not_counted:"<br>Level not cleared — this score doesn't count toward your total.",
  btn_grad_next:"Go to Part 2 →", btn_map:"Back to map", btn_retry:"Play again",
  nick_default:"Student·{last4}", nick_prompt:"Pick a leaderboard nickname (up to 12 characters):",
  board_loading:"Loading the leaderboard…",
  board_soon:"🏆 The leaderboard is coming soon<br>Your points are saved on this device ({t} pts so far) — they'll be submitted automatically once it opens. No need to replay.",
  board_my:"My rank: #{r} · {s} pts",
  board_not_ranked:"I'm not on the board yet ({t} pts on this device) — clear more levels to get ranked.",
  board_empty:"Nobody is on the board yet — be the first!"
}};
if(window.I18N){ for(var _l in GI){ window.I18N[_l] = Object.assign(window.I18N[_l] || {}, GI[_l]); } }
function LANG(){ return window.getLang ? window.getLang() : "zh"; }
function gt(key, params){ return window.t ? window.t(key, params) : key; }
function glossCn(cn){ // Chinese gloss -> English gloss (gojuon side data)
  if(LANG() === "en" && window.GOJUON_EN && window.GOJUON_EN.gloss && window.GOJUON_EN.gloss[cn]) return window.GOJUON_EN.gloss[cn];
  return cn;
}
function n5En(e){ return (window.N5_EN || {})[e.kanji + "|" + e.word] || null; }
function cnOf(it){ return glossCn(it.cn); } // loanword meaning, localized

/* ---------------- SFX（WebAudio 合成效果音） ---------------- */
var SFX = (function(){
  var ctx = null, muted = false;
  try{ muted = localStorage.getItem("hana_sfx_muted") === "1"; }catch(e){}
  function ac(){
    if(muted) return null;
    try{
      if(!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if(ctx.state === "suspended") ctx.resume();
      return ctx;
    }catch(e){ return null; }
  }
  function tone(freq, delay, dur, type, vol, glideTo){
    var c = ac(); if(!c) return;
    var t0 = c.currentTime + (delay || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t0);
    if(glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function syncIcon(){ var b = document.getElementById("btn-mute"); if(b) b.textContent = muted ? "🔇" : "🔊"; }
  return {
    correct: function(){ // 明亮上行琶音 + sparkle
      tone(1318.5, 0, 0.16, "sine", 0.15); tone(1568.0, 0.07, 0.18, "sine", 0.15);
      tone(2093.0, 0.14, 0.32, "sine", 0.13); tone(2637.0, 0.14, 0.22, "sine", 0.05);
    },
    wrong: function(){ // 低沉柔和下行
      tone(220.0, 0, 0.15, "triangle", 0.11); tone(164.8, 0.09, 0.22, "triangle", 0.09);
    },
    timeout: function(){ // 更轻的超时双响
      tone(659.3, 0, 0.07, "sine", 0.055); tone(523.3, 0.10, 0.10, "sine", 0.045);
    },
    tick: function(last){ // 倒计时秒点：极轻 click（音量远低于答对音），最后一秒稍强收尾；静音时 tone() 自动不发声
      if(last) tone(1568.0, 0, 0.06, "triangle", 0.07);
      else tone(2093.0, 0, 0.03, "triangle", 0.028);
    },
    pop: function(){ tone(880.0, 0, 0.07, "sine", 0.07); tone(1318.5, 0.03, 0.09, "sine", 0.045); },
    miss: function(){ tone(196.0, 0, 0.09, "triangle", 0.045); },
    fanfare: function(){ // 通关小号花 + sparkle 收尾
      var seq = [523.25, 659.25, 783.99, 1046.5];
      seq.forEach(function(f, i){ tone(f, i * 0.09, 0.24, "triangle", 0.13); });
      tone(1318.5, 0.38, 0.30, "sine", 0.10); tone(1568.0, 0.44, 0.38, "sine", 0.08); tone(2093.0, 0.44, 0.30, "sine", 0.04);
    },
    toggle: function(){ muted = !muted; try{ localStorage.setItem("hana_sfx_muted", muted ? "1" : "0"); }catch(e){} syncIcon(); if(!muted) SFX.pop(); },
    isMuted: function(){ return muted; },
    syncIcon: syncIcon
  };
})();
window.SFX = SFX;

/* ---------------- pronunciation audio ---------------- */
var curAudio = null, packLoaded = {};
function ensurePack(zone){
  if(packLoaded[zone]) return;
  packLoaded[zone] = true;
  var s = document.createElement("script");
  s.src = zone === "n5" ? "audio-n5.js?v=20261201b" : "audio-kana.js?v=20261201b";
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

/* ---------------- progress（星数） ---------------- */
function progKey(){ return "hana_game_v1_" + (window.PACK_LAST4 || "anon"); }
function loadProg(){ try{ return JSON.parse(localStorage.getItem(progKey())) || {}; }catch(e){ return {}; } }
function saveProg(p){ try{ localStorage.setItem(progKey(), JSON.stringify(p)); }catch(e){} }
/* 五十音关卡 2026-12 重构（一行一关、平片同关）后关卡编号全变：gojuon 区的星星
   改存新键 gojuon_r2，旧键 gojuon 原样保留但不再读取（星星从零开始）；n5 区不受影响。 */
function progZoneKey(zone){ return zone === "gojuon" ? "gojuon_r2" : zone; }
function zoneProg(zone){ var p = loadProg(); return p[progZoneKey(zone)] || {}; }
function setStars(zone, lv, stars){
  var p = loadProg(), zk = progZoneKey(zone);
  if(!p[zk]) p[zk] = {};
  if(!p[zk][lv] || p[zk][lv] < stars) p[zk][lv] = stars;
  saveProg(p);
}

/* ---------------- score（积分：各关最佳分之和） ---------------- */
function scoreKey(){ return "hana_score_v1_" + (window.PACK_LAST4 || "anon"); }
function loadScore(){
  var s;
  try{ s = JSON.parse(localStorage.getItem(scoreKey())) || {}; }catch(e){ s = {}; }
  /* 一次性迁移（五十音关卡重构）：旧编号 gojuon:<id> 的各关最佳分合计转入 legacy，
     总积分一分不少；新关卡用同名键从干净状态重新累计最佳分。 */
  if(s.levels && !s.gojuonR2){
    var legacy = 0, changed = false;
    for(var k in s.levels){
      if(k.indexOf("gojuon:") === 0){ legacy += s.levels[k]; delete s.levels[k]; changed = true; }
    }
    if(changed) s.legacy = (s.legacy || 0) + legacy;
    s.gojuonR2 = 1;
    saveScore(s);
  }
  return s;
}
function saveScore(s){ try{ localStorage.setItem(scoreKey(), JSON.stringify(s)); }catch(e){} }
function totalScore(){
  var s = loadScore(), tot = s.legacy || 0, lv = s.levels || {};
  for(var k in lv) tot += lv[k];
  return tot;
}
function recordBest(zone, lvId, sc){
  var s = loadScore(); if(!s.levels) s.levels = {};
  var key = zone + ":" + lvId;
  if(sc > (s.levels[key] || 0)){ s.levels[key] = sc; saveScore(s); return true; }
  return false;
}
function sanitizeNick(v){ // ≤12 字，去掉换行/尖括号/控制字符，避免破坏榜单排版
  return String(v == null ? "" : v).replace(/[<>\r\n]/g, "").replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, 12);
}
function myNickname(){
  var s = loadScore();
  if(s.nickname) return s.nickname;
  return gt("nick_default", {last4: window.PACK_LAST4 || "----"});
}
function syncScorebar(){
  var n = document.getElementById("score-nick"), tt = document.getElementById("score-total");
  if(n) n.textContent = myNickname();
  if(tt) tt.textContent = totalScore();
}
function submitScore(){
  if(!window.PACK_RPC || !window.PACK_CODE || !window.PACK_CODE()) return Promise.resolve(null);
  return window.PACK_RPC("pack_submit_score", {p_code: window.PACK_CODE(), p_nickname: myNickname(), p_score: totalScore()})
    .catch(function(){ return null; });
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
function scriptOf(ch){ var c = String(ch).charCodeAt(0); return (c >= 0x30A0 && c <= 0x30FF) ? "k" : "h"; }
var similarK = [], similarH = [];
(function buildSimilar(){
  if(!D.gojuon || !D.gojuon.confusables) return;
  D.gojuon.confusables.forEach(function(g){
    var ks = g.chars.filter(function(c){ return scriptOf(c) === "k"; });
    var hs = g.chars.filter(function(c){ return scriptOf(c) === "h"; });
    if(ks.length > 1) similarK.push(ks);
    if(hs.length > 1) similarH.push(hs);
  });
})();
function similarOf(ch){
  var sets = scriptOf(ch) === "k" ? similarK : similarH, out = [];
  sets.forEach(function(s){ if(s.indexOf(ch) >= 0) s.forEach(function(c){ if(c !== ch && out.indexOf(c) < 0) out.push(c); }); });
  return out;
}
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
    out.push({disp:it.h, romaji:it.r, audio:it.h, mate:it.k, group:row.name});
  });});
  return out;
}
function dakutenItemsK(){
  var out = [];
  D.gojuon.dakuten.forEach(function(row){ row.items.forEach(function(it){
    out.push({disp:it.k, romaji:it.r, audio:it.k, mate:it.h, group:row.name});
  });});
  return out;
}
function yoonItems(){
  var out = [];
  D.gojuon.yoon.forEach(function(row){ row.items.forEach(function(it){
    out.push({disp:it.h, romaji:it.r, audio:it.h, mate:it.k, group:"拗音 "+row.base});
  });});
  return out;
}
function yoonItemsK(){
  var out = [];
  D.gojuon.yoon.forEach(function(row){ row.items.forEach(function(it){
    out.push({disp:it.k, romaji:it.r, audio:it.k, mate:it.h, group:"拗音 "+row.base});
  });});
  return out;
}
function mixedDakutenYoon(){
  // 浊音・拗音关题池：每个假名随机以平/片形态出现，整体严格各半（58 项 → 29 平 + 29 片）
  var H = dakutenItems().concat(yoonItems()), K = dakutenItemsK().concat(yoonItemsK());
  var idx = shuffle(H.map(function(_, i){ return i; }));
  var kSet = {};
  idx.slice(0, Math.floor(idx.length / 2)).forEach(function(i){ kSet[i] = 1; });
  return H.map(function(it, i){ return kSet[i] ? K[i] : it; });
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
/* ---------------- 缩略语专题（第 15 关） ----------------
   数据：GAME_DATA.abbr（game-src/data/abbr.json）16 条，含 1 条陷阱词（アスパラ，
   本身是完整词、不是缩略语，full=null）。cn 在出题/建卡时按当前语言本地化。 */
function abbrItems(){
  var en = LANG() === "en";
  return (D.abbr || []).map(function(e){
    return {abbr:e.abbr, disp:e.abbr, audio:e.abbr, full:e.full || null, segs:e.segs || null,
            kin:e.kin || [], trap:!!e.trap, isAbbr:true, cn: en ? e.en : e.cn};
  });
}
function abbrReal(){ return abbrItems().filter(function(x){ return !x.trap; }); }
function abbrFullDisp(it){ // 选项/反馈用的全称文本：汉字部分带（读音）标注
  if(!it.full) return it.abbr;
  if(!it.segs) return it.full;
  return it.segs.map(function(s){ return s.r ? s.t + "（" + s.r + "）" : s.t; }).join("");
}
function abbrDistractors(it, pool){
  // 真陷阱干扰项：优先同源/形近的 kin，其次同首字，再随机补足；只从词库内挑
  var byAbbr = {};
  pool.forEach(function(x){ byAbbr[x.abbr] = x; });
  var picks = [];
  shuffle(it.kin || []).forEach(function(a){ if(byAbbr[a] && picks.length < 3) picks.push(byAbbr[a]); });
  if(picks.length < 3){
    shuffle(pool.filter(function(x){ return x !== it && picks.indexOf(x) < 0 && x.abbr.charAt(0) === it.abbr.charAt(0); }))
      .forEach(function(x){ if(picks.length < 3) picks.push(x); });
  }
  if(picks.length < 3){
    shuffle(pool.filter(function(x){ return x !== it && picks.indexOf(x) < 0; }))
      .forEach(function(x){ if(picks.length < 3) picks.push(x); });
  }
  return picks;
}
function qAbbrFull(it, pool){ // 看缩略选全称
  var ans = abbrFullDisp(it);
  var opts = abbrDistractors(it, pool).map(function(x){ return abbrFullDisp(x); });
  return {type:"choice", kind:"a2f", item:it,
    options: shuffle(opts.concat([ans]).map(function(v){ return {v:v, ok:v===ans}; })), answer:ans};
}
function qFullAbbr(it, pool){ // 看全称选缩略
  var opts = abbrDistractors(it, pool).map(function(x){ return x.abbr; });
  return {type:"choice", kind:"f2a", item:it,
    options: shuffle(opts.concat([it.abbr]).map(function(v){ return {v:v, ok:v===it.abbr}; })), answer:it.abbr};
}
function qAbbrMean(it, pool){ // 看缩略选意思（cn 已本地化）
  var opts = abbrDistractors(it, pool).map(function(x){ return x.cn; });
  return {type:"choice", kind:"a2m", item:it,
    options: shuffle(opts.concat([it.cn]).map(function(v){ return {v:v, ok:v===it.cn}; })), answer:it.cn};
}
function qTrap(all){ // 陷阱题：哪个不是缩略语（答案恒为陷阱词）
  var trap = all.filter(function(x){ return x.trap; })[0];
  var opts = sample(all.filter(function(x){ return !x.trap; }), 3).map(function(x){ return x.abbr; });
  return {type:"choice", kind:"trap", item:trap,
    options: shuffle(opts.concat([trap.abbr]).map(function(v){ return {v:v, ok:v===trap.abbr}; })), answer:trap.abbr};
}

/* ---------------- level definitions ---------------- */
/* 五十音 = 一行一关（关内平假名+片假名一起学一起考）× 10 行 + 易认错 / 浊音・拗音 /
   外来语 / BOSS，共 14 关；其后追加专题关第 15 关「日本缩略语猜猜猜」（abbr）。行关 items() 返回该行「每音一条」的平假名条目（mate=片假名），
   测试组题时再展开成平片全形态（见 buildSteps 的 row 分支）。 */
var GOJUON_ROWS = [
  ["あ行","A Row"],["か行","K Row"],["さ行","S Row"],["た行","T Row"],["な行","N Row"],
  ["は行","H Row"],["ま行","M Row"],["や行","Y Row"],["ら行","R Row"],["わ行","W Row"]
];
function gojuonLevels(){
  var lv = GOJUON_ROWS.map(function(r, i){
    var rowName = r[0];
    return {id:i+1, row:rowName,
      title: rowName === "わ行" ? "わ行＋ん" : rowName,
      titleEn: r[1] + (rowName === "わ行" ? " + N" : ""),
      sub:"平假名＋片假名", subEn:"Hiragana + Katakana",
      items:(function(rn){ return function(){ return kanaItems([rn], "h"); }; })(rowName)};
  });
  lv.push({id:11, title:"易认错大作战", titleEn:"Look-alike Battle", sub:"双胞胎假名", subEn:"Look-alike kana", confusable:true, items:confusableItems});
  lv.push({id:12, title:"浊音・拗音", titleEn:"Dakuten & Yoon", sub:"浊点与小假名", subEn:"Dakuten & small kana", items:function(){ return mixedDakutenYoon(); }, grouped:true});
  lv.push({id:13, title:"外来语单词营", titleEn:"Loanword Camp", sub:"30 个片假名词", subEn:"30 katakana words", items:loanItems, words:true});
  lv.push({id:14, boss:true, items:function(){
      return allKanaH.concat(allKanaK).concat(dakutenItems(), yoonItems(), loanItems());
    }});
  lv.push({id:15, abbr:true, title:"日本缩略语猜猜猜", titleEn:"Japanese Abbreviations Quiz",
    sub:"专题关 · 16 个词", subEn:"Special · 16 words", items:abbrItems});
  return lv;
}
function n5Levels(){
  var lv = [], n = Math.ceil(D.n5.length / 10);
  for(var i=0;i<n;i++){
    (function(idx){
      lv.push({id:idx+1, n5n:idx+1, a:idx*10+1, b:Math.min(idx*10+10, D.n5.length),
        kanji:true, items:function(){ return D.n5.slice(idx*10, idx*10+10); }});
    })(i);
  }
  lv.push({id:n+1, boss:true, kanji:true, items:function(){ return D.n5; }});
  return lv;
}
function levelsOf(zone){ return zone === "n5" ? n5Levels() : gojuonLevels(); }
function lt(lv){
  if(lv.n5n) return {title: gt("lv_n", {n: lv.n5n}), sub: gt("lv_kanji_sub", {a: lv.a, b: lv.b})};
  if(lv.boss) return {title: gt("lv_boss"), sub: gt("sub_boss")};
  var en = LANG() === "en";
  return {title: en && lv.titleEn ? lv.titleEn : lv.title,
          sub: en && lv.subEn ? lv.subEn : (lv.sub || "")};
}
function zoneMeta(zone){
  return zone === "n5"
    ? {title: gt("zone_n5_title"), sub: gt("zone_n5_sub")}
    : {title: gt("zone_gojuon_title"), sub: gt("zone_gojuon_sub")};
}

/* ---------------- map ---------------- */
var curZone = "gojuon";
window.openGameMap = function(zone){
  curZone = zone;
  ensurePack(zone);
  var meta = zoneMeta(zone);
  $("gmap-title").textContent = meta.title;
  $("gmap-sub").textContent = meta.sub;
  syncScorebar();
  var extra = $("gmap-extra");
  if(zone === "gojuon"){
    extra.innerHTML = '<button class="btn ghost big" id="btn-goto-text">' + esc(gt("goto_text")) + '</button>';
    $("btn-goto-text").addEventListener("click", function(){ openChapter("gojuon"); });
  } else extra.innerHTML = "";
  renderPath(zone);
  show("view-gamemap");
};
function renderPath(zone){
  var levels = levelsOf(zone), prog = zoneProg(zone);
  var H = levels.length * 142 + 44;
  var xs = [50, 26, 68, 38, 62, 28, 55, 34, 66, 44, 58, 30];
  var pts = levels.map(function(lv, i){ return {x: xs[i % xs.length], y: 80 + i * 142}; });
  var path = "M " + pts.map(function(p){ return p.x*4.3 + " " + p.y; }).join(" L ");
  var html = '<svg viewBox="0 0 430 ' + H + '" preserveAspectRatio="none"><path d="' + path +
    '" fill="none" stroke="#F6CDD8" stroke-width="7" stroke-dasharray="1 14" stroke-linecap="round"/></svg>';
  levels.forEach(function(lv, i){
    var stars = prog[lv.id] || 0;
    var unlocked = i === 0 || (prog[levels[i-1].id] || 0) > 0;
    var cls = stars ? "done" : (unlocked ? "open" : "locked");
    var L = lt(lv);
    html += '<div class="gnode ' + cls + '" style="left:' + pts[i].x + '%; top:' + pts[i].y + 'px;">' +
      '<div class="ball' + (lv.boss ? " boss" : "") + '" data-lv="' + lv.id + '">' + (lv.boss ? "BOSS" : lv.id) + '</div>' +
      '<div class="stars">' + (stars ? starsStr(stars) : "") + '</div>' +
      '<div class="lb">' + esc(L.title) + (L.sub ? '<br><span style="color:var(--faint); font-weight:400;">' + esc(L.sub) + '</span>' : "") + '</div>';
    if(unlocked){
      html += '<div class="modes">' +
        (lv.boss ? "" : '<button class="modebtn" data-mode="learn" data-lv="' + lv.id + '">' + esc(gt("mode_learn")) + '</button>') +
        '<button class="modebtn test" data-mode="test" data-lv="' + lv.id + '">' + esc(gt("mode_test")) + '</button></div>';
    }
    html += '</div>';
  });
  var box = $("gpath");
  box.style.height = H + "px";
  box.innerHTML = html;
  Array.prototype.forEach.call(box.querySelectorAll(".gnode.open .ball, .gnode.done .ball"), function(el){
    el.addEventListener("click", function(){ startLevel(zone, parseInt(el.getAttribute("data-lv"), 10), "test"); });
  });
  Array.prototype.forEach.call(box.querySelectorAll(".modebtn"), function(el){
    el.addEventListener("click", function(ev){
      ev.stopPropagation();
      startLevel(zone, parseInt(el.getAttribute("data-lv"), 10), el.getAttribute("data-mode"));
    });
  });
}
$("btn-gmap-back").addEventListener("click", function(){ show("view-catalog"); });

/* ---------------- leaderboard ---------------- */
window.openBoard = function(){
  show("view-board");
  var body = $("board-body");
  body.innerHTML = '<div class="board-note">' + esc(gt("board_loading")) + '</div>';
  var code = window.PACK_CODE && window.PACK_CODE();
  if(!code || !window.PACK_RPC){ renderBoardLocal(); return; }
  submitScore().then(function(r1){
    if(!r1 || !r1.ok){ renderBoardLocal(); return; }
    window.PACK_RPC("pack_leaderboard", {p_code: code}).then(function(r2){
      if(!r2 || !r2.ok || !r2.top){ renderBoardLocal(); return; }
      renderBoard(r2);
    }).catch(function(){ renderBoardLocal(); });
  });
};
function renderBoardLocal(){
  $("board-body").innerHTML = '<div class="board-note">' + gt("board_soon", {t: totalScore()}) + '</div>';
}
function renderBoard(r){
  var rows = r.top || [], me = r.me || null;
  var html = "";
  if(me && me.rank){
    html += '<div class="brow me"><div class="rk">' + me.rank + '</div><div class="nm">' + esc(me.nickname || myNickname()) + '</div><div class="sc">' + me.score + '</div></div>';
  } else {
    html += '<div class="board-note">' + gt("board_not_ranked", {t: totalScore()}) + '</div>';
  }
  rows.forEach(function(row){
    html += '<div class="brow' + (row.mine ? " me" : "") + '"><div class="rk">' + row.rank + '</div><div class="nm">' + esc(row.nickname) + '</div><div class="sc">' + row.score + '</div></div>';
  });
  if(!rows.length) html += '<div class="board-note">' + esc(gt("board_empty")) + '</div>';
  $("board-body").innerHTML = html;
}
function editNickname(){
  var s = loadScore();
  var v = window.prompt(gt("nick_prompt"), s.nickname || myNickname());
  if(v === null) return;
  v = sanitizeNick(v);
  if(v) s.nickname = v; else delete s.nickname;
  saveScore(s);
  syncScorebar();
  submitScore();
}
/* 登录页昵称框与游戏内共用同一份存储（scoreKey 的 nickname 字段） */
window.PACK_NICK_FOR = function(codeStr){ // 登录页预填：先查该密码绑定的昵称，再退回上次用过的昵称
  var last4 = String(codeStr || "").trim().toUpperCase().slice(-4);
  try{
    if(last4){
      var s = JSON.parse(localStorage.getItem("hana_score_v1_" + last4) || "{}");
      if(s && s.nickname) return s.nickname;
    }
    return localStorage.getItem("hana_nick_last") || "";
  }catch(e){ return ""; }
};
window.PACK_SET_NICKNAME = function(v){ // 登录时调用：写入当前密码的积分存档（与改昵称入口同源）
  var nick = sanitizeNick(v);
  var s = loadScore();
  if(nick){ s.nickname = nick; try{ localStorage.setItem("hana_nick_last", nick); }catch(e){} }
  else delete s.nickname;
  saveScore(s);
  syncScorebar();
  submitScore();
  return nick;
};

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
function qPair(item, levelItems, toKata){
  // 平片配对题：看平假名选片假名 / 看片假名选平假名。
  // 干扰项优先形近字（真陷阱，取自易认错组），其次同关其他假名。
  var promptCh = toKata ? item.disp : item.mate;
  var answer = toKata ? item.mate : item.disp;
  var seen = {}, uniq = [];
  levelItems.forEach(function(x){
    var c = toKata ? x.mate : x.disp;
    if(c && c !== answer && !seen[c]){ seen[c] = 1; uniq.push(c); }
  });
  var picks = similarOf(answer).filter(function(c){ return uniq.indexOf(c) >= 0; }).slice(0, 2);
  var rest = shuffle(uniq.filter(function(c){ return picks.indexOf(c) < 0; }));
  while(picks.length < 3 && rest.length) picks.push(rest.pop());
  if(picks.length < 3){ // 小行（如 や行/わ行 只有 3 个音）行内凑不满时，用同体系其他假名补足 4 个选项
    var gPool = shuffle((toKata ? allKanaK : allKanaH).map(function(x){ return x.disp; }));
    while(picks.length < 3 && gPool.length){
      var gc = gPool.pop();
      if(gc !== answer && picks.indexOf(gc) < 0) picks.push(gc);
    }
  }
  return {type:"choice", kind:"pair", pairTo: toKata ? "k" : "h", item:item, promptCh:promptCh,
    options: shuffle(picks.concat([answer]).map(function(v){ return {v:v, ok:v===answer}; })),
    answer: answer};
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
function qMean(item, poolCn){ // loanword: 看词选意思（当前语言）
  return {type:"choice", kind:"mean", item:item,
    options: opts4(item.cn, poolCn, "cn"), answer:item.cn};
}
function qListenWord(item, poolDisp){ // loanword: 听音选词
  return {type:"choice", kind:"listenword", item:item,
    options: opts4(item.disp, poolDisp, "disp"), answer:item.disp};
}
function locWordItems(items){ // attach localized meaning to loanword items for this run
  return items.map(function(it){
    if(it.isWord){ var c = Object.assign({}, it); c.cn = cnOf(it); return c; }
    return it;
  });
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
      var wordPool = locWordItems(pool.filter(function(x){ return x.isWord; }));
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
    var witems = locWordItems(items);
    witems.forEach(function(it){ steps.push({type:"learn", item:it}); });
    var qs2 = [], disps = witems.map(function(x){return x.disp;}), cns = witems.map(function(x){return x.cn;});
    sample(witems, 8).forEach(function(it){ qs2.push(qListenWord(it, disps)); });
    sample(witems, 8).forEach(function(it){ qs2.push(qMean(it, cns)); });
    steps = steps.concat(shuffle(qs2));
    steps.push({type:"match", pairs: sample(witems, 5).map(function(it){ return {l:it.disp, r:it.cn, audio:it.audio, small:true}; })});
    steps.push({type:"match", pairs: sample(witems, 5).map(function(it){ return {l:it.disp, r:it.cn, audio:it.audio, small:true}; })});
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
    sample(items, 7).forEach(function(it){
      // 听音选字：滤掉与答案同音的另一字形（が/ガ 同音同读，避免一道题两个正确答案）
      var pool = disps.filter(function(c){ return c === it.disp || romajiOf[c] !== it.romaji; });
      qs4.push(qListen(it, pool));
    });
    sample(items, 7).forEach(function(it){ qs4.push(qSee(it, roms)); });
    steps = steps.concat(shuffle(qs4));
    // 配对：同一读音只取一个字形，避免 が→ga 与 ガ→ga 同时出现
    var seenR = {}, mItems = [];
    shuffle(items).forEach(function(it){ if(!seenR[it.romaji]){ seenR[it.romaji] = 1; mItems.push(it); } });
    steps.push({type:"match", pairs: sample(mItems, 5).map(function(it){ return {l:it.disp, r:it.romaji, audio:it.audio}; })});
    sample(items, 3).forEach(function(it){ steps.push({type:"trace", item:it}); });
    return steps;
  }
  if(lv.abbr){
    // 专题关：16 张学卡（测试模式会被 startLevel 滤掉）+ 约 14 题：
    // 看缩略选全称 ×6 / 看全称选缩略 ×4 / 看缩略选意思 ×3 / 陷阱题 ×1
    var aAll = abbrItems(), aReal = aAll.filter(function(x){ return !x.trap; });
    aAll.forEach(function(it){ steps.push({type:"learn", item:it}); });
    var qsa = [];
    sample(aReal, 6).forEach(function(it){ qsa.push(qAbbrFull(it, aReal)); });
    sample(aReal, 4).forEach(function(it){ qsa.push(qFullAbbr(it, aReal)); });
    sample(aReal, 3).forEach(function(it){ qsa.push(qAbbrMean(it, aReal)); });
    qsa.push(qTrap(aAll));
    return steps.concat(shuffle(qsa));
  }
  // row level（一行一关）：items 是该行「每音一条」的平假名条目（mate=片假名）；
  // 测试展开成平片全形态出题，核心是同行平片互认，平片题量大致各半。
  var sounds = items;
  var forms = sounds.concat(kanaItems([lv.row], "k"));
  sounds.forEach(function(it){ steps.push({type:"learn", item:it}); });
  function listenPool(it){
    // 听音选字：滤掉同音的另一字形（あ/ア 同音，避免双正确答案）；小行选项不足时同体系补足
    var pool = forms.map(function(x){ return x.disp; })
      .filter(function(c){ return c === it.disp || romajiOf[c] !== it.romaji; });
    if(pool.length < 4){
      var extra = (scriptOf(it.disp) === "k" ? allKanaK : allKanaH).map(function(x){ return x.disp; })
        .filter(function(c){ return pool.indexOf(c) < 0 && romajiOf[c] !== it.romaji; });
      pool = pool.concat(shuffle(extra).slice(0, 6 - pool.length));
    }
    return pool;
  }
  var qs5 = [];
  sample(forms, 4).forEach(function(it){ qs5.push(qListen(it, listenPool(it))); });
  sample(forms, 4).forEach(function(it){
    var roms = sounds.map(function(x){ return x.romaji; });
    if(roms.length < 4) roms = roms.concat(allKanaH.map(function(x){ return x.romaji; })
      .filter(function(r){ return roms.indexOf(r) < 0; }));
    qs5.push(qSee(it, roms));
  });
  // 桥接题：看平选片 ×2 + 看片选平 ×2（行内出题）
  var pItems = sample(sounds, 4);
  if(pItems[0]) qs5.push(qPair(pItems[0], sounds, true));
  if(pItems[1]) qs5.push(qPair(pItems[1], sounds, true));
  if(pItems[2]) qs5.push(qPair(pItems[2], sounds, false));
  if(pItems[3]) qs5.push(qPair(pItems[3], sounds, false));
  steps = steps.concat(shuffle(qs5));
  // 配对（假名↔罗马音，无读音）：同一读音只取一个形态，避免右列出现两个相同罗马音
  var seenR = {}, mForms = [];
  shuffle(forms).forEach(function(it){ if(!seenR[it.romaji]){ seenR[it.romaji] = 1; mForms.push(it); } });
  steps.push({type:"match", pairs: sample(mForms, 5).map(function(it){ return {l:it.disp, r:it.romaji, audio:it.audio}; })});
  // 描红：平、片各至少一题，再随机补一题
  var hPick = sample(sounds, 1)[0], kPick = sample(kanaItems([lv.row], "k"), 1)[0], xPick = sample(forms, 1)[0];
  if(hPick) steps.push({type:"trace", item:hPick});
  if(kPick) steps.push({type:"trace", item:kPick});
  if(xPick) steps.push({type:"trace", item:xPick});
  return steps;
}
function buildLearnSteps(zone, lv){
  // 学习模式：只有学卡，顺序浏览
  if(lv.boss) return [];
  if(lv.kanji) return lv.items().map(function(e){ return {type:"learn", item:e}; });
  if(lv.abbr) return abbrItems().map(function(it){ return {type:"learn", item:it}; });
  if(lv.words) return locWordItems(lv.items()).map(function(it){ return {type:"learn", item:it}; });
  if(lv.confusable) return D.gojuon.confusables.map(function(g){ return {type:"learn", item:{groupCard:g}}; });
  if(lv.grouped){
    var out = [];
    D.gojuon.dakuten.forEach(function(row){ out.push({type:"learn", item:{rowCard:row}}); });
    D.gojuon.yoon.forEach(function(row){ out.push({type:"learn", item:{rowCard:{name:"拗音 "+row.base, items:row.items}}}); });
    return out;
  }
  return lv.items().map(function(it){ return {type:"learn", item:it}; });
}

/* ---------------- countdown（选择题 5 秒） ---------------- */
var QT = {raf:0, active:false, paused:false, deadline:0, remain:0, total:5000, cb:null, el:null, fill:null, num:null, lastSec:-1};
function qtStop(){
  QT.active = false; QT.paused = false; QT.cb = null; QT.lastSec = -1;
  if(QT.raf) cancelAnimationFrame(QT.raf);
  QT.raf = 0;
}
function qtRender(left){
  if(QT.fill) QT.fill.style.width = Math.max(0, left / QT.total * 100) + "%";
  if(QT.num) QT.num.textContent = Math.max(0, Math.ceil(left / 1000));
  if(QT.el) QT.el.classList.toggle("hurry", left <= 2000 && left > 0);
}
function qtTick(){
  if(!QT.active) return;
  if(!QT.paused){
    var left = QT.deadline - performance.now();
    if(left <= 0){
      qtRender(0);
      var cb = QT.cb;
      qtStop();
      if(cb) cb();
      return;
    }
    qtRender(left);
    var sec = Math.ceil(left / 1000);
    if(QT.lastSec >= 0 && sec < QT.lastSec) SFX.tick(sec <= 1); // 每跨过一秒轻响一次，进入最后一秒稍强
    QT.lastSec = sec;
  }
  QT.raf = requestAnimationFrame(qtTick);
}
function qtStart(seconds, cb){
  qtStop();
  QT.total = seconds * 1000;
  QT.remain = QT.total;
  QT.deadline = performance.now() + QT.total;
  QT.cb = cb; QT.active = true; QT.paused = false; QT.lastSec = seconds;
  qtRender(QT.total);
  QT.raf = requestAnimationFrame(qtTick);
}
document.addEventListener("visibilitychange", function(){
  if(!QT.active) return;
  if(document.hidden){
    QT.remain = Math.max(0, QT.deadline - performance.now());
    QT.paused = true;
  } else if(QT.paused){
    QT.deadline = performance.now() + QT.remain;
    QT.paused = false;
  }
});
window.QT = QT;

/* ---------------- 实时分数条 + 加分飘字（仅测试模式） ---------------- */
function syncPlayScore(pulse, val){
  var chip = $("play-score");
  if(!chip) return;
  if(!run || run.mode !== "test"){ chip.classList.add("hidden"); return; }
  chip.classList.remove("hidden");
  chip.textContent = gt("score_pts", {n: (typeof val === "number" ? val : run.score)});
  if(pulse){ chip.classList.remove("pulse"); void chip.offsetWidth; chip.classList.add("pulse"); }
}
function spawnPlus(btn, n){
  if(!btn) return;
  var s = document.createElement("span");
  s.className = "plus-float";
  s.textContent = "+" + n;
  btn.appendChild(s);
  setTimeout(function(){ if(s.parentNode) s.parentNode.removeChild(s); }, 1000);
}

/* ---------------- runner ---------------- */
var run = null;
function startLevel(zone, lvId, mode){
  ensurePack(zone);
  var lv = levelsOf(zone).filter(function(x){ return x.id === lvId; })[0];
  if(!lv) return;
  mode = mode === "learn" && !lv.boss ? "learn" : "test";
  var steps = mode === "learn" ? buildLearnSteps(zone, lv)
    : buildSteps(zone, lv).filter(function(s){ return s.type !== "learn"; });
  run = {zone:zone, lv:lv, mode:mode, steps:steps, idx:0, score:0,
         choiceTotal:0, choiceFirst:0, matchErr:0, matchTotal:0, matchFirst:0, requeued:{}, done:false, stepAnswered:false};
  $("play-lvname").textContent = lt(lv).title + (mode === "learn" ? " · " + gt("mode_learn") : "");
  syncPlayScore(false);
  show("view-play");
  nextStep();
}
$("btn-play-x").addEventListener("click", function(){
  qtStop();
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
  qtStop();
  if(!run) return;
  run.stepAnswered = false;
  setBar();
  if(run.idx >= run.steps.length){
    if(run.mode === "learn") renderLearnDone(); else finishLevel();
    return;
  }
  var st = run.steps[run.idx];
  if(st.type === "learn") renderLearn(st);
  else if(st.type === "choice") renderChoice(st);
  else if(st.type === "match") renderMatch(st);
  else if(st.type === "trace") renderTrace(st);
}
function advance(){ if(run){ run.idx++; nextStep(); } }

function learnCardInner(it){
  var en = LANG() === "en";
  if(it.groupCard){
    var g = it.groupCard;
    var point = en && window.GOJUON_EN && window.GOJUON_EN.points[g.pair] ? window.GOJUON_EN.points[g.pair] : g.point;
    return '<div class="big" style="font-size:40px;">' + esc(g.pair) + '</div>' +
      '<div class="ex" style="text-align:left;">' + esc(point) + '</div>' +
      g.words.map(function(w){ return '<div class="ex">' + esc(w.w) + ' <span class="cn">' + esc(glossCn(w.cn)) + '</span> <button class="spk" data-say="' + esc(w.w) + '">' + esc(gt("listen_btn")) + '</button></div>'; }).join("");
  }
  if(it.rowCard){
    var r = it.rowCard;
    return '<div class="romaji" style="margin-bottom:6px;">' + esc(r.name || "") + '</div>' +
      r.items.map(function(x){ return '<div style="display:inline-block; margin:5px 6px;"><div style="font-size:34px; font-weight:700;">' + esc(x.h) + '<span style="color:var(--faint); font-size:20px; margin:0 4px;">/</span><span style="color:#8A5AA8;">' + esc(x.k) + '</span></div><div style="color:#2E9E7B; font-weight:700;">' + esc(x.r) + '</div></div>'; }).join("") +
      '<div><button class="spk" data-say="' + esc(r.items.map(function(x){return x.h;}).join("、") + "、" + r.items.map(function(x){return x.k;}).join("、")) + '">' + esc(gt("row_listen_btn")) + '</button></div>';
  }
  if(it.word && it.reading){ // kanji entry
    var e2 = en ? n5En(it) : null;
    return '<div class="big word">' + esc(it.word) + '</div>' +
      '<div class="romaji">' + esc(it.reading) + '</div>' +
      '<div class="ex">' + esc(e2 ? e2.meaning : it.meaning) + '</div>' +
      '<button class="spk" data-say="' + esc(it.word) + '">' + esc(gt("listen_btn")) + '</button>' +
      '<div class="sent">' + rubyHtml(it.sentence) + '<span class="cn">' + esc(e2 ? e2.sentence : it.sentenceCn) + '</span></div>';
  }
  if(it.isAbbr){ // 缩略语学卡：正面缩略语大字，点开翻面看全称（汉字带 ruby 注音）+ 释义
    var fullHtml = it.trap
      ? '<div class="romaji" style="font-size:24px;">' + esc(it.abbr) + '</div>' +
        '<div class="ex" style="color:#C2452D; font-weight:700;">' + esc(gt("abbr_trap_note")) + '</div>'
      : '<div class="romaji" style="font-size:24px;">' + (it.segs ? rubyHtml(it.segs) : esc(it.full)) + '</div>';
    return '<div class="big word">' + esc(it.abbr) + '</div>' +
      '<button class="spk" data-say="' + esc(it.audio) + '">' + esc(gt("listen_btn")) + '</button>' +
      '<div><button class="btn ghost" data-flip="1" style="margin-top:10px;">' + esc(gt("abbr_flip")) + '</button></div>' +
      '<div id="abbr-back" style="display:none; margin-top:12px;">' +
      '<div class="ex" style="color:var(--faint);">' + esc(gt("abbr_full_label")) + '</div>' + fullHtml +
      '<div class="ex">' + esc(it.cn) + '</div></div>';
  }
  if(it.isWord){ // loanword (cn already localized in locWordItems)
    return '<div class="big word">' + esc(it.disp) + '</div>' +
      '<div class="ex">' + esc(it.cn) + '</div>' +
      '<button class="spk" data-say="' + esc(it.audio) + '">' + esc(gt("listen_btn")) + '</button>';
  }
  var h;
  if(it.mate){
    // 平假名 / 片假名同级并列对照（不再是底部灰色小字）
    var hCh = scriptOf(it.disp) === "h" ? it.disp : it.mate;
    var kCh = scriptOf(it.disp) === "h" ? it.mate : it.disp;
    h = '<div class="kana-pair">' +
      '<div class="kp"><div class="big">' + esc(hCh) + '</div><div class="kp-tag">' + esc(gt("tag_hira")) + '</div></div>' +
      '<div class="kp"><div class="big">' + esc(kCh) + '</div><div class="kp-tag">' + esc(gt("tag_kata")) + '</div></div>' +
      '</div><div class="romaji">' + esc(it.romaji) + '</div>';
  } else {
    h = '<div class="big">' + esc(it.disp) + '</div><div class="romaji">' + esc(it.romaji) + '</div>';
  }
  h += '<button class="spk" data-say="' + esc(it.audio) + '">' + esc(gt("listen_btn")) + '</button>';
  if(it.ex) h += '<div class="ex">' + esc(gt("example_label")) + esc(it.ex) + ' <span class="cn">' + esc(glossCn(it.exCn || "")) + '</span> <button class="spk" data-say="' + esc(it.ex) + '">🔊</button></div>';
  return h;
}
function renderLearn(st){
  var body = $("play-body");
  var isLast = run && run.idx >= run.steps.length - 1;
  var nav = '<div class="learn-nav">' +
    (run && run.idx > 0 ? '<button class="btn ghost" id="btn-prev-step">' + esc(gt("learn_prev")) + '</button>' : "") +
    '<button class="btn" id="btn-next-step">' + esc(isLast ? gt("learn_done_btn") : gt("learn_next")) + '</button></div>';
  body.innerHTML = '<div class="q-tip">' + esc(gt("learn_tip")) + '</div><div class="learn-card">' + learnCardInner(st.item) +
    '</div>' + nav;
  Array.prototype.forEach.call(body.querySelectorAll("[data-say]"), function(b){
    b.addEventListener("click", function(){ playJP(b.getAttribute("data-say")); });
  });
  Array.prototype.forEach.call(body.querySelectorAll("[data-flip]"), function(b){
    b.addEventListener("click", function(){
      var back = document.getElementById("abbr-back");
      if(!back) return;
      var open = back.style.display !== "none";
      back.style.display = open ? "none" : "";
      b.textContent = open ? gt("abbr_flip") : gt("abbr_back");
    });
  });
  $("btn-next-step").addEventListener("click", advance);
  var pv = $("btn-prev-step");
  if(pv) pv.addEventListener("click", function(){ if(run && run.idx > 0){ run.idx--; nextStep(); } });
  var it = st.item;
  if(it.audio) setTimeout(function(){ playJP(it.audio); }, 250);
  if(it.word) setTimeout(function(){ playJP(it.word); }, 250);
}
function renderLearnDone(){
  if(!run) return;
  run.done = true;
  qtStop();
  var body = $("play-body");
  body.innerHTML = '<div class="result-card">' +
    '<div style="font-size:44px;">🎉</div>' +
    '<h3>' + esc(gt("learn_done_t")) + '</h3><p>' + esc(gt("learn_done_d")) + '</p>' +
    '<button class="btn big" id="btn-learn-test" style="margin-bottom:9px;">' + esc(gt("learn_start_test")) + '</button>' +
    '<button class="btn ghost big" id="btn-learn-map">' + esc(gt("btn_map")) + '</button></div>';
  $("pbar-fill").style.width = "100%";
  SFX.pop();
  $("btn-learn-test").addEventListener("click", function(){ startLevel(run.zone, run.lv.id, "test"); });
  $("btn-learn-map").addEventListener("click", function(){ var z = run.zone; run = null; window.openGameMap(z); });
}

function choicePrompt(st){
  var it = st.item;
  if(st.kind === "listen") return '<div class="q-tip">' + esc(gt("q_listen_kana")) + '</div><div class="q-prompt"><button class="spk" id="q-spk" style="font-size:19px; padding:16px 34px;">' + esc(gt("q_speaker")) + '</button></div>';
  if(st.kind === "listenword") return '<div class="q-tip">' + esc(gt("q_listen_word")) + '</div><div class="q-prompt"><button class="spk" id="q-spk" style="font-size:19px; padding:16px 34px;">' + esc(gt("q_speaker")) + '</button></div>';
  if(st.kind === "see") return '<div class="q-tip">' + esc(gt("q_see")) + '</div><div class="q-prompt"><div class="qbig">' + esc(it.disp) + '</div></div>';
  if(st.kind === "pair") return '<div class="q-tip">' + esc(gt(st.pairTo === "k" ? "q_pair_k" : "q_pair_h")) + '</div><div class="q-prompt"><div class="qbig">' + esc(st.promptCh) + '</div></div>';
  if(st.kind === "read") return '<div class="q-tip">' + esc(gt("q_read")) + '</div><div class="q-prompt"><div class="qbig word">' + esc(it.word) + '</div></div>';
  if(st.kind === "word") return '<div class="q-tip">' + esc(gt("q_word", {r: it.reading})) + '</div><div class="q-prompt"><div class="qread">' + esc(it.reading) + '</div></div>';
  if(st.kind === "mean") return '<div class="q-tip">' + esc(gt("q_mean")) + '</div><div class="q-prompt"><div class="qbig word">' + esc(it.disp) + '</div><button class="spk" id="q-hint">' + esc(gt("listen_btn")) + '</button></div>';
  if(st.kind === "a2f") return '<div class="q-tip">' + esc(gt("q_a2f")) + '</div><div class="q-prompt"><div class="qbig word">' + esc(it.abbr) + '</div><button class="spk" id="q-hint">' + esc(gt("listen_btn")) + '</button></div>';
  if(st.kind === "f2a") return '<div class="q-tip">' + esc(gt("q_f2a")) + '</div><div class="q-prompt"><div class="qbig word">' + (it.segs ? rubyHtml(it.segs) : esc(it.full)) + '</div></div>';
  if(st.kind === "a2m") return '<div class="q-tip">' + esc(gt("q_mean")) + '</div><div class="q-prompt"><div class="qbig word">' + esc(it.abbr) + '</div><button class="spk" id="q-hint">' + esc(gt("listen_btn")) + '</button></div>';
  if(st.kind === "trap") return '<div class="q-tip">' + esc(gt("q_trap")) + '</div><div class="q-prompt"><div class="qbig">🤔</div></div>';
  return "";
}
function altForm(st){
  // build the alternate-form re-queue step for a missed item
  var it = st.item, alt = null;
  if(st.kind === "listen" || st.kind === "see"){
    var pool = (run.lv.items() || []);
    var disps = pool.map(function(x){ return x.disp; }), roms = pool.map(function(x){ return x.romaji; });
    if(disps.length < 4){ disps = allKanaH.map(function(x){return x.disp;}); roms = allKanaH.map(function(x){return x.romaji;}); }
    alt = st.kind === "listen" ? qSee(it, roms)
      : qListen(it, disps.filter(function(c){ return c === it.disp || romajiOf[c] !== it.romaji; }));
  }
  else if(st.kind === "pair"){
    // 配对题回炉：换方向再考一次（看平选片 ↔ 看片选平）
    alt = qPair(it, (run.lv.items() || []), st.pairTo !== "k");
  }
  else if(st.kind === "read") alt = qWord(it, D.n5);
  else if(st.kind === "word") alt = qRead(it, D.n5);
  else if(st.kind === "mean" || st.kind === "listenword"){
    var ws = locWordItems(loanItems());
    alt = st.kind === "mean" ? qListenWord(it, ws.map(function(w){return w.disp;})) : qMean(it, ws.map(function(w){return w.cn;}));
  }
  else if(st.kind === "a2f") alt = qFullAbbr(it, abbrReal());
  else if(st.kind === "f2a") alt = qAbbrFull(it, abbrReal());
  else if(st.kind === "a2m") alt = qAbbrFull(it, abbrReal());
  else if(st.kind === "trap") alt = qAbbrMean(it, abbrItems()); // 陷阱题回炉：改考陷阱词本身的意思
  if(alt) alt.requeue = true;
  return alt;
}
function renderChoice(st){
  var body = $("play-body");
  var small = (st.kind === "read" || st.kind === "word" || st.kind === "mean" || st.kind === "listenword" ||
               st.kind === "a2f" || st.kind === "f2a" || st.kind === "a2m" || st.kind === "trap");
  body.innerHTML =
    '<div class="qtimer" id="qtimer"><div class="qtimer-track"><i id="qtimer-fill"></i></div><div class="qtimer-num" id="qtimer-num">5</div></div>' +
    choicePrompt(st) +
    '<div class="opts2">' + st.options.map(function(o, i){
      return '<button class="opt2' + (small ? " small" : "") + '" data-i="' + i + '">' + esc(o.v) + '</button>';
    }).join("") + '</div><div class="feedback" id="fb"></div>';
  QT.el = $("qtimer"); QT.fill = $("qtimer-fill"); QT.num = $("qtimer-num");
  var spk = $("q-spk");
  if(spk){
    var t = st.item.audio || st.item.word;
    spk.addEventListener("click", function(){ playJP(t); });
    setTimeout(function(){ playJP(t); }, 300);
  }
  var hint = $("q-hint");
  if(hint) hint.addEventListener("click", function(){ playJP(st.item.audio || st.item.word); });
  var answered = false;
  function resolve(pickedBtn, timedOut){
    if(answered) return;
    answered = true;
    if(run) run.stepAnswered = true;
    qtStop();
    var picked = pickedBtn ? st.options[parseInt(pickedBtn.getAttribute("data-i"), 10)] : null;
    var fb = $("fb");
    Array.prototype.forEach.call(body.querySelectorAll(".opt2"), function(b){ b.disabled = true; });
    run.choiceTotal++;
    if(!timedOut && picked && picked.ok){
      pickedBtn.classList.add("right");
      run.choiceFirst++;
      run.score += st.requeue ? 5 : 10;
      spawnPlus(pickedBtn, st.requeue ? 5 : 10);
      syncPlayScore(true);
      SFX.correct();
      fb.className = "feedback ok";
      fb.innerHTML = esc(gt("fb_correct")) + '<button class="btn" id="fb-next">' + esc(gt("fb_continue")) + '</button>';
    } else {
      if(pickedBtn){
        pickedBtn.classList.add("wrong");
        pickedBtn.classList.add("shake");
        setTimeout(function(){ pickedBtn.classList.remove("shake"); }, 360);
      }
      Array.prototype.forEach.call(body.querySelectorAll(".opt2"), function(b){
        if(st.options[parseInt(b.getAttribute("data-i"), 10)].ok) b.classList.add("right");
      });
      var key = (st.item.disp || st.item.word || "") + st.kind;
      if(!run.requeued[key]){
        run.requeued[key] = 1;
        var alt = altForm(st);
        if(alt) run.steps.push(alt);
      }
      if(timedOut) SFX.timeout(); else SFX.wrong();
      fb.className = "feedback ng";
      fb.innerHTML = esc(gt(timedOut ? "fb_timeout" : "fb_wrong", {a: st.answer})) + '<button class="btn" id="fb-next">' + esc(gt("fb_continue")) + '</button>';
    }
    $("fb-next").addEventListener("click", advance);
  }
  Array.prototype.forEach.call(body.querySelectorAll(".opt2"), function(btn){
    btn.addEventListener("click", function(){ resolve(btn, false); });
  });
  qtStart(5, function(){ resolve(null, true); });
}

function renderMatch(st){
  var body = $("play-body");
  var lefts = shuffle(st.pairs), rights = shuffle(st.pairs);
  body.innerHTML = '<div class="qtimer" id="qtimer"><div class="qtimer-track"><i id="qtimer-fill"></i></div><div class="qtimer-num" id="qtimer-num">' + (5 * st.pairs.length) + '</div></div>' +
    '<div class="q-tip">' + esc(st.pairs[0].small ? gt("match_tip_words") : gt("match_tip_kana")) + '</div>' +
    '<div class="match-wrap"><div class="match-col">' +
    lefts.map(function(p, i){ return '<button class="mbtn' + (p.small ? " small" : "") + '" data-side="l" data-i="' + i + '">' + esc(p.l) + '</button>'; }).join("") +
    '</div><div class="match-col">' +
    rights.map(function(p, i){ return '<button class="mbtn small" data-side="r" data-i="' + i + '">' + esc(p.r) + '</button>'; }).join("") +
    '</div></div><div class="feedback" id="fb"></div>';
  QT.el = $("qtimer"); QT.fill = $("qtimer-fill"); QT.num = $("qtimer-num");
  // 防试错规则（2026-12-02 用户反馈：旧版选错只是抖一下、左边保持选中，
  // 可以挨个点右边靠排除法试出答案 = 变相泄题）：
  // 1) 每对只有第一次点对才算「首答正确」，计入成绩；试错配上的不算分。
  // 2) 选错立刻取消左边选中，必须重新选左边，不能按住一对挨个试。
  // 3) 同一对错 2 次直接判错锁定（左右两块置灰标红），本步结束时公布正确答案复习。
  var selL = null, donePairs = 0, firstTry = 0, counted = false, over = false;
  var wrongs = {}, missed = [];
  function keyOf(p){ return p.l + "||" + p.r; }
  function markFail(btn){
    btn.classList.add("fail");
    btn.style.background = "#FDE8EC"; btn.style.color = "#B04A68";
    btn.style.opacity = "0.72"; btn.style.cursor = "default"; btn.style.boxShadow = "none";
  }
  function stepDone(){
    over = true;
    qtStop();
    if(!counted){ counted = true; run.matchTotal += st.pairs.length; run.matchFirst += firstTry; }
    var fb = $("fb");
    if(missed.length){
      fb.className = "feedback ng";
      fb.innerHTML = esc(gt("match_review")) + "<br>" +
        missed.map(function(p){ return esc(p.l) + " = " + esc(p.r); }).join(" · ") +
        '<button class="btn" id="fb-next">' + esc(gt("fb_continue")) + '</button>';
    } else {
      fb.className = "feedback ok";
      fb.innerHTML = esc(gt("match_done")) + '<button class="btn" id="fb-next">' + esc(gt("fb_continue")) + '</button>';
    }
    $("fb-next").addEventListener("click", advance);
  }
  Array.prototype.forEach.call(body.querySelectorAll(".mbtn"), function(btn){
    btn.addEventListener("click", function(){
      if(over) return;
      if(btn.classList.contains("hit") || btn.classList.contains("fail")) return;
      var side = btn.getAttribute("data-side"), idx = parseInt(btn.getAttribute("data-i"), 10);
      if(side === "l"){
        Array.prototype.forEach.call(body.querySelectorAll('.mbtn[data-side="l"]'), function(b){ b.classList.remove("sel"); });
        btn.classList.add("sel");
        selL = {btn:btn, pair:lefts[idx]};
        // 配对题做题中不播读音（点左块念音 = 直接泄答案），只保留操作音效
        return;
      }
      if(!selL) return;
      var rp = rights[idx], key = keyOf(selL.pair), lb = selL.btn, pairObj = selL.pair;
      if(rp.l === selL.pair.l && rp.r === selL.pair.r){
        btn.classList.add("hit"); lb.classList.add("hit"); lb.classList.remove("sel");
        // 配对成功也不念读音（仍在做题过程中），成功反馈只用 pop 音效
        SFX.pop();
        if(!wrongs[key]) firstTry++;
        selL = null; donePairs++;
        if(donePairs >= st.pairs.length) stepDone();
      } else {
        run.matchErr++;
        wrongs[key] = (wrongs[key] || 0) + 1;
        SFX.miss();
        btn.classList.add("shake"); lb.classList.add("shake");
        var failNow = wrongs[key] >= 2;
        if(failNow){ missed.push(selL.pair); }
        setTimeout(function(){ btn.classList.remove("shake"); lb.classList.remove("shake"); }, 350);
        lb.classList.remove("sel");
        selL = null;
        if(failNow){
          // 判错锁定的是这一对本身：左块 + 与它真正对应的右块（不是刚误点的那个右块，
          // 那个右块属于别的对，还要留给人家配）
          markFail(lb);
          Array.prototype.forEach.call(body.querySelectorAll('.mbtn[data-side="r"]'), function(b){
            var j = parseInt(b.getAttribute("data-i"), 10);
            if(rights[j] === pairObj) markFail(b);
          });
          donePairs++;
          if(donePairs >= st.pairs.length) stepDone();
        }
      }
    });
  });
  // 每题 5 秒（2026-12-05 用户指示统一）：配对题按每对 5 秒计整题时限；
  // 超时未配完的对子全部记入 missed 复习名单，未完成部分不计首答分。
  qtStart(5 * st.pairs.length, function(){
    if(over) return;
    Array.prototype.forEach.call(body.querySelectorAll('.mbtn[data-side="l"]'), function(b){
      if(b.classList.contains("hit") || b.classList.contains("fail")) return;
      var j = parseInt(b.getAttribute("data-i"), 10);
      missed.push(lefts[j]);
    });
    SFX.timeout();
    stepDone();
  });
}

function renderTrace(st){
  var body = $("play-body"), it = st.item;
  body.innerHTML = '<div class="qtimer" id="qtimer"><div class="qtimer-track"><i id="qtimer-fill"></i></div><div class="qtimer-num" id="qtimer-num">5</div></div>' +
    '<div class="q-tip">' + esc(gt("trace_tip", {d: it.disp, r: it.romaji})) + '</div>' +
    '<div class="trace-box"><div class="ghost">' + esc(it.disp) + '</div><canvas id="trace-cv" width="264" height="264"></canvas></div>' +
    '<div style="display:flex; gap:9px;"><button class="btn ghost" id="btn-trace-clear" style="flex:1;">' + esc(gt("trace_clear")) + '</button>' +
    '<button class="btn" id="btn-trace-done" style="flex:1;">' + esc(gt("trace_done")) + '</button></div>';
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
  var traceGone = false;
  $("btn-trace-done").addEventListener("click", function(){ if(traceGone) return; traceGone = true; advance(); });
  // 每题 5 秒（2026-12-05 用户指示统一）：描红超时自动进入下一题（描红不计分，无惩罚）。
  QT.el = $("qtimer"); QT.fill = $("qtimer-fill"); QT.num = $("qtimer-num");
  qtStart(5, function(){ if(traceGone) return; traceGone = true; SFX.timeout(); advance(); });
}

function finishLevel(){
  if(!run) return;
  run.done = true;
  qtStop();
  // 正确率 = 选择题首答 + 配对题首答，一起算（旧版配对错误不进正确率、
  // 只在星级里最多扣 15%，靠试错刷配对几乎不影响成绩 — 2026-12-02 改）
  var totItems = run.choiceTotal + (run.matchTotal || 0);
  var totFirst = run.choiceFirst + (run.matchFirst || 0);
  var acc = totItems ? totFirst / totItems : 1;
  var raw = acc;
  var stars = raw >= 0.9 ? 3 : (raw >= 0.7 ? 2 : 1);
  var lv = run.lv, zone = run.zone;
  var passed = !lv.boss || acc >= 0.8;
  if(passed) setStars(zone, lv.id, stars);
  // ---- points: quiz pts + star bonus (+ BOSS bonus); only the level's best counts ----
  var quizPts = run.score || 0;
  var starBonus = passed ? stars * 10 : 0;
  var bossBonus = lv.boss && passed ? 100 : 0;
  var levelScore = quizPts + starBonus + bossBonus;
  var improved = false, total = totalScore();
  if(passed){
    improved = recordBest(zone, lv.id, levelScore);
    total = totalScore();
    if(improved) submitScore();
  }
  if(passed) SFX.fanfare(); else SFX.wrong();
  if(passed) syncPlayScore(true, levelScore); // 实时分数条最终值 = 结算分（答题分 + 星级/BOSS 奖）
  var body = $("play-body");
  var confetti = "";
  if(passed){
    var colors = ["#E56B8C","#4EAF91","#E8A020","#A78BD4","#5B8DEF"];
    for(var i=0;i<26;i++){
      confetti += '<span class="confetti" style="left:' + (Math.random()*96) + '%; background:' + colors[i%5] +
        '; animation-duration:' + (1.1 + Math.random()*1.3) + 's; animation-delay:' + (Math.random()*0.5) + 's;"></span>';
    }
  }
  var pct = Math.round(acc*100), title, desc;
  if(lv.boss && passed && zone === "gojuon"){
    title = gt("res_gojuon_boss_t"); desc = gt("res_gojuon_boss_d", {p: pct});
  } else if(lv.boss && passed){
    title = gt("res_n5_boss_t"); desc = gt("res_n5_boss_d", {p: pct});
  } else if(lv.boss){
    title = gt("res_boss_fail_t"); desc = gt("res_boss_fail_d", {p: pct});
  } else {
    title = gt("res_pass_t");
    desc = gt("res_pass_d", {p: pct, extra: run.matchErr ? gt("res_pass_extra", {n: run.matchErr}) : ""});
  }
  var scoreLine = gt("res_score", {s: levelScore, q: quizPts, b: starBonus, boss: bossBonus ? gt("res_score_boss", {b: bossBonus}) : ""}) +
    (passed ? (improved ? gt("res_new_record") : "") + gt("res_total", {t: total}) : gt("res_not_counted"));
  body.innerHTML = '<div class="result-card">' + confetti +
    '<div class="rstars">' + (passed ? starsStr(stars).split("").map(function(c){ return c === "★" ? "★" : '<span class="off">★</span>'; }).join("") : '<span class="off">★★★</span>') + '</div>' +
    '<h3>' + esc(title) + '</h3><p>' + esc(desc) + '</p>' +
    '<p class="score-line">' + scoreLine + '</p>' +
    (pct < 50 ? '<p class="score-line" style="color:#B04A68;">' + esc(gt("res_low_note")) + '</p>' : "") +
    (lv.boss && passed && zone === "gojuon" ? '<button class="btn big" id="btn-grad-next" style="margin-bottom:9px;">' + esc(gt("btn_grad_next")) + '</button>' : "") +
    (pct < 50 ? '<button class="btn big" id="btn-result-study" style="margin-bottom:9px; background:#B04A68;">' + esc(gt(lv.boss ? "btn_study_boss" : "btn_study")) + '</button>' : "") +
    '<button class="btn big" id="btn-result-map" style="margin-bottom:9px;">' + esc(gt("btn_map")) + '</button>' +
    '<button class="btn ghost big" id="btn-result-retry">' + esc(gt("btn_retry")) + '</button></div>';
  $("pbar-fill").style.width = "100%";
  $("btn-result-map").addEventListener("click", function(){ var z = run.zone; run = null; window.openGameMap(z); });
  $("btn-result-retry").addEventListener("click", function(){ startLevel(run.zone, run.lv.id, "test"); });
  var sb = $("btn-result-study");
  if(sb) sb.addEventListener("click", function(){
    if(run.lv.boss){ var z = run.zone; run = null; window.openGameMap(z); }
    else startLevel(run.zone, run.lv.id, "learn");
  });
  var gn = $("btn-grad-next");
  if(gn) gn.addEventListener("click", function(){ run = null; openChapter("kanji"); });
}

/* ---------------- global bindings ---------------- */
var muteBtn = $("btn-mute");
if(muteBtn) muteBtn.addEventListener("click", function(){ SFX.toggle(); });
SFX.syncIcon();
var boardBtn = $("btn-board");
if(boardBtn) boardBtn.addEventListener("click", function(){ window.openBoard(); });
var nickBtn = $("btn-nick");
if(nickBtn) nickBtn.addEventListener("click", editNickname);
var boardBack = $("btn-board-back");
if(boardBack) boardBack.addEventListener("click", function(){ window.openGameMap(curZone); });
window.startLevel = startLevel;

document.addEventListener("langchange", function(){
  syncScorebar();
  syncPlayScore(false);
  if(!$("view-gamemap").classList.contains("hidden")){ window.openGameMap(curZone); return; }
  if(!$("view-play").classList.contains("hidden") && run && !run.done){
    $("play-lvname").textContent = lt(run.lv).title + (run.mode === "learn" ? " · " + gt("mode_learn") : "");
    if(run.stepAnswered) return; // feedback already on screen; next step renders in the new language
    qtStop();
    var st = run.steps[run.idx];
    if(!st) return;
    if(st.type === "learn") renderLearn(st);
    else if(st.type === "choice") renderChoice(st);
    else if(st.type === "match") renderMatch(st);
    else if(st.type === "trace") renderTrace(st);
  }
});
})();

/* ============================================================
   ABIZ enhance layer (shared: homepage + inner pages)
   Link: <link rel="stylesheet" href=".../assets/enhance.css"> in <head>
         <script src=".../assets/enhance.js" defer></script> before </body>
   Every module is guarded: missing hooks = skipped, never an error.
   Content stays visible if this file fails: hidden states are only
   added here (.enh-pre / .enh-split) right before observing, with
   fallback timeouts that force anything in view to show.
   No reduced-motion gate (Snow's standing rule).
   ============================================================ */
(function(){
"use strict";
function ready(fn){
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",fn);
  else fn();
}
ready(function(){
var $=function(s,r){return (r||document).querySelector(s)};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var finePointer=window.matchMedia&&window.matchMedia("(hover:hover) and (pointer:fine)").matches;
function module(fn){try{fn()}catch(e){if(window.console)console.warn("[enhance]",e)}}

/* ---------- loader upgrade: progress line under the logo ---------- */
module(function(){
  var loader=$("#loader");
  if(!loader||$(".enh-loader-bar",loader))return;
  var bar=document.createElement("div");
  bar.className="enh-loader-bar";bar.innerHTML="<i></i>";
  loader.appendChild(bar);
});

/* ---------- scroll progress + header shrink + back-to-top + parallax ---------- */
var header=$("header.site-header")||$("header");
var progress=document.createElement("div");progress.className="enh-progress";document.body.appendChild(progress);
var topBtn=document.createElement("button");
topBtn.className="enh-top";topBtn.type="button";topBtn.setAttribute("aria-label","Back to top");
topBtn.innerHTML='<span class="enh-ring"></span>&#8593;';
document.body.appendChild(topBtn);
topBtn.addEventListener("click",function(){window.scrollTo({top:0,behavior:"smooth"})});

var parallax=[];
module(function(){
  $$("[data-parallax]").forEach(function(el){
    parallax.push({el:el,speed:parseFloat(el.getAttribute("data-parallax"))||0.06,axis:"y"});
  });
  [[".strip",0.05,"y"],[".foot-strip",0.045,"y"],[".giant .word",0.05,"x"]].forEach(function(cfg){
    var el=$(cfg[0]);
    if(el&&!el.hasAttribute("data-parallax"))parallax.push({el:el,speed:cfg[1],axis:cfg[2]});
  });
});

var ticking=false,lastY=window.scrollY||0;
function onScrollFrame(){
  ticking=false;
  var y=window.scrollY||window.pageYOffset||0;
  var max=document.documentElement.scrollHeight-window.innerHeight;
  var p=max>0?Math.min(1,Math.max(0,y/max)):0;
  progress.style.transform="scaleX("+p+")";
  if(header)header.classList.toggle("enh-scrolled",y>42);
  /* smart header: hide scrolling down past hero/top area, reveal scrolling up */
  if(header){
    var drawerOpen=document.body.classList.contains("enh-drawer-open");
    var dy=y-lastY;
    if(drawerOpen||y<window.innerHeight*0.85){header.classList.remove("enh-hidden")}
    else if(dy>6){header.classList.add("enh-hidden")}
    else if(dy<-6){header.classList.remove("enh-hidden")}
    if(Math.abs(dy)>6)lastY=y;
  }
  topBtn.classList.toggle("show",y>720);
  topBtn.style.setProperty("--p",p.toFixed(3));
  var vh=window.innerHeight;
  parallax.forEach(function(item){
    var r=item.el.getBoundingClientRect();
    if(r.bottom<-80||r.top>vh+80)return;
    var delta=(r.top+r.height/2-vh/2)*-item.speed;
    delta=Math.max(-34,Math.min(34,delta));
    item.el.style.transform=item.axis==="x"
      ?"translateX("+delta.toFixed(1)+"px)"
      :"translateY("+delta.toFixed(1)+"px)";
  });
}
function requestFrame(){if(!ticking){ticking=true;requestAnimationFrame(onScrollFrame)}}
window.addEventListener("scroll",requestFrame,{passive:true});
window.addEventListener("resize",requestFrame);
requestFrame();

/* ---------- drawer: backdrop, burger state, Esc, fallback toggle ---------- */
module(function(){
  var drawer=$("#drawer")||$(".drawer");
  var burger=$("#burger")||$(".burger");
  if(!drawer)return;
  var backdrop=document.createElement("div");
  backdrop.className="enh-backdrop";document.body.appendChild(backdrop);
  function sync(){
    var open=drawer.classList.contains("open");
    backdrop.classList.toggle("on",open);
    document.body.classList.toggle("enh-drawer-open",open);
    if(burger)burger.setAttribute("aria-expanded",open?"true":"false");
  }
  new MutationObserver(sync).observe(drawer,{attributes:true,attributeFilter:["class"]});
  sync();
  backdrop.addEventListener("click",function(){drawer.classList.remove("open")});
  document.addEventListener("keydown",function(e){
    if(e.key==="Escape")drawer.classList.remove("open");
  });
  if(burger){
    /* If the page has no toggle handler of its own, provide one.
       Capture phase on document runs before the page's own burger
       handler, so we can tell whether it already toggled. */
    document.addEventListener("click",function(e){
      if(!(e.target===burger||burger.contains(e.target)))return;
      var before=drawer.classList.contains("open");
      setTimeout(function(){
        if(drawer.classList.contains("open")===before)drawer.classList.toggle("open");
      },60);
    },true);
  }
});

/* ---------- split-text heading reveals (skips typewriters) ---------- */
var splitHeadings=[];
module(function(){
  var heads=$$("main h2, h2.split, .split");
  /* A9: one signature word-rise per page, not on every heading.
     First eligible section heading wins; the rest reveal normally. */
  heads=heads.slice(0,1);
  heads.forEach(function(h){
    if(h.hasAttribute("data-no-split"))return;
    if($(".cursor,[id$='-word'],.typewriter,[data-typewriter]",h))return; /* typewriter: hands off */
    if($("a,img,button,input,svg",h))return;
    if((h.textContent||"").trim().length<3)return;
    var wordIndex=0;
    function wrapText(node){
      var parts=node.nodeValue.split(/(\s+)/);
      var frag=document.createDocumentFragment();
      parts.forEach(function(part){
        if(!part)return;
        if(/^\s+$/.test(part)){frag.appendChild(document.createTextNode(" "));return}
        var span=document.createElement("span");
        span.className="enh-word";span.textContent=part;
        span.style.transitionDelay=Math.min(wordIndex*0.07,0.7)+"s";
        wordIndex++;frag.appendChild(span);
      });
      node.parentNode.replaceChild(frag,node);
    }
    function walk(node){
      Array.prototype.slice.call(node.childNodes).forEach(function(child){
        if(child.nodeType===3)wrapText(child);
        else if(child.nodeType===1&&child.tagName!=="BR"){
          if(child.children.length===0&&(child.textContent||"").trim()){
            child.classList.add("enh-word");
            child.style.transitionDelay=Math.min(wordIndex*0.07,0.7)+"s";
            wordIndex++;
          }else walk(child);
        }
      });
    }
    walk(h);
    if(wordIndex>1){h.classList.add("enh-split");splitHeadings.push(h)}
  });
});

/* ---------- reveal variety (fade/rise/slide/scale/clip) ---------- */
module(function(){
  var variants=["enh-v-rise","enh-v-left","enh-v-scale","enh-v-right","enh-v-rise","enh-v-clip"];
  var els=$$(".reveal,[data-reveal]").filter(function(el){
    return splitHeadings.indexOf(el)===-1;
  });
  /* stagger: index among reveal siblings in the same parent */
  var parentCounts=new Map();
  els.forEach(function(el,i){
    var v=el.getAttribute("data-reveal");
    if(v)v="enh-v-"+v;
    else if(el.classList.contains("folder"))v="enh-v-scale";
    else if(el.classList.contains("svc-row"))v=i%2?"enh-v-right":"enh-v-left";
    else if(el.classList.contains("after-card"))v="enh-v-clip";
    else v=variants[i%variants.length];
    var parent=el.parentElement;
    var sib=parentCounts.get(parent)||0;
    parentCounts.set(parent,sib+1);
    var delay=el.getAttribute("data-delay");
    el.style.transitionDelay=delay?delay+"ms":Math.min(sib*80,400)+"ms";
    el.classList.add("enh-pre",v);
  });
  var targets=els.concat(splitHeadings);
  function show(el){el.classList.add("enh-in")}
  if(!("IntersectionObserver" in window)){targets.forEach(show);return}
  var io=new IntersectionObserver(function(entries){
    entries.forEach(function(en){
      if(en.isIntersecting){show(en.target);io.unobserve(en.target)}
    });
  },{threshold:0.12,rootMargin:"0px 0px -6% 0px"});
  /* let the loader clear before above-the-fold headings animate */
  var startDelay=$("#loader")?650:60;
  setTimeout(function(){targets.forEach(function(el){io.observe(el)})},startDelay);
  /* fallback timeout: nothing in view may stay hidden, ever */
  setTimeout(function(){
    targets.forEach(function(el){
      var r=el.getBoundingClientRect();
      if(r.top<window.innerHeight&&r.bottom>0)show(el);
    });
  },3500);
  /* scroll safety net: anything scrolled into/past view shows,
     even if the observer missed a fast jump */
  var pending=targets.slice(),safetyTick=false;
  function safetyCheck(){
    safetyTick=false;
    pending=pending.filter(function(el){
      if(el.classList.contains("enh-in"))return false;
      var r=el.getBoundingClientRect();
      if(r.top<window.innerHeight*0.94){show(el);return false}
      return true;
    });
    if(!pending.length)window.removeEventListener("scroll",safetyScroll);
  }
  function safetyScroll(){
    if(!safetyTick){safetyTick=true;requestAnimationFrame(safetyCheck)}
  }
  window.addEventListener("scroll",safetyScroll,{passive:true});
});

/* Buttons: no magnetic/lift hover (Snow) - colour change only,
   handled in enhance.css. */

/* ---------- card tilt (desktop pointer only) ---------- */
module(function(){
  if(!finePointer)return;
  $$(".folder,.member,.after-card,.card,[data-tilt]").forEach(function(card){
    var max=card.classList.contains("folder")?3.2:5.5;
    card.addEventListener("mousemove",function(e){
      if(card.classList.contains("enh-pre")&&!card.classList.contains("enh-in"))return;
      var r=card.getBoundingClientRect();
      var px=(e.clientX-r.left)/r.width-0.5;
      var py=(e.clientY-r.top)/r.height-0.5;
      card.classList.add("enh-tilting");
      card.style.transform="perspective(900px) translateY(-8px) rotateX("+(-py*max).toFixed(2)+"deg) rotateY("+(px*max).toFixed(2)+"deg)";
    });
    card.addEventListener("mouseleave",function(){
      card.classList.remove("enh-tilting");
      card.style.transform="";
    });
  });
});

/* ---------- cursor glow (desktop pointer only) ---------- */
module(function(){
  if(!finePointer)return;
  var glow=document.createElement("div");glow.className="enh-glow";document.body.appendChild(glow);
  var tx=innerWidth/2,ty=innerHeight/2,x=tx,y=ty,raf=null;
  function loop(){
    x+=(tx-x)*0.09;y+=(ty-y)*0.09;
    glow.style.transform="translate("+(x-190)+"px,"+(y-190)+"px)";
    if(Math.abs(tx-x)>0.5||Math.abs(ty-y)>0.5)raf=requestAnimationFrame(loop);
    else raf=null;
  }
  document.addEventListener("mousemove",function(e){
    tx=e.clientX;ty=e.clientY;glow.classList.add("on");
    if(!raf)raf=requestAnimationFrame(loop);
  },{passive:true});
  document.addEventListener("mouseleave",function(){glow.classList.remove("on")});
});

/* ---------- testimonial quote blur/slide on change ---------- */
module(function(){
  var quote=$("#review-quote"),who=$("#review-who");
  if(!quote)return;
  function syncOut(){
    var out=quote.style.opacity==="0";
    quote.classList.toggle("enh-quote-out",out);
    if(who)who.classList.toggle("enh-quote-out",out);
  }
  new MutationObserver(syncOut).observe(quote,{attributes:true,attributeFilter:["style"]});
});

/* ---------- FAQ accordion (inner pages) + resize sync ----------
   Inner pages (faqs/) use .faq-item > button + .ans and ship no
   accordion script of their own, so clicks did nothing there.
   Homepage items use .faq-q + .faq-a and already have their own
   click handler in the page, so those are left to it (attaching
   a second handler would toggle twice and cancel out). */
module(function(){
  var items=$$(".faq-item");
  if(!items.length)return;
  function ansOf(item){return $(".faq-a",item)||$(".ans",item)}
  function btnOf(item){return $(".faq-q",item)||$("button",item)}
  function close(item){
    item.classList.remove("open");
    var a=ansOf(item),b=btnOf(item);
    if(a)a.style.maxHeight="0px";
    if(b)b.setAttribute("aria-expanded","false");
  }
  items.forEach(function(item){
    var btn=btnOf(item),ans=ansOf(item);
    if(!btn||!ans)return;
    if(item.classList.contains("open"))ans.style.maxHeight=ans.scrollHeight+"px";
    if(btn.classList.contains("faq-q"))return; /* homepage owns its clicks */
    btn.addEventListener("click",function(){
      var wasOpen=item.classList.contains("open");
      items.forEach(close); /* one open at a time */
      if(!wasOpen){
        item.classList.add("open");
        ans.style.maxHeight=ans.scrollHeight+"px";
        btn.setAttribute("aria-expanded","true");
      }
    });
  });
  window.addEventListener("resize",function(){
    items.forEach(function(item){
      if(item.classList.contains("open")){
        var a=ansOf(item);
        if(a)a.style.maxHeight=a.scrollHeight+"px";
      }
    });
  });
});

/* ---------- footer dotted letters wave ---------- */
module(function(){
  $$(".dotted").forEach(function(el){
    var text=(el.textContent||"").trim();
    if(!text||text.length>14||$(".enh-letter",el))return;
    el.setAttribute("aria-label",text);
    el.innerHTML=text.split("").map(function(ch,i){
      return '<span class="enh-letter" aria-hidden="true" style="animation-delay:'+(i*0.22)+'s">'+ch+"</span>";
    }).join("");
  });
});

/* ---------- process path progress var (mobile line fill) ----------
   Strictly scroll-scrubbed, same formula the page uses for the
   desktop SVG dashoffset: scroll down advances, scroll up retracts.
   No timer, no entry animation, nothing auto-completes. */
module(function(){
  var wrap=$(".process .path-wrap")||$("#path-wrap");
  var stops=$("#stops");
  if(!wrap||!stops)return;
  var tick=false;
  function update(){
    tick=false;
    var r=wrap.getBoundingClientRect(),vh=window.innerHeight;
    var prog=Math.min(1,Math.max(0,(vh*0.92-r.top)/(r.height*0.92)));
    stops.style.setProperty("--enh-path-p",prog.toFixed(4));
  }
  function req(){if(!tick){tick=true;requestAnimationFrame(update)}}
  window.addEventListener("scroll",req,{passive:true});
  window.addEventListener("resize",req);
  update();
});

/* ---------- page transition fade on internal links ---------- */
module(function(){
  var fade=document.createElement("div");
  fade.className="enh-pagefade";fade.setAttribute("aria-hidden","true");
  var logo=$("header .logo img,.site-header .logo img,footer .flogo img");
  if(logo){var img=document.createElement("img");img.src=logo.src;img.alt="";fade.appendChild(img)}
  document.body.appendChild(fade);
  window.addEventListener("pageshow",function(){fade.classList.remove("on")});
  document.addEventListener("click",function(e){
    if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    var a=e.target.closest?e.target.closest("a[href]"):null;
    if(!a)return;
    var href=a.getAttribute("href");
    if(!href||href.charAt(0)==="#"||a.target==="_blank"||a.hasAttribute("download"))return;
    if(/^(mailto:|tel:|sms:|javascript:)/i.test(href))return;
    var url;
    try{url=new URL(a.href,window.location.href)}catch(err){return}
    if(url.origin!==window.location.origin)return;
    if(url.pathname===window.location.pathname&&url.search===window.location.search)return;
    e.preventDefault();
    fade.classList.add("on");
    setTimeout(function(){window.location.href=url.href},320);
  });
});

/* ---------- UI/UX round 2026-12-12 modules ---------- */
/* M15 long titles step down */
module(function(){
  $$("h1").forEach(function(h){
    if((h.textContent||"").trim().length>55)h.classList.add("enh-long-title");
  });
});

/* M21 + M5 chip/tab state system (selected = navy/white) */
module(function(){
  [".pf-filter",".plan-tab"].forEach(function(sel){
    var group=$$(sel);
    if(!group.length)return;
    function select(btn){
      group.forEach(function(b){
        var on=b===btn;
        b.classList.toggle("on",on);
        b.setAttribute("aria-pressed",on?"true":"false");
        b.style.background="";b.style.color="";b.style.borderColor="";
      });
    }
    group.forEach(function(b){b.addEventListener("click",function(){select(b)})});
    /* reflect the state the page itself starts in */
    var initial=group.filter(function(b){return b.classList.contains("on")})[0]||group[0];
    select(initial);
  });
});

/* A1 hero strip pauses on touch as well as hover */
module(function(){
  $$(".strip").forEach(function(strip){
    var resume=null;
    strip.addEventListener("touchstart",function(){
      strip.classList.add("enh-paused");clearTimeout(resume);
    },{passive:true});
    strip.addEventListener("touchend",function(){
      resume=setTimeout(function(){strip.classList.remove("enh-paused")},1600);
    },{passive:true});
  });
});

/* A4 process node dots fill as their step activates */
module(function(){
  var circles=$$(".process svg circle"),stops=$$(".process .stop");
  if(!circles.length||!stops.length)return;
  function sync(){
    stops.forEach(function(stop,i){
      if(circles[i])circles[i].classList.toggle("enh-filled",stop.classList.contains("on"));
    });
  }
  var mo=new MutationObserver(sync);
  stops.forEach(function(stop){mo.observe(stop,{attributes:true,attributeFilter:["class"]})});
  sync();
});

/* A10 footer dotted travel runs only while the footer is in view */
module(function(){
  var targets=$$("footer .dotted, footer .giant");
  if(!targets.length||!("IntersectionObserver" in window))return;
  var io=new IntersectionObserver(function(entries){
    entries.forEach(function(en){en.target.classList.toggle("enh-inview",en.isIntersecting)});
  },{threshold:0.08});
  targets.forEach(function(t){io.observe(t)});
});


});
})();

/* ===== Premium smooth scroll (desktop, lerp) + ABIZ chatbot ===== */
(function(){
  'use strict';
  var fine = window.matchMedia('(pointer:fine)').matches;
  if (fine && window.innerWidth > 900) {
    var target = window.scrollY, current = window.scrollY, raf = null, userHold = false;
    var maxY = function(){ return document.documentElement.scrollHeight - window.innerHeight; };
    var loop = function(){
      current += (target - current) * 0.26;
      if (Math.abs(target - current) < 0.5) { current = target; window.scrollTo({top:current,behavior:'instant'}); raf = null; return; }
      window.scrollTo({top:current,behavior:'instant'});
      raf = requestAnimationFrame(loop);
    };
    var kick = function(){ if (!raf) raf = requestAnimationFrame(loop); };
    window.addEventListener('wheel', function(e){
      if (e.ctrlKey) return;
      var chat = document.getElementById('abiz-chat');
      if (chat && chat.contains(e.target)) return;
      e.preventDefault();
      var d = e.deltaY * (e.deltaMode === 1 ? 33 : 1);
      target = Math.max(0, Math.min(maxY(), target + d));
      kick();
    }, {passive:false});
    window.addEventListener('scroll', function(){
      if (!raf) { target = window.scrollY; current = window.scrollY; }
    }, {passive:true});
    document.addEventListener('click', function(e){
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      target = Math.max(0, Math.min(maxY(), el.getBoundingClientRect().top + window.scrollY - 100));
      kick();
    });
    window.addEventListener('keydown', function(e){
      var step = {ArrowDown:90, ArrowUp:-90, PageDown:innerHeight*0.85, PageUp:-innerHeight*0.85, ' ':innerHeight*0.85}[e.key];
      if (step === undefined || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
      e.preventDefault();
      target = Math.max(0, Math.min(maxY(), target + step));
      kick();
    });
  }

  /* ---------- Chatbot ---------- */
  /* ============================================================
     ABIZ CHAT CONFIG: Snow, paste your Google Gemini API key
     between the quotes below to switch on the AI brain.
     While geminiKey is empty, typed questions are answered from
     the built-in question dataset, and anything unmatched gets
     a polite fallback with Talk to a human. No other change
     is needed when the key is added.
     ============================================================ */
  window.ABIZ_CHAT_CONFIG = window.ABIZ_CHAT_CONFIG || {
    geminiKey: "",
    geminiModel: "gemini-3.5-flash-lite"
  };
  var script = document.querySelector('script[src*="assets/enhance.js"]');
  var P = script ? script.getAttribute('src').split('assets/enhance.js')[0] : '';
  var WA = 'https://wa.me/923185802098';
  var DATA = [
    ['Services', [
      ['What services do you offer?', 'We build business websites, e-commerce stores, mobile apps and custom software. We also do brand identity and logo design, SEO, social media marketing, and AI automation including chatbots. See all services here: <a href="'+P+'services/">Our Services</a>.'],
      ['Do you build e-commerce stores?', 'Yes. Online stores are one of our main services, with products, payments, delivery setup and an admin panel you can manage yourself. Details: <a href="'+P+'services/custom-web-development/">Custom Web Development</a>.'],
      ['Do you make mobile apps?', 'Yes, Android and iOS apps plus the admin panel and backend behind them. See <a href="'+P+'services/software-app-development/">Software & App Development</a>.'],
      ['Can you redesign my existing website?', 'Yes. We can redesign or fix your current website, keep your content and domain, and rebuild it faster and cleaner. Share your current site link on WhatsApp and we will review it.'],
      ['Do you do logo and branding?', 'Yes, logo design and full brand identity: colours, fonts and the complete look for your business. See <a href="'+P+'services/brand-identity-design/">Brand Identity Design</a>.'],
      ['Do you write website content?', 'Content writing is included in our website packages. We write clear pages for your services so visitors understand and contact you.'],
      ['Do you offer AI chatbots and automation?', 'Yes. WhatsApp chatbots, AI automation for repetitive tasks, and our own All-in-One Marketing Tool. See <a href="'+P+'services/ai-automation/">AI Automation</a> and the <a href="'+P+'all-in-one-marketing-tool/">Marketing Tool</a>.'],
      ['Do you help with domain and hosting?', 'Yes. We guide you on buying your domain and hosting in your own name, then set everything up: website, SSL, email and backups.']
    ]],
    ['Pricing', [
      ['How much does a website cost?', 'It depends on pages and features. Our published packages start at $499 one-time for a 5-page business website, $1,199 for up to 10 pages or an e-commerce store, and $2,499 for Enterprise. Monthly plans start at $89/month. Full details: <a href="'+P+'services/">Pricing & Packages</a>. Your exact quote is confirmed in writing before work starts.'],
      ['How does pricing work?', 'Share your requirements, we confirm scope, price and timeline in writing, then work starts. No hidden charges.'],
      ['Are installments available?', 'Yes. Our Business Scale and Enterprise packages are available on installments, and monthly plans spread the cost over 6 to 12 months. Ask us on WhatsApp for the plan that fits you.'],
      ['How can I pay?', 'We confirm payment options with your quote, including bank transfer and online payment methods for international clients. You always know the full amount before paying anything.'],
      ['Is there a refund policy?', 'Yes, our refund and cancellation terms are published here: <a href="'+P+'refund-cancellation-policy/">Refund & Cancellation Policy</a>.'],
      ['How do I get a quote?', 'Tap Talk to a human below and message us on WhatsApp with your project details, or use the <a href="'+P+'contact/">contact form</a>. We reply with a clear written quote.']
    ]],
    ['Process', [
      ['How long does a project take?', 'A standard business website is usually ready in about 1 to 2 weeks once content is final. Stores and apps take longer depending on features. Your timeline is confirmed with the quote, before work starts.'],
      ['What is your process?', 'Six steps: 01 Idea, 02 UX, 03 UI, 04 Development, 05 SEO & Security, 06 Launch. You see designs first and approve before we build.'],
      ['How do we get started?', 'Message us on WhatsApp with what you need. We discuss, send a written quote, you approve the design direction, then we build and launch with you.'],
      ['How many revisions do I get?', 'We work in approval stages, design first, so changes are easy early. Reasonable revisions within the agreed scope are part of the process.'],
      ['Will I see the design before building?', 'Yes. Design samples come first, you pick and approve, then we code exactly that design.'],
      ['Can I book a call?', 'Yes. Tap Grow My Business at the top of the page, or message us on WhatsApp and we will fix a time. We mostly work over chat so everything stays in writing.']
    ]],
    ['Work & Team', [
      ['Can I see your previous work?', 'Yes, all completed projects are here: <a href="'+P+'portfolio/">Our Portfolio</a>. Featured work includes DClinics, Pukhtoon Education and the MDCAT Prep Master app.'],
      ['Who is on the team?', 'ABIZ is led by Wafa Abbas, CEO & Co-Founder, and Ibrar Ul Hassan, CTO & Co-Founder, with an in-house team of 8 designers, developers and marketers. Meet everyone: <a href="'+P+'team/">Our Team</a>.'],
      ['Where are you located?', 'We are based in Sargodha, Punjab, Pakistan, and work with clients in Pakistan and abroad, fully online.'],
      ['Do you work with international clients?', 'Yes. We work with clients outside Pakistan over WhatsApp and email, with written quotes and staged approvals, so distance is not a problem.'],
      ['What languages do you work in?', 'We communicate in English and Urdu, and build websites in English, Urdu and other languages your customers need.'],
      ['Do you have reviews?', 'Yes, real client reviews are on Trustpilot. You can read them from the reviews section on our homepage.']
    ]],
    ['SEO & Marketing', [
      ['Will my website rank on Google?', 'Every site includes basic SEO setup and Google indexing. For growth, our SEO service works on keywords, content and technical fixes. See <a href="'+P+'services/seo-growth/">SEO & Growth</a>. Nobody honest can guarantee a number one rank, and we will not promise that.'],
      ['Do you run ads and social media?', 'Yes, social media marketing and ad campaigns are part of our services: <a href="'+P+'services/social-media-marketing/">Social Media Marketing</a>.'],
      ['Is my website fast and secure?', 'Speed and security setup is included in our packages: optimisation, SSL and security hardening. Higher packages include deeper speed and security work.'],
      ['Will my site work on mobile?', 'Yes, every website is mobile responsive and tested on phone, tablet and desktop before delivery.']
    ]],
    ['Support', [
      ['Do you provide support after launch?', 'Yes. Packages include free support from 1 to 6 months depending on the plan, and care plans continue after that. We do not disappear after launch.'],
      ['Can I update the website myself?', 'Yes. You get an admin panel and we show you how to update text, pictures and products yourself.'],
      ['What if I am not satisfied?', 'We work in approval stages so you see and approve the design before building. If something is not right, tell us and we fix it within the agreed scope. Refund terms: <a href="'+P+'refund-cancellation-policy/">Refund Policy</a>.'],
      ['How is my privacy handled?', 'Our privacy policy is published here: <a href="'+P+'privacy-policy/">Privacy Policy</a>. We only use your details to reply and deliver your project.'],
      ['Are you hiring or offering internships?', 'Openings change with workload. Send your CV and portfolio on WhatsApp or email and we will keep it on file for the next opening.'],
      ['How do I contact a human?', 'Tap Talk to a human below: WhatsApp +92 318 5802098 or email contact@abizglobalservices.com. A real person from the ABIZ team replies.']
    ]]
  ];

  var btn = document.createElement('button');
  btn.id = 'abiz-chat-btn';
  btn.setAttribute('aria-label', 'Open chat');
  /* Simple professional chat icon: clean speech bubble outline
     with three dots, drawn plain, no gimmick inside. */
  btn.innerHTML = '<span class="ch-launch-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="ch-mark-line" d="M21 11.5a8.5 8.5 0 0 1-12.7 7.4L3 20l1.1-5.3A8.5 8.5 0 1 1 21 11.5z"/><circle class="ch-mark-dot" cx="8.2" cy="11.5" r="1.25"/><circle class="ch-mark-dot" cx="12" cy="11.5" r="1.25"/><circle class="ch-mark-dot" cx="15.8" cy="11.5" r="1.25"/></svg></span><span class="ch-launch-label">Hi, ask me anything</span>';
  /* Label shows once per visit, then hides to the single round icon
     and stays hidden across pages in the same visit. */
  var labelSeen = false;
  try { labelSeen = sessionStorage.getItem('abiz-chat-label-seen') === '1'; } catch (e) {}
  if (labelSeen) {
    btn.classList.add('mini');
  } else {
    setTimeout(function(){
      btn.classList.add('mini');
      try { sessionStorage.setItem('abiz-chat-label-seen', '1'); } catch (e) {}
    }, 4000);
  }
  var panel = document.createElement('div');
  panel.id = 'abiz-chat';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'ABIZ chat');
  panel.innerHTML =
    '<div class="ch-head"><img src="' + P + 'assets/abiz-logo-white.png" alt="ABIZ">' +
    '<div><div class="t">Chat with ABIZ</div><div class="s">Quick answers, real team</div></div>' +
    '<button class="ch-close" aria-label="Close chat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
    '<div class="ch-body" id="ch-body"></div>' +
    '<div class="ch-quick" id="ch-quick">' +
    '<button class="ch-quick-toggle" id="ch-quick-toggle" type="button" aria-expanded="false" aria-controls="ch-quick-body">' +
    '<span class="ch-quick-label">Quick questions</span>' +
    '<span class="ch-quick-hint">Pricing, process, services</span>' +
    '<span class="ch-quick-chev" aria-hidden="true"></span></button>' +
    '<div class="ch-quick-body" id="ch-quick-body">' +
    '<div class="ch-cats" id="ch-cats"></div>' +
    '<div class="ch-qs" id="ch-qs"></div>' +
    '</div></div>' +
    '<div class="ch-input"><input id="ch-text" type="text" placeholder="Type your question..." aria-label="Type your question" autocomplete="off" enterkeyhint="send">' +
    '<button id="ch-send" aria-label="Send message"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/></svg></button></div>' +
    '<div class="ch-foot" aria-hidden="true"><a class="ch-wa" tabindex="-1" href="' + WA + '" target="_blank" rel="noopener">Talk to a human</a>' +
    '<a class="ch-mail" tabindex="-1" href="mailto:contact@abizglobalservices.com">Email us</a></div>';
  document.body.appendChild(btn);
  document.body.appendChild(panel);
  var body = panel.querySelector('#ch-body');
  var catsEl = panel.querySelector('#ch-cats');
  var qsEl = panel.querySelector('#ch-qs');
  var quickEl = panel.querySelector('#ch-quick');
  var quickToggle = panel.querySelector('#ch-quick-toggle');
  /* Quick questions stay collapsed by default so the messages area
     is the main space and the typing box is always in view. */
  function setQuick(open){
    quickEl.classList.toggle('open', open);
    /* Panel grows taller while quick questions are open so every
       tab and chip fits without clipping; messages shrink instead. */
    panel.classList.toggle('quick-open', open);
    quickToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  quickToggle.addEventListener('click', function(){
    setQuick(!quickEl.classList.contains('open'));
  });
  var greeted = false;
  var history = []; /* {role:'user'|'model', text} for AI context */
  function esc(s){
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  function stripHtml(s){
    var d = document.createElement('div'); d.innerHTML = s;
    return (d.textContent || '').replace(/\s+/g, ' ').trim();
  }
  function addMsg(html, who){
    var d = document.createElement('div');
    d.className = 'ch-msg ' + who;
    d.innerHTML = html;
    body.appendChild(d);
    body.scrollTop = body.scrollHeight;
    return d;
  }
  function typing(){
    var t = document.createElement('div');
    t.className = 'ch-typing';
    t.innerHTML = '<i></i><i></i><i></i>';
    body.appendChild(t);
    body.scrollTop = body.scrollHeight;
    return t;
  }
  /* Talk to a human / Email us stay hidden, leaving the messages
     area empty and roomy. They reveal only when the bot cannot
     answer (fallback) or an answer directs the visitor to a human. */
  var humanRevealed = false;
  function revealHuman(){
    if (humanRevealed) return;
    humanRevealed = true;
    var foot = panel.querySelector('.ch-foot');
    foot.removeAttribute('aria-hidden');
    foot.querySelectorAll('a').forEach(function(a){ a.removeAttribute('tabindex'); });
    panel.classList.add('show-human');
    setTimeout(function(){ body.scrollTop = body.scrollHeight; }, 380);
  }
  function botSay(html){
    addMsg(html, 'bot');
    if (html.indexOf('Talk to a human') !== -1) revealHuman();
    history.push({role:'model', text: stripHtml(html)});
    if (history.length > 16) history = history.slice(-16);
  }
  function answer(q, a){
    setQuick(false); /* collapse chips so the answer gets the space */
    addMsg(esc(q), 'me');
    history.push({role:'user', text: q});
    var t = typing();
    setTimeout(function(){
      t.remove();
      botSay(a);
    }, 650 + Math.random() * 450);
  }

  /* ----- Typed questions: dataset keyword match first (exact facts
     stay deterministic), Gemini AI for the rest when a key is set. */
  var SYN = {
    price:'cost pricing charges rate kitna kitne paisay rupees dollars budget package packages plan plans',
    cost:'price pricing charges rate kitna',
    website:'web site sites webpage',
    store:'shop ecommerce e-commerce online selling products',
    app:'apps mobile android ios application',
    seo:'google rank ranking search traffic keywords',
    logo:'brand branding identity design',
    time:'long duration days weeks kab tak timeline fast jaldi',
    contact:'human whatsapp number phone email baat talk call rabta',
    team:'who log staff members founder ceo cto owner',
    located:'where location kahan address city office',
    refund:'money back cancel cancellation wapas',
    support:'help after launch maintenance care masla problem',
    redesign:'fix old existing revamp remake improve',
    domain:'hosting server ssl email setup',
    pay:'payment bank transfer card installment installments qist monthly advance',
    work:'portfolio projects examples samples previous dikhao kaam',
    marketing:'ads advertising social media facebook instagram promotion',
    chatbot:'automation ai bot whatsapp-bot robot',
    content:'write writing text copy blog likhna',
    quote:'quotation estimate proposal offer',
    start:'begin shuru process steps how kaise',
    revision:'revisions changes change tabdeeli',
    privacy:'data safe secure policy',
    hiring:'job jobs internship intern career vacancy cv',
    language:'urdu english hindi zabaan',
    international:'abroad foreign outside overseas dubai uk usa america',
    mobile:'phone responsive tablet screen',
    fast:'speed slow performance secure security hack',
    update:'admin panel edit change khud myself',
    services:'service offer offers karte kya provide facilities',
    reviews:'review rating trustpilot feedback clients',
    satisfied:'happy unhappy guarantee warranty pasand'
  };
  var STOP = ' the a an and or of to in for on is are do does you your we i me my can will what how much many tell about please mujhe mera meri hai hain kya ka ki ke ko se mein par aur bhi ho hoga chahiye batao batayein ';
  function tokens(s){
    return normalizeChat(s).toLowerCase().replace(/[^a-z0-9\u0600-\u06FF\s-]/g, ' ').split(/\s+/).filter(function(w){
      return w.length > 2 && STOP.indexOf(' ' + w + ' ') === -1;
    });
  }
  var FLAT = [];
  DATA.forEach(function(cat){ cat[1].forEach(function(pair){ FLAT.push(pair); }); });

  /* ----- Broad intent layer: typed questions in English, Roman
     Urdu and Urdu script. Checked before dataset matching.
     Answers use published facts only; anything custom is steered
     to a written quote from the human team. ----- */
  var QUOTE_EN = ' For an exact written quote, tap <b>Talk to a human</b> below.';
  var QUOTE_RO = ' Exact written quote ke liye neeche <b>Talk to a human</b> tap karein.';
  var QUOTE_UR = ' درست تحریری کوٹیشن کے لیے نیچے <b>Talk to a human</b> دبائیں۔';
  var INTENTS = [
    /* pricing variants, specific first */
    [/\b(app|application|android|ios)\b.*\b(price|cost|kitna|kitne|charges|rate|budget)\b|\b(price|cost|kitna|kitne)\b.*\b(app|application)\b/,
     'App pricing depends on features, screens and the admin panel behind it, so we confirm it in a written quote before work starts. Our published website packages start at $499 one-time.' + QUOTE_EN,
     'App ki price features, screens aur admin panel par depend karti hai, is liye hum kaam se pehle written quote mein confirm karte hain. Website packages $499 one-time se shuru hote hain.' + QUOTE_RO,
     'ایپ کی قیمت فیچرز اور ایڈمن پینل پر منحصر ہے، اس لیے ہم کام سے پہلے تحریری کوٹیشن میں تصدیق کرتے ہیں۔' + QUOTE_UR,
     /(ایپ).*(قیمت|کتنے|کتنا)|(قیمت).*(ایپ)/],
    [/\b(store|shop|ecommerce|e-commerce|online store)\b.*\b(price|cost|kitna|kitne|charges|rate)\b|\b(price|cost|kitna|kitne)\b.*\b(store|shop|ecommerce)\b/,
     'Our published package for up to 10 pages or an e-commerce store is $1,199 one-time. The exact price depends on products and features and is confirmed in writing.' + QUOTE_EN,
     'E-commerce store ke liye hamara published package $1,199 one-time hai. Exact price products aur features par depend karti hai aur writing mein confirm hoti hai.' + QUOTE_RO,
     'ای کامرس اسٹور کا شائع شدہ پیکیج $1,199 ہے۔ درست قیمت تحریری طور پر تصدیق کی جاتی ہے۔' + QUOTE_UR,
     /(اسٹور|دکان).*(قیمت|کتنے)|(قیمت).*(اسٹور)/],
    [/\b(seo|google rank|ranking)\b.*\b(price|cost|kitna|kitne|charges|monthly)\b|\b(price|cost|kitna)\b.*\bseo\b/,
     'SEO is priced by scope, competition and your current website, so we give a written quote after a quick review. Basic SEO setup is included in every website package.' + QUOTE_EN,
     'SEO ki price scope aur competition par depend karti hai, hum quick review ke baad written quote dete hain. Basic SEO setup har website package mein included hai.' + QUOTE_RO,
     'SEO کی قیمت کام کے دائرے پر منحصر ہے، ہم جائزے کے بعد تحریری کوٹیشن دیتے ہیں۔' + QUOTE_UR,
     /(SEO|ایس ای او).*(قیمت|کتنے)/],
    [/\b(ads|advertising|facebook ads|instagram ads|meta ads|social media)\b.*\b(price|cost|kitna|kitne|charges|budget)\b|\b(price|cost|kitna)\b.*\b(ads|social media)\b/,
     'Ad management is priced by scope and platforms, and your ad budget stays separate and under your control. We confirm everything in a written quote.' + QUOTE_EN,
     'Ads management ki price scope aur platforms par depend karti hai, ad budget alag aur aap ke control mein rehta hai. Sab kuch written quote mein confirm hota hai.' + QUOTE_RO,
     'اشتہارات کی قیمت کام کے دائرے پر منحصر ہے اور سب کچھ تحریری کوٹیشن میں تصدیق ہوتا ہے۔' + QUOTE_UR,
     /(اشتہار|ایڈز).*(قیمت|کتنے)/],
    [/\b(logo|branding|brand identity)\b.*\b(price|cost|kitna|kitne|charges)\b|\b(price|cost|kitna)\b.*\b(logo|branding)\b/,
     'Logo and brand identity are priced by scope: logo only, or full identity with colours and fonts. We confirm in a written quote.' + QUOTE_EN,
     'Logo aur branding ki price scope par depend karti hai: sirf logo, ya full identity colours aur fonts ke saath. Written quote mein confirm karte hain.' + QUOTE_RO,
     'لوگو اور برانڈنگ کی قیمت کام کے دائرے پر منحصر ہے، تحریری کوٹیشن میں تصدیق ہوتی ہے۔' + QUOTE_UR,
     /(لوگو).*(قیمت|کتنے)|(قیمت).*(لوگو)/],
    [/\b(discount|offer|kam kar|kam karo|less price|sasta|cheap|deal)\b/,
     'Our published packages are already fixed and clear: $499, $1,199 and $2,499, with monthly plans from $89/month. For a custom scope the team can confirm the best written price.' + QUOTE_EN,
     'Hamare published packages fixed aur clear hain: $499, $1,199 aur $2,499, monthly plans $89/month se. Custom scope par team best written price confirm kar sakti hai.' + QUOTE_RO,
     'ہمارے شائع شدہ پیکیجز مقرر ہیں: $499، $1,199 اور $2,499۔ کسٹم کام کی بہترین قیمت ٹیم تحریری طور پر بتائے گی۔' + QUOTE_UR,
     /(رعایت|ڈسکاؤنٹ|سستا)/],
    [/\b(installment|installments|qist|qistain|monthly plan|mahana)\b/,
     'Yes. Business Scale and Enterprise packages are available on installments, and monthly plans start at $89/month spread over 6 to 12 months.' + QUOTE_EN,
     'Ji haan. Business Scale aur Enterprise packages installments par available hain, aur monthly plans $89/month se shuru hote hain, 6 se 12 months par.' + QUOTE_RO,
     'جی ہاں، کچھ پیکیجز اقساط پر دستیاب ہیں اور ماہانہ پلان $89 سے شروع ہوتے ہیں۔' + QUOTE_UR,
     /(قسط|اقساط|ماہانہ)/],
    [/\b(pkr|rupees|rupay|rupaye|pakistani rupees)\b/,
     'Our published packages are listed in USD: $499, $1,199 and $2,499, monthly from $89. The team will confirm the PKR amount in your written quote.' + QUOTE_EN,
     'Published packages USD mein hain: $499, $1,199 aur $2,499, monthly $89 se. Team PKR amount aap ke written quote mein confirm kar degi.' + QUOTE_RO,
     'پیکیجز ڈالر میں شائع ہیں، روپے کی رقم ٹیم تحریری کوٹیشن میں بتائے گی۔' + QUOTE_UR,
     /(روپے|روپیہ)/],
    [/\b(usd|dollars|dollar)\b/,
     'Published packages: $499 one-time for a 5-page business website, $1,199 for up to 10 pages or an e-commerce store, $2,499 Enterprise. Monthly plans from $89/month.',
     'Published packages: 5-page business website $499 one-time, 10 pages ya e-commerce store $1,199, Enterprise $2,499. Monthly plans $89/month se.',
     'شائع شدہ پیکیجز: $499، $1,199 اور $2,499۔ ماہانہ پلان $89 سے شروع۔',
     /(ڈالر)/],
    [/\b(advance|booking amount|upfront|pehle payment|payment pehle)\b/,
     'Payment terms, including any advance, are confirmed in your written quote before work starts, so you know the full schedule upfront. No hidden charges.' + QUOTE_EN,
     'Payment terms, advance samait, kaam se pehle written quote mein confirm hote hain, taake aap ko pura schedule pehle se maloom ho. Koi hidden charges nahi.' + QUOTE_RO,
     'ادائیگی کی شرائط، ایڈوانس سمیت، کام سے پہلے تحریری کوٹیشن میں تصدیق ہوتی ہیں۔' + QUOTE_UR,
     /(ایڈوانس|پیشگی)/],
    [/\b(payment|pay|bank transfer|jazzcash|easypaisa|card payment|pay kaise|payment kaise)\b/,
     'We confirm payment options with your quote, including bank transfer and online payment methods for international clients. You always know the full amount before paying anything.',
     'Payment options quote ke saath confirm hote hain, bank transfer aur international clients ke liye online methods samait. Payment se pehle aap ko puri amount maloom hoti hai.',
     'ادائیگی کے طریقے کوٹیشن کے ساتھ تصدیق ہوتے ہیں، بینک ٹرانسفر سمیت۔',
     /(ادائیگی|پیمنٹ)/],
    [/\b(price|cost|charges|rate|kitna|kitne|paisay|budget|package|packages|pricing)\b/,
     'Published packages: $499 one-time for a 5-page business website, $1,199 for up to 10 pages or an e-commerce store, $2,499 Enterprise. Monthly plans from $89/month. Details: <a href="'+P+'services/">Pricing & Packages</a>.',
     'Published packages: 5-page business website $499 one-time, 10 pages ya e-commerce store $1,199, Enterprise $2,499. Monthly plans $89/month se. Details: <a href="'+P+'services/">Pricing & Packages</a>.',
     'شائع شدہ پیکیجز: $499، $1,199 اور $2,499۔ ماہانہ پلان $89 سے شروع۔',
     /(قیمت|کتنے پیسے|پیکیج)/],
    /* services detail */
    [/\b(wordpress)\b.*\b(custom|vs|versus|better|difference|farq)\b|\b(custom)\b.*\b(wordpress)\b/,
     'WordPress suits most business websites: faster to build and easy for you to update. Custom development fits complex systems, portals and unique features. We recommend based on your requirement, not on selling the bigger option. Our blog compares both in detail: <a href="'+P+'blog/">Blog</a>.',
     'WordPress zyada tar business websites ke liye best hai: jaldi banta hai aur aap khud update kar sakte hain. Custom development complex systems aur unique features ke liye hai. Hum requirement dekh kar recommend karte hain.',
     'ورڈپریس زیادہ تر کاروباری ویب سائٹس کے لیے موزوں ہے، کسٹم ڈیولپمنٹ پیچیدہ سسٹمز کے لیے۔ ہم ضرورت دیکھ کر مشورہ دیتے ہیں۔',
     /(ورڈپریس).*(کسٹم|فرق)/],
    [/\b(wordpress)\b/,
     'Yes, we build WordPress websites that you can update yourself, with speed, security and basic SEO setup included. Published packages start at $499 one-time.',
     'Ji haan, hum WordPress websites banate hain jo aap khud update kar sakte hain, speed, security aur basic SEO setup ke saath. Packages $499 one-time se shuru hain.',
     'جی ہاں، ہم ورڈپریس ویب سائٹس بناتے ہیں جو آپ خود اپڈیٹ کر سکتے ہیں۔ پیکیجز $499 سے شروع ہیں۔',
     /(ورڈپریس)/],
    [/\b(whatsapp ordering|order on whatsapp|whatsapp order|whatsapp par order)\b/,
     'Yes, we can set up WhatsApp ordering on your store: the customer taps order and the details open in your WhatsApp, ready to confirm. No complicated checkout for your buyers.',
     'Ji haan, hum aap ke store par WhatsApp ordering laga sakte hain: customer order tap karta hai aur details aap ke WhatsApp mein open ho jati hain, confirm karne ke liye ready.',
     'جی ہاں، ہم آپ کے اسٹور پر واٹس ایپ آرڈرنگ لگا سکتے ہیں، آرڈر کی تفصیل سیدھی آپ کے واٹس ایپ میں آتی ہے۔',
     /(واٹس ایپ).*(آرڈر)/],
    [/\b(ecommerce|e-commerce|online store|store features|shop features)\b/,
     'Our stores include product pages, categories, search, cart and checkout, payment and delivery setup, and an admin panel to manage products and orders yourself. WhatsApp ordering can be added too. Published store package: $1,199 one-time.',
     'Hamare stores mein product pages, categories, search, cart aur checkout, payment aur delivery setup, aur admin panel shamil hai jahan aap products aur orders khud manage karte hain. WhatsApp ordering bhi add ho sakti hai. Store package $1,199 one-time hai.',
     'ہمارے اسٹورز میں پروڈکٹ پیجز، کارٹ، چیک آؤٹ، ادائیگی اور ڈیلیوری سیٹ اپ اور ایڈمن پینل شامل ہے۔',
     /(آن لائن اسٹور|ای کامرس)/],
    [/\b(chatbot|whatsapp bot|automation|ai bot)\b/,
     'Yes, we build AI chatbots and WhatsApp automation, like the chat you are using now, trained on your services and prices. See <a href="'+P+'services/ai-automation/">AI Automation</a>.',
     'Ji haan, hum AI chatbots aur WhatsApp automation banate hain, bilkul is chat ki tarah, aap ki services aur prices par trained. Dekhein <a href="'+P+'services/ai-automation/">AI Automation</a>.',
     'جی ہاں، ہم AI چیٹ بوٹس اور واٹس ایپ آٹومیشن بناتے ہیں، آپ کی سروسز اور قیمتوں پر تربیت یافتہ۔',
     /(چیٹ بوٹ|آٹومیشن)/],
    [/\b(marketing tool|all in one|all-in-one)\b/,
     'Our All-in-One Marketing Tool plans are $15, $29 and $69. Details and features: <a href="'+P+'all-in-one-marketing-tool/">All-in-One Marketing Tool</a>.',
     'Hamare All-in-One Marketing Tool ke plans $15, $29 aur $69 hain. Details: <a href="'+P+'all-in-one-marketing-tool/">All-in-One Marketing Tool</a>.',
     'ہمارے آل ان ون مارکیٹنگ ٹول کے پلان $15، $29 اور $69 ہیں۔',
     /(مارکیٹنگ ٹول)/],
    [/\b(logo|branding|brand identity)\b/,
     'Yes, logo design and full brand identity: colours, fonts and the complete look for your business. See <a href="'+P+'services/brand-identity-design/">Brand Identity Design</a>.',
     'Ji haan, logo design aur full brand identity: colours, fonts aur aap ke business ki mukammal look. Dekhein <a href="'+P+'services/brand-identity-design/">Brand Identity Design</a>.',
     'جی ہاں، لوگو ڈیزائن اور مکمل برانڈ شناخت بناتے ہیں۔',
     /(لوگو|برانڈنگ)/],
    [/\b(seo|google par rank|rank on google|google ranking)\b/,
     'Every website includes basic SEO setup and Google indexing. For growth, our SEO service works on keywords, content and technical fixes: <a href="'+P+'services/seo-growth/">SEO & Growth</a>. Nobody honest can guarantee a number one rank.',
     'Har website mein basic SEO setup aur Google indexing shamil hai. Growth ke liye hamari SEO service keywords, content aur technical fixes par kaam karti hai. Number one rank ki guarantee koi honest banda nahi de sakta.',
     'ہر ویب سائٹ میں بنیادی SEO سیٹ اپ شامل ہے۔ نمبر ون رینک کی گارنٹی کوئی ایماندار نہیں دے سکتا۔',
     /(ایس ای او|گوگل رینک)/],
    [/\b(ads|advertising|social media|facebook page|instagram marketing)\b/,
     'Yes, social media marketing and ad campaigns are part of our services: <a href="'+P+'services/social-media-marketing/">Social Media Marketing</a>.',
     'Ji haan, social media marketing aur ad campaigns hamari services ka hissa hain: <a href="'+P+'services/social-media-marketing/">Social Media Marketing</a>.',
     'جی ہاں، سوشل میڈیا مارکیٹنگ اور اشتہاری مہمات ہماری سروسز میں شامل ہیں۔',
     /(سوشل میڈیا|اشتہار)/],
    [/\b(app|android|ios|mobile app|application)\b/,
     'Yes, we build Android and iOS apps plus the admin panel and backend behind them. See <a href="'+P+'services/software-app-development/">Software & App Development</a>.',
     'Ji haan, hum Android aur iOS apps banate hain, admin panel aur backend ke saath. Dekhein <a href="'+P+'services/software-app-development/">Software & App Development</a>.',
     'جی ہاں، ہم اینڈرائیڈ اور آئی او ایس ایپس بناتے ہیں، ایڈمن پینل کے ساتھ۔',
     /(ایپ بنانی|موبائل ایپ)/],
    [/\b(website|web site|site banani|website banani)\b/,
     'Yes, business websites are our main service. Published packages start at $499 one-time for 5 pages, $1,199 up to 10 pages, $2,499 Enterprise, monthly from $89. See <a href="'+P+'services/">Services & Pricing</a>.',
     'Ji haan, business websites hamari main service hai. Packages $499 one-time (5 pages) se shuru, $1,199 (10 pages), $2,499 Enterprise, monthly $89 se. Dekhein <a href="'+P+'services/">Services & Pricing</a>.',
     'جی ہاں، کاروباری ویب سائٹس ہماری بنیادی سروس ہے، پیکیجز $499 سے شروع ہیں۔',
     /(ویب سائٹ بنانی|ویب سائٹ چاہیے)/],
    [/\b(services|service|kya karte|kya banate|what do you do|offer)\b/,
     'We build business websites, e-commerce stores, mobile apps and custom software, plus brand identity, SEO, social media marketing and AI automation. See all: <a href="'+P+'services/">Our Services</a>.',
     'Hum business websites, e-commerce stores, mobile apps aur custom software banate hain, is ke ilawa brand identity, SEO, social media marketing aur AI automation. Sab dekhein: <a href="'+P+'services/">Our Services</a>.',
     'ہم ویب سائٹس، آن لائن اسٹورز، موبائل ایپس، برانڈنگ، SEO اور AI آٹومیشن بناتے ہیں۔',
     /(سروسز|کیا بناتے|خدمات)/],
    /* process, timeline, revisions */
    [/\b(how long|timeline|kitna time|kitne din|kab tak|duration|time lagega|jaldi)\b/,
     'A standard business website is usually ready in about 1 to 2 weeks once content is final. Stores and apps take longer depending on features. Your timeline is confirmed with the quote.',
     'Standard business website content final hone ke baad aam tor par 1 se 2 weeks mein ready hoti hai. Stores aur apps features ke hisaab se zyada time lete hain. Timeline quote ke saath confirm hoti hai.',
     'معیاری ویب سائٹ عام طور پر ایک سے دو ہفتوں میں تیار ہوتی ہے۔ مدت کوٹیشن کے ساتھ تصدیق ہوتی ہے۔',
     /(کتنا وقت|کتنے دن|کب تک)/],
    [/\b(process|steps|kaise kaam|how do you work|tareeqa|procedure)\b/,
     'Six steps: 01 Idea, 02 UX, 03 UI, 04 Development, 05 SEO & Security, 06 Launch. You see and approve the design before we build.',
     'Chhe steps: 01 Idea, 02 UX, 03 UI, 04 Development, 05 SEO & Security, 06 Launch. Build se pehle aap design dekh kar approve karte hain.',
     'چھ مراحل: آئیڈیا، UX، UI، ڈیولپمنٹ، SEO و سیکیورٹی، لانچ۔ ڈیزائن پہلے آپ منظور کرتے ہیں۔',
     /(پراسیس|طریقہ کار)/],
    [/\b(revision|revisions|changes|change kar|tabdeeli|badalna)\b/,
     'We work in approval stages, design first, so changes are easy early. Reasonable revisions within the agreed scope are part of the process.',
     'Hum approval stages mein kaam karte hain, design pehle, is liye changes shuru mein asaan hote hain. Agreed scope ke andar reasonable revisions process ka hissa hain.',
     'ہم منظوری کے مراحل میں کام کرتے ہیں، ڈیزائن پہلے، اس لیے تبدیلیاں آسان ہوتی ہیں۔',
     /(تبدیلی|ریویژن)/],
    [/\b(design pehle|design first|see design|design dekh|sample design|mockup)\b/,
     'Yes. Design samples come first, you pick and approve, then we code exactly that design. Nothing is built before your approval.',
     'Ji haan. Design samples pehle aate hain, aap pick aur approve karte hain, phir hum bilkul wahi design code karte hain. Approval se pehle kuch build nahi hota.',
     'جی ہاں، ڈیزائن کے نمونے پہلے آتے ہیں، آپ منظور کرتے ہیں، پھر ہم وہی ڈیزائن بناتے ہیں۔',
     /(ڈیزائن پہلے|ڈیزائن دیکھ)/],
    /* portfolio, team */
    [/\b(portfolio|previous work|examples|samples|projects dikhao|kaam dikhao|work dikhao|past work)\b/,
     'All completed projects are here: <a href="'+P+'portfolio/">Our Portfolio</a>. Featured work includes DClinics, Pukhtoon Education and the MDCAT Prep Master app.',
     'Tamam completed projects yahan hain: <a href="'+P+'portfolio/">Our Portfolio</a>. Featured work mein DClinics, Pukhtoon Education aur MDCAT Prep Master app shamil hain.',
     'تمام مکمل پروجیکٹس یہاں ہیں: <a href="'+P+'portfolio/">Our Portfolio</a>۔',
     /(پورٹ فولیو|پچھلا کام|مثالیں)/],
    [/\b(ceo|founder|owner|malik)\b/,
     'ABIZ is led by Wafa Abbas, CEO & Co-Founder, and Ibrar Ul Hassan, CTO & Co-Founder. Meet the team: <a href="'+P+'team/">Our Team</a>.',
     'ABIZ ko Wafa Abbas, CEO & Co-Founder, aur Ibrar Ul Hassan, CTO & Co-Founder lead karte hain. Team dekhein: <a href="'+P+'team/">Our Team</a>.',
     'ABIZ کی قیادت وفا عباس، CEO، اور ابرار الحسن، CTO کرتے ہیں۔',
     /(سی ای او|مالک|بانی)/],
    [/\b(cto|ibrar|snow)\b/,
     'Ibrar Ul Hassan is our CTO & Co-Founder and leads the technical side: websites, stores and apps. Meet the team: <a href="'+P+'team/">Our Team</a>.',
     'Ibrar Ul Hassan hamare CTO & Co-Founder hain aur technical side lead karte hain: websites, stores aur apps. Team dekhein: <a href="'+P+'team/">Our Team</a>.',
     'ابرار الحسن ہمارے CTO اور شریک بانی ہیں اور تکنیکی شعبہ سنبھالتے ہیں۔',
     /(ابرار|سی ٹی او)/],
    [/\b(team|staff|members|kitne log|how many people)\b/,
     'We are an in-house team of 8 designers, developers and marketers, led by Wafa Abbas (CEO) and Ibrar Ul Hassan (CTO). Meet everyone: <a href="'+P+'team/">Our Team</a>.',
     'Hum 8 designers, developers aur marketers ki in-house team hain, Wafa Abbas (CEO) aur Ibrar Ul Hassan (CTO) ki leadership mein. Sab se milein: <a href="'+P+'team/">Our Team</a>.',
     'ہم 8 افراد کی ان ہاؤس ٹیم ہیں، وفا عباس اور ابرار الحسن کی قیادت میں۔',
     /(ٹیم|کتنے لوگ)/],
    [/\b(review|reviews|rating|trustpilot|feedback)\b/,
     'Real client reviews are on Trustpilot, rated 4.4 out of 5. You can read them in the reviews section on our homepage.',
     'Asal client reviews Trustpilot par hain, rating 4.4 out of 5. Homepage ke reviews section mein parh sakte hain.',
     'اصل کلائنٹ ریویوز Trustpilot پر ہیں، درجہ بندی 4.4 از 5۔',
     /(ریویو|درجہ بندی)/],
    /* location, contact, hours */
    [/\b(hours|timing|open|kab open|working hours|office time)\b/,
     'We work fully online, so you can message us on WhatsApp any time and the team replies during working hours. WhatsApp: +92 318 5802098.',
     'Hum fully online kaam karte hain, aap kisi bhi waqt WhatsApp par message kar sakte hain aur team working hours mein reply karti hai. WhatsApp: +92 318 5802098.',
     'ہم مکمل آن لائن کام کرتے ہیں، کسی بھی وقت واٹس ایپ پر پیغام بھیجیں، ٹیم اوقات کار میں جواب دیتی ہے۔',
     /(اوقات|کھلنے کا وقت)/],
    [/\b(contact|whatsapp number|phone|number do|email|rabta|baat karni|call kar)\b/,
     'WhatsApp: +92 318 5802098. Email: contact@abizglobalservices.com. Or tap <b>Talk to a human</b> below and a real person from the team replies.',
     'WhatsApp: +92 318 5802098. Email: contact@abizglobalservices.com. Ya neeche <b>Talk to a human</b> tap karein, team ka asal banda reply karega.',
     'واٹس ایپ: +92 318 5802098۔ ای میل: contact@abizglobalservices.com۔',
     /(رابطہ|نمبر|ای میل)/],
    [/\b(international|abroad|outside pakistan|foreign|dubai|uk|usa|america|overseas)\b/,
     'Yes, we work with clients in Pakistan and abroad, fully online over WhatsApp and email, with written quotes and staged approvals.',
     'Ji haan, hum Pakistan aur abroad ke clients ke saath fully online kaam karte hain, WhatsApp aur email par, written quotes aur staged approvals ke saath.',
     'جی ہاں، ہم پاکستان اور بیرون ملک کلائنٹس کے ساتھ آن لائن کام کرتے ہیں۔',
     /(بیرون ملک|انٹرنیشنل)/],
    [/\b(language|languages|urdu mein|english mein|zabaan)\b/,
     'We communicate in English and Urdu, and build websites in English, Urdu and other languages your customers need.',
     'Hum English aur Urdu mein baat karte hain, aur websites English, Urdu aur doosri zabanon mein banate hain jo aap ke customers ko chahiye hon.',
     'ہم انگریزی اور اردو میں بات کرتے ہیں اور ویب سائٹس آپ کے گاہکوں کی زبان میں بناتے ہیں۔',
     /(زبان|اردو میں)/],
    /* hosting, domain, maintenance */
    [/\b(domain|hosting|server|ssl)\b/,
     'Yes, we guide you to buy domain and hosting in your own name, then set everything up: website, SSL, email and backups. Your domain and hosting always stay yours.',
     'Ji haan, hum domain aur hosting aap ke apne naam par lene mein guide karte hain, phir sab setup karte hain: website, SSL, email aur backups. Domain aur hosting hamesha aap ki rehti hai.',
     'جی ہاں، ڈومین اور ہوسٹنگ آپ کے اپنے نام پر لی جاتی ہے اور ہم مکمل سیٹ اپ کرتے ہیں۔',
     /(ڈومین|ہوسٹنگ)/],
    [/\b(maintenance|support after|after launch|care plan|update khud|khud update|admin panel)\b/,
     'Packages include free support from 1 to 6 months depending on the plan, and care plans continue after that. You also get an admin panel and we show you how to update text, pictures and products yourself.',
     'Packages mein plan ke hisaab se 1 se 6 months free support shamil hai, us ke baad care plans hain. Aap ko admin panel bhi milta hai aur hum sikhate hain ke text, pictures aur products khud kaise update karein.',
     'پیکیجز میں 1 سے 6 ماہ مفت سپورٹ شامل ہے اور آپ کو ایڈمن پینل ملتا ہے تاکہ خود اپڈیٹ کر سکیں۔',
     /(سپورٹ|مینٹیننس|لانچ کے بعد)/],
    [/\b(redesign|existing website|old website|purani website|fix my site|website fix)\b/,
     'Yes. We can redesign or fix your current website, keep your content and domain, and rebuild it faster and cleaner. Share your current site link on WhatsApp and we will review it.',
     'Ji haan. Hum aap ki current website redesign ya fix kar sakte hain, content aur domain wahi rahega, site faster aur cleaner banegi. Current site ka link WhatsApp par bhejein, hum review karenge.',
     'جی ہاں، ہم آپ کی موجودہ ویب سائٹ کو نیا ڈیزائن دے سکتے ہیں، مواد اور ڈومین وہی رہے گا۔',
     /(پرانی ویب سائٹ|ری ڈیزائن)/],
    [/\b(content|likhna|writing|blog likh)\b/,
     'Content writing is included in our website packages. We write clear pages for your services so visitors understand and contact you.',
     'Content writing hamare website packages mein included hai. Hum aap ki services ke liye clear pages likhte hain taake visitors samjhein aur contact karein.',
     'مواد کی تحریر ہمارے ویب سائٹ پیکیجز میں شامل ہے۔',
     /(مواد|لکھنا)/],
    [/\b(mobile responsive|phone par|mobile par chalegi|responsive)\b/,
     'Yes, every website is mobile responsive and tested on phone, tablet and desktop before delivery.',
     'Ji haan, har website mobile responsive hoti hai aur delivery se pehle phone, tablet aur desktop par test hoti hai.',
     'جی ہاں، ہر ویب سائٹ موبائل پر درست چلتی ہے اور ڈیلیوری سے پہلے ٹیسٹ ہوتی ہے۔',
     /(موبائل پر)/],
    [/\b(fast|speed|slow|secure|security|hack)\b/,
     'Speed and security setup is included in our packages: optimisation, SSL and security hardening. Higher packages include deeper speed and security work.',
     'Speed aur security setup packages mein included hai: optimisation, SSL aur security hardening. Baray packages mein zyada deep speed aur security kaam shamil hai.',
     'رفتار اور سیکیورٹی سیٹ اپ پیکیجز میں شامل ہے۔',
     /(رفتار|سیکیورٹی)/],
    /* start, quote, meeting */
    [/\b(quotation|quote|estimate|proposal|offer bhejo)\b/,
     'Share your project details on WhatsApp or the <a href="'+P+'contact/">contact form</a> and we reply with a clear written quote: scope, price and timeline, no hidden charges.',
     'Apne project ki details WhatsApp ya <a href="'+P+'contact/">contact form</a> par bhejein, hum clear written quote bhejte hain: scope, price aur timeline, koi hidden charges nahi.',
     'پروجیکٹ کی تفصیل واٹس ایپ پر بھیجیں، ہم واضح تحریری کوٹیشن بھیجیں گے۔',
     /(کوٹیشن|تخمینہ)/],
    [/\b(start|shuru|order|how to order|project start|kaam shuru|book karna)\b/,
     'Easy: message us on WhatsApp with what you need, we send a written quote, you approve the design direction, then we build and launch with you. Tap <b>Talk to a human</b> below to start.',
     'Asaan hai: WhatsApp par batayein kya chahiye, hum written quote bhejte hain, aap design direction approve karte hain, phir hum build aur launch karte hain. Shuru karne ke liye neeche <b>Talk to a human</b> tap karein.',
     'آسان ہے: واٹس ایپ پر بتائیں کیا چاہیے، ہم تحریری کوٹیشن بھیجیں گے، پھر ڈیزائن منظور ہوگا اور کام شروع ہوگا۔',
     /(شروع|آرڈر)/],
    [/\b(meeting|call|zoom|video call|baat ho sakti)\b/,
     'Yes, we can fix a call time on WhatsApp. We mostly work over chat so everything stays in writing, and you see designs and progress before anything goes live.',
     'Ji haan, WhatsApp par call ka time fix kar sakte hain. Hum zyada tar chat par kaam karte hain taake sab kuch writing mein rahe, aur live hone se pehle aap design aur progress dekhte hain.',
     'جی ہاں، واٹس ایپ پر کال کا وقت طے کر سکتے ہیں۔ زیادہ تر کام چیٹ پر ہوتا ہے تاکہ سب تحریری رہے۔',
     /(میٹنگ|کال)/],
    [/\b(job|jobs|hiring|internship|intern|career|vacancy|cv|naukri)\b/,
     'Openings change with workload. Send your CV and portfolio on WhatsApp or email (contact@abizglobalservices.com) and we will keep it on file for the next opening.',
     'Openings workload ke hisaab se hoti hain. Apna CV aur portfolio WhatsApp ya email (contact@abizglobalservices.com) par bhejein, hum next opening ke liye file mein rakh lenge.',
     'ملازمت کے مواقع کام کے بوجھ کے مطابق ہوتے ہیں۔ اپنا CV واٹس ایپ یا ای میل پر بھیجیں۔',
     /(نوکری|ملازمت|انٹرن شپ)/],
    [/\b(partner|partnership|collaborate|collaboration|reseller|white label)\b/,
     'We are open to the right partnerships. Tell us on WhatsApp what you have in mind and the team will discuss it properly with you.',
     'Hum sahi partnerships ke liye open hain. WhatsApp par batayein aap ke zehen mein kya hai, team aap se tafseel se baat karegi.',
     'ہم درست شراکت داری کے لیے تیار ہیں۔ واٹس ایپ پر بتائیں آپ کے ذہن میں کیا ہے۔',
     /(شراکت|پارٹنر)/],
    [/\b(refund|money back|cancel|wapas)\b/,
     'Our refund and cancellation terms are published here: <a href="'+P+'refund-cancellation-policy/">Refund & Cancellation Policy</a>. We also work in approval stages so you approve the design before building.',
     'Hamari refund aur cancellation terms yahan published hain: <a href="'+P+'refund-cancellation-policy/">Refund & Cancellation Policy</a>. Hum approval stages mein kaam karte hain, design build se pehle approve hota hai.',
     'ہماری رقم واپسی کی شرائط یہاں شائع ہیں: <a href="'+P+'refund-cancellation-policy/">Refund Policy</a>۔',
     /(رقم واپسی|منسوخ)/],
    [/\b(privacy|data safe|mera data)\b/,
     'Our privacy policy is published here: <a href="'+P+'privacy-policy/">Privacy Policy</a>. We only use your details to reply and deliver your project.',
     'Hamari privacy policy yahan published hai: <a href="'+P+'privacy-policy/">Privacy Policy</a>. Aap ki details sirf reply aur project delivery ke liye use hoti hain.',
     'ہماری پرائیویسی پالیسی یہاں شائع ہے: <a href="'+P+'privacy-policy/">Privacy Policy</a>۔',
     /(پرائیویسی)/]
  ];
  function intentMatch(q){
    var t = normalizeChat(q);
    var urdu = /[\u0600-\u06FF]/.test(q);
    var roman = isRoman(t);
    for (var i = 0; i < INTENTS.length; i++) {
      var it = INTENTS[i];
      if (it[0].test(t) || (it[4] && it[4].test(q))) {
        if (urdu && it[3]) return it[3];
        return roman ? it[2] : it[1];
      }
    }
    return null;
  }

  /* ----- Spelling normalizer: Roman Urdu and common typos are
     folded to one spelling before any matching, so "kesy ho",
     "kaisay ho" and "kaise ho" all land on the same intent. ----- */
  var SPELL = {
    kesy:'kaise', kese:'kaise', kaisay:'kaise', kaisa:'kaise', kesa:'kaise', kaisy:'kaise',
    hal:'haal', haal:'haal', theek:'theek', thik:'theek', tek:'theek', thek:'theek',
    sunao:'sunao', sunaao:'sunao', sunaoo:'sunao', batao:'batao', btao:'batao', bataoo:'batao',
    chahiye:'chahiye', chahye:'chahiye', chaiye:'chahiye', chahie:'chahiye', chaye:'chahiye',
    kitna:'kitna', kitne:'kitna', kitni:'kitna', kitny:'kitna', kitnay:'kitna',
    paisay:'paisay', paise:'paisay', pese:'paisay', paisa:'paisay', rupay:'paisay', rupees:'paisay',
    bana:'bana', bna:'bana', banana:'bana', banani:'bana', banwana:'bana', banwa:'bana', bnana:'bana', banaya:'bana', banayi:'bana', banaye:'bana',
    kahan:'kahan', kaha:'kahan', kidhar:'kahan', kahn:'kahan',
    mujhe:'mujhe', mujhy:'mujhe', mjy:'mujhe', muje:'mujhe',
    karna:'karna', krna:'karna', karni:'karna', karwana:'karna',
    karein:'karein', karen:'karein', kren:'karein', karo:'karein', kero:'karein',
    dikhao:'dikhao', dikhaoo:'dikhao', dekhao:'dikhao',
    shuru:'shuru', shuro:'shuru', shuroo:'shuru',
    jaldi:'jaldi', jaldee:'jaldi', jldi:'jaldi',
    aap:'aap', ap:'aap', aapka:'aap ka', apka:'aap ka', aapki:'aap ki', apki:'aap ki',
    kaun:'kaun', kon:'kaun', kaoun:'kaun',
    shukriya:'shukriya', shukria:'shukriya', shukrya:'shukriya',
    salaam:'salam', asalam:'assalam', asslam:'assalam', aslam:'assalam',
    assalamualaikum:'assalam o alaikum', assalamu:'assalam o', alaikum:'alaikum', alikum:'alaikum',
    websit:'website', webste:'website', websiet:'website', webstie:'website', site:'website',
    prce:'price', pric:'price', pricng:'pricing', prising:'pricing', charg:'charges',
    servce:'service', servces:'services', srvice:'service',
    porfolio:'portfolio', portflio:'portfolio', protfolio:'portfolio',
    whats:'whatsapp', watsapp:'whatsapp', whatsap:'whatsapp', whtsapp:'whatsapp',
    onlin:'online', stor:'store', shoping:'shopping', ecomerce:'ecommerce', ecommerece:'ecommerce',
    aplication:'application', aplicaton:'application', andriod:'android',
    logoo:'logo', brandng:'branding', desing:'design', desgin:'design',
    thnx:'thanks', thnks:'thanks', ty:'thanks', pls:'please', plz:'please',
    hloo:'hello', helo:'hello', helloo:'hello', hy:'hi', hii:'hi', heyy:'hey',
    okk:'ok', okey:'ok', han:'haan', haan:'haan', jee:'ji', nahin:'nahi', nai:'nahi',
    acha:'acha', achha:'acha', accha:'acha', zabardast:'zabardast', zbrdst:'zabardast',
    boht:'bohat', bht:'bohat', bohat:'bohat',
    abhi:'abhi', abi:'abhi', phir:'phir', fir:'phir',
    kyun:'kyun', kyu:'kyun', q:'kyun',
    kya:'kya', kia:'kya', kiya:'kya',
    hai:'hai', hyy:'hai', he:'hai',
    mein:'mein', men:'mein', mai:'mein',
    wala:'wala', wali:'wali', walay:'wala',
    sasta:'sasta', sasti:'sasta', mehnga:'mehnga', mehenga:'mehnga',
    qist:'installment', qistein:'installments', kist:'installment',
    advance:'advance', advnce:'advance',
    rabta:'rabta', contactt:'contact', numbr:'number', nmbr:'number',
    waqt:'time', samay:'time', din:'day', aj:'aaj', aaj:'aaj',
    mausam:'weather', mosam:'weather',
    mazak:'joke', joke:'joke', jokes:'joke',
    umar:'age', umr:'age',
    insan:'human', insaan:'human', aadmi:'human',
    madad:'help', help:'help', madadd:'help',
    samajh:'samajh', smjh:'samajh', samjh:'samajh',
    dobara:'dobara', phirse:'dobara',
    mubarak:'mubarak', mubarik:'mubarak',
    khana:'food', chai:'chai', chaye:'chai',
    dost:'friend', bhai:'bhai',
    thek:'theek', thk:'theek',
    wapis:'wapas', wapsi:'wapas',
    chahte:'chahte', chahta:'chahte', chahti:'chahte',
    milega:'milega', milegi:'milega', milayga:'milega',
    hoga:'hoga', hogi:'hoga', hojayega:'ho jayega',
    lagta:'lagta', lagti:'lagta',
    sakta:'sakta', sakti:'sakta', sakte:'sakta',
    raha:'raha', rahi:'raha', rahe:'raha',
    gaya:'gaya', gayi:'gaya',
    lena:'lena', leni:'lena', lenaa:'lena',
    dena:'dena', deni:'dena',
    bhejo:'bhejo', bhejna:'bhejo', bhej:'bhejo',
    dekho:'dekho', dekhna:'dekho', dekh:'dekho',
    suno:'suno', sunna:'suno',
    bolo:'bolo', bolna:'bolo',
    likho:'likho', likhna:'likho',
    parho:'parho', parhna:'parho'
  };
  function normalizeChat(q){
    var t = ' ' + String(q).toLowerCase()
      .replace(/[!.?,;:'"()\[\]]/g,' ')
      .replace(/([a-z])\1{2,}/g,'$1$1')
      .replace(/\s+/g,' ').trim() + ' ';
    t = t.replace(/kesy ?ho|kese ?ho|kaisay ?ho|kaise ?ho/g,'kaise ho')
         .replace(/kya ?haal|kya ?hal/g,'kya haal')
         .replace(/whats ?app/g,'whatsapp')
         .replace(/e ?commerce/g,'ecommerce')
         .replace(/assalam ?o ?alaikum|assalamu ?alaikum/g,'assalam o alaikum');
    return t.split(' ').map(function(w){ return SPELL[w] || w; }).join(' ');
  }
  function isRoman(t){
    return /\b(kya|hai|hain|kaise|haal|kitna|chahiye|bana|kahan|aap|mera|meri|mujhe|karna|karein|batao|sunao|dikhao|shuru|theek|shukriya|salam|assalam|acha|haan|nahi|bohat|kyun|kab|kaun|wala|wali|sasta|jaldi|kaam|bhejo|samajh|dobara|mubarak|abhi|phir|lena|milega|sakta|raha|bhai|dost)\b/.test(t);
  }

  /* ----- General conversation dataset: ordinary chat like any
     assistant handles, plus greetings and fragments. Identity
     stays honest: an automated ABIZ assistant, not a human.
     Checked before business intents so small talk never falls
     back, and every reply gently steers to helping. ----- */
  function smallIntent(q){
    var t = normalizeChat(q);
    var bare = t.trim();
    var urdu = /[\u0600-\u06FF]/.test(q);
    var roman = isRoman(t);
    var invite = ' Ask me about our services, pricing or process, or tap <b>Quick questions</b> below.';
    var inviteRoman = ' Aap services, pricing ya process ke baare mein pooch sakte hain, ya neeche <b>Quick questions</b> tap karein.';
    var inviteUrdu = ' آپ ہماری سروسز، قیمت یا پراسیس کے بارے میں پوچھ سکتے ہیں، یا نیچے <b>Quick questions</b> دبائیں۔';
    function pick(en, ro, ur){ if (urdu && ur) return ur; return roman ? ro : en; }
    var now = new Date();

    /* talk to a human first, it contains other trigger words */
    if (/(انسان|اصل بندہ|ٹیم سے بات)/.test(q) || /\b(talk to a human|human se|insan se|real person|agent se|banda|team se baat|kisi se baat|call me|mujhe call)\b/.test(t))
      return pick('Of course. Tap <b>Talk to a human</b> below for WhatsApp +92 318 5802098, or email contact@abizglobalservices.com. A real person from the ABIZ team will reply.',
                  'Bilkul. Neeche <b>Talk to a human</b> tap karein, WhatsApp +92 318 5802098, ya email contact@abizglobalservices.com. ABIZ team ka asal banda reply karega.',
                  'ضرور۔ نیچے <b>Talk to a human</b> دبائیں، واٹس ایپ +92 318 5802098، یا ای میل contact@abizglobalservices.com۔');
    /* identity: human, AI, robot, age, name, creator */
    if (/(انسان ہو|روبوٹ|مشین ہو)/.test(q) || /\b(are you human|are you a human|are you real|are you ai|are you an ai|are you a robot|are you bot|chatbot ho|robot ho|human ho|insan ho|machine ho|real ho)\b/.test(t))
      return pick('Honest answer: I am an automated chat assistant for ABIZ, not a human. I answer common questions instantly, and the real ABIZ team is one tap away on <b>Talk to a human</b>.',
                  'Sach ye hai ke main ABIZ ka automated chat assistant hoon, insan nahi. Aam sawalon ke jawab foran deta hoon, aur asal ABIZ team <b>Talk to a human</b> par ek tap door hai.',
                  'سچ یہ ہے کہ میں ABIZ کا خودکار چیٹ اسسٹنٹ ہوں، انسان نہیں۔ اصل ٹیم <b>Talk to a human</b> پر موجود ہے۔');
    if (/(عمر|کتنے سال)/.test(q) || /\b(your age|how old|umar kya|age kya|kitne saal)\b/.test(t))
      return pick('I do not have an age, I am a chat assistant. The ABIZ team behind me designs and builds websites, stores and apps every day.' + invite,
                  'Meri koi umar nahi, main ek chat assistant hoon. Mere peeche ABIZ team roz websites, stores aur apps banati hai.' + inviteRoman,
                  'میری کوئی عمر نہیں، میں چیٹ اسسٹنٹ ہوں۔' + inviteUrdu);
    if (/(کس نے بنایا|تمہیں کس)/.test(q) || /\b(who made you|who created you|kis ne bana|tumhein kis|your creator|your owner|malik kaun)\b/.test(t))
      return pick('The ABIZ Global Services team set me up to answer visitor questions. The agency is led by Wafa Abbas, CEO, and Ibrar Ul Hassan, CTO.',
                  'Mujhe ABIZ Global Services ki team ne visitors ke sawalon ke liye banaya hai. Agency ko Wafa Abbas, CEO, aur Ibrar Ul Hassan, CTO, lead karte hain.',
                  'مجھے ABIZ Global Services کی ٹیم نے بنایا ہے۔ ایجنسی کی قیادت وقفہ عباس، CEO، اور ابرار الحسن، CTO، کرتے ہیں۔');
    if (/(آپ کون|تم کون|آپ کا نام|تمہارا نام)/.test(q) || /\b(who are you|your name|what is your name|aap kaun|tum kaun|aap ka naam|tumhara naam|naam kya|name kya)\b/.test(t))
      return pick('I am the chat assistant for <b>ABIZ Global Services</b>. We build websites, online stores, mobile apps and SEO.' + invite,
                  'Main <b>ABIZ Global Services</b> ka chat assistant hoon. Hum websites, online stores, mobile apps aur SEO banate hain.' + inviteRoman,
                  'میں <b>ABIZ Global Services</b> کا چیٹ اسسٹنٹ ہوں۔ ہم ویب سائٹس، آن لائن اسٹورز، موبائل ایپس اور SEO بناتے ہیں۔' + inviteUrdu);
    if (/(کہاں رہتے|گھر کہاں)/.test(q) || /\b(where do you live|your home|kahan rehte|ghar kahan|rehta kahan)\b/.test(t))
      return pick('I live right here on the ABIZ website. The team works from Sargodha, Punjab, Pakistan, fully online with clients in Pakistan and abroad.',
                  'Main to isi ABIZ website par rehta hoon. Team Sargodha, Punjab, Pakistan se online kaam karti hai, Pakistan aur bahar ke clients ke saath.',
                  'میں اسی ABIZ ویب سائٹ پر ہوں۔ ٹیم سرگودھا، پنجاب، پاکستان سے آن لائن کام کرتی ہے۔');
    if (/(کہاں|لوکیشن|پتہ)/.test(q) || /\b(where are you|your location|where located|kahan hain|kahan ho|office kahan|address kya|pata kya)\b/.test(t))
      return pick('We are based in Sargodha, Punjab, Pakistan, and work online with clients in Pakistan and abroad.',
                  'Hum Sargodha, Punjab, Pakistan mein hain aur Pakistan samait duniya bhar ke clients ke saath online kaam karte hain.',
                  'ہم سرگودھا، پنجاب، پاکستان میں ہیں اور پاکستان سمیت دنیا بھر کے کلائنٹس کے ساتھ آن لائن کام کرتے ہیں۔');
    /* greetings and how are you, all spellings */
    if (/(السلام|سلام)/.test(q) || /\b(assalam|salam|aoa)\b/.test(t))
      return pick('Wa alaikum assalam! Welcome to <b>ABIZ Global Services</b>.' + invite,
                  'Wa alaikum assalam! <b>ABIZ Global Services</b> mein khush aamdeed.' + inviteRoman,
                  'وعلیکم السلام! <b>ABIZ Global Services</b> میں خوش آمدید۔' + inviteUrdu);
    if (/(کیا حال|آپ کیسے|کیسے ہیں|کیسے ہو|سناؤ|اور بتاؤ)/.test(q) ||
        /\b(how are you|how r u|how are u|hows it going|how is it going|how do you feel|kya haal|kaise ho|kaise hain|theek ho|sunao|aur batao|kya scene|kya chal raha|haal batao|tabiyat)\b/.test(t))
      return pick('I am doing great, thank you for asking. How about you? Tell me what we can build for your business today.' + invite,
                  'Alhamdulillah, main bilkul theek hoon, shukriya! Aap sunayein, aaj hum aap ke business ke liye kya bana sakte hain?' + inviteRoman,
                  'الحمدللہ، میں بالکل ٹھیک ہوں، شکریہ! آپ سنائیں، آج ہم آپ کے کاروبار کے لیے کیا بنا سکتے ہیں؟' + inviteUrdu);
    if (/(صبح بخیر|شام بخیر|شب بخیر)/.test(q) || /\b(good morning|good afternoon|good evening|good night|subah bakhair|shab bakhair)\b/.test(t)) {
      var gn = /\b(good night|shab bakhair)\b/.test(t) || /شب بخیر/.test(q);
      return gn ? pick('Good night, sleep well. Whenever you are ready to build something, we are here.',
                       'Shab bakhair, achi neend aaye. Jab bhi kuch banana ho, hum hazir hain.',
                       'شب بخیر۔ جب بھی کچھ بنانا ہو، ہم حاضر ہیں۔')
                : pick('Good day to you too, and welcome to <b>ABIZ Global Services</b>.' + invite,
                       'Aap ko bhi khush aamdeed <b>ABIZ Global Services</b> mein.' + inviteRoman,
                       'آپ کو بھی خوش آمدید <b>ABIZ Global Services</b> میں۔' + inviteUrdu);
    }
    if (/(عید مبارک|مبارک ہو|سالگرہ)/.test(q) || /\b(eid mubarak|mubarak|happy birthday|congratulations|congrats|happy new year|ramadan mubarak|jummah mubarak)\b/.test(t))
      return pick('Thank you so much, same to you and your family. May your business grow this year. If a new website or store is on your list, I can share pricing.',
                  'Bohat shukriya, aap ko aur aap ke ghar walon ko bhi mubarak. Allah aap ke business mein barkat de. Agar nayi website ya store ka plan hai to main pricing bata deta hoon.',
                  'بہت شکریہ، آپ کو اور آپ کے اہل خانہ کو بھی مبارک۔ اگر نئی ویب سائٹ یا اسٹور کا ارادہ ہو تو میں قیمت بتا دیتا ہوں۔');
    if (/^(hi|hello|hey|hiya|yo|salam|aoa)$/.test(bare) ||
        (/\b(hi|hello|hey|hiya)\b/.test(t) && bare.split(' ').length <= 4))
      return pick('Hello, welcome to <b>ABIZ Global Services</b>.' + invite,
                  'Hello, <b>ABIZ Global Services</b> mein khush aamdeed.' + inviteRoman,
                  'السلام علیکم، <b>ABIZ Global Services</b> میں خوش آمدید۔' + inviteUrdu);
    if (/\b(anyone there|are you there|koi hai|hello anyone|testing|test)\b/.test(t) && bare.split(' ').length <= 4)
      return pick('Yes, I am here and listening. Ask me anything about our services or pricing.',
                  'Ji haan, main yahin hoon aur sun raha hoon. Services ya pricing ke baare mein kuch bhi poochein.',
                  'جی ہاں، میں یہیں ہوں۔ سروسز یا قیمت کے بارے میں کچھ بھی پوچھیں۔');
    /* thanks, sorry, bye, acknowledgements */
    if (/(شکریہ|جزاک)/.test(q) || /\b(thanks|thank you|thankyou|shukriya|jazakallah|jazak allah|meherbani|nawazish)\b/.test(t))
      return pick('You are welcome. If you have another question, just ask, or tap <b>Talk to a human</b> to speak with our team.',
                  'Bohat shukriya! Agar koi aur sawal ho to zaroor poochein, ya <b>Talk to a human</b> tap karke hamari team se baat karein.',
                  'بہت شکریہ! اگر مزید کوئی سوال ہو تو ضرور پوچھیں، یا <b>Talk to a human</b> دبا کر ہماری ٹیم سے بات کریں۔');
    if (/(معذرت|سوری)/.test(q) || /\b(sorry|maazrat|maafi|excuse me|pardon)\b/.test(t))
      return pick('No need to apologise at all. Tell me how I can help.' + invite,
                  'Maazrat ki bilkul zaroorat nahi. Batayein main kis tarah madad kar sakta hoon.' + inviteRoman,
                  'معذرت کی بالکل ضرورت نہیں۔ بتائیں میں کس طرح مدد کر سکتا ہوں۔' + inviteUrdu);
    if (/(خدا حافظ|اللہ حافظ)/.test(q) || /\b(bye|goodbye|allah hafiz|khuda hafiz|see you|talk later|baad mein baat|phir milte)\b/.test(t))
      return pick('Goodbye for now. Whenever you need a website, store or app, we are here.',
                  'Allah hafiz! Jab bhi website, store ya app ki zaroorat ho, hum hazir hain.',
                  'اللہ حافظ! جب بھی ویب سائٹ، اسٹور یا ایپ کی ضرورت ہو، ہم حاضر ہیں۔');
    if (/^(good|great|fine|ok|okay|theek|theek hai|acha|alhamdulillah|mast|zabardast|perfect|nice|cool|wow|awesome|super|best)$/.test(bare))
      return pick('Glad to hear it. So tell me, shall we start with a website, an online store or an app?' + invite,
                  'Bohat khoob. To phir batayein, website, online store ya app, kis cheez se shuru karein?' + inviteRoman,
                  'بہت خوب۔ تو بتائیں، ویب سائٹ، آن لائن اسٹور یا ایپ، کس سے شروع کریں؟' + inviteUrdu);
    if (/^(yes|yeah|yep|ji|ji haan|haan|bilkul|sure|zaroor|of course)$/.test(bare))
      return pick('Perfect. Just tell me what you want to build, a website, store or app, and I will share pricing and process.',
                  'Perfect. Aap bas batayein kya banana hai, website, store ya app, main aap ko price aur process bata deta hoon.',
                  'بہترین۔ بس بتائیں کیا بنانا ہے، ویب سائٹ، اسٹور یا ایپ، میں قیمت اور پراسیس بتا دیتا ہوں۔');
    if (/^(no|nahi|nope|not now|abhi nahi|no thanks|nahi chahiye)$/.test(bare))
      return pick('No problem at all. We are here whenever you need us. Ask me anything else in the meantime.',
                  'Koi baat nahi. Jab bhi zaroorat ho, hum yahin hain. Koi aur sawal ho to pooch lein.',
                  'کوئی بات نہیں۔ جب بھی ضرورت ہو، ہم یہیں ہیں۔');
    if (/^(hmm|hmmm|oh|ah|acha ji|samajh gaya|samajh gayi|got it|understood|i see)$/.test(bare))
      return pick('Great. What would you like to know next, pricing, process, or our previous work?',
                  'Bohat acha. Ab kya janna chahenge, pricing, process, ya hamara pehle ka kaam?',
                  'بہت اچھا۔ اب کیا جاننا چاہیں گے، قیمت، پراسیس، یا ہمارا پچھلا کام؟');
    if (/^(wait|one minute|ek minute|rukain|ruko|hold on|just a second)$/.test(bare))
      return pick('Take your time, I am right here whenever you are ready.',
                  'Aaram se, main yahin hoon, jab ready hon bata dein.',
                  'آرام سے، میں یہیں ہوں، جب تیار ہوں بتا دیں۔');
    if (/^(please|please batao|batao|bata dein|batayein|tell me|bolo|sunao)$/.test(bare))
      return pick('Sure, happy to. What shall I tell you about: services, pricing, process, or previous work?',
                  'Zaroor, khushi se. Kis baare mein bataon: services, pricing, process, ya pehle ka kaam?',
                  'ضرور، خوشی سے۔ کس بارے میں بتاؤں: سروسز، قیمت، پراسیس، یا پچھلا کام؟');
    /* help, abilities, language */
    if (/(مدد|کیا کر سکتے|کیا کیا)/.test(q) || /\b(help|madad|what can you do|kya kar sakta|options|menu|kya kya hai|guide karo)\b/.test(t))
      return pick('I can answer questions about our services, published pricing, process, timeline, portfolio, team and policies. Try asking "website price" or tap <b>Quick questions</b> below.',
                  'Main services, published pricing, process, timeline, portfolio, team aur policies ke sawalon ke jawab de sakta hoon. "Website price" likh kar dekhein ya neeche <b>Quick questions</b> tap karein.',
                  'میں سروسز، قیمت، پراسیس، پورٹ فولیو اور ٹیم کے سوالات کے جواب دے سکتا ہوں۔ نیچے <b>Quick questions</b> دبائیں۔');
    if (/(زبان|اردو آتی|انگریزی)/.test(q) || /\b(language|urdu aati|english aati|zabaan|which language|bol sakte)\b/.test(t))
      return pick('I understand English, Roman Urdu and Urdu script, so write in whichever is easy for you. Our team also works in English and Urdu.',
                  'Main English, Roman Urdu aur Urdu script samajhta hoon, jis mein aasani ho usi mein likhein. Team bhi English aur Urdu mein kaam karti hai.',
                  'میں انگریزی، رومن اردو اور اردو رسم الخط سمجھتا ہوں، جس میں آسانی ہو اسی میں لکھیں۔');
    if (/(سمجھ نہیں|دوبارہ|پھر سے)/.test(q) || /\b(i do not understand|dont understand|samajh nahi|samajh nai|repeat|dobara|again please|phir batao|clear nahi)\b/.test(t)) {
      var last = null;
      for (var i = history.length - 1; i >= 0; i--) { if (history[i].role === 'model') { last = history[i].text; break; } }
      if (/\b(repeat|dobara|again|phir batao)\b/.test(t) || /دوبارہ/.test(q)) {
        if (last) return pick('Sure, here it is again: ' + esc(last), 'Zaroor, dobara sun lein: ' + esc(last), 'ضرور، دوبارہ سن لیں: ' + esc(last));
      }
      return pick('No problem, let me make it simple. We build websites, online stores and apps. Ask me one thing at a time, like "website price", or tap <b>Quick questions</b> below.',
                  'Koi baat nahi, asaan alfaaz mein: hum websites, online stores aur apps banate hain. Ek ek karke poochein, jaise "website price", ya neeche <b>Quick questions</b> tap karein.',
                  'کوئی بات نہیں، آسان الفاظ میں: ہم ویب سائٹس، آن لائن اسٹورز اور ایپس بناتے ہیں۔ ایک ایک کر کے پوچھیں۔');
    }
    /* weather, time, date, day */
    if (/(موسم|بارش)/.test(q) || /\b(weather|mausam|barish|rain|garmi|sardi|temperature)\b/.test(t))
      return pick('I do not have live weather, so I will not guess. Your phone weather app will be exact. Anything about your project I can answer right away though.',
                  'Mere paas live mausam ki maloomat nahi, is liye andaza nahi lagaon ga. Phone ki weather app exact bata degi. Project ke baare mein kuch bhi poochein, foran jawab dunga.',
                  'میرے پاس لائیو موسم کی معلومات نہیں، اس لیے اندازہ نہیں لگاؤں گا۔');
    if (/(وقت|ٹائم|تاریخ|دن کون)/.test(q) || /\b(what time|time kya|waqt kya|date kya|what date|aaj ki date|which day|din kaun|aaj kaun sa din|day today)\b/.test(t)) {
      var when = now.toLocaleString('en-GB', {weekday:'long', day:'numeric', month:'long', year:'numeric', hour:'numeric', minute:'2-digit'});
      return pick('Right now it is ' + when + ' on your device. Our team replies on WhatsApp during working hours.',
                  'Aap ke device ke mutabiq abhi ' + when + ' hai. Team working hours mein WhatsApp par reply karti hai.',
                  'آپ کے ڈیوائس کے مطابق ابھی ' + when + ' ہے۔');
    }
    /* joke, bored, feelings, compliments, complaints */
    if (/(لطیفہ|مذاق)/.test(q) || /\b(joke|mazak|funny|hasao|hansao)\b/.test(t))
      return pick('Here is one: why did the website go to the doctor? It had too many bugs and no one to fix them. Luckily, fixing and building websites is exactly what ABIZ does.',
                  'Ek mazak sun lein: website doctor ke paas kyun gayi? Us mein bugs bohat thay aur theek karne wala koi nahi tha. Khushqismati se ABIZ yahi kaam karta hai.',
                  'ایک لطیفہ سن لیں: ویب سائٹ ڈاکٹر کے پاس کیوں گئی؟ اس میں بگز بہت تھے۔ خوش قسمتی سے ABIZ یہی کام کرتا ہے۔');
    if (/(بور|اداس|خوش ہوں|پریشان)/.test(q) || /\b(bored|bor ho|udas|sad|pareshan|tension|khush hoon|happy today|i am happy|bohat khush)\b/.test(t))
      return pick('I hope your day gets better. Sometimes starting one small thing helps, like planning the website your business deserves. Want me to share pricing?',
                  'Umeed hai aap ka din behtar ho jayega. Kabhi kabhi ek chhota sa qadam madad karta hai, jaise apne business ki website plan karna. Pricing bataon?',
                  'امید ہے آپ کا دن بہتر ہو جائے گا۔ چاہیں تو میں قیمت بتا دوں؟');
    if (/\b(you are good|you are great|bohat ache|bohat acha kaam|good job|well done|smart ho|clever|intelligent|best ho|love you|pasand aaye)\b/.test(t))
      return pick('That is kind of you, thank you. The real credit goes to the ABIZ team. Shall we look at what they can build for you?',
                  'Bohat meherbani, shukriya. Asal credit ABIZ team ko jata hai. Dekhein woh aap ke liye kya bana sakte hain?',
                  'بہت مہربانی، شکریہ۔ اصل کریڈٹ ABIZ ٹیم کو جاتا ہے۔');
    if (/\b(bad service|bakwas|ghatiya|slow reply|jawab nahi|naraz|complaint|shikayat|bura experience|not happy|disappointed)\b/.test(t))
      return pick('I am sorry to hear that, and I will not argue. Please tap <b>Talk to a human</b> and tell the team directly on WhatsApp +92 318 5802098 so they can fix it properly.',
                  'Ye sun kar afsos hua, main behes nahi karoon ga. Neeche <b>Talk to a human</b> tap karke team ko WhatsApp +92 318 5802098 par seedha batayein taake woh theek kar sakein.',
                  'یہ سن کر افسوس ہوا۔ نیچے <b>Talk to a human</b> دبا کر ٹیم کو واٹس ایپ پر بتائیں۔');
    if (/\b(chai|coffee|khana khaya|bhook|food)\b/.test(t) && bare.split(' ').length <= 5)
      return pick('I run on electricity, not chai, sadly. But the team in Sargodha surely has theirs. What can we build for you today?',
                  'Main bijli par chalta hoon, chai par nahi, afsos. Team Sargodha mein apni chai zaroor peeti hogi. Aaj aap ke liye kya banayein?',
                  'میں بجلی پر چلتا ہوں، چائے پر نہیں۔ آج آپ کے لیے کیا بنائیں؟');
    if (/\b(marry me|shaadi|shadi karo|girlfriend|boyfriend|date par)\b/.test(t))
      return pick('That is sweet, but I am just a chat assistant. Let me instead help you fall in love with a great website for your business.',
                  'Ye to bohat pyari baat hai, lekin main sirf ek chat assistant hoon. Is ke bajaye aap ke business ke liye ek behtareen website bana dete hain.',
                  'یہ تو بہت پیاری بات ہے، لیکن میں صرف چیٹ اسسٹنٹ ہوں۔');
    if (/\b(good luck|best of luck|get well|allah aap ko|dua karo|pray for)\b/.test(t))
      return pick('Thank you, and the same good wishes for you and your business.',
                  'Shukriya, aap ke liye aur aap ke business ke liye bhi bohat si duayein.',
                  'شکریہ، آپ کے لیے اور آپ کے کاروبار کے لیے بھی بہت سی دعائیں۔');
    /* Urdu script business fragments without a price word */
    if (urdu && !/قیمت|کتنے|کتنا/.test(q)) {
      if (/اسٹور|دکان/.test(q)) return 'ہم آن لائن اسٹور بناتے ہیں، پروڈکٹس، ادائیگی اور ایڈمن پینل کے ساتھ۔ شائع شدہ اسٹور پیکیج $1,199 ہے۔' + inviteUrdu;
      if (/ویب سائٹ/.test(q)) return 'ہم کاروباری ویب سائٹس بناتے ہیں، $499 سے شروع۔ اپنے کاروبار کے بارے میں بتائیں تو درست قیمت بتا دوں گا۔' + inviteUrdu;
      if (/ایپ/.test(q)) return 'ہم اینڈرائیڈ اور آئی او ایس ایپس بناتے ہیں، ایڈمن پینل کے ساتھ۔ قیمت فیچرز پر منحصر ہے اور تحریری کوٹیشن میں تصدیق ہوتی ہے۔' + inviteUrdu;
      if (/لوگو|برانڈ/.test(q)) return 'ہم لوگو اور مکمل برانڈ شناخت بناتے ہیں، رنگ اور فونٹس سمیت۔ قیمت تحریری کوٹیشن میں تصدیق ہوتی ہے۔' + inviteUrdu;
    }
    /* one-word and short fragments about the business */
    var FRAG = {
      'website':'We build business websites from $499 one-time for 5 pages, $1,199 for up to 10 pages. Ask me "website price" for detail, or tell me about your business.',
      'store':'We build online stores with products, payments and an admin panel. Our published store package is $1,199 one-time.',
      'app':'We build Android and iOS apps with the admin panel behind them. Price depends on features and is confirmed in a written quote.',
      'logo':'We design logos and full brand identity, colours and fonts included. Price depends on scope and is confirmed in writing.',
      'seo':'Every website includes basic SEO setup. For growth we offer SEO by scope, with a written quote after a quick review.',
      'ads':'We run social media marketing and ad campaigns. Management is priced by scope, your ad budget stays under your control.',
      'price':'Published packages: website from $499 one-time, store $1,199, Enterprise $2,499, monthly plans from $89/month. What do you want built?',
      'pricing':'Published packages: website from $499 one-time, store $1,199, Enterprise $2,499, monthly plans from $89/month. What do you want built?',
      'portfolio':'You can see our completed projects in the Portfolio section of this website, including DClinics, Pukhtoon Education and the MDCAT Prep Master App.',
      'services':'We offer websites, online stores, mobile apps, logo and branding, SEO, social media marketing and AI automation. Which one do you need?',
      'service':'We offer websites, online stores, mobile apps, logo and branding, SEO, social media marketing and AI automation. Which one do you need?',
      'chatbot':'Yes, we build WhatsApp chatbots and AI automation, like the one you are talking to now.',
      'domain':'We guide you to buy domain and hosting in your own name, then set up the website, SSL and email.',
      'hosting':'We guide you to buy domain and hosting in your own name, then set up the website, SSL and email.',
      'contact':'WhatsApp +92 318 5802098, email contact@abizglobalservices.com. Or tap <b>Talk to a human</b> below.',
      'whatsapp':'Our WhatsApp is +92 318 5802098. Tap <b>Talk to a human</b> below to open it.',
      'number':'Our WhatsApp number is +92 318 5802098, and email is contact@abizglobalservices.com.',
      'quote':'Share your project details on WhatsApp or the contact form and we reply with scope, price and timeline in writing.',
      'team':'ABIZ is led by Wafa Abbas, CEO, and Ibrar Ul Hassan, CTO, with an in-house team of 8.',
      'reviews':'Real client reviews are on Trustpilot, rated 4.4 out of 5. You can read them from our homepage reviews section.',
      'discount':'Published packages are fixed and clear: $499, $1,199 and $2,499, monthly from $89. For a custom scope the team confirms the best written price.',
      'installment':'Business Scale and Enterprise packages are available on installments, and monthly plans spread cost over 6 to 12 months.',
      'installments':'Business Scale and Enterprise packages are available on installments, and monthly plans spread cost over 6 to 12 months.'
    };
    if (FRAG[bare]) return FRAG[bare];
    if (/^(kyun|why|what|kya|kab|when|kaun|who|kahan|where|kaise|how)$/.test(bare))
      return pick('Good question, tell me a little more and I will answer properly. For example: "website price", "app banana hai", or "portfolio dikhao".',
                  'Acha sawal hai, thoda aur batayein to sahi jawab dunga. Masalan: "website price", "app banana hai", ya "portfolio dikhao".',
                  'اچھا سوال ہے، تھوڑا اور بتائیں تو صحیح جواب دوں گا۔');
    return null;
  }
  function datasetMatch(q){
    var qt = tokens(q);
    if (!qt.length) return null;
    var expanded = {};
    qt.forEach(function(w){
      expanded[w] = 1;
      Object.keys(SYN).forEach(function(k){
        if (k === w || (' ' + SYN[k] + ' ').indexOf(' ' + w + ' ') !== -1) {
          expanded[k] = 1;
          SYN[k].split(' ').forEach(function(s){ expanded[s] = 1; });
        }
      });
    });
    var best = null, bestScore = 0;
    FLAT.forEach(function(pair){
      var qWords = tokens(pair[0]);
      var score = 0;
      qWords.forEach(function(w){ if (expanded[w]) score += 3; });
      tokens(pair[1]).forEach(function(w){ if (expanded[w]) score += 0.4; });
      if (q.toLowerCase().indexOf(pair[0].toLowerCase().replace('?','')) !== -1) score += 20;
      if (score > bestScore) { bestScore = score; best = pair; }
    });
    return bestScore >= 6 ? best : null;
  }
  function trainingPrompt(){
    var qa = FLAT.map(function(pair){ return 'Q: ' + pair[0] + '\nA: ' + stripHtml(pair[1]); }).join('\n');
    return 'You are the friendly chat assistant of ABIZ Global Services, a digital agency based in Sargodha, Punjab, Pakistan. ' +
      'ABIZ is led by Wafa Abbas (CEO & Co-Founder) and Ibrar Ul Hassan (CTO & Co-Founder), with an in-house team of 8 designers, developers and marketers. ' +
      'Services: business websites, e-commerce stores, mobile apps (Android and iOS) with admin panels, custom software and SaaS, brand identity and logo design, SEO and growth, social media marketing and ads, AI automation and WhatsApp chatbots, data analytics, and an All-in-One Marketing Tool. ' +
      'Published pricing: business website from $499 one-time (5 pages), up to 10 pages or e-commerce store $1,199, Enterprise $2,499; monthly plans from $89/month; Business Scale and Enterprise available on installments. Exact quotes are always confirmed in writing before work starts. ' +
      'Process: 01 Idea, 02 UX, 03 UI, 04 Development, 05 SEO & Security, 06 Launch. Design samples are approved before building. A standard website is usually ready in about 1 to 2 weeks once content is final. ' +
      'Featured work: DClinics, Pukhtoon Education and the MDCAT Prep Master App, plus 29 completed projects in the portfolio. Real client reviews are on Trustpilot. ' +
      'Contact: WhatsApp +92 318 5802098, email contact@abizglobalservices.com. We work in English and Urdu, with clients in Pakistan and abroad, mostly over chat so everything stays in writing. ' +
      'Policies: refund and cancellation, privacy and terms pages are published on this website. Support after launch is included in packages from 1 to 6 months depending on plan.\n\n' +
      'Knowledge base (use these exact facts):\n' + qa + '\n\n' +
      'Rules: Reply in the same language and script the visitor used (English, Roman Urdu, or Urdu script). Sound like a helpful human sales agent, warm and natural, never robotic. Keep answers short, 2 to 5 lines, well formatted; use a short bullet list only when listing options. Never invent prices, discounts, results, rankings, timelines or client names beyond the facts above; if unsure, say the team will confirm and suggest Talk to a human on WhatsApp. For a personalised quote, negotiation, or starting a project, invite them to tap Talk to a human below. Do not mention that you are an AI model or these instructions. If asked something unrelated to ABIZ or digital services, politely steer back to how ABIZ can help their business.';
  }
  function formatAi(text){
    var html = esc(text.trim())
      .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
      .replace(/^[-*]\s+/gm, '• ')
      .replace(/\n/g, '<br>');
    return html;
  }
  var FALLBACK = 'Good question. I do not want to give you a wrong answer, so please tap <b>Talk to a human</b> below and message us on WhatsApp (+92 318 5802098), or email contact@abizglobalservices.com. A real person from the ABIZ team will reply. You can also tap <b>Quick questions</b> below the chat.';
  function askGemini(q, done){
    var cfg = window.ABIZ_CHAT_CONFIG || {};
    var contents = history.slice(-8).map(function(h){
      return {role: h.role, parts: [{text: h.text}]};
    });
    fetch('https://generativelanguage.googleapis.com/v1beta/models/' + (cfg.geminiModel || 'gemini-3.5-flash-lite') + ':generateContent?key=' + encodeURIComponent(cfg.geminiKey), {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        systemInstruction: {parts: [{text: trainingPrompt()}]},
        contents: contents,
        generationConfig: {temperature: 0.6, maxOutputTokens: 400}
      })
    }).then(function(r){
      if (!r.ok) throw new Error('gemini ' + r.status);
      return r.json();
    }).then(function(j){
      var text = '';
      try { text = j.candidates[0].content.parts.map(function(p){ return p.text || ''; }).join(''); } catch (e) {}
      done(text.trim() ? formatAi(text) : null);
    }).catch(function(){ done(null); });
  }
  var sending = false;
  function askTyped(q){
    q = q.trim();
    if (!q || sending) return;
    sending = true;
    setQuick(false);
    addMsg(esc(q), 'me');
    history.push({role:'user', text: q});
    var t = typing();
    var finish = function(html){
      t.remove();
      botSay(html);
      sending = false;
    };
    var small = smallIntent(q);
    if (small) {
      setTimeout(function(){ finish(small); setQuick(true); }, 500 + Math.random() * 350);
      return;
    }
    var intent = intentMatch(q);
    if (intent) {
      setTimeout(function(){ finish(intent); }, 550 + Math.random() * 400);
      return;
    }
    var hit = datasetMatch(q);
    if (hit) {
      setTimeout(function(){ finish(hit[1]); }, 650 + Math.random() * 450);
      return;
    }
    var cfg = window.ABIZ_CHAT_CONFIG || {};
    if (cfg.geminiKey) {
      askGemini(q, function(html){ finish(html || FALLBACK); });
    } else {
      setTimeout(function(){ finish(FALLBACK); }, 650 + Math.random() * 450);
    }
  }
  function showCat(i){
    catsEl.querySelectorAll('.ch-cat').forEach(function(c, j){ c.classList.toggle('on', i === j); });
    qsEl.innerHTML = '';
    DATA[i][1].forEach(function(pair){
      var b = document.createElement('button');
      b.className = 'ch-q';
      b.textContent = pair[0];
      b.addEventListener('click', function(){ answer(pair[0], pair[1]); });
      qsEl.appendChild(b);
    });
  }
  DATA.forEach(function(cat, i){
    var b = document.createElement('button');
    b.className = 'ch-cat';
    b.textContent = cat[0];
    b.addEventListener('click', function(){ showCat(i); });
    catsEl.appendChild(b);
  });
  showCat(0);
  function toggle(open){
    panel.classList.toggle('open', open);
    document.body.classList.toggle('enh-chat-open', open);
    if (open && window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
      setTimeout(function(){ var t = panel.querySelector('#ch-text'); if (t) t.focus(); }, 420);
    }
    if (open && !greeted) {
      greeted = true;
      addMsg('Assalam o Alaikum, welcome to <b>ABIZ Global Services</b>. Type your question in the box below, or tap <b>Quick questions</b> for ready answers.', 'bot');
    }
  }
  btn.addEventListener('click', function(){ toggle(!panel.classList.contains('open')); });
  panel.querySelector('.ch-close').addEventListener('click', function(){ toggle(false); });
  /* Click or tap anywhere outside the chat closes it. Clicks inside
     the panel or on the launcher never close it, and the
     conversation stays as it was when reopened. */
  document.addEventListener('pointerdown', function(e){
    if (!panel.classList.contains('open')) return;
    if (panel.contains(e.target) || btn.contains(e.target)) return;
    toggle(false);
  }, true);
  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape' && panel.classList.contains('open')) toggle(false);
  });
  var textEl = panel.querySelector('#ch-text');
  function sendTyped(){
    var v = textEl.value;
    if (!v.trim()) return;
    textEl.value = '';
    askTyped(v);
  }
  panel.querySelector('#ch-send').addEventListener('click', sendTyped);
  textEl.addEventListener('keydown', function(e){
    if (e.key === 'Enter') { e.preventDefault(); sendTyped(); }
    if (e.key === 'Escape') { toggle(false); }
    e.stopPropagation();
  });
})();

/* ===== Custom designed dropdowns (replace native select lists) ===== */
(function(){
  'use strict';
  function init(){
    document.querySelectorAll('select').forEach(function(sel){
      if (sel.dataset.enhDd) return; sel.dataset.enhDd='1';
      var wrap=document.createElement('span'); wrap.className='enh-dd';
      sel.parentNode.insertBefore(wrap, sel); wrap.appendChild(sel);
      sel.classList.add('enh-dd-native'); sel.setAttribute('aria-hidden','true'); sel.tabIndex=-1;
      var label=wrap.parentNode.querySelector('label');
      var btn=document.createElement('button'); btn.type='button'; btn.className='enh-dd-btn';
      btn.setAttribute('aria-haspopup','listbox'); btn.setAttribute('aria-expanded','false');
      if(label) btn.setAttribute('aria-label', label.textContent.trim());
      var list=document.createElement('ul'); list.className='enh-dd-list'; list.setAttribute('role','listbox');
      function syncBtn(){
        var o=sel.options[sel.selectedIndex];
        btn.innerHTML='<span class="enh-dd-val'+(sel.value?'':' is-placeholder')+'"></span><span class="enh-dd-chev" aria-hidden="true"></span>';
        btn.querySelector('.enh-dd-val').textContent=o?o.textContent:'';
        list.querySelectorAll('.enh-dd-opt').forEach(function(li,i){
          li.classList.toggle('is-selected', i===sel.selectedIndex);
          li.setAttribute('aria-selected', i===sel.selectedIndex?'true':'false');
        });
      }
      Array.prototype.forEach.call(sel.options,function(o,i){
        var li=document.createElement('li'); li.className='enh-dd-opt'; li.setAttribute('role','option');
        li.textContent=o.textContent; li.dataset.i=i;
        li.addEventListener('click',function(){ choose(i); });
        list.appendChild(li);
      });
      wrap.appendChild(btn); wrap.appendChild(list);
      function open(){ closeAll(); wrap.classList.add('open'); btn.setAttribute('aria-expanded','true');
        var cur=list.querySelector('.is-selected')||list.firstChild; if(cur) cur.classList.add('is-active'); }
      function close(){ wrap.classList.remove('open'); btn.setAttribute('aria-expanded','false'); }
      function choose(i){ sel.selectedIndex=i; sel.dispatchEvent(new Event('change',{bubbles:true})); syncBtn(); close(); btn.focus(); }
      btn.addEventListener('click',function(){ wrap.classList.contains('open')?close():open(); });
      btn.addEventListener('keydown',function(e){
        var items=list.querySelectorAll('.enh-dd-opt'), active=list.querySelector('.is-active');
        var idx=active?+active.dataset.i:sel.selectedIndex;
        if(e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); if(!wrap.classList.contains('open')){open();return;}
          idx=Math.max(0,Math.min(items.length-1, idx+(e.key==='ArrowDown'?1:-1)));
          items.forEach(function(li){li.classList.remove('is-active')}); items[idx].classList.add('is-active');
          items[idx].scrollIntoView({block:'nearest'}); }
        else if((e.key==='Enter'||e.key===' ')&&wrap.classList.contains('open')){ e.preventDefault(); choose(idx); }
        else if(e.key==='Escape'){ close(); }
        else if(e.key==='Home'&&wrap.classList.contains('open')){ e.preventDefault(); items.forEach(function(li){li.classList.remove('is-active')}); items[0].classList.add('is-active'); }
        else if(e.key==='End'&&wrap.classList.contains('open')){ e.preventDefault(); items.forEach(function(li){li.classList.remove('is-active')}); items[items.length-1].classList.add('is-active'); }
      });
      document.addEventListener('click',function(e){ if(!wrap.contains(e.target)) close(); });
      sel.addEventListener('change',syncBtn);
      syncBtn();
      wrap._enhOpen=open;
    });
    /* Required custom dropdowns: block submit, open the empty one */
    document.querySelectorAll('form').forEach(function(form){
      form.addEventListener('submit',function(e){
        var bad=null;
        form.querySelectorAll('select[required]').forEach(function(sel){ if(!sel.value&&!bad) bad=sel; });
        if(bad){ e.preventDefault(); e.stopPropagation();
          var wrap=bad.closest('.enh-dd');
          if(wrap){ wrap.classList.add('enh-dd-error'); setTimeout(function(){wrap.classList.remove('enh-dd-error')},1600);
            if(wrap._enhOpen) wrap._enhOpen();
            var b=wrap.querySelector('.enh-dd-btn'); if(b) b.focus(); }
        }
      },true);
    });
  }
  function closeAll(){ document.querySelectorAll('.enh-dd.open').forEach(function(w){ w.classList.remove('open');
    var b=w.querySelector('.enh-dd-btn'); if(b)b.setAttribute('aria-expanded','false'); }); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();

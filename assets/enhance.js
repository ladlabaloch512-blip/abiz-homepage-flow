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

var ticking=false;
function onScrollFrame(){
  ticking=false;
  var y=window.scrollY||window.pageYOffset||0;
  var max=document.documentElement.scrollHeight-window.innerHeight;
  var p=max>0?Math.min(1,Math.max(0,y/max)):0;
  progress.style.transform="scaleX("+p+")";
  if(header)header.classList.toggle("enh-scrolled",y>42);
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
  var heads=$$("main h1, main h2, h1.split, h2.split, .split");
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

/* ---------- magnetic buttons (desktop pointer only) ---------- */
module(function(){
  if(!finePointer)return;
  $$(".btn,header .cta,.site-header .cta,.fbtn").forEach(function(btn){
    btn.classList.add("enh-magnetic");
    btn.addEventListener("mousemove",function(e){
      var r=btn.getBoundingClientRect();
      var dx=(e.clientX-r.left-r.width/2)/r.width;
      var dy=(e.clientY-r.top-r.height/2)/r.height;
      btn.style.transform="translate("+(dx*10).toFixed(1)+"px,"+(dy*8-3).toFixed(1)+"px)";
    });
    btn.addEventListener("mouseleave",function(){btn.style.transform=""});
  });
});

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

/* ---------- FAQ: keep open panel height correct on resize ---------- */
module(function(){
  var items=$$(".faq-item");
  if(!items.length)return;
  window.addEventListener("resize",function(){
    items.forEach(function(item){
      if(item.classList.contains("open")){
        var a=$(".faq-a",item);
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
});
})();

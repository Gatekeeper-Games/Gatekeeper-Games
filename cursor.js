try{
(function(){
  /* Add the Cursor button + panel next to the Theme button */
  var tools=document.createElement('div');tools.id='gk-cursor-dock';
  document.body.appendChild(tools);
  tools.insertAdjacentHTML('beforeend', `
<button class="theme-btn cur-btn" id="cur-btn" aria-haspopup="dialog" aria-expanded="false"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3l14 7-6 2-2 6z"/></svg><span>Cursor</span></button>
      <div class="cur-menu" id="cur-menu" role="dialog" aria-label="Customize cursor" hidden>
        <h3>Pattern</h3><div class="cur-pats" id="cur-pats"></div>
        <h3>Color</h3><div class="cur-cols" id="cur-cols"></div>
        <h3>Size</h3><label class="cur-row"><input type="range" id="cur-size" min="16" max="64" step="2"><output id="cur-size-o"></output></label>
        <div class="cur-opts">
          <label class="cur-check"><input type="checkbox" id="cur-trail"> Sparkle trail</label>
          <label class="cur-check"><input type="checkbox" id="cur-outline"> Dark outline (easier to see)</label>
        </div>
        <div class="cur-foot"><small>Games running inside the frame use their own cursor.</small><button class="cur-reset" id="cur-reset">Reset</button></div>
      </div>
  `);

  var KEY='gk-cursor',root=document.documentElement;
  var btn=document.getElementById('cur-btn'),menu=document.getElementById('cur-menu');
  var patsEl=document.getElementById('cur-pats'),colsEl=document.getElementById('cur-cols');
  var sizeEl=document.getElementById('cur-size'),sizeO=document.getElementById('cur-size-o');
  var trailEl=document.getElementById('cur-trail'),outEl=document.getElementById('cur-outline');
  var DEF={pat:'default',col:'theme',custom:'#ff4fd8',size:32,trail:false,outline:true};
  var st=Object.assign({},DEF);
  try{Object.assign(st,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}

  /* Each pattern: svg body drawn in a 32x32 box using fill/stroke placeholders; hot = hotspot */
  var P={
    'default':{n:'Default'},
    arrow:{n:'Arrow',hot:[3,2],b:'<path d="M5 3l20 10-8.5 2.5L13 24z" {f}/>'},
    dot:{n:'Dot',b:'<circle cx="16" cy="16" r="7" {f}/>'},
    ring:{n:'Ring',b:'<circle cx="16" cy="16" r="9" fill="none" stroke="{c}" stroke-width="3"/>'},
    target:{n:'Target',b:'<circle cx="16" cy="16" r="11" fill="none" stroke="{c}" stroke-width="2.5"/><circle cx="16" cy="16" r="3.5" {f}/>'},
    cross:{n:'Crosshair',b:'<path d="M16 3v9M16 20v9M3 16h9M20 16h9" stroke="{c}" stroke-width="3" stroke-linecap="round"/>'},
    plus:{n:'Plus',b:'<path d="M13 4h6v9h9v6h-9v9h-6v-9H4v-6h9z" {f}/>'},
    diamond:{n:'Diamond',b:'<path d="M16 3l11 13-11 13L5 16z" {f}/>'},
    square:{n:'Square',b:'<rect x="7" y="7" width="18" height="18" rx="3" {f}/>'},
    tri:{n:'Triangle',b:'<path d="M16 5l12 21H4z" {f} stroke-linejoin="round"/>'},
    star:{n:'Star',b:'<path d="M16 3l3.8 8.3 9 1-6.7 6.1 1.9 8.9L16 22.7 8 27.3l1.9-8.9L3.2 12.3l9-1z" {f} stroke-linejoin="round"/>'},
    heart:{n:'Heart',b:'<path d="M16 28S4 20.5 4 12.5C4 8.4 7 6 10 6c2.6 0 4.7 1.5 6 3.7C17.3 7.5 19.4 6 22 6c3 0 6 2.4 6 6.5C28 20.5 16 28 16 28z" {f} stroke-linejoin="round"/>'},
    bolt:{n:'Bolt',b:'<path d="M18 2L6 18h8l-2 12 12-17h-8z" {f} stroke-linejoin="round"/>'}
  };
  var COLS=[['theme','Match theme'],['#ffffff','White'],['#ff4d4d','Red'],['#ff9f1c','Orange'],['#ffe14d','Yellow'],['#2CFF6B','Green'],['#38D6FF','Cyan'],['#4d7cff','Blue'],['#B66BFF','Purple'],['#ff4fd8','Pink'],['rainbow','Rainbow']];

  function themeColor(){return (getComputedStyle(root).getPropertyValue('--neon')||'#2CFF6B').trim()}
  var hue=0;
  function curColor(){
    if(st.col==='theme') return themeColor();
    if(st.col==='rainbow') return 'hsl('+hue+',100%,60%)';
    if(st.col==='custom') return st.custom;
    return st.col;
  }
  function svgFor(pat,color,size,outline){
    var d=P[pat];
    var f='fill="'+color+'"'+(outline?' stroke="rgba(0,0,0,.75)" stroke-width="1.6"':'');
    var body=d.b.replace(/\{f\}/g,f).replace(/\{c\}/g,color);
    if(outline&&/stroke="\{c\}"|stroke="/.test(d.b)&&d.b.indexOf('{f}')<0){
      // stroke-only shapes: draw a dark under-stroke for contrast
      var under=d.b.replace(/\{c\}/g,'rgba(0,0,0,.75)').replace(/stroke-width="([\d.]+)"/g,function(m,w){return 'stroke-width="'+(parseFloat(w)+2.6)+'"'});
      body=under+body;
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'" viewBox="0 0 32 32">'+body+'</svg>';
  }
  var styleEl=document.createElement('style');styleEl.id='gk-cursor-style';document.head.appendChild(styleEl);

  /* The pointer is drawn on the page and follows the mouse */
  var ptr=document.createElement('div'),hx=0,hy=0;
  ptr.id='gk-pointer';ptr.hidden=true;
  ptr.style.cssText='position:fixed;left:0;top:0;pointer-events:none;z-index:2147483647;line-height:0';
  document.body.appendChild(ptr);
  var fine=window.matchMedia&&matchMedia('(pointer:fine)').matches;
  function applyCursor(){
    if(st.pat==='default'||!P[st.pat]||!fine){styleEl.textContent='';ptr.hidden=true;root.classList.remove('gk-cursor');return}
    var size=Math.min(64,Math.max(16,+st.size||32));
    var hot=P[st.pat].hot;
    hx=hot?hot[0]/32*size:size/2;hy=hot?hot[1]/32*size:size/2;
    ptr.innerHTML=svgFor(st.pat,curColor(),size,st.outline);
    styleEl.textContent='html.gk-cursor,html.gk-cursor *{cursor:none !important}';
    root.classList.add('gk-cursor');
  }
  document.addEventListener('pointermove',function(e){
    if(e.pointerType!=='mouse'||!root.classList.contains('gk-cursor')) return;
    ptr.hidden=e.target.tagName==='IFRAME';
    ptr.style.transform='translate('+(e.clientX-hx)+'px,'+(e.clientY-hy)+'px)';
  },{passive:true});
  document.addEventListener('mouseout',function(e){if(!e.relatedTarget) ptr.hidden=true});

  /* Rainbow animation */
  var rbTimer=null;
  function syncRainbow(){
    if(st.col==='rainbow'&&(st.pat!=='default'||st.trail)){
      if(!rbTimer) rbTimer=setInterval(function(){if(document.hidden)return;hue=(hue+12)%360;if(st.pat!=='default')applyCursor()},140);
    }else if(rbTimer){clearInterval(rbTimer);rbTimer=null}
  }

  /* Sparkle trail */
  var last=0,tx=0,ty=0;
  document.addEventListener('mousemove',function(e){
    if(!st.trail) return;
    var now=performance.now();
    if(now-last<40||document.querySelectorAll('.gk-trail').length>24) return; last=now;
    var d=document.createElement('i');d.className='gk-trail';
    var s=Math.max(6,Math.round(st.size/4))+Math.random()*4;
    var c=st.col==='rainbow'?'hsl('+hue+',100%,60%)':curColor();
    d.style.cssText='width:'+s+'px;height:'+s+'px;background:'+c+';box-shadow:0 0 '+s+'px '+c;
    var x=e.clientX-s/2,y=e.clientY-s/2,dx=(Math.random()-.5)*24,dy=(Math.random()-.5)*24+10;
    document.body.appendChild(d);
    var a=d.animate?d.animate([{transform:'translate('+x+'px,'+y+'px) scale(1)',opacity:.9},{transform:'translate('+(x+dx)+'px,'+(y+dy)+'px) scale(.1)',opacity:0}],{duration:600+Math.random()*300,easing:'ease-out'}):null;
    if(a)a.onfinish=function(){d.remove()};else setTimeout(function(){d.remove()},600);
    hue=(hue+6)%360;
  },{passive:true});

  /* ---------- Build UI ---------- */
  Object.keys(P).forEach(function(k){
    var b=document.createElement('button');b.className='cur-pat';b.dataset.p=k;b.type='button';
    var prev=k==='default'?'<svg viewBox="0 0 32 32"><path d="M5 3l20 10-8.5 2.5L13 24z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'
      :svgFor(k,'currentColor',24,false);
    b.innerHTML=prev+'<span>'+P[k].n+'</span>';
    b.addEventListener('click',function(){st.pat=k;save();refresh()});
    patsEl.appendChild(b);
  });
  COLS.forEach(function(c){
    var b=document.createElement('button');b.className='cur-col';b.type='button';b.dataset.c=c[0];b.title=c[1];b.setAttribute('aria-label',c[1]);
    if(c[0].charAt(0)==='#')b.style.setProperty('--c',c[0]);
    b.addEventListener('click',function(){st.col=c[0];if(st.pat==='default')st.pat='arrow';save();refresh()});
    colsEl.appendChild(b);
  });
  var cust=document.createElement('label');cust.className='cur-custom';cust.title='Custom color';
  cust.innerHTML='+<input type="color">';
  var ci=cust.querySelector('input');
  ci.addEventListener('input',function(){st.custom=ci.value;st.col='custom';if(st.pat==='default')st.pat='arrow';save();refresh()});
  colsEl.appendChild(cust);

  function refresh(){
    patsEl.querySelectorAll('.cur-pat').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.p===st.pat)});
    colsEl.querySelectorAll('.cur-col').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.c===st.col)});
    cust.setAttribute('aria-pressed',st.col==='custom');ci.value=st.custom;
    sizeEl.value=st.size;sizeO.textContent=st.size+'px';
    trailEl.checked=!!st.trail;outEl.checked=!!st.outline;
    applyCursor();syncRainbow();
  }
  function save(){try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}}

  sizeEl.addEventListener('input',function(){st.size=+sizeEl.value;save();refresh()});
  trailEl.addEventListener('change',function(){st.trail=trailEl.checked;save();refresh()});
  outEl.addEventListener('change',function(){st.outline=outEl.checked;save();refresh()});
  document.getElementById('cur-reset').addEventListener('click',function(){st=Object.assign({},DEF);save();refresh()});

  /* Re-tint when the site theme changes */
  new MutationObserver(function(){if(st.col==='theme')applyCursor()}).observe(root,{attributes:true,attributeFilter:['data-theme']});

  /* Open / close */
  function open(v){menu.hidden=!v;btn.setAttribute('aria-expanded',v)}
  btn.addEventListener('click',function(e){
    e.stopPropagation();
    var tm=document.getElementById('theme-menu');if(tm)tm.hidden=true;
    open(menu.hidden);
  });
  var tb=document.getElementById('theme-btn');
  if(tb)tb.addEventListener('click',function(){open(false)});
  document.addEventListener('click',function(e){if(!menu.contains(e.target)&&e.target!==btn)open(false)});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!menu.hidden){open(false);btn.focus()}});

  window.GK_CURSOR_MENU=menu;
  refresh();
})();
}catch(err){console.error('cursor failed:',err)}

import { createStage } from '@blockfall/stage';
import './vault-stage.css';

// All animation is a view of two snapshots. No game time advances here.
const INK = '#0b1221';
const GOLD = '#f7be68', LIVE = '#ffa267', ECHO = '#74e2d3', EXIT = '#b3ee8e';
const CHANNEL = {a:'#7edfe8',b:'#ceabff'};
const icons = { U:'↑', R:'→', D:'↓', L:'←', '.':'·' };
export function createVaultStage() {
  const width = 336, height = 274;
  const stage = createStage({width, height, zoom: 2});
  const {ctx, canvas} = stage;
  canvas.tabIndex = 0;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-description','Point at a tile or tap it to see its address.');
  const glass = stage.overlay();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let geometry, previous, frame = 0;
  const rect = (x,y,w,h,c) => {ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  function label(value,x,y,color,size=11,align='left',mono=false){
    ctx.fillStyle=color;
    ctx.font=(mono?'600 ':'700 ')+size+(mono?'px ui-monospace, Consolas, monospace':'px system-ui, sans-serif');
    ctx.textAlign=align;
    ctx.textBaseline='middle';
    ctx.fillText(value,x,y);
  }
  function glow(x,y,radius,colour){
    const g=ctx.createRadialGradient(x,y,0,x,y,radius);
    g.addColorStop(0,colour+'5c');g.addColorStop(1,colour+'00');
    rect(x-radius,y-radius,radius*2,radius*2,g);
  }
  function disc(x,y,r,colour) {
    ctx.fillStyle=colour;
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  function header(name,status){
    const backdrop=ctx.createLinearGradient(0,0,0,height);
    backdrop.addColorStop(0,'#14233b');backdrop.addColorStop(1,INK);
    rect(0,0,width,height,backdrop);
    ctx.save();ctx.beginPath();ctx.rect(13,0,201,36);ctx.clip();
    label(name,13,19,'#f6f7ff',15);
    ctx.restore();
    label(status,width-13,19,'#93dacf',11,'right',true);
    rect(13,35,width-26,1,'#334564');
  }
  function layout(w,h,grid,actors=[],crates=[]) {
    const s=Math.min(39,Math.floor(312/w),Math.floor(144/h));
    const left=Math.floor((width-w*s)/2),top=43+Math.floor((144-h*s)/2);
    geometry={w,h,s,left,top,grid,actors,crates};
    return geometry;
  }
  // Hand the learner a map for the conversion both ways. Reading never changes a cell.
  function inspect(event) {
    glass.clearRect(0,0,width,height);
    if(!geometry || !event)return;
    const {w,h,s,left,top,grid,actors,crates}=geometry;
    const p=stage.point(event);
    const x=Math.floor((p.x-left)/s),y=Math.floor((p.y-top)/s);
    if(x<0||x>=w||y<0||y>=h)return;
    const id=y*w+x;
    const target=crates.includes(id)?'crate':actors.includes(id)?'actor':grid[id];
    glass.strokeStyle='#fff6cb';glass.lineWidth=1.5;
    glass.strokeRect(left+x*s+.75,top+y*s+.75,s-1.5,s-1.5);
    glass.fillStyle='#122038';glass.fillRect(1,1,width-2,32);
    glass.textBaseline='middle';glass.textAlign='left';
    glass.font='bold 12px ui-monospace, Consolas, monospace';
    glass.fillStyle='#ffe2a0';
    glass.fillText(`(${x}, ${y})   ${y} × ${w} + ${x} = ${id}`,13,18);
    glass.fillStyle='#a2e8df';glass.textAlign='right';
    glass.fillText(String(target),width-13,18);
  }
  canvas.addEventListener('pointermove',inspect);
  canvas.addEventListener('click',inspect);
  canvas.addEventListener('pointerleave',()=>inspect(null));
  canvas.addEventListener('blur',()=>inspect(null));

  function blueprint(level) {
    cancelAnimationFrame(frame);
    inspect(null);
    previous=null;
    header(level.name,'BLUEPRINT');
    const rows=level.rows;
    const {s,left,top}=layout(rows[0].length,rows.length,[...rows.join('')]);
    rows.forEach((row,y)=>[...row].forEach((ch,x)=>{
      const px=left+x*s,py=top+y*s;
      const c=ch==='#'?'#9caecc':ch==='@'?LIVE:ch==='$'?GOLD:ch==='E'?EXIT:CHANNEL[ch.toLowerCase()]??'#546581';
      rect(px,py,s-1,s-1,ch==='#'?'#2c3b54':'#172235');
      label(ch,px+s/2,py+s/2,c,Math.min(19,s*.7),'center',true);
    }));
    label('Point at a tile to trace its cell number',width/2,214,'#d0dcee',12,'center');
    label('@ spawn     $ crate     E exit',width/2,242,'#a1c3d8',12,'center',true);
    canvas.setAttribute('aria-label',level.name+' blueprint. '+level.rows.join(' '));
  }
  function tile(symbol,x,y,s,open,cell){
    ctx.save();ctx.translate(x,y);ctx.scale(s/24,s/24);
    if(symbol==='#'){
      rect(0,1,23,23,'#17233b');
      rect(0,0,23,20,cell%5===0?'#445570':'#384b6a');
      rect(1,0,21,2,'#637ca0');
      rect(1,18,21,2,'#2c405e');
      rect(1,2,2,16,'#4b6283');
      if(cell%3===0){
        rect(6,6,7,2,'#344864');
        rect(11,8,5,2,'#344864');
        rect(15,12,4,2,'#506785');
      }else if(cell%3===2){
        rect(6,12,11,3,'#405778');rect(8,12,7,1,'#526a92');
      }
    }else{
      rect(0,0,23,23,'#1b2b43');
      rect(1,1,21,21,'#17253c');
      if(symbol==='E'){
        glow(12,12,21,EXIT);
        rect(2,2,20,20,'#264335');
        rect(3,2,18,2,EXIT);rect(3,20,18,2,EXIT);
        for(let k=0;k<2;k++){
          rect(5+k*6,7,3,3,EXIT);rect(8+k*6,10,3,4,EXIT);rect(5+k*6,14,3,3,EXIT);
        }
      } else if (symbol==='.') {
        rect(11,11,2,2,'#344766');
      } else {
        const channel=symbol.toLowerCase(),colour=CHANNEL[channel]??'#d5e2f8';
        const active=open.includes(channel);
        if (active) glow(12,12,19,colour);
        if(symbol===channel){
          rect(2,16,20,5,'#304761');rect(3,active?19:16,18,3,colour);
          label(symbol,11.5,9,colour,13,'center',true);
        } else {
          rect(1,1,3,22,colour);rect(19,1,3,22,colour);
          if(!active) {
            rect(4,1,15,22,'#22364b'); rect(4,3,15,17,colour);
            label(symbol,11.5,12,'#101830',14,'center',true);
          }else {
            rect(6,3,10,2,colour);rect(6,18,10,2,colour);
          }
        }
      }
    }
    ctx.restore();
  }
  function crate(x,y,s){
    ctx.save();ctx.translate(x,y);ctx.scale(s/24,s/24);
    rect(3,5,18,17,'#542f26');rect(3,2,18,17,GOLD);
    rect(4,2,16,2,'#ffebae');rect(6,5,12,11,'#875434');
    for(let n=0;n<4;n++){
      rect(6+n*3,14-n*3,3,3,'#d68f51');rect(6+n*3,5+n*3,3,3,'#d68f51');
    }
    ctx.restore();
  }

  // Chunky, two-colour suits. An echo has a hollow visor and a number.
  function runner(x,y,s,live,i,sharing,won,lift){
    ctx.save();ctx.translate(x+s/2,y+s/2-lift);ctx.scale(s/26,s/26);
    const tint=live?LIVE:ECHO;
    if(sharing&&!live){
      ctx.beginPath();ctx.arc(0,0,12-i*1.4,0,Math.PI*2);ctx.strokeStyle=tint;ctx.lineWidth=1.3;ctx.stroke();
      ctx.restore();return;
    }
    if(sharing)ctx.scale(.76,.76);
    if(won && live)glow(0,0,20,EXIT);
    disc(0,7,6,'#0c1526');
    rect(-6,1,12,7,tint);
    rect(-8,4,4,5,tint);rect(4,4,4,5,tint);
    rect(-6,7,4,4,live?'#cb6b54':'#388693');rect(2,7,4,4,live?'#cb6b54':'#388693');
    rect(-7,-10,14,13,tint);rect(-10,-7,20,9,tint);
    rect(-7,-6,15,7,INK);
    rect(-5,-9,9,2,live?'#ffdda3':'#c8fff3');
    if(live){
      const eye=won?'#caffaf':'#fff6cb';
      rect(-3,-5,2,won?2:4,eye);rect(4,-5,2,won?2:4,eye);
      if(won){rect(-4,-4,4,2,eye);rect(3,-4,4,2,eye);}
    }else{
      rect(-4,-4,9,2,tint);
      label(i+1,0,5,INK,8,'center',true);
    }
    ctx.restore();
  }

  function tracks(tapes,track,tick,limit) {
    const pitch=Math.min(23,277/Math.max(1,limit));
    [...tapes,track].forEach((commands,i)=>{
      const y=198+i*23,colour=i===tapes.length?LIVE:ECHO;
      label(i===tapes.length?'You':'E'+(i+1),13,y+8,colour,11);
      const x0=50;
      for(let b=0;b<limit;b++){
        const x=x0+b*pitch;
        rect(x,y,pitch-2,18,b<tick?'#2c435e':'#18263d');
        if(commands[b])label(icons[commands[b]],x+(pitch-2)/2,y+8,colour,Math.min(14,pitch-1),'center');
      }
      rect(x0-2+tick*pitch,y-1,2,20,'#ecf4ff');
    });
  }
  function draw(level,room,world,options={}) {
    if(!room || !world)return blueprint(level);
    cancelAnimationFrame(frame);
    inspect(null);
    const actors=world.actors, crates=world.crates;
    const {s,left,top}=layout(room.width,room.height,room.tiles,actors,crates);
    const live=actors.length-1;
    const before=previous?.room===room && previous.actors.length===actors.length?previous:null;
    previous={room,actors:actors.slice(),crates:crates.slice()};
    const moved=before && !reduce.matches &&
      (actors.some((cell,i)=>cell!==before.actors[i]) || crates.some((cell,i)=>cell!==before.crates[i]));
    const start=performance.now();
    const x=id=>left+id%room.width*s, y=id=>top+Math.floor(id/room.width)*s;
    function paint(now){
      const phase=moved?Math.min(1,Math.max(0,(now-start)/145)):1;
      const t=1-(1-phase)**3;
      function position(cell,from){
        const adjacent=from!=null && Math.abs(x(cell)-x(from))+Math.abs(y(cell)-y(from))===s;
        if(!adjacent||t===1)return [x(cell),y(cell),0];
        return [x(from)+(x(cell)-x(from))*t,y(from)+(y(cell)-y(from))*t, s*.12*Math.sin(phase*Math.PI)];
      }
      const status=world.won?'ESCAPED':world.tick==null?'':'BEAT '+world.tick;
      header(level.name,status);
      room.tiles.forEach((ch,i)=>tile(ch,x(i),y(i),s,options.open??[],i));
      crates.forEach((cell,i)=>{
        const [px,py]=position(cell,before?.crates[i]);
        crate(px,py,s);
      });
      actors.forEach((cell,i)=>{
        const [px,py,lift]=position(cell,before?.actors[i]);
        runner(px,py,s,i===live,i,actors.indexOf(cell)!==actors.lastIndexOf(cell),world.won,lift);
      });
      // Each predicted landing is distinct from a committed step.
      for (const [i,plan] of (options.plans??[]).entries()) {
        const a=plan.push?.from??plan.from,b=plan.push?.to??plan.to;
        if(a===b)continue;
        ctx.save();
        ctx.translate(x(a)+s/2,y(a)+s/2);ctx.rotate(Math.atan2(y(b)-y(a),x(b)-x(a)));
        ctx.scale(s/24,s/24);ctx.translate(0,i===live?2:-2);
        ctx.beginPath();ctx.moveTo(5,-1.5);ctx.lineTo(14,-1.5);ctx.lineTo(14,-4);ctx.lineTo(20,0);ctx.lineTo(14,4);ctx.lineTo(14,1.5);ctx.lineTo(5,1.5);ctx.closePath();
        ctx.strokeStyle=INK;ctx.lineWidth=2;ctx.stroke();ctx.fillStyle=i===live?LIVE:ECHO;ctx.fill();
        ctx.restore();
      }
      if(options.track!==undefined)tracks(options.tapes??[],options.track,world.tick??0,level.limit);
      else {
        label('You',23,214,LIVE,12);label('Echo',103,214,ECHO,12);
        label('Crate',190,214,GOLD,12);label('Exit',279,214,EXIT,12);
        label(options.caption??'Point at a tile to inspect it',width/2,243,'#b2c1db',12,'center');
      }
      if(phase<1)frame=requestAnimationFrame(paint);
    }
    paint(start);
    canvas.setAttribute('aria-label', level.name+'. Actor cells '+actors.join(', ')+
      '. Crate cells '+(crates.join(', ')||'none')+'. Open channels '+(options.open?.join(', ')||'none')+
      (world.tick===undefined?'':'. Beat '+world.tick)+(world.won?'. Escaped.':''));
  }
  // The cursor is outside the simulation. Seeking can be repeated at any speed.
  function timeline(seek){
    const strip=document.createElement('div');
    strip.className='tape-controls stage-bar';
    const slide=document.createElement('input');
    slide.type='range';
    slide.min='0';slide.step='1';
    slide.setAttribute('aria-label','Replay beat');
    const toggle=document.createElement('button');
    toggle.type='button';
    strip.append(toggle,slide);
    document.querySelector('.stage-status').before(strip);
    let handle=0;
    function pause(){
      clearInterval(handle);
      handle=0;
      toggle.textContent='Play tape';
      toggle.setAttribute('aria-pressed','false');
    }
    pause();
    function jump(){
      if (slide.valueAsNumber>=Number(slide.max)) return pause();
      seek(slide.valueAsNumber+1);
    }
    toggle.onclick=()=>{
      if(handle)return pause();
      if(slide.valueAsNumber>=Number(slide.max))seek(0);
      toggle.textContent='Pause';
      toggle.setAttribute('aria-pressed','true');
      handle=setInterval(jump,540);
    };
    slide.oninput=()=>{
      pause();
      seek(slide.valueAsNumber);
    };
    window.addEventListener('keydown',e=>{
      if(e.target!==toggle && !e.ctrlKey && !e.metaKey)pause();
    },true);
    document.addEventListener('click',e=>{if(!strip.contains(e.target))pause();},true);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
    window.addEventListener('pagehide',pause);
    return (beat,length)=>{
      strip.hidden=!length;
      if(!length||beat>=length)pause();
      slide.max=String(length||1);
      slide.value=String(beat);
      slide.setAttribute('aria-valuetext','Beat '+beat+' of '+length);
    };
  }
  return {...stage,draw,blueprint,timeline,say:(text,tone='info')=>stage.say(text,tone)};
}
const keys = {
  ArrowUp: 'U',
  w: 'U',
  ArrowRight: 'R',
  d: 'R',
  ArrowDown: 'D',
  s: 'D',
  ArrowLeft: 'L',
  a: 'L',
  ' ': '.',
  '.': '.',
  z: 'rewind',
  Backspace: 'undo',
  r: 'restart',
};

export function controls(stage, send, extras = [], isActive = () => true) {
  const actions = [['↑', 'U'], ['←', 'L'], ['↓', 'D'], ['→', 'R'], ['Wait', '.'], ...extras];
  const allowed = new Set(actions.map(([, action]) => action));
  const directions = { U: 'Move up', L: 'Move left', D: 'Move down', R: 'Move right' };
  const buttons = [];
  for (const [name, action] of actions) {
    const button = stage.button(name, () => send(action));
    if (directions[action]) {
      button.setAttribute('aria-label', directions[action]);
      button.title = directions[action];
    }
    buttons.push(button);
  }
  window.addEventListener('keydown', (event) => {
    if (
      !isActive() ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.target?.closest?.('input, textarea, select, button')
    )
      return;
    const action = keys[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    if (!allowed.has(action)) return;
    event.preventDefault();
    if (!event.repeat) send(action);
  });
  return buttons;
}

export function runStatus(level, session) {
  const { world, tapes } = session;
  const at = world.actors.at(-1);
  return (
    (world.won ? 'Exit reached' : world.tick >= level.limit ? 'Tape full' : 'Recording') +
    ' · Beat ' +
    world.tick +
    '/' +
    level.limit +
    ' · Echoes ' +
    tapes.length +
    '/' +
    level.slots +
    ' · You (' +
    (at % session.room.width) +
    ', ' +
    Math.floor(at / session.room.width) +
    ')'
  );
}

export function replayBox() {
  const field = document.createElement('textarea');
  field.rows = 2;
  field.spellcheck = false;
  field.setAttribute('aria-label', 'Replay text');
  field.placeholder = 'Replay text';
  field.className = 'replay-box';
  document.getElementById('root').append(field);
  return field;
}

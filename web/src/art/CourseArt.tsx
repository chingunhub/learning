import { useId } from 'react';
import { Mascot } from '../components/Mascot';
import type { Face } from './avatars.js';

// A little paper landscape drawn at the right edge of a course cover.
// Each block is projected from the same grid, including the thumbnail versions.
const tiles = {
  violet: ['#dac6ff', '#9e75ff', '#724fd3', '#5134a1'],
  gold: ['#fff0ab', '#ffd174', '#ed8745', '#c8583c'],
  teal: ['#c6fff6', '#5be4da', '#26b0b8', '#137298'],
  pink: ['#ffd8ec', '#ff85af', '#dc4e86', '#a1266d'],
  blue: ['#cce6ff', '#78b9ff', '#5286f3', '#3c54bb'],
  green: ['#eeffbf', '#afef78', '#5bc994', '#28998d'],
};
type Colour = keyof typeof tiles;
const shapes = {
  T: [[0,0],[1,0],[2,0],[1,1]],
  J: [[0,0],[0,1],[1,1],[2,1]],
  L: [[2,0],[0,1],[1,1],[2,1]],
  O: [[0,0],[1,0],[0,1],[1,1]],
  S: [[1,0],[2,0],[0,1],[1,1]],
  I: [[0,0],[1,0],[2,0],[3,0]],
};
function Blocks({ type, colour }: { type: keyof typeof shapes; colour: Colour }) {
  const [light, top, front, side] = tiles[colour];
  return (
    <g strokeLinejoin="round">
      {shapes[type].map(([col, row]) => (
        <g key={col + '-' + row} transform={`translate(${(col - row) * 32} ${(col + row) * 16})`}>
          <path fill={side} stroke={side} strokeWidth="2" d="M-30 0 0-15 30 0V34L0 49-30 34Z" />
          <path fill={front} d="M-30 1 0 16V48L-30 33Z" />
          <path fill={light} opacity=".24" d="M-30 1 0 16V22L-30 7Z" />
          <path fill={light} opacity=".18" d="M3 17 30 3V7L3 21Z" />
          <path fill={top} stroke={light} strokeWidth="1.35" d="M-30 0 0-15 30 0 0 15Z" />
          <path fill={light} opacity=".66" d="M-29 0 0-14 16-6-10 5Z" />
          <path fill="none" stroke={light} opacity=".83" strokeWidth="2" d="M-29 0 0 15 29 0M0 15v25" />
          <path fill="none" stroke={light} opacity=".45" strokeWidth="2" d="M-25 12v16l6 3" />
        </g>
      ))}
    </g>
  );
}

const faces: Record<number, Face> = { 2: 'master', 5: 'speed', 6: 'counter', 7: 'adaptive' };
function Gate() {
  return <g>
    <path d="M-82 66V-42L-50-82H48L82-42V66Z" fill="#284758" stroke="#1b324c" strokeWidth="9" />
    <path d="M-69 64V-36L-41-68H41L69-36V64Z" fill="#122f3c" stroke="#53b8ae" strokeWidth="6" />
    <path d="M-50 63V-28L-28-51H28L50-28V63Z" fill="#174455" stroke="#a4ffdf" strokeWidth="3" />
    <path d="M-40 63V-24L-21-43H21L40-24V63Z" fill="#0f2036" />
    <path d="M0-30 24-7 0 17-24-7Z" fill="#87ffd8" stroke="#37a7a5" strokeWidth="7" />
    <circle cy="-10" r="6" fill="#204868" />
    <path d="M-2-9 2-9 4 2H-4Z" fill="#204868" />
    <path d="M-56 42H56M-63 52H63M-72 65H72" stroke="#5594a1" strokeWidth="7" />
    <path d="M-56 38H56M-63 48H63M-72 61H72" stroke="#bfffd4" strokeWidth="2" />
  </g>;
}
function Orb({ colour }: { colour: Colour }) {
  const id = useId();
  const [light, top, front] = tiles[colour];
  const fill = 'url(#' + id + ')';
  return <g>
    <radialGradient id={id} cx=".38" cy=".28" r=".79">
      <stop stopColor={top} stopOpacity=".32"/><stop offset=".61" stopColor={front} stopOpacity=".44"/>
      <stop offset=".82" stopColor={top} stopOpacity=".85"/><stop offset=".92" stopColor={light}/>
      <stop offset="1" stopColor={front}/>
    </radialGradient>
    <circle r="76" fill={fill} stroke={light} strokeWidth="2" />
    <path d="M-55-28Q-36-68 4-60M-7 66Q40 70 63 25" fill="none" stroke={light} strokeWidth="4" strokeLinecap="round" />
    <ellipse cx="-21" cy="-46" rx="20" ry="8" fill="#fff" fillOpacity=".91" transform="rotate(-24 -21 -46)" />
    <circle cx="4" cy="-50" r="4" fill="#fff" />
  </g>;
}
export function CourseIcon({ number }: { number: number }) {
  if (faces[number]) return <Mascot face={faces[number]} size={47} still />;
  return <svg width="44" height="44" aria-hidden="true" viewBox="-106 -105 212 210">
    {number === 8 ? <Gate /> : number === 3 ? <>
      <circle r="82" fill="#162e52" stroke="#2a7484" strokeWidth="8" />
      <path d="M-51 -45 A69 69 0 1 1 -68 9 M-54 -78V-39H-17" fill="none" stroke="#65e7cf" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M-19-32 36 0-19 32Z" fill="#ffcd74" stroke="#ffe1a0" strokeWidth="9" strokeLinejoin="round" />
    </> : number === 4 ? <>
      <g transform="translate(-25 13)"><Orb colour="teal" /></g><g transform="translate(52 -39) scale(.6)"><Orb colour="pink" /></g>
    </> : <g transform="translate(-17 -40) scale(1.43)"><Blocks type="T" colour="violet" /></g>}
  </svg>;
}

const palettes = [
  ['#151632', '#42499c', '#cf8dc7', '#f6b38e', '#323b80', '#292c65'],
  ['#1a1136', '#642e94', '#c575b7', '#ffceaf', '#542779', '#341f54'],
  ['#0a1a33', '#264879', '#73c7cf', '#ffdc91', '#315082', '#1f3962'],
  ['#211340', '#61369e', '#cd79be', '#ffa978', '#572f80', '#342457'],
  ['#27142d', '#8d3149', '#fd9f7f', '#ffdf94', '#77324a', '#532947'],
  ['#121434', '#304f8f', '#74c6cc', '#fbdb9a', '#1d435b', '#1c2a4f'],
  ['#081e38', '#174486', '#619dcf', '#a9edd9', '#1b4a74', '#162f57'],
  ['#0b2333', '#1d6a79', '#7fc2bb', '#ffe19e', '#215569', '#193649'],
];
const river = Array.from({ length: 72 }, (_, i) => {
  const y = (i * 17.55) % 78;
  return { x: 406 + Math.sin(i * 721) * (14 + y * 1.13), y: 223 + y, w: 2 + ((i * 23) % 36) };
});
function Pines({ start, end, base, size }: { start: number; end: number; base: number; size: number }) {
  return <>{Array.from({length: Math.ceil((end - start) / 7)}, (_,i) => {
    const scale = size * (0.72 + 0.24 * Math.sin(818.4 * i));
    return <path key={i} transform={`translate(${start+i*7} ${base + 5*Math.cos(834*i)}) scale(${scale})`}
      d="M0-38 -5-24 -3-25 -8-15 -5-16 -10-7 -6-8 -13 1 13 1 6-8 10-7 5-16 8-15 3-25 5-24Z" />;
  })}</>;
}
function Scene({ stage }: { stage: number }) {
  const [night, middle, dusk, sun, peak, forest] = palettes[stage - 1] ?? palettes[0];
  const id = useId();
  const url = (name: string) => `url(#${id}${name})`;
  return (
    <svg className="cover-mountains" viewBox="0 0 660 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={id+'sky'} x2="0" y2="1">
          <stop stopColor={night}/><stop offset=".32" stopColor={middle}/><stop offset=".61" stopColor={dusk}/>
          <stop offset=".7" stopColor={sun}/><stop offset=".71" stopColor={middle}/><stop offset="1" stopColor={night}/>
        </linearGradient>
        <linearGradient id={id+'fade'}>
          <stop stopColor={night}/><stop offset=".25" stopColor={night} stopOpacity=".74"/>
          <stop offset=".66" stopColor={night} stopOpacity="0"/>
        </linearGradient>
        <radialGradient id={id+'haze'}>
          <stop stopColor="#fff7d8" stopOpacity=".83"/><stop offset=".4" stopColor={sun} stopOpacity=".47"/>
          <stop offset="1" stopColor={sun} stopOpacity="0"/>
        </radialGradient>
      </defs>
      <path fill={url('sky')} d="M0 0H660V320H0Z"/>
      <circle cx="408" cy="139" r="146" fill={url('haze')}/>
      <circle cx="408" cy="139" r="68" fill="#fff6cc" opacity=".79"/>
      <g fill="#fff2ca" opacity=".36" className="cloud-drift">
        <path d="M160 118 258 114 294 109 331 111 372 118ZM461 96 494 90 549 89 569 84 609 85 689 94Z"/>
        <path d="M263 139 353 134 373 130 410 135 490 137Z M540 67 603 64 636 67Z"/>
      </g>
      <path fill={peak} opacity=".53" d="M0 177 176 76 206 80 249 59 327 138 352 120 419 171 486 94 526 125 595 65 660 103V224H0Z" />
      <path fill={peak} d="M0 128 200 98 264 155 310 128 375 180 395 174 435 190 481 152 502 161 560 119 582 128 640 88 660 103V223H0Z" />
      <path fill={dusk} opacity=".51" d="M310 128 302 145 308 142 296 163 325 146 345 156ZM560 119 549 142 558 137 538 154 570 141 582 128ZM640 88 618 122 632 110 620 136 656 98Z"/>
      <path fill={forest} d="M0 87Q154 86 259 175L345 189 434 213 531 165 580 151 660 127V223H0Z"/>
      <g fill={night}>
        <Pines start={260} end={379} base={218} size={.45} />
        <Pines start={523} end={665} base={202} size={.77} />
        <path d="M0 146 290 204 393 222H0ZM470 222 547 193 608 180 660 159V223Z" />
      </g>
      <g fill={sun} opacity=".55">{river.map(({x,y,w},i)=><rect key={i} x={x} y={y} width={w} height={.7+i%2}/>)}</g>
      <path fill={night} d="M0 196 290 230 361 262 292 266 327 277 267 290 361 302 394 320H0ZM660 214 540 250 598 253 482 280 547 282 426 320H660Z"/>
      <g fill={night}>
        <Pines start={547} end={620} base={260} size={1.3}/>
        <Pines start={618} end={679} base={238} size={2.9}/>
        <Pines start={183} end={265} base={226} size={1.57}/>
      </g>
      <g fill={sun} opacity=".85">
        {Array.from({length:29},(_,i)=><circle key={i} cx={280+i*13} cy={12+((i*53)%198)} r={i%3===0?1.35:.63}/>)}
      </g>
      <path fill={url('fade')} d="M0 0H660V320H0Z"/>
    </svg>
  );
}

function Stack({ x, y, scale, type, colour, tilt = 0 }: {
  x: number; y: number; scale: number; type: keyof typeof shapes; colour: Colour; tilt?: number;
}) {
  return <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${scale})`}><Blocks type={type} colour={colour} /></g>;
}

export function CourseArt({ stage }: { stage: number }) {
  return (
    <div className="cover-art" style={{ '--night': palettes[stage-1]?.[0] ?? palettes[0][0] } as React.CSSProperties} aria-hidden="true">
      <Scene stage={stage} />
      <div className="cover-foreground">
        <svg viewBox="0 0 430 320" className="cover-pieces">
          {stage === 1 && <>
            <g className="cover-drift slow"><Stack x={333} y={177} scale={.77} type="L" colour="gold" tilt={12}/></g>
            <g className="cover-drift"><Stack x={193} y={61} scale={1.46} type="T" colour="violet" tilt={-12}/></g>
            <g className="cover-drift offset"><Stack x={138} y={187} scale={.94} type="S" colour="teal" tilt={-9}/></g>
          </>}
          {stage === 2 && <>
            <g className="cover-drift slow"><Stack x={320} y={49} scale={.7} type="T" colour="gold" tilt={11}/></g>
            <g className="cover-drift"><Stack x={100} y={190} scale={.77} type="J" colour="violet" tilt={-10}/></g>
          </>}
          {stage === 3 && <g transform="translate(7 0) rotate(-9 235 160)">
            <g transform="translate(227 141)" fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d="M-81-70A109 109 0 1 1-103 42M-82-110v43h44" stroke="#275995" strokeWidth="17"/>
              <path d="M-81-75A109 109 0 1 1-103 37M-82-115v43h44" stroke="#96f6e7" strokeWidth="10"/>
              <path d="M-81-77A109 109 0 0 1 57-94" stroke="#eefff8" strokeWidth="3"/>
              <path d="M-71-47A86 86 0 0 0-82 27" stroke="#8ff8fc" strokeDasharray="2 9" strokeWidth="5"/>
            </g>
            <g opacity=".28"><Stack x={182} y={53} scale={1.23} type="T" colour="teal" /></g>
            <g opacity=".6"><Stack x={182} y={83} scale={1.23} type="T" colour="teal" /></g>
            <g className="cover-drift">
              <Stack x={182} y={112} scale={1.23} type="T" colour="teal" />
              <g transform="translate(295 161) rotate(9)">
                <circle cy="6" r="42" fill="#bd5e39" stroke="#723f50" strokeWidth="3" />
                <circle r="42" fill="#ffb951" stroke="#ffe4a9" strokeWidth="4" />
                <path d="M-9-16 18 0-9 16Z" fill="#332444" stroke="#332444" strokeWidth="6" strokeLinejoin="round" />
              </g>
            </g>
            <g transform="translate(90 230)">
              <rect width="274" height="40" rx="12" y="5" fill="#141f46"/>
              <rect width="274" height="40" rx="12" fill="#233e62" stroke="#92d5ea" strokeWidth="2"/>
              <path d="M16 20H258" stroke="#819cb8" strokeWidth="3"/>
              <path d="M16 20H159" stroke="#68dbc7" strokeWidth="3"/>
              {[24,36,42,75,99,109,143,159,189,195,203,215,251].map((x,i)=>
                <rect key={x} x={x} y={i%4===3?7:12} width={i%4===3?7:4} height={i%4===3?26:16} rx="2" fill={i%4===3?'#ffcd6c':'#8fe8ed'}/>)}
              <path className="cover-playhead" d="M130-5h17l-6 10v39h-5V5Z" fill="white"/>
            </g>
          </g>}
          {stage === 8 && <g transform="translate(230 148) scale(1.12)">
            <Stack x={-115} y={70} scale={.78} type="I" colour="teal"/>
            <Stack x={-18} y={70} scale={.78} type="I" colour="teal"/>
            <Gate/>
            <g className="cover-drift"><Stack x={-151} y={-10} scale={.52} type="O" colour="gold"/></g>
          </g>}
          {stage === 4 && <>
            <g className="cover-drift slow"><g transform="translate(280 132)"><Orb colour="pink"/></g></g>
            <g className="cover-drift"><g transform="translate(175 162) scale(1.12)"><Orb colour="teal" /></g></g>
            <g className="cover-drift offset"><g transform="translate(239 221) scale(.54)"><Orb colour="gold"/></g></g>
            <g transform="translate(340 65) scale(.3)"><Orb colour="blue" /></g>
          </>}
          {stage === 6 && <g>
            <g transform="translate(235 152) rotate(10)">
              <path d="M-25 -112V-139H25V-112Z" fill="#c67b39" stroke="#e5984c" strokeWidth="7"/>
              <rect x="-39" y="-149" width="78" height="22" fill="#ffd684" rx="9" stroke="#fff0b8" strokeWidth="3"/>
              <path d="M67 -85L84 -104L107 -81L87 -64" fill="#e86e63" stroke="#ffc683" strokeWidth="7"/>
              <circle cy="7" r="109" fill="#a55342"/>
              <circle r="109" fill="#ffb459" stroke="#ffd480" strokeWidth="6" />
              <circle r="96" fill="#252955" stroke="#fff6c7" strokeWidth="5" />
              <path d="M0 0V-91A91 91 0 0 1 75 51Z" fill="#4c6993"/>
              <g strokeLinecap="round" stroke="#a6eaed" strokeWidth="5">
                {Array.from({length:12},(_,i)=><path key={i} d={i%3?'M0-78V-84':'M0-70V-84'} transform={`rotate(${30*i})`}/>)}
              </g>
              <path d="M-40-19 0 0 52-42" fill="none" stroke="#fef9dc" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round"/>
              <circle r="12" fill="#ff8763" stroke="#ffcab3" strokeWidth="4"/>
            </g>
            <g className="cover-drift"><Stack x={143} y={175} scale={.77} type="J" colour="teal" tilt={-20} /></g>
            <g className="cover-drift offset"><Stack x={353} y={102} scale={.51} type="S" colour="pink" tilt={16} /></g>
          </g>}
          {stage === 7 && <g>
            <path d="M118 135Q230 217 355 102M118 135Q236 83 335 184" stroke="#abe3ff" strokeWidth="3" fill="none" strokeDasharray="7 7" />
            <g className="cover-drift"><Stack x={100} y={93} scale={.91} type="T" colour="teal" tilt={-11} /></g>
            <g className="cover-drift offset"><Stack x={318} y={111} scale={.91} type="J" colour="gold" tilt={13} /></g>
          </g>}
        </svg>
        {stage === 2 && <div className="cover-face cover-drift"><Mascot face="master" mood="smug" size={248} facing={-1} /></div>}
        {stage === 5 && <div className="cover-team">
          <Mascot face="wide" mood="laugh" size={160}/>
          <Mascot face="perfect" mood="bliss" size={147} />
          <Mascot face="speed" mood="smug" size={213} />
        </div>}
      </div>
    </div>
  );
}

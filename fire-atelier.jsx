import { useState, useEffect, useRef, useCallback } from "react";

// ── Speech helper ──
function speak(text) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const clean = text.replace(/^Alexa:\s*/i, "");
  const u = new SpeechSynthesisUtterance(clean);
  u.rate = 1.0; u.pitch = 1.0; u.volume = 0.9;
  const voices = window.speechSynthesis.getVoices();
  const fem = voices.find(v => /female|samantha|victoria|karen|google.*uk/i.test(v.name)) || voices.find(v => v.lang.startsWith("en"));
  if (fem) u.voice = fem;
  window.speechSynthesis.speak(u);
}

// ── Video configs ──
const VIDEOS = {
  fitness: {
    id:"v7AYKMP6rOE", title:"Yoga For Complete Beginners", channel:"Yoga With Adriene",
    views:"51M views", dur:"23:06", durSec:1386, category:"Fitness", trackingMode:"Body Pose",
    scene:"fitness",
    cues:[
      {time:4,type:"info",text:"Checking your alignment",alexa:"Alexa: I'll guide your form as you follow along."},
      {time:9,type:"success",text:"Nice! Shoulders are relaxed and open",alexa:"Alexa: Shoulders look great, nice and open."},
      {time:15,type:"warning",text:"Try lengthening through your spine",alexa:"Alexa: Gentle reminder, try straightening your back a bit."},
      {time:21,type:"success",text:"Beautiful spinal alignment!",alexa:"Alexa: That's the one, beautiful posture."},
      {time:27,type:"warning",text:"Hips tilting — engage your core",alexa:"Alexa: Tuck your hips slightly, engage your core."},
      {time:33,type:"info",text:"New pose coming — follow Adriene",alexa:"Alexa: Transitioning, follow the instructor."},
      {time:39,type:"warning",text:"Front knee past your toes — pull back",alexa:"Alexa: Keep that knee over your ankle."},
      {time:45,type:"success",text:"Warrior pose is solid!",alexa:"Alexa: Your Warrior looks really strong."},
      {time:51,type:"info",text:"78% form accuracy so far",alexa:"Alexa: 78% accuracy, you're doing great."},
      {time:57,type:"warning",text:"Left foot rotating outward",alexa:"Alexa: Check your left foot, point it forward."},
      {time:63,type:"success",text:"Breathing rhythm is on point",alexa:"Alexa: Great breathing. Keep that rhythm."},
      {time:69,type:"info",text:"Cool down — stretch gently",alexa:"Alexa: Time to cool down. Nice and easy."},
    ],
  },
  cooking: {
    id:"ZJy1ajvMU1k", title:"Gordon Ramsay's Ultimate Cookery Course", channel:"Gordon Ramsay",
    views:"89M views", dur:"25:31", durSec:1531, category:"Cooking", trackingMode:"Hand & Object",
    scene:"cooking",
    cues:[
      {time:4,type:"info",text:"Tracking your cutting board setup",alexa:"Alexa: Let's see your workspace, looking good."},
      {time:9,type:"warning",text:"Curl your fingers — knuckles forward",alexa:"Alexa: Curl those fingers in, protect your fingertips."},
      {time:15,type:"success",text:"Great knife grip — pinch the blade base",alexa:"Alexa: Perfect grip on the knife."},
      {time:21,type:"warning",text:"Slicing too thick — aim for 3mm",alexa:"Alexa: Go thinner, try to match the chef's cuts."},
      {time:27,type:"success",text:"Even cuts! Consistency is great",alexa:"Alexa: Nice even slices, that's what we want."},
      {time:33,type:"info",text:"Chef's moving to the pan — get yours ready",alexa:"Alexa: Time to heat the pan, follow along."},
      {time:39,type:"warning",text:"Wait for the oil to shimmer first",alexa:"Alexa: Hold on, pan isn't hot enough yet."},
      {time:45,type:"success",text:"Good timing on adding ingredients!",alexa:"Alexa: Great timing, right into the pan."},
      {time:51,type:"info",text:"Don't overcrowd — let it sear",alexa:"Alexa: Easy on the stirring, let it sear."},
      {time:57,type:"warning",text:"Flip earlier — watch for golden color",alexa:"Alexa: Flip a bit sooner, look for golden brown."},
      {time:63,type:"success",text:"Plating looks clean!",alexa:"Alexa: Beautiful plating, chef would approve."},
      {time:69,type:"info",text:"82% technique score — great session",alexa:"Alexa: 82% technique accuracy. Well done!"},
    ],
  },
};

const CATEGORIES = [
  {key:"fitness",emoji:"🧘",label:"Fitness & Yoga",tracking:"Body Pose · 14 keypoints",desc:"Form correction for any exercise",color:"#30D158"},
  {key:"cooking",emoji:"🍳",label:"Cooking",tracking:"Hand & Object · Knife + Pan",desc:"Technique coaching in real-time",color:"#FF9F0A"},
  {key:"dance",emoji:"💃",label:"Dance",tracking:"Full Body · Rhythm Sync",desc:"Choreography matching & timing",color:"#BF5AF2"},
  {key:"music",emoji:"🎸",label:"Music",tracking:"Hand Position · Audio",desc:"Instrument posture & fingers",color:"#0A84FF"},
  {key:"art",emoji:"🎨",label:"Art & Crafts",tracking:"Hand & Brush · Canvas",desc:"Stroke technique & composition",color:"#FF375F"},
  {key:"diy",emoji:"🔧",label:"DIY & Repair",tracking:"Tool & Safety · Spatial",desc:"Technique and safety monitoring",color:"#FFD60A"},
  {key:"language",emoji:"🗣️",label:"Language",tracking:"Mouth Shape · Audio",desc:"Pronunciation & mouth position",color:"#64D2FF"},
  {key:"meditation",emoji:"🧘‍♂️",label:"Meditation",tracking:"Breathing · Posture",desc:"Breath rhythm & stillness",color:"#30D158"},
];

const BROWSE = {
  fitness:[
    {t:"Yoga For Beginners",ch:"Yoga With Adriene",v:"51M",d:"23:06",ready:true,sc:"fitness"},
    {t:"20 Min Full Body",ch:"MadFit",v:"28M",d:"20:14",ready:true,sc:"hiit"},
    {t:"30 Min HIIT",ch:"THENX",v:"12M",d:"31:42",sc:"hiit"},
    {t:"Morning Yoga",ch:"Boho Beautiful",v:"18M",d:"15:30",sc:"fitness"},
  ],
  cooking:[
    {t:"Ultimate Cookery Course",ch:"Gordon Ramsay",v:"89M",d:"25:31",ready:true,sc:"cooking"},
    {t:"Pasta From Scratch",ch:"Bon Appétit",v:"22M",d:"15:44",ready:true,sc:"pasta"},
    {t:"Indian Street Food",ch:"Ranveer Brar",v:"8M",d:"18:20",sc:"indian"},
    {t:"Sushi Masterclass",ch:"Jun's Kitchen",v:"31M",d:"22:15",sc:"sushi"},
  ],
  dance:[{t:"Hip Hop Basics",ch:"Steezy Studio",v:"14M",d:"12:30",sc:"dance"},{t:"K-Pop Tutorial",ch:"Ellen & Brian",v:"9M",d:"18:42",sc:"dance"},{t:"Bollywood Workout",ch:"Doonya",v:"6M",d:"25:10",sc:"dance"}],
  music:[{t:"Guitar For Beginners",ch:"Justin Guitar",v:"19M",d:"20:00",sc:"guitar"},{t:"Piano First Lesson",ch:"Pianote",v:"11M",d:"16:30",sc:"piano"},{t:"Ukulele in 10 Min",ch:"Ukulele Teacher",v:"8M",d:"10:22",sc:"guitar"}],
  art:[{t:"Watercolor Basics",ch:"Makoccino",v:"7M",d:"22:18",sc:"art"},{t:"How To Draw Faces",ch:"Proko",v:"15M",d:"14:40",sc:"art"},{t:"Digital Portrait",ch:"Art with Flo",v:"5M",d:"30:12",sc:"art"}],
};

// ── SVG Scene Backgrounds ──
function VideoScene({ scene, style }) {
  if (scene === "fitness" || !scene) return (
    <div style={{...style, background:"linear-gradient(145deg,#1a2332,#2a1f3d 40%,#1e2d3d)"}}>
      <svg viewBox="0 0 800 450" width="100%" height="100%" style={{position:"absolute",inset:0}} preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="glow1" cx="50%" cy="60%"><stop offset="0%" stopColor="#6B4EAA" stopOpacity=".15"/><stop offset="100%" stopColor="transparent"/></radialGradient>
          <linearGradient id="floor1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="transparent"/><stop offset="100%" stopColor="rgba(0,0,0,.3)"/></linearGradient>
        </defs>
        <rect width="800" height="450" fill="url(#glow1)"/>
        <rect y="340" width="800" height="110" fill="url(#floor1)"/>
        {/* Yoga mat */}
        <ellipse cx="400" cy="380" rx="140" ry="20" fill="rgba(106,90,205,.12)" stroke="rgba(106,90,205,.15)" strokeWidth="1"/>
        {/* Instructor silhouette - warrior pose */}
        <g transform="translate(400,200)" opacity=".6">
          <circle cx="0" cy="-60" r="18" fill="rgba(255,255,255,.15)"/>
          <rect x="-12" y="-42" width="24" height="50" rx="6" fill="rgba(255,255,255,.12)"/>
          {/* Arms extended */}
          <line x1="-12" y1="-30" x2="-55" y2="-25" stroke="rgba(255,255,255,.12)" strokeWidth="6" strokeLinecap="round"/>
          <line x1="12" y1="-30" x2="55" y2="-25" stroke="rgba(255,255,255,.12)" strokeWidth="6" strokeLinecap="round"/>
          {/* Legs - warrior stance */}
          <line x1="-5" y1="8" x2="-35" y2="75" stroke="rgba(255,255,255,.12)" strokeWidth="6" strokeLinecap="round"/>
          <line x1="5" y1="8" x2="40" y2="75" stroke="rgba(255,255,255,.12)" strokeWidth="6" strokeLinecap="round"/>
          <line x1="-35" y1="75" x2="-50" y2="78" stroke="rgba(255,255,255,.1)" strokeWidth="5" strokeLinecap="round"/>
          <line x1="40" y1="75" x2="55" y2="78" stroke="rgba(255,255,255,.1)" strokeWidth="5" strokeLinecap="round"/>
        </g>
        {/* Window light */}
        <rect x="620" y="40" width="80" height="120" rx="4" fill="rgba(255,255,255,.03)" stroke="rgba(255,255,255,.04)" strokeWidth="1"/>
        <line x1="660" y1="40" x2="660" y2="160" stroke="rgba(255,255,255,.03)" strokeWidth="1"/>
        <line x1="620" y1="100" x2="700" y2="100" stroke="rgba(255,255,255,.03)" strokeWidth="1"/>
        {/* Plants */}
        <circle cx="100" cy="320" r="15" fill="rgba(48,209,88,.08)"/>
        <rect x="95" y="335" width="10" height="25" rx="3" fill="rgba(255,255,255,.05)"/>
      </svg>
    </div>
  );

  if (scene === "cooking") return (
    <div style={{...style, background:"linear-gradient(145deg,#2a2218,#332a1e 40%,#1e2225)"}}>
      <svg viewBox="0 0 800 450" width="100%" height="100%" style={{position:"absolute",inset:0}} preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="glow2" cx="40%" cy="40%"><stop offset="0%" stopColor="#FF9F0A" stopOpacity=".08"/><stop offset="100%" stopColor="transparent"/></radialGradient>
        </defs>
        <rect width="800" height="450" fill="url(#glow2)"/>
        {/* Counter */}
        <rect y="280" width="800" height="170" fill="rgba(60,50,40,.4)"/>
        <rect y="278" width="800" height="4" fill="rgba(255,255,255,.06)"/>
        {/* Cutting board */}
        <rect x="280" y="295" width="180" height="120" rx="8" fill="rgba(160,120,60,.2)" stroke="rgba(160,120,60,.15)" strokeWidth="1.5"/>
        {/* Knife */}
        <line x1="500" y1="310" x2="540" y2="300" stroke="rgba(200,200,200,.2)" strokeWidth="3" strokeLinecap="round"/>
        <rect x="540" y="295" width="35" height="10" rx="3" fill="rgba(100,70,40,.2)"/>
        {/* Pan */}
        <ellipse cx="180" cy="340" rx="60" ry="15" fill="rgba(80,80,80,.25)" stroke="rgba(100,100,100,.15)" strokeWidth="1.5"/>
        <line x1="120" y1="340" x2="70" y2="330" stroke="rgba(80,80,80,.2)" strokeWidth="4" strokeLinecap="round"/>
        {/* Ingredients */}
        <circle cx="350" cy="325" r="8" fill="rgba(220,60,40,.15)"/>
        <circle cx="370" cy="340" r="6" fill="rgba(50,180,50,.12)"/>
        <circle cx="390" cy="330" r="7" fill="rgba(255,200,50,.12)"/>
        {/* Chef silhouette */}
        <g transform="translate(400,160)" opacity=".5">
          <circle cx="0" cy="-30" r="16" fill="rgba(255,255,255,.12)"/>
          <rect x="-4" y="-48" width="8" height="12" rx="2" fill="rgba(255,255,255,.1)"/>
          <rect x="-14" y="-12" width="28" height="45" rx="5" fill="rgba(255,255,255,.1)"/>
          <line x1="-14" y1="5" x2="-40" y2="40" stroke="rgba(255,255,255,.1)" strokeWidth="5" strokeLinecap="round"/>
          <line x1="14" y1="5" x2="35" y2="45" stroke="rgba(255,255,255,.1)" strokeWidth="5" strokeLinecap="round"/>
        </g>
        {/* Steam */}
        <path d="M170,310 Q165,290 175,275 Q170,260 178,245" fill="none" stroke="rgba(255,255,255,.06)" strokeWidth="2"/>
        <path d="M185,315 Q180,295 190,280 Q185,265 193,250" fill="none" stroke="rgba(255,255,255,.04)" strokeWidth="2"/>
        {/* Shelf */}
        <rect x="600" y="80" width="120" height="4" rx="2" fill="rgba(255,255,255,.05)"/>
        <rect x="620" y="55" width="20" height="25" rx="3" fill="rgba(255,255,255,.04)"/>
        <rect x="660" y="50" width="15" height="30" rx="3" fill="rgba(255,255,255,.035)"/>
        <rect x="690" y="58" width="18" height="22" rx="3" fill="rgba(255,255,255,.03)"/>
      </svg>
    </div>
  );

  // Generic fallback
  return <div style={{...style, background:"linear-gradient(145deg,#1a1d23,#23262f 50%,#1c1f26)"}} />;
}

// ── Thumbnail SVG mini-scenes ──
function ThumbScene({ sc }) {
  const base = {width:"100%",height:"100%",position:"absolute",inset:0,borderRadius:9};
  const colors = {
    fitness:"linear-gradient(135deg,#1a2332,#2a1f3d)", hiit:"linear-gradient(135deg,#2d1a1a,#1a2332)",
    cooking:"linear-gradient(135deg,#2a2218,#332a1e)", pasta:"linear-gradient(135deg,#2a2018,#1e2225)",
    indian:"linear-gradient(135deg,#332518,#2a1e18)", sushi:"linear-gradient(135deg,#1a2228,#1e2830)",
    dance:"linear-gradient(135deg,#2a1a30,#1a2332)", guitar:"linear-gradient(135deg,#2a2018,#1e1a28)",
    piano:"linear-gradient(135deg,#1a1a22,#22202a)", art:"linear-gradient(135deg,#1e2830,#2a1e28)",
  };
  return (
    <div style={{...base,background:colors[sc]||colors.fitness}}>
      <svg viewBox="0 0 200 112" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        {sc==="fitness"&&<><circle cx="100" cy="45" r="8" fill="rgba(255,255,255,.08)"/><rect x="92" y="53" width="16" height="25" rx="4" fill="rgba(255,255,255,.06)"/><line x1="84" y1="60" x2="70" y2="55" stroke="rgba(255,255,255,.06)" strokeWidth="3" strokeLinecap="round"/><line x1="116" y1="60" x2="130" y2="55" stroke="rgba(255,255,255,.06)" strokeWidth="3" strokeLinecap="round"/><ellipse cx="100" cy="95" rx="35" ry="6" fill="rgba(106,90,205,.08)"/></>}
        {sc==="hiit"&&<><circle cx="100" cy="40" r="7" fill="rgba(255,255,255,.08)"/><rect x="93" y="47" width="14" height="22" rx="4" fill="rgba(255,255,255,.06)"/><line x1="88" y1="55" x2="75" y2="70" stroke="rgba(255,255,255,.06)" strokeWidth="3" strokeLinecap="round"/><line x1="112" y1="55" x2="125" y2="48" stroke="rgba(255,255,255,.06)" strokeWidth="3" strokeLinecap="round"/><line x1="95" y1="69" x2="85" y2="95" stroke="rgba(255,255,255,.06)" strokeWidth="3" strokeLinecap="round"/><line x1="105" y1="69" x2="120" y2="90" stroke="rgba(255,255,255,.06)" strokeWidth="3" strokeLinecap="round"/></>}
        {sc==="cooking"&&<><rect x="60" y="60" width="70" height="40" rx="4" fill="rgba(160,120,60,.12)"/><ellipse cx="45" cy="65" rx="25" ry="8" fill="rgba(80,80,80,.15)"/><circle cx="90" cy="70" r="4" fill="rgba(220,60,40,.12)"/><circle cx="100" cy="75" r="3" fill="rgba(50,180,50,.1)"/><line x1="140" y1="65" x2="160" y2="60" stroke="rgba(200,200,200,.12)" strokeWidth="2" strokeLinecap="round"/></>}
        {sc==="pasta"&&<><ellipse cx="100" cy="65" rx="30" ry="20" fill="rgba(255,220,150,.08)" stroke="rgba(255,220,150,.08)" strokeWidth="1"/><path d="M85,55 Q90,45 100,50 Q110,45 115,55" fill="none" stroke="rgba(255,240,200,.08)" strokeWidth="2"/></>}
        {sc==="indian"&&<><ellipse cx="100" cy="70" rx="28" ry="18" fill="rgba(200,100,30,.1)"/><circle cx="90" cy="65" r="5" fill="rgba(200,50,30,.08)"/><circle cx="110" cy="68" r="4" fill="rgba(50,150,50,.08)"/></>}
        {sc==="sushi"&&<><rect x="70" y="55" width="60" height="35" rx="3" fill="rgba(100,80,50,.1)"/><ellipse cx="85" cy="68" rx="8" ry="5" fill="rgba(255,150,100,.08)"/><ellipse cx="105" cy="72" rx="8" ry="5" fill="rgba(255,100,80,.08)"/></>}
        {sc==="dance"&&<><circle cx="100" cy="35" r="7" fill="rgba(255,255,255,.07)"/><line x1="100" y1="42" x2="100" y2="65" stroke="rgba(255,255,255,.06)" strokeWidth="3" strokeLinecap="round"/><line x1="100" y1="50" x2="75" y2="40" stroke="rgba(255,255,255,.06)" strokeWidth="3" strokeLinecap="round"/><line x1="100" y1="50" x2="130" y2="55" stroke="rgba(255,255,255,.06)" strokeWidth="3" strokeLinecap="round"/><line x1="100" y1="65" x2="80" y2="95" stroke="rgba(255,255,255,.06)" strokeWidth="3" strokeLinecap="round"/><line x1="100" y1="65" x2="115" y2="95" stroke="rgba(255,255,255,.06)" strokeWidth="3" strokeLinecap="round"/></>}
        {sc==="guitar"&&<><rect x="90" y="20" width="8" height="80" rx="3" fill="rgba(160,100,40,.1)"/><ellipse cx="94" cy="80" rx="20" ry="14" fill="rgba(160,100,40,.08)" stroke="rgba(160,100,40,.08)" strokeWidth="1"/></>}
        {sc==="piano"&&<>{[0,1,2,3,4,5,6].map(i=><rect key={i} x={55+i*13} y="50" width="12" height="40" rx="1" fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.03)" strokeWidth=".5"/>)}{[0,1,2,4,5].map(i=><rect key={i} x={62+i*13} y="50" width="8" height="25" rx="1" fill="rgba(30,30,40,.3)"/>)}</>}
        {sc==="art"&&<><rect x="70" y="25" width="60" height="65" rx="2" fill="rgba(255,255,255,.04)" stroke="rgba(255,255,255,.05)" strokeWidth="1"/><circle cx="90" cy="50" r="10" fill="rgba(100,150,220,.06)"/><circle cx="110" cy="60" r="7" fill="rgba(220,80,80,.06)"/><line x1="130" y1="80" x2="145" y2="55" stroke="rgba(180,140,60,.1)" strokeWidth="2" strokeLinecap="round"/></>}
      </svg>
    </div>
  );
}

// ── YT Player ──
function YTPlayer({ scene, title, channel, durSec, elapsed, playing }) {
  const pct = durSec > 0 ? Math.min(100,(elapsed/durSec)*100) : 0;
  const ft = s => `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;
  return (
    <div style={{position:"absolute",inset:0,overflow:"hidden"}}>
      <VideoScene scene={scene} style={{position:"absolute",inset:0}}/>
      <div style={{position:"absolute",top:0,left:0,right:0,padding:"12px 16px 36px",background:"linear-gradient(180deg,rgba(0,0,0,.55),transparent)",zIndex:2}}>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <span style={{fontSize:13,color:"#FF0000",fontWeight:800}}>▶</span>
          <span style={{fontSize:13,fontWeight:600,color:"white"}}>{title}</span>
          <span style={{fontSize:11,opacity:.5,color:"white"}}>{channel}</span>
        </div>
      </div>
      <div style={{position:"absolute",bottom:0,left:0,right:0,padding:"28px 12px 10px",background:"linear-gradient(180deg,transparent,rgba(0,0,0,.7))",zIndex:2}}>
        <div style={{padding:"0 2px",marginBottom:5}}>
          <div style={{position:"relative",height:4,background:"rgba(255,255,255,.2)",borderRadius:2}}>
            <div style={{position:"absolute",top:0,left:0,height:"100%",width:`${Math.min(100,pct+12)}%`,background:"rgba(255,255,255,.2)",borderRadius:2,transition:"width 1s linear"}}/>
            <div style={{position:"absolute",top:0,left:0,height:"100%",width:`${pct}%`,background:"#FF0000",borderRadius:2,transition:"width 1s linear"}}/>
            <div style={{position:"absolute",top:"50%",left:`${pct}%`,transform:"translate(-50%,-50%)",width:12,height:12,borderRadius:"50%",background:"#FF0000",transition:"left 1s linear",zIndex:1}}/>
          </div>
        </div>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <span style={{fontSize:17,color:"white",cursor:"pointer"}}>{playing?"⏸":"▶"}</span>
            <span style={{fontSize:13,color:"white",opacity:.7,cursor:"pointer"}}>⏭</span>
            <span style={{fontSize:13,color:"white",opacity:.8}}>🔊</span>
            <div style={{width:48,height:3,background:"rgba(255,255,255,.25)",borderRadius:2,overflow:"hidden"}}><div style={{height:"100%",width:"70%",background:"white",borderRadius:2}}/></div>
            <span style={{fontSize:10,color:"white",opacity:.65,fontFamily:"var(--mono)",fontWeight:500}}>{ft(elapsed)} / {ft(durSec)}</span>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:12}}>
            <span style={{fontSize:9,color:"white",opacity:.45,fontWeight:700,border:"1px solid rgba(255,255,255,.25)",padding:"1px 4px",borderRadius:3}}>CC</span>
            <span style={{fontSize:15,color:"white",opacity:.45}}>⚙</span>
            <span style={{fontSize:15,color:"white",opacity:.45}}>⛶</span>
          </div>
        </div>
      </div>
      {playing&&<div style={{position:"absolute",top:12,right:14,display:"flex",alignItems:"center",gap:5,background:"rgba(0,0,0,.45)",padding:"3px 9px",borderRadius:11,fontSize:8,fontWeight:700,color:"white",letterSpacing:1.1,zIndex:3}}>
        <span style={{width:6,height:6,borderRadius:"50%",background:"#FF0000",animation:"lp 1.5s infinite"}}/> PLAYING
      </div>}
    </div>
  );
}

// ── Skeleton data ──
const SKEL_GOOD=[{x:50,y:12},{x:50,y:22},{x:37,y:28},{x:63,y:28},{x:29,y:42},{x:71,y:42},{x:24,y:56},{x:76,y:56},{x:42,y:52},{x:58,y:52},{x:40,y:71},{x:60,y:71},{x:38,y:91},{x:62,y:91}];
const SKEL_WARN=[{x:50,y:14},{x:51,y:25},{x:35,y:33},{x:65,y:30},{x:27,y:47},{x:73,y:40},{x:22,y:59},{x:79,y:53},{x:43,y:50},{x:59,y:55},{x:37,y:73},{x:63,y:68},{x:34,y:91},{x:66,y:89}];
const BONES=[[0,1],[1,2],[1,3],[2,4],[3,5],[4,6],[5,7],[2,8],[3,9],[8,9],[8,10],[9,11],[10,12],[11,13]];
const HAND_GOOD=[{x:35,y:40},{x:38,y:32},{x:42,y:25},{x:45,y:20},{x:50,y:28},{x:53,y:22},{x:55,y:18},{x:48,y:30},{x:50,y:24},{x:52,y:20},{x:44,y:32},{x:45,y:27},{x:46,y:23},{x:30,y:38},{x:27,y:34},{x:25,y:30},{x:65,y:42},{x:68,y:35},{x:72,y:28},{x:75,y:23},{x:78,y:30},{x:80,y:25},{x:82,y:21},{x:76,y:32},{x:78,y:27},{x:80,y:23},{x:73,y:34},{x:74,y:29},{x:75,y:25},{x:60,y:40},{x:58,y:36},{x:56,y:32}];
const HAND_WARN=HAND_GOOD.map(p=>({x:p.x+(Math.random()*4-2),y:p.y+(Math.random()*4-2)}));
const HAND_BONES=[[0,1],[1,2],[2,3],[0,4],[4,5],[5,6],[0,7],[7,8],[8,9],[0,10],[10,11],[11,12],[0,13],[13,14],[14,15],[16,17],[17,18],[18,19],[16,20],[20,21],[21,22],[16,23],[23,24],[24,25],[16,26],[26,27],[27,28],[16,29],[29,30],[30,31]];
const FORM_DATA=Array.from({length:72},(_,i)=>58+Math.sin(i*.28)*18+Math.random()*14);

// ══════════════ MAIN ══════════════
export default function FireAtelier() {
  const [screen,setScreen]=useState("home");
  const [activeCat,setActiveCat]=useState("fitness");
  const [sessType,setSessType]=useState("fitness");
  const [elapsed,setElapsed]=useState(0);
  const [cue,setCue]=useState(null);
  const [cueLog,setCueLog]=useState([]);
  const [score,setScore]=useState(68);
  const [camOn,setCamOn]=useState(true);
  const [showPanel,setShowPanel]=useState(true);
  const [tick,setTick]=useState(0);
  const [cueVis,setCueVis]=useState(false);
  const [atelierOn,setAtelierOn]=useState(false);
  const [audioOn,setAudioOn]=useState(true);
  const tmr=useRef(null);const cueTmr=useRef(null);
  const vid=VIDEOS[sessType];

  // Pre-load voices
  useEffect(()=>{if(window.speechSynthesis)window.speechSynthesis.getVoices();},[]);

  useEffect(()=>{
    const go=(screen==="session"||(screen==="toggle"&&atelierOn));
    if(go){tmr.current=setInterval(()=>{setElapsed(e=>e+1);setTick(t=>t+1);},1000);}
    else clearInterval(tmr.current);
    return()=>clearInterval(tmr.current);
  },[screen,atelierOn]);

  useEffect(()=>{
    const c=vid.cues.find(c=>c.time===elapsed);
    if(c){setCue(c);setCueVis(true);setCueLog(h=>[c,...h].slice(0,8));
      if(c.type==="success")setScore(s=>Math.min(100,s+7));
      if(c.type==="warning")setScore(s=>Math.max(0,s-4));
      if(c.type==="info")setScore(s=>Math.min(100,s+2));
      if(audioOn) speak(c.alexa);
      clearTimeout(cueTmr.current);cueTmr.current=setTimeout(()=>setCueVis(false),4500);
    }
  },[elapsed,vid,audioOn]);

  const fmt=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;
  const isW=cue?.type==="warning";const skelClr=isW?"#FF453A":"#30D158";
  const scoreClr=score>=75?"#30D158":score>=50?"#FFD60A":"#FF453A";
  const reset=()=>{setElapsed(0);setCueLog([]);setCue(null);setScore(68);setCamOn(true);setShowPanel(true);setCueVis(false);window.speechSynthesis?.cancel();};
  const goSession=(t)=>{setSessType(t);setScreen("session");reset();};
  const goToggle=(t)=>{setSessType(t);setScreen("toggle");reset();setAtelierOn(false);};

  const isCook=sessType==="cooking";
  const pts=isCook?(isW?HAND_WARN:HAND_GOOD):(isW?SKEL_WARN:SKEL_GOOD);
  const bns=isCook?HAND_BONES:BONES;const pClr=isCook?(isW?"#FF453A":"#FF9F0A"):skelClr;

  // ── Components ──
  const Pip=()=>!camOn?null:(
    <div style={z.pip}>
      <div style={z.pipH}><span style={z.pipDot}/><span style={z.pipLbl}>YOUR CAMERA</span>
        <span style={{marginLeft:"auto",fontSize:7,opacity:.3,fontFamily:"var(--mono)"}}>{isCook?"HAND+OBJ":"POSE"}</span></div>
      <div style={z.pipB}>
        <svg viewBox="0 0 100 100" width="100%" height="100%" style={{position:"absolute",inset:0}}>
          {bns.map(([a,b],i)=>{if(!pts[a]||!pts[b])return null;const j=Math.sin(tick*1.7+i)*.4;
            return <line key={i} x1={pts[a].x+j} y1={pts[a].y+j*.6} x2={pts[b].x-j} y2={pts[b].y-j*.6} stroke={pClr} strokeWidth={isCook?"1":"1.8"} strokeLinecap="round" opacity=".75"/>;
          })}
          {pts.map((p,i)=><circle key={i} cx={p.x+Math.sin(tick*1.3+i*.4)*.3} cy={p.y+Math.cos(tick*1.3+i*.6)*.2} r={isCook?"1.5":"2.6"} fill={pClr} opacity=".85">
            <animate attributeName="r" values={isCook?"1;2;1":"2;3.2;2"} dur="1.8s" repeatCount="indefinite" begin={`${i*.06}s`}/></circle>)}
          {isCook&&<><rect x="38" y="55" width="24" height="3" rx="1" fill="rgba(255,255,255,.08)"/><rect x="32" y="58" width="36" height="22" rx="2" fill="rgba(255,255,255,.04)" stroke="rgba(255,255,255,.08)" strokeWidth=".5"/><line x1="42" y1="42" x2="42" y2="55" stroke="rgba(255,255,255,.12)" strokeWidth="1.5" strokeLinecap="round"/></>}
        </svg>
      </div>
      <div style={z.pipFoot}><span style={{color:scoreClr,fontWeight:800,fontSize:14,fontFamily:"var(--mono)"}}>{Math.round(score)}%</span>
        <span style={{opacity:.35,fontSize:8,marginLeft:4,letterSpacing:1}}>FORM</span></div>
    </div>
  );

  const Toast=()=>!cueVis||!cue?null:(
    <div key={cue.time} style={{...z.toast,borderLeftColor:cue.type==="success"?"#30D158":cue.type==="warning"?"#FF9F0A":"#0A84FF"}}>
      <div style={{fontSize:16,flexShrink:0}}>{cue.type==="success"?"✅":cue.type==="warning"?"⚠️":"💡"}</div>
      <div><div style={{fontSize:12,fontWeight:600,lineHeight:1.35,marginBottom:2}}>{cue.text}</div>
        <div style={{fontSize:10,opacity:.4,fontStyle:"italic"}}>{cue.alexa}</div></div>
    </div>
  );

  const Panel=()=>!showPanel?null:(
    <div style={z.panel}>
      <div style={{display:"flex",alignItems:"baseline",marginBottom:5,gap:4,flexWrap:"wrap"}}>
        <span style={{fontSize:10,fontWeight:800,background:"linear-gradient(135deg,#FF9F0A,#FFD60A)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>FIRE ATELIER</span>
        <span style={{fontSize:7,opacity:.25,letterSpacing:1,textTransform:"uppercase"}}>{CATEGORIES.find(c=>c.key===sessType)?.label}</span>
      </div>
      <div style={{display:"flex",alignItems:"center",gap:4,marginBottom:6,padding:"3px 5px",background:"rgba(255,255,255,.03)",borderRadius:7}}>
        <span style={{fontSize:11}}>{CATEGORIES.find(c=>c.key===sessType)?.emoji}</span>
        <span style={{fontSize:8,opacity:.4,fontFamily:"var(--mono)"}}>{CATEGORIES.find(c=>c.key===sessType)?.tracking}</span>
      </div>
      <div style={{display:"flex",justifyContent:"center",marginBottom:3}}>
        <svg viewBox="0 0 100 60" width="88" height="52">
          <path d="M 10 55 A 40 40 0 0 1 90 55" fill="none" stroke="rgba(255,255,255,.06)" strokeWidth="7" strokeLinecap="round"/>
          <path d="M 10 55 A 40 40 0 0 1 90 55" fill="none" stroke={scoreClr} strokeWidth="7" strokeLinecap="round" strokeDasharray={`${score*1.26} 126`} style={{transition:"all .5s"}}/>
          <text x="50" y="47" textAnchor="middle" fill="white" fontSize="18" fontWeight="800" fontFamily="var(--mono)">{Math.round(score)}</text>
          <text x="50" y="57" textAnchor="middle" fill="rgba(255,255,255,.3)" fontSize="7" letterSpacing="1.5">FORM SCORE</text>
        </svg>
      </div>
      <div style={{marginBottom:8,padding:"0 3px"}}>
        <svg viewBox="0 0 180 26" width="100%" height="26" preserveAspectRatio="none">
          <defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={scoreClr} stopOpacity=".2"/><stop offset="100%" stopColor={scoreClr} stopOpacity="0"/></linearGradient></defs>
          {(()=>{const p=FORM_DATA.slice(0,Math.min(elapsed+8,72)),l=p.map((v,i)=>`${(i/71)*180},${26-(v/100)*24}`).join(" L ");return(<><path d={`M 0,26 L ${l} L ${((p.length-1)/71)*180},26 Z`} fill="url(#cg)"/><polyline points={l} fill="none" stroke={scoreClr} strokeWidth="1.1"/></>);})()}
        </svg>
      </div>
      <div style={z.stats}>
        {[[fmt(elapsed),"TIME"],[cueLog.filter(c=>c.type==="warning").length,"FIXES"],[cueLog.filter(c=>c.type==="success").length,"GOOD"]].map(([v,l],i)=>(
          <div key={i} style={{textAlign:"center"}}><div style={{fontSize:14,fontWeight:800,fontFamily:"var(--mono)"}}>{v}</div>
            <div style={{fontSize:7,opacity:.3,letterSpacing:1.5,marginTop:1}}>{l}</div></div>))}
      </div>
      <div style={{height:1,background:"rgba(255,255,255,.06)",margin:"3px 0 7px"}}/>
      <div style={{fontSize:8,fontWeight:700,opacity:.3,letterSpacing:1.5,textTransform:"uppercase",marginBottom:4}}>Recent</div>
      <div style={{flex:1,overflow:"hidden"}}>
        {cueLog.slice(0,4).map((c,i)=>(
          <div key={i} style={{fontSize:10,padding:"4px 5px",marginBottom:3,background:"rgba(255,255,255,.03)",borderRadius:6,borderLeft:`2px solid ${c.type==="success"?"#30D158":c.type==="warning"?"#FF9F0A":"#0A84FF"}`,lineHeight:1.3,opacity:1-i*.15,display:"flex",gap:4,alignItems:"flex-start"}}>
            <span style={{flexShrink:0,fontSize:9}}>{c.type==="success"?"✅":c.type==="warning"?"⚠️":"💡"}</span>{c.text}</div>))}
        {cueLog.length===0&&<div style={{fontSize:10,opacity:.2,padding:"8px 0",textAlign:"center"}}>Feedback appears here...</div>}
      </div>
      <div style={{marginTop:"auto",paddingTop:5}}>
        <button onClick={()=>setAudioOn(!audioOn)} style={{width:"100%",border:"1px solid rgba(255,255,255,.08)",background:audioOn?"rgba(10,132,255,.1)":"rgba(255,255,255,.04)",borderRadius:8,padding:"5px 0",fontSize:10,fontWeight:700,cursor:"pointer",color:"white",fontFamily:"var(--sans)",marginBottom:4}}>
          {audioOn?"🔊 Voice On":"🔇 Voice Off"}</button>
        <button onClick={()=>setCamOn(!camOn)} style={{width:"100%",border:`1px solid ${camOn?"rgba(48,209,88,.2)":"rgba(255,69,58,.2)"}`,background:camOn?"rgba(48,209,88,.08)":"rgba(255,69,58,.08)",borderRadius:8,padding:"5px 0",fontSize:10,fontWeight:700,cursor:"pointer",color:"white",fontFamily:"var(--sans)"}}>
          {camOn?"📷 Camera On":"📷 Camera Off"}</button>
        <div style={{fontSize:8,opacity:.18,textAlign:"center",marginTop:3}}>🔒 On-device only</div>
      </div>
    </div>
  );

  // ══════════ HOME ══════════
  if(screen==="home") return (
    <div style={z.root}><style>{CSS}</style>
      <div style={z.nav}>
        <div style={{display:"flex",alignItems:"baseline",gap:5}}><span style={z.logo}>fire tv</span><span style={z.logoDiv}>|</span><span style={z.aMark}>Atelier</span></div>
        <div style={z.tabs}>{["Home","Find","Live","Library","Atelier"].map((t,i)=><span key={t} style={{...z.tab,...(i===4?z.tabOn:{})}}>{t}</span>)}</div>
        <div style={{display:"flex",alignItems:"center",gap:10}}><span style={{fontSize:15}}>⚙️</span><div style={z.avatar}/></div>
      </div>
      <div style={z.hero}><div style={z.heroGlow}/>
        <div style={z.heroBody}>
          <div style={z.badge}>YOUR PERSONAL STUDIO</div>
          <h1 style={z.heroH1}>Fire Atelier</h1>
          <p style={z.heroP}>Turn any video into an interactive lesson. Your Fire TV camera tracks your form in real-time — whether you're working out, cooking, dancing, or learning an instrument.</p>
          <div style={{display:"flex",gap:9,flexWrap:"wrap"}}>
            <button style={z.cta} onClick={()=>goSession("fitness")}>▶ Enter the Studio</button>
            <button style={z.ctaSec} onClick={()=>goToggle("cooking")}>📺 In-Video Toggle Demo</button>
          </div>
        </div>
      </div>
      <div style={z.secTitle}>Choose Your Studio</div>
      <div style={z.catRow}>
        {CATEGORIES.map(c=>(<div key={c.key} style={{...z.catCard,borderColor:activeCat===c.key?c.color+"44":"var(--bdr)"}} onClick={()=>setActiveCat(c.key)}>
          <div style={{fontSize:22,marginBottom:5}}>{c.emoji}</div>
          <div style={{fontSize:12,fontWeight:700,marginBottom:2}}>{c.label}</div>
          <div style={{fontSize:8,opacity:.35,fontFamily:"var(--mono)",marginBottom:3}}>{c.tracking}</div>
          <div style={{fontSize:10,opacity:.4,lineHeight:1.3}}>{c.desc}</div>
          {(c.key==="fitness"||c.key==="cooking")&&<div style={{position:"absolute",top:7,right:7,fontSize:7,fontWeight:800,padding:"2px 5px",borderRadius:4,letterSpacing:.7,background:c.color+"22",color:c.color}}>DEMO</div>}
        </div>))}
      </div>
      <div style={z.secTitle}>{CATEGORIES.find(c=>c.key===activeCat)?.emoji} {CATEGORIES.find(c=>c.key===activeCat)?.label}</div>
      <div style={z.vRow}>
        {(BROWSE[activeCat]||[]).map((v,i)=>(
          <div key={i} style={z.thumb} onClick={()=>{if(v.ready&&(activeCat==="fitness"||activeCat==="cooking"))goSession(activeCat);}}>
            <div style={z.thumbImg}>
              <ThumbScene sc={v.sc}/>
              <div style={z.thumbDur}>{v.d}</div>
              {v.ready&&<div style={z.thumbAi}>Atelier Ready</div>}
            </div>
            <div style={{fontSize:12,fontWeight:600,marginTop:7,lineHeight:1.3}}>{v.t}</div>
            <div style={{fontSize:10,opacity:.35,marginTop:2}}>{v.ch} • {v.v} views</div>
          </div>
        ))}
        {!BROWSE[activeCat]&&<div style={{padding:"24px 16px",opacity:.2,fontSize:12}}>Coming soon</div>}
      </div>
      <div style={z.callout}>
        <div style={{flex:1}}><div style={{fontSize:13,fontWeight:700,marginBottom:3}}>📺 Also available as an in-video toggle</div>
          <div style={{fontSize:11,opacity:.4,lineHeight:1.4}}>On any compatible YouTube video, tap the Atelier button to activate coaching.</div></div>
        <button style={z.calloutBtn} onClick={()=>goToggle("cooking")}>Try Demo →</button>
      </div>
      <div style={{textAlign:"center",padding:"14px 0 12px"}}>
        <div style={{fontSize:12,fontWeight:600,opacity:.13,fontFamily:"var(--serif)",fontStyle:"italic",letterSpacing:.5}}>Your living room. Your studio. Your trainer.</div>
      </div>
    </div>
  );

  // ══════════ TOGGLE ══════════
  if(screen==="toggle") return (
    <div style={z.root}><style>{CSS}</style>
      <YTPlayer scene={vid.scene} title={vid.title} channel={vid.channel} durSec={vid.durSec} elapsed={elapsed} playing={atelierOn}/>
      <div style={{position:"absolute",top:12,right:16,zIndex:30}}><button style={z.endBtn} onClick={()=>{setScreen("home");window.speechSynthesis?.cancel();}}>← Back</button></div>
      <div style={z.toggleBar}>
        <div style={{display:"flex",alignItems:"center"}}>
          <div style={{...z.atelierBtn,background:atelierOn?"linear-gradient(135deg,#FF9F0A,#FFD60A)":"rgba(255,255,255,.08)",color:atelierOn?"#1A1D23":"rgba(255,255,255,.6)"}}
            onClick={()=>{setAtelierOn(!atelierOn);if(!atelierOn)reset();}}>
            <span style={{fontSize:13}}>✦</span><span style={{fontWeight:700,fontSize:11}}>Atelier</span>
            <span style={{fontSize:9,opacity:atelierOn?1:.6,fontWeight:800}}>{atelierOn?"ON":"OFF"}</span>
          </div>
          {!atelierOn&&<div style={{fontSize:10,opacity:.3,marginLeft:10}}>Tap to enable {isCook?"cooking":"form"} coaching</div>}
        </div>
        {atelierOn&&<div style={{display:"flex",alignItems:"center",gap:6}}>
          <span style={{fontSize:9,opacity:.35,fontFamily:"var(--mono)"}}>{vid.trackingMode}</span>
          <span style={{fontSize:11,fontFamily:"var(--mono)",fontWeight:700,opacity:.45}}>{fmt(elapsed)}</span>
        </div>}
      </div>
      {atelierOn&&<><Pip/><Toast/><Panel/></>}
    </div>
  );

  // ══════════ SESSION ══════════
  return (
    <div style={z.root}><style>{CSS}</style>
      <YTPlayer scene={vid.scene} title={vid.title} channel={vid.channel} durSec={vid.durSec} elapsed={elapsed} playing={true}/>
      <div style={{...z.topBar,zIndex:30}}>
        <div style={{display:"flex",alignItems:"center",gap:7}}>
          <span style={z.logoSm}>fire tv</span><span style={{fontSize:10,opacity:.15}}>|</span>
          <span style={z.aSm}>Atelier</span><span style={z.betaTag}>BETA</span>
          <span style={{fontSize:9,opacity:.3,marginLeft:6,fontFamily:"var(--mono)"}}>{vid.trackingMode.toUpperCase()}</span>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:7}}>
          <span style={{fontSize:13,fontFamily:"var(--mono)",fontWeight:700,opacity:.5}}>{fmt(elapsed)}</span>
          <button style={z.tBtn} onClick={()=>setCamOn(!camOn)}>{camOn?"📷":"🚫"}</button>
          <button style={z.tBtn} onClick={()=>setShowPanel(!showPanel)}>{showPanel?"◀":"▶"}</button>
          <button style={z.endBtn} onClick={()=>{setScreen("home");window.speechSynthesis?.cancel();}}>✕ Exit Studio</button>
        </div>
      </div>
      <Pip/><Toast/><Panel/>
    </div>
  );
}

const CSS=`
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=IBM+Plex+Mono:wght@500;700&family=Playfair+Display:wght@700;800&display=swap');
:root{--sans:'DM Sans',-apple-system,sans-serif;--mono:'IBM Plex Mono',monospace;--serif:'Playfair Display',Georgia,serif;--bg:#0F1114;--card:#1A1D23;--bdr:rgba(255,255,255,0.06);--amber:#FF9F0A;--gold:#FFD60A}
@keyframes cueIn{from{opacity:0;transform:translateX(-16px)}to{opacity:1;transform:translateX(0)}}
@keyframes lp{0%,100%{opacity:1}50%{opacity:.3}}
*{scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.1) transparent}`;

const z={
  root:{width:"100%",minHeight:"100vh",background:"var(--bg)",fontFamily:"var(--sans)",color:"#E8E8ED",overflow:"hidden",position:"relative"},
  nav:{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 22px",borderBottom:"1px solid var(--bdr)",background:"rgba(15,17,20,.95)",position:"relative",zIndex:10},
  logo:{fontSize:15,fontWeight:800,letterSpacing:-.3,background:"linear-gradient(135deg,#FF9F0A,#FF6723)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"},
  logoDiv:{fontSize:12,opacity:.15,fontWeight:300},
  aMark:{fontSize:15,fontWeight:800,fontFamily:"var(--serif)",letterSpacing:.5,background:"linear-gradient(135deg,#FFD60A,#FF9F0A)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"},
  tabs:{display:"flex",gap:22},tab:{fontSize:12,fontWeight:500,opacity:.4,cursor:"pointer",letterSpacing:.3},
  tabOn:{opacity:1,color:"white",fontWeight:700,borderBottom:"2px solid var(--amber)",paddingBottom:2},
  avatar:{width:24,height:24,borderRadius:"50%",background:"linear-gradient(135deg,#0A84FF,#5E5CE6)"},
  hero:{margin:"14px 22px 0",borderRadius:15,position:"relative",overflow:"hidden",background:"linear-gradient(135deg,#1A1D23,#1F2229 50%,#1C1F26)",border:"1px solid var(--bdr)",minHeight:170},
  heroGlow:{position:"absolute",inset:0,background:"radial-gradient(ellipse at 75% 40%,rgba(255,214,10,.06),transparent 55%)"},
  heroBody:{padding:"22px 28px",position:"relative",zIndex:1},
  badge:{display:"inline-block",fontSize:8,fontWeight:800,letterSpacing:2,background:"linear-gradient(135deg,rgba(255,214,10,.15),rgba(255,159,10,.1))",color:"var(--gold)",padding:"3px 10px",borderRadius:20,marginBottom:9,textTransform:"uppercase"},
  heroH1:{fontSize:32,fontWeight:800,margin:"0 0 5px",letterSpacing:-.5,fontFamily:"var(--serif)",background:"linear-gradient(135deg,#fff 40%,var(--gold) 70%,var(--amber))",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"},
  heroP:{fontSize:12,lineHeight:1.5,opacity:.45,maxWidth:500,margin:"0 0 14px"},
  cta:{background:"linear-gradient(135deg,var(--amber),#FF6723)",border:"none",color:"white",padding:"9px 20px",borderRadius:10,fontSize:12,fontWeight:700,cursor:"pointer",boxShadow:"0 3px 12px rgba(255,103,35,.25)",letterSpacing:.3},
  ctaSec:{background:"rgba(255,255,255,.06)",border:"1px solid var(--bdr)",color:"white",padding:"9px 16px",borderRadius:10,fontSize:11,fontWeight:600,cursor:"pointer"},
  secTitle:{padding:"12px 22px 5px",fontSize:13,fontWeight:700,letterSpacing:.2},
  catRow:{display:"flex",gap:9,padding:"0 22px",overflowX:"auto",paddingBottom:3},
  catCard:{flex:"0 0 auto",width:128,padding:"11px 10px",borderRadius:12,background:"var(--card)",border:"1px solid",borderColor:"var(--bdr)",cursor:"pointer",position:"relative",transition:"border-color .2s"},
  vRow:{display:"flex",gap:11,padding:"0 22px 10px",overflowX:"auto"},
  thumb:{flex:"0 0 auto",width:178,cursor:"pointer"},
  thumbImg:{width:178,height:100,borderRadius:9,position:"relative",background:"var(--card)",border:"1px solid var(--bdr)",overflow:"hidden"},
  thumbDur:{position:"absolute",bottom:4,right:4,fontSize:9,fontWeight:600,background:"rgba(0,0,0,.75)",padding:"1px 5px",borderRadius:4,fontFamily:"var(--mono)",zIndex:2},
  thumbAi:{position:"absolute",top:4,left:4,fontSize:7,fontWeight:700,background:"linear-gradient(135deg,var(--amber),var(--gold))",color:"#1A1D23",padding:"2px 6px",borderRadius:5,letterSpacing:.5,zIndex:2},
  callout:{margin:"6px 22px 0",padding:"12px 16px",borderRadius:12,background:"var(--card)",border:"1px solid var(--bdr)",display:"flex",alignItems:"center",gap:14},
  calloutBtn:{background:"rgba(255,159,10,.1)",border:"1px solid rgba(255,159,10,.2)",color:"var(--amber)",padding:"7px 14px",borderRadius:9,fontSize:11,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap"},
  topBar:{position:"absolute",top:0,left:0,right:0,zIndex:20,display:"flex",alignItems:"center",justifyContent:"space-between",padding:"9px 14px",background:"linear-gradient(180deg,rgba(0,0,0,.55),transparent)"},
  logoSm:{fontSize:11,fontWeight:800,background:"linear-gradient(135deg,#FF9F0A,#FF6723)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"},
  aSm:{fontSize:11,fontWeight:800,fontFamily:"var(--serif)",background:"linear-gradient(135deg,var(--gold),var(--amber))",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"},
  betaTag:{fontSize:7,fontWeight:800,background:"rgba(255,159,10,.2)",color:"var(--amber)",padding:"1px 5px",borderRadius:6,letterSpacing:1.2},
  tBtn:{background:"rgba(255,255,255,.1)",border:"none",borderRadius:7,padding:"4px 8px",fontSize:12,cursor:"pointer",color:"white"},
  endBtn:{background:"rgba(255,69,58,.15)",border:"1px solid rgba(255,69,58,.25)",borderRadius:7,padding:"4px 10px",fontSize:10,cursor:"pointer",color:"#FF453A",fontWeight:700},
  toggleBar:{position:"absolute",bottom:55,left:"50%",transform:"translateX(-50%)",zIndex:20,display:"flex",alignItems:"center",gap:14,background:"rgba(15,17,20,.88)",backdropFilter:"blur(16px)",borderRadius:13,padding:"7px 14px",border:"1px solid rgba(255,255,255,.08)",boxShadow:"0 4px 18px rgba(0,0,0,.4)"},
  atelierBtn:{display:"flex",alignItems:"center",gap:5,padding:"6px 12px",borderRadius:9,cursor:"pointer",transition:"all .3s",border:"none",fontFamily:"var(--sans)"},
  pip:{position:"absolute",bottom:60,left:14,width:170,height:140,borderRadius:14,overflow:"hidden",zIndex:15,background:"rgba(15,17,20,.88)",border:"1px solid rgba(255,255,255,.1)",backdropFilter:"blur(16px)",boxShadow:"0 6px 22px rgba(0,0,0,.5)"},
  pipH:{display:"flex",alignItems:"center",gap:5,padding:"4px 8px",borderBottom:"1px solid rgba(255,255,255,.05)"},
  pipDot:{width:5,height:5,borderRadius:"50%",background:"#FF453A",animation:"lp 2s infinite"},
  pipLbl:{fontSize:7,fontWeight:700,letterSpacing:1.5,opacity:.4,fontFamily:"var(--mono)"},
  pipB:{position:"relative",height:98,background:"radial-gradient(ellipse at 50% 55%,rgba(255,255,255,.02),transparent)"},
  pipFoot:{position:"absolute",bottom:4,right:8,display:"flex",alignItems:"baseline"},
  toast:{position:"absolute",bottom:60,left:198,maxWidth:320,zIndex:20,background:"rgba(15,17,20,.9)",backdropFilter:"blur(16px)",borderRadius:12,padding:"9px 12px",display:"flex",gap:8,borderLeft:"3px solid",alignItems:"flex-start",boxShadow:"0 3px 14px rgba(0,0,0,.4)",animation:"cueIn .3s ease-out"},
  panel:{position:"absolute",top:0,right:0,width:190,height:"100%",zIndex:15,background:"rgba(15,17,20,.92)",backdropFilter:"blur(20px)",borderLeft:"1px solid rgba(255,255,255,.06)",display:"flex",flexDirection:"column",padding:"44px 9px 9px",overflowY:"auto"},
  stats:{display:"flex",justifyContent:"space-around",marginBottom:7},
};

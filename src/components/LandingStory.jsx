import React, { useLayoutEffect, useRef } from "react";
import { Lightbulb, Sparkles, Code2, TrendingUp, ArrowUpRight, ArrowDown } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { compactJourney, createSequence, frameUrl } from "./journeyFrames";
import "./landing-story.css";
gsap.registerPlugin(ScrollTrigger);

const scenes = [
  ["Curiosity","Start with","Curiosity.","Every great creator starts somewhere.",Lightbulb],
  ["Learn","Learn Faster","with AI.","Turn curiosity into real skills with intelligent learning.",Sparkles],
  ["Build","Build Something","Real.","Create websites, mobile apps, dashboards and games.",Code2],
  ["Grow","Grow Beyond","Limits.","Transform knowledge into practical skills and confidence.",TrendingUp],
  ["Launch","Your Future","Starts Here.","Learn. Build. Launch.",ArrowUpRight],
];
const cues = [0,.16,.36,.57,.79];
export default function LandingStory({onOpenPlan,onEnroll}) {
  const root = useRef(null), jump = useRef(null);
  useLayoutEffect(()=>{
    const node=root.current, cards=[...node.querySelectorAll("article")], buttons=[...node.querySelectorAll("nav button")];
    const media=gsap.matchMedia();
    media.add({motion:"(prefers-reduced-motion:no-preference)", reduced:"(prefers-reduced-motion:reduce)", compact:compactJourney},({conditions})=>{
      const sequence=conditions.motion && createSequence(node.querySelector("canvas"), conditions.compact);
      const timeline=gsap.timeline({paused:true});
      const state={progress:0};
      let active=-1;
      const directions=[[-72,0],[80,0],[0,64],[-44,45],[0,14]];
      cards.forEach((card,i)=>{
        const t=cues[i], words=card.querySelectorAll(".word"), description=card.querySelector("p"), icon=card.querySelector(".journey-icon");
        timeline.fromTo(words,{x:directions[i][0],y:directions[i][1],scale:.96,opacity:0},{x:0,y:0,scale:1,opacity:1,stagger:.006,duration:.042,ease:"power3.out"},t);
        timeline.fromTo([icon,description,...card.querySelectorAll(".journey-actions")],{y:18,opacity:0,scale:.95},{y:0,opacity:1,scale:1,duration:.045,stagger:.006},t+.008);
        if(i<4) timeline.to(card,{x:[0,-70,46,0][i],y:[-48,0,-42,-65][i],opacity:0,duration:.04},cues[i+1]-.04);
      });
      function update(p) {
        const time=.062+p*.938;
        timeline.time(time);
        sequence && sequence.seek(1+Math.round(p*239));
        const index=cues.findLastIndex(c=>c<=time);
        if(index===active)return;
        active=index;
        cards.forEach((card,i)=>{card.hidden=i!==index; card.inert=i!==index;});
        buttons.forEach((button,i)=>button.setAttribute("aria-pressed",i===index));
      }
      update(0);
      if (conditions.motion) gsap.fromTo(cards[0].querySelector(".journey-content"),{x:-42,opacity:0},{x:0,opacity:1,duration:.55,ease:"power3.out",clearProps:"transform,opacity"});
      const screen=node.firstElementChild;
      const lenis=conditions.motion && new Lenis({wrapper:window,eventsTarget:screen,autoRaf:false,anchors:false,prevent:el=>!!el.closest('[role="dialog"]')});
      const onTick=lenis && ((time)=>lenis.raf(time*1000));
      if(lenis){
        lenis.on("scroll",ScrollTrigger.update);
        gsap.ticker.add(onTick);
        gsap.ticker.lagSmoothing(0);
      }
      const tween=conditions.motion && gsap.to(state,{progress:1,ease:"none",onUpdate:()=>update(state.progress),scrollTrigger:{trigger:node,start:"top top",end:()=>"+="+(node.offsetHeight-screen.offsetHeight),scrub:true,invalidateOnRefresh:true}});
      jump.current=i=>{
        const p=i===0?0:i===4?1:Math.max(0,(cues[i]+.07-.062)/.938);
        if(tween){const {start,end}=tween.scrollTrigger;lenis.scrollTo(start+(end-start)*p,{duration:.55});}else update(p);
      };
      return ()=>{sequence && sequence.destroy();if(onTick)gsap.ticker.remove(onTick);lenis && lenis.destroy();jump.current=null;};
    });
    return ()=>media.revert();
  },[]);
  function pointer(e,reset=false){
    if(e.pointerType!=="mouse" || !matchMedia("(prefers-reduced-motion:no-preference)").matches)return;
    const box=e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--dx",reset?"0px":((e.clientX-box.left)/box.width-.5)*12+"px");
    e.currentTarget.style.setProperty("--dy",reset?"0px":((e.clientY-box.top)/box.height-.5)*10+"px");
  }
  return <section className="journey" ref={root} aria-label="Your learning journey"><div className="journey-screen" onPointerMove={pointer} onPointerLeave={e=>pointer(e,true)}>
    <div className="journey-art"><picture><source media={compactJourney} srcSet={frameUrl("small",1)}/><img src={frameUrl("wide",1)} fetchPriority="high" alt="A sunlit learning studio with an open book on a yellow desk"/></picture><canvas aria-hidden="true"/></div>
    {scenes.map(([label,line,end,copy,Icon],i)=>{const Heading=i?"h2":"h1";return <article key={label} hidden={i!==0} className={i===1?"right":""}><div className="journey-content">
      <div className="journey-meta"><Icon className="journey-icon" size={20}/> Chapter 0{i+1} / 05</div>
      <Heading>{[line,end].map((row,k)=><span className="line" key={row}>{row.split(" ").map(w=><React.Fragment key={w}><span className="word">{w}</span>{" "}</React.Fragment>)}</span>)}</Heading>
      <p>{copy}</p>{i===4 && <div className="journey-actions"><button onClick={onEnroll}>Enroll in Vibe Coding <ArrowUpRight size={15}/></button><button onClick={onOpenPlan}>View course plan</button></div>}
    </div></article>})}
    <div className="journey-foot"><span><ArrowDown size={14}/> Scroll to explore</span><nav aria-label="Learning journey chapters">{scenes.map(([label],i)=><button key={label} onClick={()=>jump.current?.(i)} aria-label={label}>{label}</button>)}</nav></div>
  </div></section>;
}


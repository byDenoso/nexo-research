'use client';

import {useEffect, useRef, useState, type ReactNode} from 'react';
import type {Locale} from '@/lib/i18n';
import {instrument, type Plate} from './field-motion';
import styles from './FieldStudy.module.css';

// The plate always remains a regular, selectable image. Only the overlay draws.
// Both the full atlas and the individual campaign pages use this same surface.
export function FieldSurface({field,playing=false,children}:{
  field:Plate; playing?:boolean; children:ReactNode;
}){
  const surface=useRef<HTMLDivElement>(null);
  const play=useRef<((enabled:boolean)=>void)|null>(null);
  useEffect(()=>{
    const host=surface.current!;
    const img=host.querySelector('img')!;
    const motion=matchMedia('(prefers-reduced-motion: no-preference)');
    const layer=document.createElement('canvas');
    layer.className=styles.overlay!;
    layer.setAttribute('aria-hidden','true');
    let g:CanvasRenderingContext2D;
    let raf=0,clock=0,previous=0,active=false,visible=true,autoplay=false,hover=false;
    let mx=0,my=0,x=0,y=0,strength=0,h=800;
    let draw:ReturnType<typeof instrument>|undefined;
    let lastMove=0,opacity=0,release=0;
    let finger=false;
    // IntersectionObserver can be a frame behind a finger after a fast scroll.
    function down(e:PointerEvent){
      if(!e.isPrimary){leave();return;}
      clearTimeout(release);
      finger=e.pointerType==='touch';
      if(finger&&motion.matches){
        host.setPointerCapture(e.pointerId);
        visible=true;
      }
      move(e);
    }
    function click(e:MouseEvent){
      // Touch explores the field. Magnification has its own control.
      if(finger&&motion.matches&&e.detail){e.preventDefault();e.stopPropagation();}
    }
    function resize(){
      const rect=img.getBoundingClientRect();
      if(!img.naturalWidth||!rect.width||!rect.height)return false;
      const ratio=img.naturalHeight/img.naturalWidth;
      const width=Math.min(rect.width,rect.height/ratio);
      const pixels=Math.round(width*Math.min(Math.max(1.5,devicePixelRatio),2));
      if(!layer.isConnected)host.append(layer);
      h=1240*ratio;
      layer.style.width=width+'px';layer.style.height=width*ratio+'px';
      if(layer.width!==pixels||layer.height!==Math.round(pixels*ratio)){
        layer.width=pixels;layer.height=Math.round(pixels*ratio);
      }
      return true;
    }
    function hide(){
      cancelAnimationFrame(raf);raf=0;
      host.removeAttribute('data-running');
      layer.remove();
      previous=clock=strength=opacity=0;active=false;
    }
    function request(){
      if(!motion.matches){hide();return;}
      if(!raf&&visible&&!document.hidden&&img.naturalWidth)raf=requestAnimationFrame(paint);
    }
    function paint(now:number){
      raf=0;
      // A preference change can coincide with an already queued frame.
      if(!motion.matches||document.hidden||!visible){hide();return;}
      const wanted=hover||autoplay;
      if(!wanted&&!active){hide();return;}
      if(!active){
        if(!resize())return;
        if(!draw){
          try{
            const ctx=layer.getContext('2d');
            if(!ctx){hide();return;}
            g=ctx;
            draw=instrument(field,g,img,h);
          }catch{hide();return;} // Keep the photograph if pixel extraction is unavailable.
        }
        active=true;
        host.dataset.running='';
        x=mx;y=my;
      }
      const dt=previous?Math.min(.034,(now-previous)/1000):1/60;
      previous=now;clock+=dt;
      strength+=((wanted?1:0)-strength)*(1-Math.exp(-dt*(wanted?12:9)));
      if(!wanted&&strength<.024){hide();return;}
      if(autoplay&&!hover){
        const a=clock*.74-.7;
        const r=field==='desi'?354+210*Math.sin(clock*1.3):333+33*Math.cos(clock*1.6);
        mx=r*Math.cos(a);my=Math.sin(a)*Math.min(r,h*.38);
      }
      const follow=1-Math.exp(-dt*(finger?50:24));
      x+=(mx-x)*follow;y+=(my-y)*follow;
      g.setTransform(layer.width/1240,0,0,layer.height/h,layer.width/2,layer.height/2);
      g.clearRect(-620,-h/2,1240,h);
      g.save();draw!({x,y,dt,time:clock,strength,touch:finger&&hover});g.restore();
      // A spring finishes returning before the original marks take over.
      opacity=wanted?Math.min(1,strength*1.12):Math.min(opacity,strength*3.5);
      layer.style.opacity=String(opacity);
      if(!wanted||autoplay||field==='quadruples'||field==='dusty-giants'||now-lastMove<1900)request();
    }
    function move(e:PointerEvent){
      if(!motion.matches||!visible||e.isPrimary===false||!img.naturalWidth)return;
      if(!active&&!resize())return;
      const rect=layer.getBoundingClientRect();
      if(!rect.width||!rect.height)return;
      mx=((e.clientX-rect.left)/rect.width-.5)*1240;
      my=((e.clientY-rect.top)/rect.height-.5)*h;
      hover=true;lastMove=performance.now();request();
    }
    function leave(){clearTimeout(release);hover=false;if(active)request();else if(!autoplay)hide();}
    function enter(e:PointerEvent){
      if(e.pointerType!=='touch'){clearTimeout(release);finger=false;move(e);}
    }
    function exit(e:PointerEvent){if(e.pointerType!=='touch')leave();}
    function sync(){
      if(!visible||document.hidden||!motion.matches){hover=false;hide();}
      else if(autoplay||hover)request();
    }
    function onResize(){if(active){resize();lastMove=performance.now();request();}}
    function onLoad(){draw=undefined;hide();sync();}
    const size=new ResizeObserver(onResize);size.observe(img);
    const io=new IntersectionObserver(([entry])=>{visible=!!entry?.isIntersecting;sync();});
    io.observe(host);
    play.current=enabled=>{autoplay=enabled;lastMove=performance.now();if(active||enabled)request();};
    host.addEventListener('pointerenter',enter);
    host.addEventListener('pointerdown',down);
    host.addEventListener('click',click,true);
    host.addEventListener('pointermove',move);
    host.addEventListener('pointerleave',exit);
    host.addEventListener('pointercancel',leave);
    host.addEventListener('pointerup',releaseTouch);
    function releaseTouch(e:PointerEvent){
      if(!e.isPrimary||e.pointerType==='mouse')return;
      // Even a short tap must be visible once the finger lifts.
      release=window.setTimeout(leave,210);
    }
    window.addEventListener('blur',leave);
    document.addEventListener('visibilitychange',sync);
    motion.addEventListener('change',sync);
    img.addEventListener('load',onLoad);
    return ()=>{
      play.current=null;hide();size.disconnect();io.disconnect();
      host.removeEventListener('pointerenter',enter);
      host.removeEventListener('pointerdown',down);
      host.removeEventListener('click',click,true);
      clearTimeout(release);
      host.removeEventListener('pointermove',move);
      host.removeEventListener('pointerleave',exit);
      host.removeEventListener('pointercancel',leave);
      host.removeEventListener('pointerup',releaseTouch);
      window.removeEventListener('blur',leave);
      document.removeEventListener('visibilitychange',sync);
      motion.removeEventListener('change',sync);
      img.removeEventListener('load',onLoad);
    };
  },[field]);
  useEffect(()=>{play.current?.(playing);},[playing,field]);

  return <div ref={surface} data-field={field} className={styles.surface}>
    {children}
  </div>;
}

export function usePlayback(){
  const [playing,play]=useState(false);
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    function stop(){if(media.matches)play(false);}
    media.addEventListener('change',stop);
    return ()=>media.removeEventListener('change',stop);
  },[]);
  return [playing,play] as const;
}

export function PlayField({locale,playing,toggle,controls,map=false}:{
  locale:Locale; playing:boolean; toggle:()=>void; controls?:string; map?:boolean;
}){
  const pt=locale==='pt';
  const label=map
    ? playing?(pt?'Parar lupa':'Stop magnifier'):(pt?'Percorrer mapa com lupa':'Scan map with magnifier')
    : playing ? (pt?'Parar animação':'Stop animation') : (pt?'Animar campo':'Play animation');
  return <button type="button" className={styles.play} aria-label={label} title={label} aria-controls={controls}
    onClick={toggle}>
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="12" cy="12" r="9.5"/>
      <path fill="currentColor" stroke="none" d={playing?'M8 8h8v8H8Z':'M9.5 7.5 17 12l-7.5 4.5Z'}/>
    </svg>
    {controls&&<span>{playing?(pt?'Parar':'Stop'):(pt?'Animar':'Play')}</span>}
  </button>;
}

export function FieldPreview({field,locale,children}:{field:Plate;locale:Locale;children:ReactNode}){
  const [playing,play]=usePlayback();
  return <div className={styles.preview}>
    <FieldSurface field={field} playing={playing}>{children}</FieldSurface>
    <PlayField locale={locale} map={field==='map'} playing={playing} toggle={()=>play(p=>!p)}/>
  </div>;
}

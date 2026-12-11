import {useEffect,useRef,useState} from 'react';

// The viewport fallback keeps the existing canvas and its camera on iPhone.
export function useFullscreen<T extends HTMLElement>() {
  const frameRef=useRef<T>(null);
  const [wide,setWide]=useState(false);
  useEffect(()=>{
    if(!wide) return;
    const frame=frameRef.current!;
    const previous=document.activeElement as HTMLElement|null;
    const overflow=document.body.style.overflow;
    document.body.style.overflow='hidden';
    const focusable=()=>Array.from(frame.querySelectorAll<HTMLElement>('canvas[tabindex],button:enabled,input:enabled,a[href]')).filter(node=>node.getClientRects().length);
    focusable()[0]?.focus({preventScroll:true});
    const close=()=>{ if(document.fullscreenElement!==frame) setWide(false); };
    const key=(e:KeyboardEvent)=>{
      if(e.key==='Escape') setWide(false);
      if(e.key!=='Tab') return;
      const list=focusable();
      if(!frame.contains(document.activeElement)||document.activeElement===(e.shiftKey?list[0]:list.at(-1))){
        e.preventDefault();
        (e.shiftKey?list.at(-1):list[0])?.focus();
      }
    };
    document.addEventListener('fullscreenchange',close);
    document.addEventListener('keydown',key);
    return ()=>{
      document.removeEventListener('keydown',key);
      document.removeEventListener('fullscreenchange',close);
      document.body.style.overflow=overflow;
      previous?.focus({preventScroll:true});
    };
  },[wide]);
  const toggleFull=async()=>{
    if(wide){
      if(document.fullscreenElement===frameRef.current) await document.exitFullscreen();
      setWide(false);
    }else{
      setWide(true);
      try {await frameRef.current!.requestFullscreen();} catch { /* Use the fixed viewport. */ }
    }
  };
  return {frameRef,wide,toggleFull};
}

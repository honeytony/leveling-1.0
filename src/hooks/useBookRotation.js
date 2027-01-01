import {useEffect,useRef,useState} from 'react';

export function useBookRotation(){
  const [angles,setAngles]=useState({yaw:0,pitch:0});
  const current=useRef(angles);
  const start=useRef(null);
  const frame=useRef(null);
  useEffect(()=>()=>cancelAnimationFrame(frame.current),[]);

  function update(yaw,pitch){
    current.current={yaw,pitch};
    setAngles(current.current);
  }
  function begin(x,y){
    cancelAnimationFrame(frame.current);
    start.current={x,y,...current.current};
  }
  function move(x,y){
    const origin=start.current;
    if(!origin)return;
    update(origin.yaw+(x-origin.x)*1.2,
      Math.max(-75,Math.min(48,origin.pitch-(y-origin.y)*0.65)));
  }
  function release(){
    if(!start.current)return;
    start.current=null;
    const {yaw,pitch}=current.current;
    const delta=yaw-360*Math.round(yaw/360);
    const time=performance.now();
    function settle(now){
      const remaining=Math.max(0,1-(now-time)/600);
      const factor=remaining**3;
      update(delta*factor,pitch*factor);
      if(remaining>0)frame.current=requestAnimationFrame(settle);
    }
    frame.current=requestAnimationFrame(settle);
  }
  return {...angles,begin,move,release};
}

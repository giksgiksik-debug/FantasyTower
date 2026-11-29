export const MAP_WIDTH=1280, MAP_HEIGHT=714, ROAD_WIDTH=76;
const PAD_COUNT=7, PAD_CLEARANCE=104;
export function createRandom(seed){let s=(Number(seed)>>>0)||1;return()=>{s+=0x6D2B79F5;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function smooth(points,steps=20){const out=[];for(let i=0;i<points.length-1;i++){const p0=points[Math.max(0,i-1)],p1=points[i],p2=points[i+1],p3=points[Math.min(points.length-1,i+2)];for(let k=0;k<steps;k++){const t=k/steps,t2=t*t,t3=t2*t;out.push({x:.5*(2*p1.x+(-p0.x+p2.x)*t+(2*p0.x-5*p1.x+4*p2.x-p3.x)*t2+(-p0.x+3*p1.x-3*p2.x+p3.x)*t3),y:.5*(2*p1.y+(-p0.y+p2.y)*t+(2*p0.y-5*p1.y+4*p2.y-p3.y)*t2+(-p0.y+3*p1.y-3*p2.y+p3.y)*t3)});}}out.push({...points.at(-1)});return out;}
function segDist(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t);}
function cross(a,b,c,d){const o=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0;}
export function validateMap(m){const errors=[];if(m.route.some(p=>p.x<18||p.x>m.width-18||p.y<40||p.y>m.height-40))errors.push('Маршрут выходит за границы');for(let i=0;i<m.route.length-2;i++)for(let j=i+3;j<m.route.length-1;j++)if(cross(m.route[i],m.route[i+1],m.route[j],m.route[j+1])){errors.push('Самопересечение дороги');i=m.route.length;break;}if(m.pads.length!==PAD_COUNT)errors.push('Не удалось разместить 7 площадок');for(const p of m.pads){if(p.x<60||p.x>m.width-60||p.y<70||p.y>m.height-70)errors.push('Площадка вне карты');if(Math.min(...m.route.slice(0,-1).map((a,i)=>segDist(p,a,m.route[i+1])))<78)errors.push('Площадка слишком близко к дороге');}for(let i=0;i<m.pads.length;i++)for(let j=i+1;j<m.pads.length;j++)if(dist(m.pads[i],m.pads[j])<118)errors.push('Площадки пересекаются');return{valid:errors.length===0,errors:[...new Set(errors)]};}
export function generateMap(seed=1){const rnd=createRandom(seed),w=MAP_WIDTH,h=MAP_HEIGHT;const controls=[{x:18,y:100+rnd()*500}];let py=controls[0].y;for(let i=1;i<9;i++){const y=Math.max(90,Math.min(h-90,py+(rnd()-.5)*280));controls.push({x:18+(w-36)*i/9,y});py=y;}controls.push({x:w-18,y:357+(rnd()-.5)*180});const route=smooth(controls);const pads=[];
for(let n=0;n<PAD_COUNT;n++){
 const target=Math.floor(route.length*(n+1)/(PAD_COUNT+1));
 let chosen=null;
 for(let radius=94;radius<=156&&!chosen;radius+=8){
  for(let offset=-24;offset<=24&&!chosen;offset+=4){
   const i=Math.max(3,Math.min(route.length-4,target+offset));
   const a=route[i-1],b=route[i+1],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;
   for(const side of (n%2?[1,-1]:[-1,1])){
    const p={x:route[i].x-dy/len*radius*side,y:route[i].y+dx/len*radius*side};
    if(p.x<70||p.x>w-70||p.y<78||p.y>h-78)continue;
    if(pads.some(q=>dist(q,p)<116))continue;
    if(Math.min(...route.slice(0,-1).map((q,k)=>segDist(p,q,route[k+1])))<88)continue;
    chosen={x:Math.round(p.x),y:Math.round(p.y)};break;
   }
  }
 }
 if(chosen)pads.push(chosen);
}
const decorations=[];for(let i=0;i<260;i++){const p={x:20+rnd()*(w-40),y:20+rnd()*(h-40)};if(Math.min(...route.filter((_,k)=>k%5===0).map(q=>dist(p,q)))<75||pads.some(q=>dist(p,q)<72))continue;const r=rnd();decorations.push({...p,type:r<.55?'tree':r<.82?'bush':'rock',scale:.6+rnd()*.8});}
const map={seed:Number(seed)>>>0,width:w,height:h,controls,route,pads,decorations,roadWidth:ROAD_WIDTH};map.validation=validateMap(map);return map;}

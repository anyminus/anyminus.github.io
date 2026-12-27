// Velocity waves travel from the bow to each fixed end and back.
// https://www.dsprelated.com/freebooks/pasp/Bowed_Strings.html
// Six weighted hair contacts share a transverse waveguide and a torsion mode. The friction curve and losses are
// empirical. Temperature is represented by a dimensionless memory of slip.
export function bowedString(out,rate,hz,beta,pressure,speed,impedance,tilt,stopped,twistRatio=4.3){
  const period=rate/hz;
  const line=delay=>{
    const d=Math.max(1,delay),n=Math.floor(d),frac=d-n;
    const data=new Float64Array(n+1);
    let i=0;
    return value=>{
      const next=(i+1)%data.length;
      const y=data[next]*(1-frac)+data[i]*frac;
      data[i]=value;i=next;
      return y;
    };
  };
  const b=Math.min(.38,Math.max(.035,beta));
  // Compensate for the group delay of both loss filters and one time step.
  const nutLoss=stopped ? .17:.09,bridgeLoss=.14;
  const bridge=line(period*b-1-bridgeLoss/(1-bridgeLoss));
  const nut=line(period*(1-b)-1-nutLoss/(1-nutLoss));
  const slope=(3.25/(.65+pressure*.5))*(impedance/.199)**.36;
  // Reduced-order approximation of Mansour et al., part 2, sections 2–3.
  // Local compliance and slip history differ across the hair ribbon.
  const heat=new Float64Array(6),flex=new Float64Array(6);
  const load=Array.from({length:6},(_,j)=>Math.exp((j-2.5)*tilt*.016));
  const sum=load.reduce((a,b)=>a+b);
  const weight=load.map(x=>x/sum);
  const theta=2*Math.PI*Math.min(rate*.4,hz*twistRatio)/rate;
  const decay=Math.exp(-theta/24),cs=decay*Math.cos(theta),sn=decay*Math.sin(theta);
  const modes=[251,385,448,540].map(f=>{
    const w=2*Math.PI*f/rate,r=Math.exp(-w/90);
    return {c:r*Math.cos(w),s:r*Math.sin(w),x:0,y:0,k:1-r};
  });
  let torsion=0,angle=0,displacement=0,left=0,right=0,dc=0,peak=0,energy=0;
  for(let i=0;i<out.length;i++){
    const t=i/rate;
    const v=speed*(1-Math.exp(-t/.009))*(1+.022*Math.sin(29*t)+.014*Math.sin(47*t));
    const relative=v-left-right-torsion;
    let dv=0;
    for(let j=0;j<6;j++){
      const slip=relative-flex[j];
      const threshold=.75+Math.abs(slip)*slope*(1+.16*heat[j]+.002*tilt+.026*(j-2.5));
      const force=slip*Math.min(.999,1/(threshold*threshold*threshold*threshold));
      heat[j]+=(Math.min(1,Math.abs(slip*force)*24)-heat[j])*(34+2*j)/rate;
      flex[j]+=(force*.043-flex[j])*(5100+450*j)/rate;
      dv+=force*weight[j];
    }
    const next=cs*torsion-sn*angle+.012*dv;
    angle=sn*torsion+cs*angle;
    torsion=next;
    const a=bridge(left+dv),z=nut(right+dv);
    let response=0;
    for(const mode of modes){
      const x=mode.c*mode.x-mode.s*mode.y+mode.k*a;
      mode.y=mode.s*mode.x+mode.c*mode.y;
      mode.x=x;
      response+=x;
    }
    right=right*bridgeLoss-a*(1-bridgeLoss)*.992+.008*response;
    left=left*nutLoss-z*(1-nutLoss)*(stopped ? .987:.995);
    dc+=(a-dc)*360/rate;
    displacement=.997*displacement+a-dc;
    const y=displacement*hz*6.28/rate+.14*(a-dc)+.37*response;
    out[i]=y;peak=Math.max(peak,Math.abs(y));energy+=y*y;
  }
  const scale=Math.min(.55/Math.sqrt(energy/out.length+1e-10),2.6/(peak+1e-8));
  for(let i=0;i<out.length;i++)out[i]*=scale;
}

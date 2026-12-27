// Velocity waves travel from the bow to each end and back.
// https://www.dsprelated.com/freebooks/pasp/Bowed_Strings.html
// Reduced model after Mansour, Woodhouse & Scavone (2016), part 2,
// §§2.2–2.4, 3.1. https://doi.org/10.3813/AAA.919026
// The mode projections, friction, losses and six contact weights are
// empirical. Slip memory is dimensionless, not a rosin temperature.
export function bowedString(out,rate,hz,beta,pressure,speed,impedance,tilt,stopped,twistRatio=4.3){
  const period=rate/hz;
  const line=delay=>{
    const d=Math.max(1,delay),n=Math.floor(d),frac=d-n;
    const data=new Float64Array(n+1);
    let i=0;
    return value=>{
      const next=i===n ? 0:i+1;
      const y=data[next]*(1-frac)+data[i]*frac;
      data[i]=value;i=next;
      return y;
    };
  };
  // Reserve enough samples to resolve slip at very short bridge delays.
  const b=Math.min(.38,Math.max(.035,4.4/period,beta));
  // Compensate for the group delay of both loss filters and one time step.
  const nutLoss=stopped ? .17:.09,bridgeLoss=.14;
  const near=period*b-1-bridgeLoss/(1-bridgeLoss);
  const far=period*(1-b)-1-nutLoss/(1-nutLoss);
  const bridge=line(near),nut=line(far);
  const normalBridge=line(near),normalNut=line(far);
  // Midpoint bowing gives two identical returns. Use the paper's cello
  // hair values (Table I) as proxies, with loss set at the fundamental.
  const hair=line(rate/(2*75)-1),hairLoss=Math.exp(-Math.PI/40);
  const share=.79/(.79+impedance);
  // The ideal velocity swing is speed/b. Widen the empirical sticking
  // range near the bridge to avoid repeated slips on lightly loaded strokes.
  const slope=3.25*(impedance/.199)**.36*Math.min(1,b*Math.min(1.65,8*b)/speed);
  const heat=new Float64Array(6),flex=new Float64Array(6);
  const load=Array.from({length:6},(_,j)=>Math.exp((j-2.5)*tilt*.016));
  const sum=load.reduce((a,b)=>a+b);
  const weight=load.map(x=>x/sum);
  const theta=2*Math.PI*Math.min(rate*.4,hz*twistRatio)/rate;
  const decay=Math.exp(-theta/24),cs=decay*Math.cos(theta),sn=decay*Math.sin(theta);
  const modes=[[251,.58],[385,-.46],[448,.35],[540,-.55]].map(([f,p])=>{
    const w=2*Math.PI*f/rate,r=Math.exp(-w/90);
    return {c:r*Math.cos(w),s:r*Math.sin(w),x:0,y:0,k:1-r,p};
  });
  let torsion=0,angle=0,displacement=0,left=0,right=0,dc=0,peak=0,energy=0;
  let up=0,down=0,ribbon=0;
  // Scale both the DC blocker and leaky integrator with the period so
  // the top octave has no outsized pulse from the initial displacement.
  const highpass=1.65/period,leak=1-.6/period;
  const attack=Math.exp(-1/(.004*rate));
  let fade=1;
  for(let i=-Math.ceil(period*3);i<out.length;i++){
    const t=i/rate;
    const v=speed*(1+.022*Math.sin(29*t)+.014*Math.sin(47*t));
    // Match normal velocities at the bow and apply the reaction to the
    // ribbon. The fluctuating normal force varies friction (eqs. 3–5).
    const normal=up+down;
    const change=(2*ribbon-normal)*share;
    ribbon=-hairLoss*hair(normal+change-ribbon);
    const forceSlope=slope/(.65+.5*Math.max(0,pressure+2*impedance*change));
    const relative=v-left-right-torsion;
    let dv=0;
    for(let j=0;j<6;j++){
      const slip=relative-flex[j];
      const threshold=.75+Math.abs(slip)*forceSlope*(1+.16*heat[j]+.002*tilt+.026*(j-2.5));
      const force=slip*Math.min(.999,1/(threshold*threshold*threshold*threshold));
      heat[j]+=(Math.min(1,Math.abs(slip*force)*24)-heat[j])*(34+2*j)/rate;
      flex[j]+=(force*.043-flex[j])*(5100+450*j)/rate;
      dv+=force*weight[j];
    }
    const next=cs*torsion-sn*angle+.012*dv;
    angle=sn*torsion+cs*angle;
    torsion=next;
    // Prime the two outgoing waves in Helmholtz motion before release
    // to the friction solver, avoiding false starts on upper harmonics.
    const phase=i/period+4.5;
    const a=bridge(i<0 ? (phase%1-.5)*speed/b:left+dv);
    const z=nut(i<0 ? (.5-(phase-b)%1)*speed/b:right+dv);
    const h=normalBridge(up+change),g=normalNut(down+change);
    // A body mode is excited by both directions and returns motion to
    // both, with the same signed projection p on the normal axis.
    let response=0,vertical=0;
    for(const mode of modes){
      const x=mode.c*mode.x-mode.s*mode.y+mode.k*(a+mode.p*h);
      mode.y=mode.s*mode.x+mode.c*mode.y;
      mode.x=x;
      response+=x;
      vertical+=x*mode.p;
    }
    right=right*bridgeLoss-a*(1-bridgeLoss)*.992+.008*response;
    left=left*nutLoss-z*(1-nutLoss)*(stopped ? .987:.995);
    down=down*bridgeLoss-h*(1-bridgeLoss)*.992+.008*vertical;
    up=up*nutLoss-g*(1-nutLoss)*(stopped ? .987:.995);
    dc+=(a-dc)*highpass;
    displacement=leak*displacement+a-dc;
    if(i<0)continue;
    const y=(displacement*hz*6.28/rate+.14*(a-dc)+.37*response+.18*h)*(1-fade);
    fade*=attack;
    out[i]=y;peak=Math.max(peak,Math.abs(y));energy+=y*y;
  }
  const scale=Math.min(.55/Math.sqrt(energy/out.length+1e-10),2.6/(peak+1e-8));
  for(let i=0;i<out.length;i++)out[i]*=scale;
}

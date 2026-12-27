// Velocity waves travel from the bow to each fixed end and back.
// https://www.dsprelated.com/freebooks/pasp/Bowed_Strings.html
// Single contact, transverse motion. The friction curve and losses are
// empirical. Temperature is represented by a dimensionless memory of slip.
export function bowedString(out,rate,hz,beta,pressure,speed,impedance,tilt,stopped){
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
  let displacement=0,left=0,right=0,heat=0,dc=0,peak=0,energy=0;
  for(let i=0;i<out.length;i++){
    const t=i/rate;
    const v=speed*(1-Math.exp(-t/.009))*(1+.022*Math.sin(29*t)+.014*Math.sin(47*t));
    const slip=v-left-right;
    const grip=Math.min(.999,1/(.76+Math.abs(slip)*slope*(1+.11*heat+.002*tilt))**4);
    const dv=slip*grip;
    heat+=(Math.min(1,Math.abs(slip*dv)*20)-heat)*35/rate;
    const a=bridge(left+dv),z=nut(right+dv);
    right=right*bridgeLoss-a*(1-bridgeLoss)*.992;
    left=left*nutLoss-z*(1-nutLoss)*(stopped ? .987:.995);
    dc+=(a-dc)*360/rate;
    displacement=.997*displacement+a-dc;
    const y=displacement*hz*6.28/rate+.09*(a-dc);
    out[i]=y;peak=Math.max(peak,Math.abs(y));energy+=y*y;
  }
  const scale=Math.min(.55/Math.sqrt(energy/out.length+1e-10),2.6/(peak+1e-8));
  for(let i=0;i<out.length;i++)out[i]*=scale;
}

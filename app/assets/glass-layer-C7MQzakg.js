import{r as De,j as Be}from"./main-DqNiMKip.js";import"./index-BCTo0-EU.js";const us=["TopLeft","TopRight","BottomRight","BottomLeft"];function ds(o,e,c){const u=o.borderRadius;if(u&&!u.includes("%")&&!u.includes(" ")&&!u.includes("/"))return Math.min(parseFloat(u)||0,e/2,c/2);const l=o.borderTopLeftRadius;return!l.includes("%")&&!l.includes(" ")&&l===o.borderTopRightRadius&&l===o.borderBottomRightRadius&&l===o.borderBottomLeftRadius?Math.min(parseFloat(l)||0,e/2,c/2):us.map(d=>{const[w="0",g=w]=o[`border${d}Radius`].split(" ");return{x:Math.max(0,po(w,e)),y:Math.max(0,po(g,c))}})}const as=o=>typeof o=="number"?o>0:o.some(e=>e.x>0&&e.y>0),fs=(o,e)=>typeof o=="number"?Math.max(0,o-e):o.map(c=>({x:Math.max(0,c.x-e),y:Math.max(0,c.y-e)})),jo=o=>!!o&&o!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(o)&&!/\/\s*0\)$/.test(o);function Ht(o,e){const c=[];let u=0,l=0;for(let d=0;d<o.length;d++){const w=o[d];w==="("?u++:w===")"?u--:w===e&&u===0&&(c.push(o.slice(l,d)),l=d+1)}return c.push(o.slice(l)),c.map(d=>d.trim()).filter(Boolean)}const po=(o,e)=>o.endsWith("%")?e*parseFloat(o)/100:parseFloat(o)||0;function Bo(o,e){if(!o)return e/2;const c=/^calc\(([-\d.]+)% ([+-]) ([\d.]+)px\)$/.exec(o);return c?e*Number(c[1])/100+(c[2]==="-"?-1:1)*Number(c[3]):/^-?[\d.]/.test(o)?po(o,e):o==="left"||o==="top"?0:o==="right"||o==="bottom"?e:e/2}function va(o,e,c){let[u,l,d,w]=Ht(o," ");return w?[u==="right"?e-Bo(l,e):Bo(l,e),d==="bottom"?c-Bo(w,c):Bo(w,c)]:((u==="top"||u==="bottom"||l==="left"||l==="right")&&([u,l]=[l,u]),[Bo(u,e),Bo(l,c)])}const _a=new WeakMap;function Fo(o,e=""){const c=_a.get(o);if(c&&c.key===e)return c.ok;let u=!1;try{const l=document.createElement("canvas");l.width=l.height=1;const d=l.getContext("2d",{willReadFrequently:!0});d&&(d.drawImage(o,0,0,1,1),d.getImageData(0,0,1,1),u=!0)}catch{}return _a.set(o,{key:e,ok:u}),u}const ha=new WeakMap;function ya(o,e){if(o.complete)return o.naturalWidth>0;if(!e)return!1;let c=ha.get(o);if(!c){const u=c=new Set;ha.set(o,u),o.addEventListener("load",()=>{ha.delete(o),u.forEach(l=>l())},{once:!0})}return c.add(e),!1}const ms=o=>{try{const e=new URL(o,location.href);return e.protocol==="data:"||e.protocol==="blob:"||e.origin===location.origin}catch{return!1}},sa=new Map;function ss(o){let e=sa.get(o);return e||(sa.size>200&&sa.clear(),e=new Image,ms(o)||(e.crossOrigin="anonymous"),e.decoding="async",e.src=o,sa.set(o,e)),e}function Wa(o,e,c,u,l,d,w){const g=w.objectFit;let k=l.w,S=l.h;if(g!=="fill"){const A=Math.min(l.w/c,l.h/u),U=g==="cover"?Math.max(l.w/c,l.h/u):g==="none"?1:g==="scale-down"?Math.min(1,A):A;k=c*U,S=u*U}const[m,v]=va(w.objectPosition,l.w-k,l.h-S),R=as(d)||k>l.w+.5||S>l.h+.5;R&&(o.save(),o.beginPath(),o.roundRect(l.x,l.y,l.w,l.h,d),o.clip()),o.drawImage(e,l.x+m,l.y+v,k,S),R&&o.restore()}const $a=new WeakMap;let Ga=!1;function ps(o,e,c,u,l,d){if(Ga)return;const w=`${c}|${d}|${Math.round(u.w)}x${Math.round(u.h)}`;let g=$a.get(e);if(!g||g.key!==w){const k=e.cloneNode(!0),S=[e,...e.querySelectorAll("*")],m=[k,...k.querySelectorAll("*")];S.forEach((R,A)=>{const U=getComputedStyle(R),j=m[A];j.removeAttribute("class"),j.style.fill=U.fill,j.style.stroke=U.stroke,j.style.animation="none"}),k.setAttribute("xmlns","http://www.w3.org/2000/svg"),k.setAttribute("width",String(u.w)),k.setAttribute("height",String(u.h)),k.style.color=c;const v=new Image;v.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(k))}`,g={key:w,image:v},$a.set(e,g)}ya(g.image,l)&&(Fo(g.image)?o.drawImage(g.image,u.x,u.y,u.w,u.h):Ga=!0)}function Ha(o,e){const c=[];for(const u of o){const l=Ht(u," "),d=[];for(;l.length&&/^-?[\d.]+(%|px)$/.test(l[l.length-1]);)d.unshift(l.pop());if(!l.length)continue;const w=l.join(" ").replace(/currentcolor/gi,e);d.length||c.push({color:w,at:null,px:!1});for(const g of d)c.push({color:w,at:parseFloat(g),px:g.endsWith("px")})}return c.length>1?c:null}function ns(o,e){var U;const c=/^url\((['"]?)(.*)\1\)$/.exec(o);if(c)return{kind:"url",src:c[2]};const u=/^(repeating-)?(linear|radial)-gradient\(([\s\S]*)\)$/.exec(o);if(!u)return null;const l=!!u[1],d=Ht(u[3],","),w=d[0]??"",g=w.replace(/\bin\s+[\w-]+(\s+\w+\s+hue)?/i,"").trim(),k=g===""&&w!=="";if(u[2]==="linear"){let j=Math.PI,de="",fe=k;if(/^to\s/.test(g)){const X=/top/.test(g)?"t":/bottom/.test(g)?"b":"",ye=/left/.test(g)?"l":/right/.test(g)?"r":"";X&&ye?de=X+ye:j={t:0,r:Math.PI/2,b:Math.PI,l:Math.PI*1.5}[X||ye]??Math.PI,fe=!0}else if(/^-?[\d.]+(deg|grad|rad|turn)$/.test(g)){const X=parseFloat(g);j=g.endsWith("turn")?X*Math.PI*2:g.endsWith("grad")?X*Math.PI/200:g.endsWith("rad")?X:X*Math.PI/180,fe=!0}const T=Ha(fe?d.slice(1):d,e);return T&&{kind:"linear",repeating:l,stops:T,angle:j,corner:de}}const S=k||/^(circle|ellipse|closest-|farthest-|at\s|-?[\d.]+(px|%))/.test(g),[m="",v="center"]=S?g.split(/\s*\bat\s+/):[],R=m.match(/-?[\d.]+(px|%)/g)??[],A=Ha(S?d.slice(1):d,e);return A&&{kind:"radial",repeating:l,stops:A,circle:/circle/.test(m)||R.length===1,extent:((U=/(closest|farthest)-(side|corner)/.exec(m))==null?void 0:U[0])??"farthest-corner",size:R,at:v}}const na=new Map;function gs(o){const e=o.backgroundImage,c=/currentcolor/i.test(e)?`${e}|${o.color}`:e;let u=na.get(c);return u||(na.size>300&&na.clear(),u=Ht(e,",").map(l=>ns(l,o.color)),na.set(c,u)),u}function Ya(o){const e=/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(o);if(e)return`rgba(${e[1]}, ${e[2]}, ${e[3]}, 0)`;const c=/^([a-z-]+\([^/)]+?)\s*(\/[^)]*)?\)$/.exec(o);return c?`${c[1]} / 0)`:o}function ja(o,e,c,u=1){const l=o.map(m=>m.at===null?null:m.px?m.at/Math.max(e,1e-6):m.at/100);l[0]===null&&(l[0]=0),l[l.length-1]===null&&(l[l.length-1]=1);for(let m=1;m<l.length;m++){if(l[m]===null){let v=m;for(;l[v]===null;)v++;const R=l[m-1],A=Math.max(l[v],R);for(let U=m;U<v;U++)l[U]=R+(A-R)*(U-m+1)/(v-m+1)}l[m]=Math.max(l[m],l[m-1])}let d=[];o.forEach((m,v)=>{const R=l[v],A=o[v-1],U=o[v+1],j=!jo(m.color),de=j&&!!A&&jo(A.color),fe=j&&!!U&&jo(U.color);de&&d.push([R,Ya(A.color)]),fe&&d.push([R,Ya(U.color)]),!de&&!fe&&d.push([R,m.color])});let w=d[0][0],g=d[d.length-1][0];const k=g-w;if(c&&k>1e-4){const m=Math.floor(-w/k),v=Math.ceil((u-w)/k)-m;if(v>200)return null;const R=d;d=[];for(let A=m;A<m+v;A++)for(const[U,j]of R)d.push([U+A*k,j]);w+=m*k,g=w+v*k}const S=Math.max(g-w,.02/Math.max(e,1e-6));return{from:w,to:w+S,stops:d.map(([m,v])=>[Math.min(1,Math.max(0,(m-w)/S)),v])}}function rs(o,e,c,u){if(e.kind==="linear"){let U=e.angle;if(e.corner){const pe=Math.atan2(u,c);U={tr:pe,br:Math.PI-pe,bl:Math.PI+pe,tl:-pe}[e.corner]??pe}const j=Math.sin(U),de=Math.cos(U),fe=Math.abs(c*j)+Math.abs(u*de),T=ja(e.stops,fe,e.repeating);if(!T)return;const X=pe=>c/2+j*fe*(pe-.5),ye=pe=>u/2-de*fe*(pe-.5),b=o.createLinearGradient(X(T.from),ye(T.from),X(T.to),ye(T.to));for(const[pe,Fe]of T.stops)b.addColorStop(pe,Fe);o.fillStyle=b,o.fillRect(0,0,c,u);return}const[l,d]=va(e.at,c,u),w=[Math.abs(l),Math.abs(c-l)],g=[Math.abs(d),Math.abs(u-d)],k=e.extent.startsWith("closest")?Math.min:Math.max;let S=k(...w),m=k(...g);if(e.size.length?(S=po(e.size[0],c),m=e.size[1]?po(e.size[1],u):S):e.circle?S=m=e.extent.endsWith("corner")?Math.hypot(S,m):k(S,m):e.extent.endsWith("corner")&&(S*=Math.SQRT2,m*=Math.SQRT2),S<.01||m<.01)return;const v=ja(e.stops,S,e.repeating,Math.hypot(Math.max(...w)/S,Math.max(...g)/m));if(!v)return;const R=Math.max(0,S*v.from),A=o.createRadialGradient(0,0,R,0,0,Math.max(S*v.to,R+.001));for(const[U,j]of v.stops)A.addColorStop(U,j);o.save(),o.translate(l,d),o.scale(1,m/S),o.fillStyle=A,o.fillRect(-l,-d*S/m,c,u*S/m),o.restore()}function xs(o,e,c,u,l){const d=gs(e),w=Ht(e.backgroundSize,","),g=Ht(e.backgroundPosition,","),k=Ht(e.backgroundRepeat,",");for(let S=d.length-1;S>=0;S--){const m=d[S];if(!m)continue;let v=null,R=c.w,A=c.h;if(m.kind==="url"){if(v=ss(m.src),!ya(v,l)||!Fo(v))continue;R=v.naturalWidth,A=v.naturalHeight}const U=w[S%w.length]??"auto";if(U==="cover"||U==="contain"){const O=(U==="cover"?Math.max:Math.min)(c.w/R,c.h/A);R*=O,A*=O}else{const[O="auto",C="auto"]=Ht(U," "),V=R/A;O!=="auto"&&(R=po(O,c.w)),C!=="auto"&&(A=po(C,c.h)),v&&O!=="auto"&&C==="auto"&&(A=R/V),v&&O==="auto"&&C!=="auto"&&(R=A*V)}if(!(R>=.5&&A>=.5))continue;const[j,de]=va(g[S%g.length]??"0% 0%",c.w-R,c.h-A),fe=k[S%k.length]??"repeat",[T,X=T]=fe.split(" "),ye=fe!=="repeat-y"&&T!=="no-repeat",b=fe!=="repeat-x"&&X!=="no-repeat",pe=c.x+j,Fe=c.y+de,Ae=ye?Math.floor((u.x-pe)/R):0,ce=ye?Math.floor((u.x+u.w-pe-.01)/R):0,Ge=b?Math.floor((u.y-Fe)/A):0,ge=b?Math.floor((u.y+u.h-Fe-.01)/A):0;if(!((ce-Ae+1)*(ge-Ge+1)>400))try{for(let O=Ge;O<=ge;O++)for(let C=Ae;C<=ce;C++)o.save(),o.translate(pe+C*R,Fe+O*A),v?o.drawImage(v,0,0,R,A):rs(o,m,R,A),o.restore()}catch{o.restore()}}}function ws(o,e,c,u,l,d,w,g){const k=e.textContent??"";let S=k.replace(/\s+/g," ").trim();if(!S)return;g.selectNodeContents(e);const m=[...g.getClientRects()].filter(X=>X.width>.5);if(!m.some(w))return;const v=c.textTransform;v==="uppercase"?S=S.toLocaleUpperCase(d):v==="lowercase"?S=S.toLocaleLowerCase(d):v==="capitalize"&&(S=S.replace(/(^|\s)(\S)/g,(X,ye,b)=>ye+b.toUpperCase()));const R=c.direction==="rtl";o.font=`${c.fontStyle} ${c.fontWeight} ${c.fontSize} ${c.fontFamily}`,"letterSpacing"in o&&(o.letterSpacing=c.letterSpacing==="normal"?"0px":c.letterSpacing),o.direction=R?"rtl":"ltr",o.textAlign="left",o.fillStyle=c.color,o.textBaseline="alphabetic";const A=o.measureText("Hgİş"),U=A.fontBoundingBoxAscent,j=A.fontBoundingBoxDescent,de=o.measureText(" ").width,fe=S.split(" ");let T=0;m.forEach((X,ye)=>{let b="";if(ye===m.length-1)b=fe.slice(T).join(" ");else for(;T<fe.length;){const Ae=b?`${b} ${fe[T]}`:fe[T];if(b&&o.measureText(Ae).width>X.width+1)break;b=Ae,T++}if(!b||!w(X))return;const pe=ye===0&&!R&&/^\s/.test(k)&&X.width-o.measureText(b).width>de*.5?de:0,Fe=X.top-l+(X.height-(U+j))/2+U;o.fillText(b,X.left-u+pe,Fe)})}let Gt;function bs(o,e,c,u){const l=o.getTransform(),d=l.a,w=l.d,g=Math.max(0,Math.floor(e.x*d+l.e)),k=Math.max(0,Math.floor(e.y*w+l.f)),S=Math.min(o.canvas.width,Math.ceil((e.x+e.w)*d+l.e))-g,m=Math.min(o.canvas.height,Math.ceil((e.y+e.h)*w+l.f))-k;if(S<1||m<1)return;const v=Math.ceil(u*d*3);Gt??(Gt=document.createElement("canvas")),Gt.width=S+2*v,Gt.height=m+2*v;const R=Gt.getContext("2d");R&&(R.imageSmoothingEnabled=!1,R.drawImage(o.canvas,g,k,S,m,v,v,S,m),R.drawImage(Gt,v,v,1,m,0,v,v,m),R.drawImage(Gt,v+S-1,v,1,m,v+S,v,v,m),R.drawImage(Gt,0,v,S+2*v,1,0,0,S+2*v,v),R.drawImage(Gt,0,v+m-1,S+2*v,1,0,v+m,S+2*v,v),o.save(),o.beginPath(),o.roundRect(e.x,e.y,e.w,e.h,c),o.clip(),o.setTransform(1,0,0,1,0,0),o.globalAlpha=1,o.clearRect(g,k,S,m),o.filter=`blur(${u*d}px)`,o.drawImage(Gt,g-v,k-v),o.restore())}function vs(o,e){const c=o.maskImage||o.webkitMaskImage;if(!c||c==="none"||!c.includes("gradient(")||Ht(c,",").length!==1)return null;const u=o.maskSize||"auto",l=o.maskPosition||"0% 0%";if(u!=="auto"&&u!=="auto auto"||!/^(0%|0px) (0%|0px)$/.test(l))return null;const w=/gradient\(\s*(to\s+(left|right)\s*,|(90|270|-90)deg)/.test(c)?e.w:e.h,g=c.replace(/calc\(\s*(-?[\d.]+)%\s*([+-])\s*([\d.]+)px\s*\)/g,(S,m,v,R)=>`${w*Number(m)/100+(v==="-"?-1:1)*Number(R)}px`);if(g.includes("calc("))return null;const k=ns(g,o.color);return k&&k.kind!=="url"?k:null}const ua=[];let $o=0;function ys(o,e,c,u){const l=o.getTransform(),d=Math.max(0,Math.floor(e.x*l.a+l.e)),w=Math.max(0,Math.floor(e.y*l.d+l.f)),g=Math.min(o.canvas.width,Math.ceil((e.x+e.w)*l.a+l.e))-d,k=Math.min(o.canvas.height,Math.ceil((e.y+e.h)*l.d+l.f))-w;if(g<1||k<1)return;const S=ua[$o]??(ua[$o]=[document.createElement("canvas"),document.createElement("canvas")]),m=S.map(A=>(A.width=g,A.height=k,A.getContext("2d"))),[v,R]=m;if(!v||!R)return void u();v.drawImage(o.canvas,d,w,g,k,0,0,g,k),o.save(),o.beginPath(),o.rect(e.x,e.y,e.w,e.h),o.clip(),$o++;try{u()}finally{$o--,o.restore()}R.drawImage(o.canvas,d,w,g,k,0,0,g,k);try{for(const[A,U]of[[v,"destination-out"],[R,"destination-in"]])A.globalCompositeOperation=U,A.setTransform(l.a,0,0,l.d,l.e-d+e.x*l.a,l.f-w+e.y*l.d),rs(A,c,e.w,e.h),A.setTransform(1,0,0,1,0,0),A.globalCompositeOperation="source-over"}catch{return}o.save(),o.setTransform(1,0,0,1,0,0),o.globalAlpha=1,o.filter="none",o.clearRect(d,w,g,k),o.drawImage(S[0],d,w),o.globalCompositeOperation="lighter",o.drawImage(S[1],d,w),o.restore()}function Ms(o,e){const c=o.position!=="static",u=(c||e)&&o.zIndex!=="auto"&&parseInt(o.zIndex,10)||0;return u?[u<0?0:3,u]:[c||o.opacity!=="1"||o.transform!=="none"||o.filter!=="none"||o.isolation==="isolate"||(o.backdropFilter||"none")!=="none"?2:1,0]}function Ss(o,e){if(!o||o==="none")return null;const c=/^path\((?:[a-z-]+\s*,\s*)?["'](.*)["']\)$/s.exec(o);if(c){const j=new Path2D;return j.addPath(new Path2D(c[1]),new DOMMatrix().translate(e.x,e.y)),j}const u=/^inset\((.*)\)$/s.exec(o);if(!u)return null;const[l,d=""]=u[1].split(/\s+round\s+/),w=(j,de)=>j.endsWith("%")?parseFloat(j)/100*de:parseFloat(j)||0,g=l.trim().split(/\s+/),k=w(g[0],e.h),S=w(g[1]??g[0],e.w),m=w(g[2]??g[0],e.h),v=w(g[3]??g[1]??g[0],e.w),R=Math.max(0,e.w-v-S),A=Math.max(0,e.h-k-m),U=new Path2D;return U.roundRect(e.x+v,e.y+k,R,A,Math.min(d?w(d.trim().split(/\s+/)[0],Math.min(R,A)):0,R/2,A/2)),U}const Es=["Top","Right","Bottom","Left"],Co=(o,e)=>[2*o[0]-e[0],2*o[1]-e[1]],qa=o=>o.width<=0||o.height<=0||o.width<=1&&o.height<=1;let Go;function Rs(o){if((Go==null?void 0:Go.of)===o)return Go.is;let e;try{e=Intl.getCanonicalLocales(o)[0]}catch{}return Go={of:o,is:e},e}function is(o,e,c){const{origin:u,region:l,pinnedIn:d,skip:w,onStale:g,cacheKey:k=document.documentElement.className,found:S}=c,m=u.left,v=u.top,R=[],A=T=>!l||T.right>l.left&&T.left<l.right&&T.bottom>l.top&&T.top<l.bottom,U=Rs(document.documentElement.lang),j=document.createRange(),de=(T,X,ye=!1,b=getComputedStyle(T),pe)=>{if(w!=null&&w(T))return;const Fe=b.display;if(Fe==="none"||b.visibility==="hidden")return;const Ae=X*Number(b.opacity);if(Ae<.01)return;const ce=ye||T===e?"":b.position;if(ce==="fixed"||ce==="sticky"){R.push({element:T,opacity:X}),S==null||S.pinned.push(T);return}const Ge=()=>{const V=/flex|grid/.test(Fe),J=[];if(b.contentVisibility==="hidden")return;const Ce=T instanceof HTMLDetailsElement&&!T.open?T.querySelector(":scope > summary"):void 0;for(const I of T.childNodes){if(Ce!==void 0&&I!==Ce)continue;if(!(I instanceof Element)){J.push({node:I,childStyle:null,layer:1,z:0});continue}const W=getComputedStyle(I);let ze;const _e=W.position;if(_e!=="fixed"&&_e!=="sticky"&&W.display!=="contents"&&(ze=I.getBoundingClientRect(),qa(ze)||!A(ze)))continue;const[ft,ie]=Ms(W,V);J.push({node:I,childStyle:W,layer:ft,z:ie,rect:ze})}J.sort((I,W)=>I.layer-W.layer||I.z-W.z);for(const{node:I,childStyle:W,rect:ze}of J)W?de(I,Ae,!1,W,ze):I.nodeType===Node.TEXT_NODE&&(o.globalAlpha=Ae,ws(o,I,b,m,v,U,A,j))};if(Fe==="contents"){Ge();return}const ge=pe??T.getBoundingClientRect();if(qa(ge)||!A(ge))return;if(S){if(ye)S.touched=!0;else if(!S.loose){const V=T.style;S.loose=b.animationName!=="none"||b.backgroundImage!=="none"&&b.backgroundAttachment.includes("fixed")||!!V&&!!(V.transform||V.translate||V.rotate||V.scale)}}const O={x:ge.left-m,y:ge.top-v,w:ge.width,h:ge.height},C=Ss(b.clipPath,O);C&&(o.save(),o.clip(C));try{const V=vs(b,O);V?ys(o,O,V,()=>fe(T,b,ge,O,Ae,Ge)):fe(T,b,ge,O,Ae,Ge)}finally{C&&o.restore()}},fe=(T,X,ye,b,pe,Fe)=>{let Ae;const ce=()=>Ae??(Ae=ds(X,ye.width,ye.height)),Ge=/blur\(([\d.]+)px\)/.exec(X.backdropFilter);Ge&&bs(o,b,ce(),Number(Ge[1])),o.globalAlpha=pe;const ge=X.backgroundClip!=="text",O=ge?X.backgroundColor:"";if(ge&&jo(O)&&(o.beginPath(),o.roundRect(b.x,b.y,b.w,b.h,ce()),o.fillStyle=O,o.fill()),ge&&X.backgroundImage!=="none"){const V={...b};l&&(V.x=Math.max(b.x,l.left-m),V.y=Math.max(b.y,l.top-v),V.w=Math.min(b.x+b.w,l.right-m)-V.x,V.h=Math.min(b.y+b.h,l.bottom-v)-V.y);const J=X.backgroundAttachment.includes("fixed")?{x:-m,y:-v,w:innerWidth,h:innerHeight}:b;o.save(),o.beginPath(),o.roundRect(b.x,b.y,b.w,b.h,ce()),o.clip(),xs(o,X,J,V,g),o.restore()}if(X.borderWidth!=="0px"){const V=Es.map(ie=>({width:parseFloat(X[`border${ie}Width`])||0,line:X[`border${ie}Style`],color:X[`border${ie}Color`]})),[J,Ce,I,W]=V.map(ie=>ie.width),ze=V.every(ie=>ie.width===J&&ie.line===V[0].line&&ie.color===V[0].color),_e=[[b.x,b.y],[b.x+b.w,b.y],[b.x+b.w,b.y+b.h],[b.x,b.y+b.h]],ft=[[b.x+W,b.y+J],[b.x+b.w-Ce,b.y+J],[b.x+b.w-Ce,b.y+b.h-I],[b.x+W,b.y+b.h-I]];V.forEach(({width:ie,line:xt,color:He},kt)=>{if(!(!(ie>0)||xt==="none"||!jo(He)||ze&&kt>0)){if(o.save(),o.beginPath(),ze)o.roundRect(b.x+ie/2,b.y+ie/2,b.w-ie,b.h-ie,fs(ce(),ie/2));else{const[ut,wt,Te,It]=[_e[kt],_e[(kt+1)%4],ft[(kt+1)%4],ft[kt]];as(ce())&&(o.roundRect(b.x,b.y,b.w,b.h,ce()),o.clip(),o.beginPath());for(const[pt,Bt]of[Co(ut,It),Co(wt,Te),Co(Te,wt),Co(It,ut)])o.lineTo(pt,Bt);o.clip(),o.beginPath();const mt=[(ut[0]+It[0])/2,(ut[1]+It[1])/2],dt=[(wt[0]+Te[0])/2,(wt[1]+Te[1])/2];o.moveTo(...Co(mt,dt)),o.lineTo(...Co(dt,mt))}o.lineWidth=ie,o.strokeStyle=He,o.setLineDash(xt==="dashed"?[4,3]:[]),o.stroke(),o.restore()}})}if(T instanceof SVGSVGElement){ps(o,T,X.color,b,g,k);return}if(T instanceof HTMLCanvasElement){T.width&&T.height&&Fo(T)&&o.drawImage(T,b.x,b.y,b.w,b.h);return}if(T instanceof HTMLImageElement){const V=T.currentSrc||T.src;if(!V)return;const J=T.complete&&T.naturalWidth&&Fo(T,V)?T:ss(V);ya(J,g)&&Fo(J,V)&&Wa(o,J,J.naturalWidth,J.naturalHeight,b,ce(),X);return}if(T instanceof HTMLVideoElement){T.readyState>=2&&T.videoWidth&&Fo(T,T.currentSrc)&&Wa(o,T,T.videoWidth,T.videoHeight,b,ce(),X);return}const C=T!==e&&X.overflow!=="visible"&&T!==document.body&&T!==document.documentElement;C&&(o.save(),o.beginPath(),o.roundRect(b.x,b.y,b.w,b.h,ce()),o.clip()),Fe(),C&&o.restore()};de(e,1);for(let T=0;T<R.length;T++){if(d){const X=R[T].element.getBoundingClientRect();if(!(X.right>d.left&&X.left<d.right&&X.bottom>d.top&&X.top<d.bottom))continue}de(R[T].element,R[T].opacity,!0)}o.globalAlpha=1}function Ts(o,e,c,u,l){is(o,e,{...l,origin:c,region:{left:c.left-u,top:c.top-u,right:c.left+c.width+u,bottom:c.top+c.height+u}})}function Tt(o,e,{omega:c,zeta:u},l){const d=o.x-e;if(u>.9995){const k=o.v+c*d,S=Math.exp(-c*l);o.x=e+(d+k*l)*S,o.v=(o.v-c*k*l)*S}else{const k=c*Math.sqrt(1-u*u),S=(o.v+u*c*d)/k,m=Math.exp(-u*c*l),v=Math.cos(k*l),R=Math.sin(k*l),A=(d*v+S*R)*m;o.x=e+A,o.v=m*k*(S*v-d*R)-u*c*A}const w=Math.max(1,Math.abs(e)),g=Math.abs(o.x-e)<5e-4*w&&Math.abs(o.v)<.005*w;return g&&(o.x=e,o.v=0),!g}const qo={amount:3.55,stack:3,select:.45,selectReach:1.6,selectSpread:1.2,selectLeave:.5,reach:1.65,spread:3,hold:.2,riseSpeed:60,fadeSpeed:5.5,spreadSpeed:5,cover:.9,coverUntil:.1,coverFadeSpeed:10,halo:.35},ae={line:1,band:.7,depth:.58,fall:1,soft:1,gain:1.8,dim:.65,under:.08,underFull:.24,reach:.55,reachMin:24,reachMax:96,near:.25,mid:.35,far:.4,bounce:.6,tint:1,fade:600},xa={...qo,reach:.7,spread:.7,riseSpeed:24,coverUntil:.5},ks={hold:.05,riseSpeed:90,fadeSpeed:11,spreadSpeed:10};({...qo});({...xa});const Pt={strength:.3,strengthDark:.16,press:1,size:.9,sizeMin:36,sizeMax:180,rise:.24,riseBounce:.2,fade:.42},Dt={press:{omega:16,zeta:.6},hoverX:{omega:17,zeta:.42},hoverY:{omega:12,zeta:.34},dropletOut:{omega:5,zeta:.72},dropletIn:{omega:13,zeta:.7},budBody:{omega:9,zeta:.6},budOut:{omega:10.8,zeta:.75},budIn:{omega:31.46,zeta:1}},Re={smallUntil:72,smallReach:4,smallReachPerPx:.15,reach:3,reachPerPx:.04,reachMax:10,resistance:.55,follow:.18,followPerPx:5e-4,release:.5,releaseBounce:.42,stretch:.5,stretchPerSpeed:7e-5,stretchPerDrift:5e-5,smallStretchMax:.2,stretchMax:.12,driftIn:12,driftOut:10},oo={on:!0,reach:1.2,reachMin:2,reachMax:6,light:.07,lightFade:1};function ls(o){return Math.min(Math.max(oo.reach*o,oo.reachMin),Math.max(oo.reachMin,oo.reachMax))}const zt={wait:.117,lead:.05,stagger:.02,from:.5,seed:.35,grown:.55,grownStep:.05,overshoot:.06,softness:.26},da=new WeakSet;let Bs="default";const Va=new Set;function Cs(o){return Va.add(o),()=>void Va.delete(o)}const Ls=o=>o??Bs,Fs=`[data-glass-tempo=quick]{--glass-swap-time:.25s;--glass-swap-ease:cubic-bezier(0.23,1,0.32,1);--glass-letter-time:.25s;--glass-letter-ease:cubic-bezier(0.23,1,0.32,1)}
[data-glass-tempo=default]{--glass-swap-time:.38s;--glass-swap-ease:cubic-bezier(.2,.8,.2,1);--glass-letter-time:.4s;--glass-letter-ease:ease-out}`;function Ka(o,e,c=.55){return e>0?Math.sign(o)*e*(1-1/(Math.abs(o)*c/e+1)):0}const Ke=(o,e,c)=>o+(e-o)*c,$=(o,e=0,c=1)=>Math.max(e,Math.min(c,o)),Ot=(o,e,c)=>{const u=$((c-o)/(e-o));return u*u*(3-2*u)},Lo=(o,e,c)=>[Ke(o[0],e[0],c),Ke(o[1],e[1],c),Ke(o[2],e[2],c)],As=o=>`rgb(${Math.round(o[0]*255)} ${Math.round(o[1]*255)} ${Math.round(o[2]*255)})`,Ns=o=>!!o&&o!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(o)&&!/\/\s*0\)$/.test(o);function Ps(o){for(let e=o;e;e=e.parentElement){const c=getComputedStyle(e).backgroundColor;if(Ns(c))return c}return getComputedStyle(document.documentElement).colorScheme.includes("dark")?"black":"white"}const Yo=120,Ja=["uDrops[0]","uDrops[1]","uDrops[2]","uDrops[3]"],Ds=`#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`,zs=`#version 300 es
precision highp float;
uniform sampler2D uWas, uNext;
uniform vec4 uMix;
out vec4 o;
void main() {
  vec2 st = gl_FragCoord.xy / vec2(textureSize(uNext, 0)) + uMix.xy;
  o = mix(textureLod(uWas, st, 0.0), texelFetch(uNext, ivec2(gl_FragCoord.xy), 0), uMix.z);
}
`,Os=`#version 300 es
precision highp float;
uniform vec2 uSize, uCenter, uHalf, uLightDir, uRoom;
uniform float uUnit, uDevicePx, uRadius, uBevel, uBodyX, uBand, uFieldRadius;
// The body's four corners, where they differ (GlassLens.corners): top left, top right, bottom
// right, bottom left. uCorners is their radius, uFieldCorners the radius the bend follows at each
// (as uRadius and uFieldRadius, which all four equal on every other glass).
uniform vec4 uCorners, uFieldCorners;
uniform vec3 uDrop;
// More droplets (GlassLens.droplets), four at most: centre, radius, bridge softness.
uniform vec4 uDrops[4];
uniform float uDropCount;
uniform vec4 uBlob;
uniform vec2 uBlobShape, uBlobNeck, uBlobFade;
uniform float uRim, uCaustic, uInner, uTopRefl, uTopBase, uRimWidth, uFresnel;
uniform float uShadow, uShadowSoft, uShadowOffset, uShadowFlush;
uniform float uLightMix, uEdgeClear;
uniform vec3 uSurface, uColor, uBorder;
uniform float uBorderWidth, uBorderAlpha;
// An outline (GlassLens.outline): its colour and opacity, and its width.
uniform vec4 uOutline;
uniform float uOutlineWidth;
uniform sampler2D uBack, uFront;
uniform float uTextured, uRefract, uMag, uDisp, uBlurCenter, uBlurEdge, uBlurShift, uFrost, uFrostBlur, uFrostMix;
uniform float uFrostEdge, uSaturation, uBendCurve, uEdgeBand;
uniform vec2 uRadial;
uniform vec4 uBezel;
uniform float uBezelShine;
uniform vec4 uGlow;
uniform vec2 uGlowHalo;
uniform float uGlowBlob;
uniform vec4 uLight;
uniform vec4 uBlobMat;
uniform vec4 uBlobLine;
uniform vec4 uBlobLook;
// The frost of large glass, worked out beforehand at a fraction of the size (FROST_PASS in the
// engine). uFrostPass.x: 0 = no such picture, the frost is worked out here as ever; 1 = this draw
// is that picture; 2 = this draw reads it. Then how many pixels one of its texels covers each
// way, and 1 / (that x the picture's size), to find a pixel in it.
uniform sampler2D uFrostPic;
uniform vec4 uFrostPass;
// How many halvings smaller the picture of the page was painted (BACK_SKIP in the engine): its
// mip levels are read that many lower.
uniform float uBackSkip;
uniform float uCssPx;
uniform sampler2D uAround;
uniform vec4 uAroundBox;
uniform float uAroundScale, uReach;
uniform vec4 uMirror, uSeen;
uniform vec2 uBounce;
uniform float uFall, uSoft;
uniform vec2 uUnder;
// The glass this one melts into (COHESION), up to four, in this glass's design units. uNear: centre
// (from the lens centre) and half size. uNearShape: corner radius, the radius its bend follows (as
// uFieldRadius), the bridge's softness, bevel. What the two share across the bridge: uNearTint
// (tint colour and how much of it covers clear glass, or the colour of tinted glass), uNearLine
// (rim line colour and opacity), uNearLook (bend, 1 = clear, rim line width, cursor light angle),
// uNearShade (shadow, its softness and offset, its design unit in this glass's), uNearMirror (as
// uMirror.z, uReach and uSoft, and how much it mirrors, × this glass's) and the light of a press,
// uNearGlow and uNearLight (as uGlow and uLight).
// uNearPair: 1 = that glass's canvas lies over this one's; how joined the two are (0 = apart, 1 =
// the bridge between them has some body: the light of a press on either fills both).
uniform float uNearCount;
uniform vec4 uNear[4], uNearShape[4], uNearTint[4], uNearLine[4], uNearLook[4], uNearShade[4], uNearMirror[4], uNearGlow[4], uNearLight[4];
uniform vec2 uNearPair[4];
// How far the light of a press runs into the glass it reaches before it has faded (× its half height).
uniform float uNearFade;
out vec4 outColor;

// design units -> texture uv (textures are uploaded flipped: top row at v = 1)
vec2 toUv(vec2 d) {
  vec2 q = d * uUnit;
  return clamp(vec2(q.x / uSize.x, 1.0 - q.y / uSize.y), vec2(0.0005), vec2(0.9995));
}
vec3 backdrop(vec2 st, float lod) {
  vec4 c = textureLod(uBack, st, max(lod - uBackSkip, 0.0));
  return c.rgb + (1.0 - c.a) * uSurface;
}
// What surrounds the glass (GlassLens.reflection), at a point of the canvas in design units and
// blurred over spread. Where the picture is empty, or there is none, it is the surface colour.
vec3 around(vec2 d, float spread) {
  vec2 st = clamp((d - uAroundBox.xy) / uAroundBox.zw, vec2(0.002), vec2(0.998));
  vec4 c = textureLod(uAround, vec2(st.x, 1.0 - st.y), log2(max(spread * uAroundScale, 1.0)));
  return c.rgb + (1.0 - c.a) * uSurface;
}
// Frosted glass: the backdrop under a gaussian blur of deviation sigma (design units),
// gathered from 32 taps on a golden-angle spiral out to 2.5 deviations. Each tap reads a
// mip about as wide as the gap between taps, so the frost stays smooth while the backdrop moves.
vec3 frosted(vec2 p, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    float w = exp(-0.5 * r * r / (sigma * sigma));
    sum += backdrop(toUv(p + r * vec2(cos(a), sin(a))), lod) * w;
    total += w;
  }
  return sum / total;
}
// The sharp bend: the backdrop at p pushed by bend, its colours split slightly.
vec3 bent(vec2 p, vec2 bend, float split, float lod) {
  return vec3(
    backdrop(toUv(p + bend * (1.0 + split)), lod).r,
    backdrop(toUv(p + bend), lod).g,
    backdrop(toUv(p + bend * (1.0 - split)), lod).b);
}
float roundRect(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
// The body: a rounded box with a radius of its own in each corner. (The four distances agree
// where the quadrants meet: away from a corner, a rounded box does not depend on its radius.)
float bodyRect(vec2 p, vec4 r) {
  return roundRect(p, uHalf, p.x < 0.0 ? (p.y < 0.0 ? r.x : r.w) : (p.y < 0.0 ? r.y : r.z));
}
float melt(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (a - b) / k, 0.0, 1.0);
  return mix(a, b, h) - k * h * (1.0 - h);
}
// The glass shape: a pill body, smoothly unioned with a separating droplet.
float bodyShape(vec2 p) {
  float body = bodyRect(p - vec2(uBodyX, 0.0), uCorners);
  if (uDrop.y > 0.0) {
    float d = length(p - vec2(uDrop.x, 0.0)) - uDrop.y;
    float k = max(uDrop.z, 1e-3);
    float h = clamp(0.5 + 0.5 * (d - body) / k, 0.0, 1.0);
    body = mix(d, body, h) - k * h * (1.0 - h);
  }
  // A row of droplets: each melts into the body and the droplets before it, so they leave as a chain.
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uDropCount) break;
    body = melt(length(p - uDrops[i].xy) - uDrops[i].z, body, max(uDrops[i].w, 1e-3));
  }
  return body;
}
// ...and with the optional second box (uBlobShape.y = its bridge softness, 0 = none).
float blobSoft(vec2 p) {
  float k = uBlobShape.y;
  if (uBlobNeck.y > 0.0) {
    float n = (p.x - uBlobNeck.x) / uBlobNeck.y;
    // A peaked falloff: as the softness drops, the bridge thins into a thread before it breaks.
    k *= exp(0.2 - sqrt(n * n + 0.04));
  }
  // On a small body the bridge belongs to the side that faces the second box: towards the far
  // edge the softness fades out (uBlobFade: how much, and how far in), or it raises a ridge there.
  if (uBlobFade.x > 0.0) {
    float back = smoothstep(-uHalf.y, -uHalf.y + 2.0 * uHalf.y * max(uBlobFade.y, 0.01), p.y * sign(uBlob.y));
    k *= mix(1.0, back, uBlobFade.x);
  }
  return max(k, 1e-3);
}
// The glass's own shape: the body, its droplet and its blob.
float selfShape(vec2 p) {
  float s = bodyShape(p);
  if (uBlobShape.y <= 0.0) return s;
  return melt(roundRect(p - uBlob.xy, uBlob.zw, uBlobShape.x), s, blobSoft(p));
}
// A glass this one melts into (COHESION): a rounded box.
float nearBox(int i, vec2 p) {
  return roundRect(p - uNear[i].xy, uNear[i].zw, uNearShape[i].x);
}
// The shape: its own, melted into every glass within reach.
float shape(vec2 p) {
  float s = selfShape(p);
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uNearCount) break;
    s = melt(nearBox(i, p), s, max(uNearShape[i].z, 1e-3));
  }
  return s;
}
// What casts the drop shadow: the body alone once a blob has a glass of its own.
float caster(vec2 p) {
  return uBlobShape.y > 0.0 && uBlobLine.z > 0.5 ? bodyShape(p) : shape(p);
}
// The body with corners at least as round as the bend is deep (see uBand in main).
float field(vec2 p) {
  float f = bodyRect(p - vec2(uBodyX, 0.0), uFieldCorners);
  if (uBlobShape.y > 0.0) f = melt(roundRect(p - uBlob.xy, uBlob.zw, uBlobShape.x), f, blobSoft(p));
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uNearCount) break;
    f = melt(roundRect(p - uNear[i].xy, uNear[i].zw, uNearShape[i].y), f, max(uNearShape[i].z, 1e-3));
  }
  return f;
}
// The reference darkens linear colour; on sRGB values the same factor is k^(1/2.2).
float dim(float k) { return pow(clamp(k, 0.0, 1.0), 1.0 / 2.2); }
vec3 dim(vec3 k) { return pow(clamp(k, 0.0, 1.0), vec3(1.0 / 2.2)); }
float height(vec2 p, float bevel) {
  float t = pow(clamp(-shape(p) / bevel, 0.0, 1.0), 1.0 / 1.4);
  return sqrt(1.0 - (1.0 - t) * (1.0 - t));
}
// Radial bend (the SVG card's): towards the centre, strongest at the rim, fading over the
// half size. uRadial is the full bend per axis (design units); uEdgeBand / 0.35 = bendDepth.
float radialRatio(float d) {
  return clamp(1.0 - abs(d) / (min(uHalf.x, uHalf.y) * uEdgeBand / 0.35), 0.0, 1.0);
}
// d = shape(q): the caller has it already.
vec2 radialBend(vec2 q, float d) {
  vec2 c = q - vec2(uBodyX, 0.0);
  float k = pow(radialRatio(d), uBendCurve) * smoothstep(1.5 * uCssPx, -0.5 * uCssPx, d);
  return -c / max(length(c), 1e-4) * k * uRadial;
}
// Frost after the bend: every tap is bent on its own, and taps outside the glass are left
// out (the SVG filter saw nothing beyond the card), so the rim keeps its colour.
vec3 frostedRadial(vec2 q, float dq, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    vec2 t = q + r * vec2(cos(a), sin(a));
    // One shape per tap: it masks the tap and bends it.
    float dt = shape(t);
    float w = exp(-0.5 * r * r / (sigma * sigma)) * step(dt, 0.0);
    sum += backdrop(toUv(uCenter + t + radialBend(t, dt)), lod) * w;
    total += w;
  }
  return total > 1e-4 ? sum / total : backdrop(toUv(uCenter + q + radialBend(q, dq)), lod);
}
// How much of the frost this deep in the glass is read from the picture (0 = worked out here).
// Within four of the picture's texels of the rim it is worked out in full: it changes too fast
// there for a smaller picture. The picture fades in over the inner half of that band.
float frostDeep(float d) {
  if (uFrostPass.x < 1.5) return 0.0;
  float band = 4.0 * uFrostPass.y * uDevicePx;
  return 1.0 - smoothstep(-band, -0.5 * band, d);
}
vec3 frostPicture() {
  return texture(uFrostPic, gl_FragCoord.xy * uFrostPass.zw).rgb;
}

void main() {
  // The frost's own pass draws one texel for every uFrostPass.y pixels each way, and a little
  // past the rim, so that a pixel on the rim finds its neighbours in the picture.
  bool pre = uFrostPass.x > 0.5 && uFrostPass.x < 1.5;
  vec2 fc = pre ? gl_FragCoord.xy * uFrostPass.y : gl_FragCoord.xy;
  float frostReach = pre ? 1.0 + 2.0 * uFrostPass.y * uDevicePx : 1.0;
  vec2 px = vec2(fc.x, uSize.y - fc.y);
  vec2 local = px / uUnit - uCenter;
  float dist = shape(local);

  // Melted into other glass (COHESION), both canvases draw one body: each its own side of the line
  // where the two glasses are as near (side: how much nearer the nearest neighbour is here). What
  // the look depends on is shared across the bridge: a neighbour takes r / (1 + Σ r) of it, none
  // deep in this glass, half on that line, all of it deep in its own glass. Both canvases work out
  // the same values on the line, so it does not show. Without neighbours, each is this glass's own.
  float side = -1.0;
  float share = 1.0;
  float mine = dist;
  float nearTotal = 1.0;
  float nearT[4] = float[4](0.0, 0.0, 0.0, 0.0);
  float nearD[4] = float[4](0.0, 0.0, 0.0, 0.0);
  float scale = 1.0;
  float bevel = uBevel;
  float refract = uRefract;
  float blurShift = uBlurShift;
  float shadowAmount = uShadow;
  float shadowSoft = uShadowSoft;
  float shadowOffset = uShadowOffset;
  float ny = local.y / uHalf.y;
  float nx = (local.x - uBodyX) / uHalf.x;
  float ly = local.y;
  vec2 lightDir = uLightDir;
  vec3 lineColor = uBorder;
  float lineAlpha = step(1e-4, uBorderWidth) * uBorderAlpha;
  float lineWidth = uBorderWidth;
  vec3 mirrorShape = vec3(uMirror.z, uReach, uSoft);
  float glowNear = 0.0;
  float lightNear = 0.0;
  float ownLight = 1.0;
  if (uNearCount > 0.0) {
    mine = selfShape(local);
    float nearest = 1e9;
    float sumScale = 1.0;
    float sumBevel = uBevel;
    float sumRefract = uRefract;
    vec3 sumShadow = vec3(uShadow, uShadowSoft, uShadowOffset);
    vec3 sumPlace = vec3(ny, nx, ly);
    vec2 sumDir = uLightDir;
    vec3 sumLine = uBorder * lineAlpha;
    float sumAlpha = lineAlpha;
    float sumWidth = uBorderWidth * lineAlpha;
    vec3 sumMirror = mirrorShape;
    float apartAll = 0.0;
    float glowJoined = 0.0;
    float lightJoined = 0.0;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      float d = nearBox(i, local);
      nearD[i] = d;
      nearest = min(nearest, d);
      // How far this point has gone over to the neighbour: 0 to 1 across the bridge's softness.
      float t = clamp(0.5 + (mine - d) / max(uNearShape[i].z, 1e-3), 0.0, 1.0);
      nearT[i] = t;
      float r = t / max(1.0 - t, 1e-4);
      nearTotal += r;
      vec4 n = uNear[i];
      sumScale += r * uNearShade[i].w;
      sumBevel += r * uNearShape[i].w;
      sumRefract += r * uNearLook[i].x;
      sumShadow += r * uNearShade[i].xyz;
      sumPlace += r * vec3((local.y - n.y) / n.w, (local.x - n.x) / n.z, local.y - n.y);
      sumDir += r * vec2(cos(uNearLook[i].w), sin(uNearLook[i].w));
      float a = uNearLine[i].w;
      sumLine += r * a * uNearLine[i].rgb;
      sumAlpha += r * a;
      sumWidth += r * a * uNearLook[i].z;
      sumMirror += r * uNearMirror[i].xyz;
      // The light of a press on either glass: shared like the rest while they are apart, and all of
      // it everywhere once they are joined, so it runs on through the whole body.
      // ...fading as it goes deeper into this glass from the line between them, as a reflection would.
      float join = uNearPair[i].y * exp(-max(d - mine, 0.0) / max(uHalf.y * uNearFade, 0.5));
      float apart = r * (1.0 - join);
      apartAll += apart;
      vec2 gd = (local - uNearGlow[i].xy) / max(uNearGlow[i].z, 1.0);
      float glow = uNearGlow[i].w * exp(-dot(gd, gd));
      float light = uNearLight[i].w * max(1.0 - length(local - uNearLight[i].xy) / max(uNearLight[i].z, 1e-3), 0.0);
      glowNear += apart * glow;
      lightNear += apart * light;
      glowJoined += join * glow;
      lightJoined += join * light;
    }
    side = mine - nearest;
    share = clamp(0.5 - side / (4.0 * uDevicePx), 0.0, 1.0);
    // Lengths built into the look (in design units) follow the shared design unit.
    scale = sumScale / nearTotal;
    bevel = sumBevel / nearTotal;
    refract = sumRefract / nearTotal;
    blurShift = uBlurShift + log2(max(scale, 1e-3));
    shadowAmount = sumShadow.x / nearTotal;
    shadowSoft = sumShadow.y / nearTotal;
    shadowOffset = sumShadow.z / nearTotal;
    ny = sumPlace.x / nearTotal;
    nx = sumPlace.y / nearTotal;
    ly = sumPlace.z / nearTotal;
    if (dot(sumDir, sumDir) > 1e-6) lightDir = normalize(sumDir);
    lineAlpha = sumAlpha / nearTotal;
    if (sumAlpha > 1e-4) {
      lineColor = sumLine / sumAlpha;
      lineWidth = sumWidth / sumAlpha;
    }
    mirrorShape = sumMirror / nearTotal;
    glowNear = glowNear / nearTotal + glowJoined;
    lightNear = lightNear / nearTotal + lightJoined;
    ownLight = 1.0 - apartAll / nearTotal;
  }

  // Drop shadow: tight + ambient, kept near the glass, faded before the canvas edge.
  float vFade = smoothstep(-0.1, 0.9, ny) * 0.92 + 0.08;
  // (uShadowFlush: the shadow is whole from the edge on, with no lighter band between it and the glass.)
  float outside = mix(smoothstep(-4.0 * scale, 14.0 * scale, dist), 1.0, uShadowFlush);
  float near = 1.0 - smoothstep(-6.0 * scale, shadowSoft, caster(local - vec2(0.0, shadowOffset)));
  float far = 1.0 - smoothstep(-10.0 * scale, shadowSoft * 1.5, caster(local - vec2(0.0, shadowOffset * 1.6)));
  // (uRoom: what the canvas keeps at its sides and top for the glass alone. The shadow ends before it.)
  float border = min(min(px.x - uRoom.x, px.y - uRoom.y), min(uSize.x - px.x - uRoom.x, uSize.y - px.y));
  float sh = clamp((near + far) * shadowAmount * vFade * outside, 0.0, 0.85) * smoothstep(0.0, 14.0, border);
  // One glass over the other, the upper one's shadow falls across the line between the two, onto
  // the lower one's side, and the shared place (ny) there says "above my middle: no shadow": the
  // shadow would stop at the line. So stacked glasses each cast their own shadow whole, on both
  // sides of the line, as two that have not melted do (see share below). stacked: 0 for glasses
  // side by side, where nothing of this is done, to 1 for one right over the other.
  float stacked = 0.0;
  if (uNearCount > 0.0) {
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      vec4 n = uNear[i];
      float gapX = abs(n.x - uBodyX) - uHalf.x - n.z;
      float gapY = abs(n.y) - uHalf.y - n.w;
      stacked = max(stacked, smoothstep(0.0, 1.0, (gapY - gapX) / max(min(uHalf.y, n.w), 1e-3)));
    }
    if (stacked > 0.0) {
      bool alone = uBlobShape.y > 0.0 && uBlobLine.z > 0.5;
      vec2 nearAt = local - vec2(0.0, uShadowOffset);
      vec2 farAt = local - vec2(0.0, uShadowOffset * 1.6);
      float ownNear = 1.0 - smoothstep(-6.0, uShadowSoft, alone ? bodyShape(nearAt) : selfShape(nearAt));
      float ownFar = 1.0 - smoothstep(-10.0, uShadowSoft * 1.5, alone ? bodyShape(farAt) : selfShape(farAt));
      float ownFade = smoothstep(-0.1, 0.9, local.y / uHalf.y) * 0.92 + 0.08;
      float ownOutside = mix(smoothstep(-4.0, 14.0, mine), 1.0, uShadowFlush);
      float own = clamp((ownNear + ownFar) * uShadow * ownFade * ownOutside, 0.0, 0.85) * smoothstep(0.0, 14.0, border);
      sh = mix(sh, own, stacked);
    }
  }
  vec4 outsideCol = vec4(0.0, 0.0, 0.0, 1.0 - dim(1.0 - sh));

  // Glow (see below): its strength here. It stays inside the glass unless a halo is asked for
  // (uGlowHalo: 1 = around the body, 2 = around the blob; and how much).
  float glowAt = 0.0;
  if (uGlow.w > 0.0) {
    vec2 gd = (local - uGlow.xy) / max(uGlow.z, 1.0);
    glowAt = uGlow.w * exp(-dot(gd, gd));
    if (uGlowHalo.x > 0.5) {
      // Past that edge it brightens the page the same way: the page's own colour at its
      // brightest, laid over just thick enough to lift the surface colour to L^(1 / (1 + halo)).
      float edgeDist = uGlowHalo.x > 1.5 ? roundRect(local - uBlob.xy, uBlob.zw, uBlobShape.x) : bodyRect(local - vec2(uBodyX, 0.0), uCorners);
      float halo = glowAt * uGlowHalo.y * exp(-max(edgeDist, 0.0) / 28.0) * smoothstep(0.0, 14.0, border);
      float pageL = max(dot(uSurface, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
      float pageMax = max(max(uSurface.r, uSurface.g), uSurface.b);
      float cover = clamp((pow(pageL, 1.0 / (1.0 + halo)) / pageL - 1.0) * pageMax / max(1.0 - pageMax, 1e-3), 0.0, 1.0);
      outsideCol = vec4(uSurface / max(pageMax, 1e-3) * cover, cover + outsideCol.a * (1.0 - cover));
    }
  }

  // Outside the glass the shadow (and the halo) is the whole pixel: about half of every canvas
  // stops here, before the bevel, the bend and the light are worked out.
  float aa = max(fwidth(dist), 1e-4);
  float mask = 1.0 - smoothstep(-aa, aa, dist);
  // Past the line, the neighbour's own canvas draws the body: here only this glass's share of the
  // shadow the two cast together. Along the line the two canvases cross-fade over a few px: the
  // one beneath draws its glass a little past the line, and the one above fades in over it, so
  // what little the two pictures differ by (each blurs its own picture of the page) does not show
  // as a line. cover: how much of the glass this canvas draws here.
  float cover = 1.0;
  if (uNearCount > 0.0) {
    // (Stacked, each casts its own shadow on both sides: see stacked above.)
    outsideCol *= stacked > 0.0 ? mix(share, 1.0, stacked) : share;
    float fade = 4.0 * uCssPx;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      float s = mine - nearD[i];
      if (uNearPair[i].x > 0.5) cover *= step(s, fade + 2.0 * uDevicePx);
      else cover *= smoothstep(fade, -fade, s);
    }
    if (cover <= 0.0 && !pre) {
      outColor = outsideCol * (1.0 - mask);
      return;
    }
  }
  if (mask <= 0.0 && !pre) {
    outColor = outsideCol;
    return;
  }

  // The lighting belongs to the body. A melted blob takes none of it (no reflection, inner
  // shading, rim light or caustic): its face stays flat, and the light fades out where it begins.
  float lit = 1.0;
  if (uBlobShape.y > 0.0) lit = 1.0 - smoothstep(-2.0, 8.0, bodyRect(local - vec2(uBodyX, 0.0), uCorners));
  // A blob with a glass of its own: its tint, frost and bend take over where the light leaves.
  float own = (1.0 - lit) * uBlobLine.z;
  float frostCover = mix(uFrost, uBlobMat.x, own);
  float frostBlur = mix(uFrostBlur, uBlobMat.y, own);
  float bendCurve = mix(uBendCurve, uBlobMat.z, own);
  float edgeBand = mix(uEdgeBand, uBlobMat.w, own);

  // Surface normal from the bevel height field.
  float e = 1.25 * scale;
  float h = height(local, bevel);
  vec2 grad = vec2(height(local + vec2(e, 0.0), bevel) - h, height(local + vec2(0.0, e), bevel) - h) / e;
  vec3 normal = normalize(vec3(-grad * 42.0 * scale, 1.0));
  float depth = clamp(1.0 - h, 0.0, 1.0);
  float edge = 1.0 - smoothstep(0.0, bevel * edgeBand, -dist);
  vec2 dir = normalize(vec2(shape(local + vec2(e, 0.0)) - dist, shape(local + vec2(0.0, e)) - dist) + 1e-6);

  vec3 glass;
  if (uTextured > 0.5 && uBezel.x > 0.0) {
    // Bezel bend (Glisse's optics, MIT). uBezel: the bevel's width, the pull at the very edge
    // (design units), the zoom, and how far apart the colours are read along the pull.
    // The way in from the rim turns smoothly round each corner: that of a shape whose corners
    // are at least as round as the bevel is wide (the field; see uFieldRadius).
    float fd = field(local);
    vec2 way = normalize(vec2(field(local + vec2(e, 0.0)) - fd, field(local + vec2(0.0, e)) - fd) + 1e-6);
    float x = clamp(-dist / uBezel.x, 0.0, 1.0);
    float pull = uBezel.y * (1.0 - sqrt((2.0 - x) * x));
    vec2 middle = uCenter + vec2(uBodyX, 0.0);
    vec2 base = middle + (local - vec2(uBodyX, 0.0)) / uBezel.z - way * pull;
    vec2 spread = way * pull * uBezel.w;
    // (Read apart by under a fifth of a device px, the colours are one reading.)
    bool split = dot(spread, spread) * uUnit * uUnit >= 0.04;
    if (frostBlur > 0.0 && dist < frostReach) {
      // Frosted: each colour gathers its own patch, where the weight of its readings lies.
      // (Deep in large glass it is read from the frost's own picture, as on every other bend.)
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) {
        vec3 here = split
          ? vec3(frosted(base + spread * 0.7778, frostBlur).r, frosted(base, frostBlur).g, frosted(base - spread * 0.7778, frostBlur).b)
          : frosted(base, frostBlur);
        frost = mix(here, frost, deep);
      }
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = frost;
    } else if (split) {
      // Seven readings along the bend: red weighted to the far end, blue to the near, green
      // between, each as soft as the readings are apart, so the colours run into each other.
      float wide = max(log2(max(length(spread) * uUnit / 3.0, 1.0)), 0.0);
      vec3 a = backdrop(toUv(base + spread), wide);
      vec3 b = backdrop(toUv(base + spread * 0.6667), wide);
      vec3 c = backdrop(toUv(base + spread * 0.3333), wide);
      vec3 d = backdrop(toUv(base), wide);
      vec3 f = backdrop(toUv(base - spread * 0.3333), wide);
      vec3 g = backdrop(toUv(base - spread * 0.6667), wide);
      vec3 k = backdrop(toUv(base - spread), wide);
      glass = vec3(
        (a.r + b.r * 0.6667 + c.r * 0.3333) * 0.5,
        (b.g * 0.3333 + c.g * 0.6667 + d.g + f.g * 0.6667 + g.g * 0.3333) / 3.0,
        (f.b * 0.3333 + g.b * 0.6667 + k.b) * 0.5);
    } else {
      glass = backdrop(toUv(base), 0.0);
    }
    if (uSaturation != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, uSaturation), 0.0);
  } else if (uTextured > 0.5 && (uRadial.x > 0.0 || uRadial.y > 0.0)) {
    // Radial bend, then frost: the old SVG card's rim.
    float ratio = radialRatio(dist);
    float sharpLod = max(uBlurShift, 0.0);
    if (uFrostBlur > 0.0 && dist < frostReach) {
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) frost = mix(frostedRadial(local, dist, uFrostBlur * mix(1.0, uFrostEdge, pow(ratio, 1.3))), frost, deep);
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = uFrostMix < 1.0 ? mix(bent(uCenter + local, radialBend(local, dist), uDisp * 0.35, sharpLod), frost, uFrostMix) : frost;
    } else {
      glass = bent(uCenter + local, radialBend(local, dist), uDisp * 0.35, sharpLod);
    }
    if (uSaturation != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, uSaturation), 0.0);
  } else if (uTextured > 0.5) {
    // Refraction: magnify the middle, bend inwards at the rim, split colours slightly.
    // A lens with square corners (uBand > 0) bends deeper than its corner radius. The
    // bend then follows a shape whose corners are at least that round: on the real
    // shape its direction would break along the diagonals. Mask and light keep the real shape.
    float bendEdge = edge;
    vec2 bendDir = dir;
    if (uBand > 0.0) {
      float fd = field(local);
      bendDir = normalize(vec2(field(local + vec2(e, 0.0)) - fd, field(local + vec2(0.0, e)) - fd) + 1e-6);
      bendEdge = 1.0 - smoothstep(0.0, uBand, -fd);
    }
    vec2 magnified = local / (uMag * h + 1.0);
    vec2 bend = -bendDir * refract * pow(bendEdge, bendCurve);
    float split = uDisp * 0.35 * (1.0 - own);
    float lod = max(mix(uBlurCenter, uBlurEdge, pow(bendEdge, 1.3)) + blurShift, 0.0);
    vec2 at = uCenter + magnified;
    if (frostBlur > 0.0 && dist < frostReach) {
      // Frosted (inside the glass only: outside, nothing of it shows). The frost hides the
      // colour split, so one bent point is enough; uFrostMix lets the sharp bend show through.
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) frost = mix(frosted(at + bend, frostBlur * mix(1.0, uFrostEdge, pow(bendEdge, 1.3))), frost, deep);
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = uFrostMix < 1.0 ? mix(bent(at, bend, split, lod), frost, uFrostMix) : frost;
    } else {
      glass = bent(at, bend, split, lod);
    }
    // Vibrancy: what shows through, more (or less) saturated; a blob's own glass has its own.
    float vivid = mix(uSaturation, uBlobLook.w, own);
    if (vivid != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, vivid), 0.0);
  } else {
    // Tinted glass: its own colour in the middle, thinning towards the rim.
    glass = mix(uSurface, uColor, 1.0 - edge * uEdgeClear);
  }

  // (The frost's own pass ends here: where there is no frost, its picture is empty.)
  if (pre) {
    outColor = vec4(0.0);
    return;
  }

  // Top reflection.
  float top = ((1.0 - smoothstep(-0.05, 0.75, ny)) * (1.0 - nx * 0.12) * uTopRefl * 0.6 + uTopBase) * lit;
  vec3 topDim = dim(1.0 - vec3(1.0, 1.0, 0.72) * top);
  glass *= topDim;
  vec3 seenThrough = glass;

  // Frosted resting state: a still lens is the flat highlight colour.
  glass = mix(glass, mix(uColor, uBlobLook.rgb, own), frostCover * step(0.5, uTextured));
  // Melted into a neighbour (COHESION), the glass turns into that one's tint or colour across the
  // bridge. Clear glass beside tinted turns all the way by the line, for the tinted side cannot
  // draw what lies behind: that one keeps its own look, and the clear side meets it there.
  float mirrorShare = 1.0;
  if (uNearCount > 0.0) {
    vec3 sumLook = glass;
    float sumW = 1.0;
    float sumMirrors = 1.0;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      bool clearNear = uNearLook[i].y > 0.5;
      float t = clearNear == (uTextured > 0.5) ? nearT[i] : (clearNear ? 0.0 : min(1.0, 2.0 * nearT[i]));
      float w = t / max(1.0 - t, 1e-4);
      vec3 look = clearNear ? mix(seenThrough, uNearTint[i].rgb, uNearTint[i].a) : mix(uSurface, uNearTint[i].rgb, 1.0 - edge * uEdgeClear) * topDim;
      sumLook += w * look;
      sumW += w;
      sumMirrors += w * uNearMirror[i].w;
    }
    glass = sumLook / sumW;
    // What it mirrors is shared the same way: towards tinted glass, which mirrors nothing, it fades
    // out. Each canvas mirrors its own picture of the surroundings, so the mirror fades out across
    // the bridge too, to nothing on the line: the middle of one body mirrors nothing anyway.
    mirrorShare = sumMirrors / sumW;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      mirrorShare *= 1.0 - 4.0 * nearT[i] * (1.0 - nearT[i]);
    }
  }

  // Inner shading: just inside the rim, a wide band on the left, a deep ring.
  float up = clamp(-dir.y, 0.0, 1.0);
  float right = clamp(dir.x, 0.0, 1.0);
  float left = clamp(-dir.x, 0.0, 1.0);
  float down = clamp(dir.y, 0.0, 1.0);
  float inner = uInner * lit;
  float innerBand = smoothstep(bevel * -0.19, bevel * -0.024, dist);
  glass *= dim(1.0 - innerBand * (up + left * 0.6 + right * 0.3 + down * 0.15) * inner * 2.2);
  float deepBand = smoothstep(bevel * -0.73, bevel * -0.13, dist);
  glass *= dim(1.0 - deepBand * left * inner * 2.0);
  float hx = (dist + bevel * 0.45) / (bevel * 0.26);
  float ring = exp(-hx * hx);
  glass *= dim(1.0 - ring * (right * 0.9 + up * 0.5 + left * 0.4 + down * 0.3) * inner * 1.5);

  // Rim light + fresnel; leans a little towards the cursor when there is one.
  float fresnel = pow(clamp(1.0 - normal.z, 0.0, 1.0), 6.0);
  float rimW = max(uDevicePx * 1.1, scale) * uRimWidth;
  float rimLine = 1.0 - smoothstep(0.0, rimW * 1.6, abs(dist + rimW * 1.8));
  float fall = exp(-(ly / (30.0 * scale)) * (ly / (30.0 * scale)));
  float studio = right * right * fall * 0.9 + down * down * 0.2 + left * left * 0.55;
  float lightCos = dot(dir, lightDir);
  float facing = clamp(lightCos, 0.0, 1.0);
  float away = clamp(-lightCos, 0.0, 1.0);
  float aimed = facing * facing * 0.9 + away * away * 0.55;
  float lean = uLightMix * 0.4;
  float rimDir = mix(studio, aimed, lean);
  float front = mix(right, facing, lean);
  float back = mix(left, away, lean);
  // What this point of the glass mirrors. The bevel is a curved mirror: its very edge looks far
  // out, the way the rim faces there, and the look shortens with depth, down to nothing at the
  // band's inner end (uMirror.z). So a neighbour's picture is squeezed into the rim, deepest
  // where it is nearest and thinner as the rim turns away from it: a crescent on a round glass,
  // on a pill a band that tapers round the ends. Each point gathers a soft patch of the
  // surroundings (uSoft wide) at three places along its look, so the picture has no hard edge.
  // What the glass lies on is gathered the same way on the rim's inner side, as far in as the
  // look goes out (no further than the glass's shorter half): the mirror shows what differs from
  // that, so a picture the glass lies on is not taken for a neighbour. It counts once it differs
  // from the page's surface by more than a neighbour's colour can reach in through those soft
  // patches (uUnder: from where, and where in full): on a plain page it is the surface itself.
  float into = clamp(-dist / mirrorShape.x, 0.0, 1.0);
  float look = mirrorShape.y * (1.0 - into);
  vec2 rimAt = uCenter + local - dir * dist;
  vec2 across = vec2(-dir.y, dir.x) * mirrorShape.z * 0.7;
  bool mirrors = uMirror.x + uMirror.y > 0.0 && into < 1.0;
  float inside = min(uHalf.x, uHalf.y);
  vec3 seen = vec3(0.0);
  vec3 under = mirrors ? vec3(0.0) : uSurface;
  for (int i = 0; i < 3; i++) {
    float ahead = look * (0.4 + 0.3 * float(i));
    vec2 at = rimAt + dir * ahead;
    seen += (around(at, mirrorShape.z) * 0.4 + around(at + across, mirrorShape.z) * 0.3 + around(at - across, mirrorShape.z) * 0.3) * uSeen[i];
    if (mirrors) {
      vec2 below = rimAt - dir * min(ahead, inside);
      under += (around(below, mirrorShape.z) * 0.4 + around(below + across, mirrorShape.z) * 0.3 + around(below - across, mirrorShape.z) * 0.3) * uSeen[i];
    }
  }
  vec3 lies = abs(under - uSurface);
  under = mix(uSurface, under, smoothstep(uUnder.x, uUnder.y, max(max(lies.r, lies.g), lies.b)));
  // The light is white where it lands; the far side and the bottom are lit by what bounces back
  // from the surroundings, and take their colour (white from anything dark or grey).
  float seenMax = max(max(seen.r, seen.g), seen.b);
  vec3 bounce = mix(vec3(1.0), seen / max(seenMax, 1e-3), smoothstep(0.08, 0.5, seenMax) * uBounce.y);
  vec3 rimCol = mix(vec3(1.0), bounce, down * 0.6);
  rimCol = mix(rimCol, bounce * uBounce.x, back * 0.85);
  glass += rimCol * (rimLine * rimDir * uRim + fresnel * front * uFresnel * step(0.001, uRim)) * lit;

  // Reflection: the rim mirrors what differs from what the glass lies on (the page's surface, or
  // the picture under it). A neighbour of another colour shows on the rim that faces it; a darker
  // one dims it a little. What lies under the glass itself shows through it and is mirrored
  // nowhere: the tint covers the glass to its edge.
  // (uMirror: on the line, in the band inside it, that band's depth, the dimming. uSeen.w: the gain.)
  // much: how far what is seen differs from what is under; hue: that difference at full strength.
  vec3 differs = (seen - under) * uSeen.w;
  float much = max(max(abs(differs.r), abs(differs.g)), abs(differs.b));
  vec3 hue = differs / max(much, 1e-4);
  much = min(much, 1.0);
  // On the rim it is the rim light's own line, no thicker; the band begins inside that line.
  float band = pow(1.0 - into, uFall) * uMirror.y * smoothstep(0.0, rimW * 1.8, -dist);
  float mirror = min(lit * max(rimLine * uMirror.x, band), 1.0) * much * mirrorShare;
  // What it lacks of the colour under the glass is taken out of the glass; then the glass is
  // lifted towards the neighbour's colour: dark glass mirrors it on any page.
  glass *= 1.0 - max(-hue, 0.0) * mirror * uMirror.w;
  glass += max(clamp(under + hue, 0.0, 1.0) - glass, 0.0) * mirror;

  // Glow: light let in at one point, fading smoothly with distance. It brightens whatever glass
  // is near, evenly from the middle to the rim, a melted blob included (the halo is above),
  // unless the light is kept to the body (uGlowBlob: how much of it the blob takes).
  // Melted, the light of a press on a neighbour runs on into this side of the bridge.
  float glassL = max(dot(glass, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
  float glowHere = glowAt * mix(uGlowBlob, 1.0, lit);
  if (uNearCount > 0.0) glowHere = glowHere * ownLight + glowNear;
  glass *= pow(glassL, 1.0 / (1.0 + glowHere)) / glassL;

  // Pointer light (LIGHT): white laid over the glass, strongest where the press landed and falling
  // off evenly to nothing at its radius. (uLight: its centre, its radius, how white.)
  float white = uLight.w > 0.0 ? uLight.w * max(1.0 - length(local - uLight.xy) / max(uLight.z, 1e-3), 0.0) : 0.0;
  if (uNearCount > 0.0) white = white * ownLight + lightNear;
  if (white > 0.0) glass = mix(glass, vec3(1.0), min(white, 1.0));

  // Caustic: warm light gathering inside the bottom edge.
  glass += vec3(1.0, 0.92, 0.86) * smoothstep(0.72, 0.98, depth) * down * uCaustic * lit;

  // Bordered body (outline buttons): a flat line just inside the edge.
  glass = mix(glass, lineColor, smoothstep(-lineWidth - aa, -lineWidth + aa, dist) * lineAlpha);
  // An outline on the very edge, over that line: what is left of the line shows just inside it.
  if (uOutlineWidth > 0.0) glass = mix(glass, uOutline.rgb, smoothstep(-uOutlineWidth - aa, -uOutlineWidth + aa, dist) * uOutline.a);
  // The light on a bezel's rim (Glisse's, as iOS draws it): a line brightest at the very edge
  // and gone 1.22px in, slightly bowed. A light from the upper left lights the left side and the
  // top, its echo the right side and the bottom; it fades out over the corners between and is a
  // little wider on the two it faces.
  if (uBezelShine > 0.0) {
    float toLight = abs(dir.x + dir.y);
    float along = max(-dist, 0.0) / (1.22 * uCssPx * sqrt(max(1.0, toLight)));
    if (along < 1.0) glass = mix(glass, vec3(1.0), uBezelShine * pow(min(1.0, toLight), 1.5) * (1.0 - pow(along, 1.5)));
  }
  // ...and the line of a blob with its own glass, in its own shade.
  glass = mix(glass, vec3(uBlobLine.w), smoothstep(-uBlobLine.x - aa, -uBlobLine.x + aa, dist) * uBlobLine.y * own);
  vec4 col = mix(outsideCol, vec4(clamp(glass, 0.0, 1.0), 1.0), mask * cover);
  // Front layer (selected labels) sits on the frosted pill and fades as the lens clears.
  vec4 fg = texture(uFront, gl_FragCoord.xy / uSize) * mask * cover * uFrost * step(0.5, uTextured);
  outColor = fg + col * (1.0 - fg.a);
}
`;function Is(){var Ro;const o=document.createElement("canvas"),e=o.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,failIfMajorPerformanceCaveat:!0});if(!e)return null;const c=e.getExtension("WEBGL_debug_renderer_info"),u=c?e.getParameter(c.UNMASKED_RENDERER_WEBGL):e.getParameter(e.RENDERER);if(typeof u=="string"&&/swiftshader|llvmpipe|softpipe|software rasterizer|software renderer|microsoft basic render driver/i.test(u))return(Ro=e.getExtension("WEBGL_lose_context"))==null||Ro.loseContext(),null;const l=(t,a)=>{const r=e.createShader(t);return r?(e.shaderSource(r,a),e.compileShader(r),r):null},d=l(e.VERTEX_SHADER,Ds),w=l(e.FRAGMENT_SHADER,Os),g=e.createProgram();if(!d||!w||!g)return null;if(e.attachShader(g,d),e.attachShader(g,w),e.linkProgram(g),!e.getProgramParameter(g,e.LINK_STATUS)){for(const t of[d,w])e.getShaderParameter(t,e.COMPILE_STATUS)||console.warn("[liquid-glass] shader failed to compile",e.getShaderInfoLog(t));return null}e.useProgram(g),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW);const k=e.getAttribLocation(g,"a");e.enableVertexAttribArray(k),e.vertexAttribPointer(k,2,e.FLOAT,!1,0,0);const S=()=>{const t=document.createElement("canvas");return{canvas:t,ctx:t.getContext("2d")}},m=t=>{e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,t?e.LINEAR_MIPMAP_LINEAR:e.LINEAR)},v=t=>{const a=e.createTexture();return e.bindTexture(e.TEXTURE_2D,a),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array(4)),m(t),t&&e.generateMipmap(e.TEXTURE_2D),a},R=S(),A=(t,a,r,i)=>t.tex&&t.w===a&&t.h===r?(e.bindTexture(e.TEXTURE_2D,t.tex),!1):(t.tex&&e.deleteTexture(t.tex),t.tex=e.createTexture(),e.bindTexture(e.TEXTURE_2D,t.tex),m(i),e.texStorage2D(e.TEXTURE_2D,i?Math.floor(Math.log2(Math.max(a,r)))+1:1,e.RGBA8,a,r),t.w=a,t.h=r,!0),U=(t,a,r,i)=>{const n=a.width,h=a.height;if(A(t,n,h,r)&&(i=null),i&&R.ctx){const s=Math.min(n,Math.max(R.canvas.width,i.w)),M=Math.min(h,Math.max(R.canvas.height,i.h));(R.canvas.width!==s||R.canvas.height!==M)&&(R.canvas.width=s,R.canvas.height=M),i={x:Math.min(i.x,n-s),y:Math.min(i.y,h-M),w:s,h:M};const B=R.ctx;B.globalCompositeOperation="copy",B.imageSmoothingEnabled=!1,B.drawImage(a,i.x,i.y,i.w,i.h,0,0,i.w,i.h),e.texSubImage2D(e.TEXTURE_2D,0,i.x,h-i.y-i.h,e.RGBA,e.UNSIGNED_BYTE,R.canvas)}else i=null,e.texSubImage2D(e.TEXTURE_2D,0,0,0,e.RGBA,e.UNSIGNED_BYTE,a);return r&&e.generateMipmap(e.TEXTURE_2D),i??null},j=S(),de=S();if(!j.ctx||!de.ctx)return null;const fe=12,T=new Map;let X=0;const ye=(t,a)=>{const r=S();return r.canvas.width=t,r.canvas.height=a,r},b=(t,a,r,i)=>{const n=`${t}x${a}|${r}x${i}`;let h=T.get(n);if(!h){if(T.size>=fe){let s="",M=1/0;for(const[P,_]of T)_.used<M&&([s,M]=[P,_.used]);const B=T.get(s);for(const P of B?[B.back,B.front]:[])P&&(P.canvas.width=P.canvas.height=0);T.delete(s)}T.set(n,h={back:ye(t,a),front:null,used:0})}return r&&!h.front&&(h.front=ye(r,i)),h.used=++X,h},pe={most:2},Fe=(t,a)=>{var n,h;const r=t.refraction;if(!r||(n=t.blob)!=null&&n.material||$(r.blurMix??1)<1)return 0;const i=Math.max(0,r.blur??0)*Math.min(1,Math.max(.05,((h=t.tune)==null?void 0:h.frostEdge)??1))*a;return i>0?$(Math.floor(Math.log2(i*.8)-.5),0,pe.most):0},Ae=new Map,ce=S();if(!ce.ctx)return null;const Ge=[],ge=new Map,O=.5,C=new Set,V=.25,J=2,Ce=document.createElement("canvas"),I=Ce.getContext("2d",{willReadFrequently:!0}),W=t=>{if(!I)return null;const a=Math.max(1,Math.round(t.width*V)),r=Math.max(1,Math.round(t.height*V));return(Ce.width<a||Ce.height<r)&&(Ce.width=Math.max(Ce.width,a),Ce.height=Math.max(Ce.height,r)),I.globalCompositeOperation="copy",I.imageSmoothingQuality="high",I.drawImage(t,0,0,t.width,t.height,0,0,a,r),I.getImageData(0,0,a,r).data},ze=(t,a)=>{if(t.length!==a.length)return!0;for(let r=0;r<t.length;r++)if(Math.abs(t[r]-a[r])>J)return!0;return!1};let _e;const ft=()=>{if(_e!==void 0)return _e;_e=null;const t=l(e.FRAGMENT_SHADER,zs),a=e.createProgram(),r=e.createFramebuffer();return!t||!a||!r||(e.attachShader(a,d),e.attachShader(a,t),e.bindAttribLocation(a,k,"a"),e.linkProgram(a),!e.getProgramParameter(a,e.LINK_STATUS))?null:(e.useProgram(a),e.uniform1i(e.getUniformLocation(a,"uWas"),4),e.uniform1i(e.getUniformLocation(a,"uNext"),5),e.useProgram(g),_e={program:a,at:e.getUniformLocation(a,"uMix"),fbo:r,sure:!1})},ie=t=>{[t.pic,t.next]=[t.next,t.pic],t.since=0},xt=(t,a,r,i)=>{const n=ft();if(!n)return ie(t);if(e.activeTexture(e.TEXTURE4),e.bindTexture(e.TEXTURE_2D,t.was.tex),e.activeTexture(e.TEXTURE5),e.bindTexture(e.TEXTURE_2D,t.next.tex),e.activeTexture(e.TEXTURE2),A(t.pic,t.w,t.h,!0),e.bindFramebuffer(e.FRAMEBUFFER,n.fbo),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t.pic.tex,0),!n.sure&&(n.sure=!0,e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE))return e.bindFramebuffer(e.FRAMEBUFFER,null),_e=null,ie(t);e.viewport(0,0,t.w,t.h),e.useProgram(n.program),e.uniform4f(n.at,t.dx,t.dy,a,0),e.drawArrays(e.TRIANGLES,0,3),e.bindFramebuffer(e.FRAMEBUFFER,null),e.useProgram(g),e.viewport(0,0,r,i),e.generateMipmap(e.TEXTURE_2D)},He=400,kt=2e3;let ut=!1,wt=!1;const Te={back:v(!0),front:v(!1)};e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,Te.front),e.activeTexture(e.TEXTURE0);const It=120,mt={reach:48,after:600};e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!0),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),e.uniform1i(e.getUniformLocation(g,"uBack"),0),e.uniform1i(e.getUniformLocation(g,"uFront"),1),e.uniform1i(e.getUniformLocation(g,"uAround"),2);const dt={area:15e4,sigma:5,texel:2.5,most:3};e.uniform1i(e.getUniformLocation(g,"uFrostPic"),3);const pt=e.getUniformLocation(g,"uFrostPass");let Bt=0;const p={tex:null,fbo:null,w:0,h:0,broken:!1},ao=(t,a)=>{if(p.broken)return!1;if(p.tex&&p.w>=t&&p.h>=a)return!0;const r=Math.max(p.w,t),i=Math.max(p.h,a);return p.tex&&e.deleteTexture(p.tex),p.tex=e.createTexture(),e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,p.tex),m(!1),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA8,r,i),p.fbo??(p.fbo=e.createFramebuffer()),e.bindFramebuffer(e.FRAMEBUFFER,p.fbo),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,p.tex,0),p.broken=e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE,e.bindFramebuffer(e.FRAMEBUFFER,null),p.w=r,p.h=i,!p.broken},st=new Map,Ct=t=>(st.has(t)||st.set(t,e.getUniformLocation(g,t)),st.get(t)??null),nt=[],Je=[],me=[],E=(t,a,r,i,n)=>{Je.push(t),me.push(r===void 0?1:i===void 0?2:n===void 0?3:4),nt.push(a,r??0,i??0,n??0)},Vo=new Map,Ao=()=>{for(let t=0;t<Je.length;t++){const a=t*4,r=nt[a],i=nt[a+1],n=nt[a+2],h=nt[a+3];let s=Vo.get(Je[t]);if(s&&s[0]===r&&s[1]===i&&s[2]===n&&s[3]===h)continue;s?[s[0],s[1],s[2],s[3]]=[r,i,n,h]:Vo.set(Je[t],s=[r,i,n,h]);const M=Ct(Je[t]);me[t]===1?e.uniform1f(M,r):me[t]===2?e.uniform2f(M,r,i):me[t]===3?e.uniform3f(M,r,i,n):e.uniform4f(M,r,i,n,h)}},so=new WeakMap,Ye=new Set,go=window.matchMedia("(prefers-reduced-motion: reduce)");let Lt=!1;const Ut=document.createElement("canvas");Ut.width=Ut.height=1;const bt=Ut.getContext("2d",{willReadFrequently:!0}),no=/^(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)|black|white|transparent)$/i,Ft=new Map,Ko=t=>{if(!bt)return[1,1,1,1];const a=no.test(t)&&!/currentcolor/i.test(t),r=a?Ft.get(t):void 0;if(r)return[r[0],r[1],r[2],r[3]];const i=document.createElement("span");i.style.color=t,document.body.appendChild(i);const n=getComputedStyle(i).color;i.remove(),bt.clearRect(0,0,1,1),bt.fillStyle=n,bt.fillRect(0,0,1,1);const[h,s,M,B]=bt.getImageData(0,0,1,1).data;return a&&(Ft.size>400&&Ft.clear(),Ft.set(t,[h/255,s/255,M/255,B/255])),[h/255,s/255,M/255,B/255]},se={x:0,y:0,active:!1,moved:!1,mix:0},xe={x:0,y:0,over:null,id:-1},rt=new Map;let xo=!1;const je=t=>t.canvas.parentElement,No=t=>!!t.blob&&Math.abs(xe.x-(t.sx-t.bodyX+t.blob.x))<=t.blob.hx&&Math.abs(xe.y-(t.sy+t.blob.y))<=t.blob.hy,wo=(t,a)=>{if((Math.abs(xe.x-a.sx)>a.hx||Math.abs(xe.y-a.sy)>a.hy)&&!No(a))return!1;if(a.free)return!0;const r=je(t);return!!r&&xe.over instanceof Node&&r.contains(xe.over)&&!r.matches(':disabled, [data-disabled], [aria-disabled="true"]')},Ee=t=>{const a=je(t);for(const[r,i]of rt){const n=je(r);if(r!==t&&!i.free&&r.visible&&a&&n&&n!==a&&a.contains(n)&&wo(r,i))return!1}return!0},Jo=(t,a,r)=>{const i=rt.get(t);if(!i)return!1;const n=i.press||i.key,h=n?Pt.press:0;if(r){const s=i.glow.x!==h;return i.glow.x=h,i.glow.v=0,s}return Tt(i.glow,h,n?{omega:2*Math.PI/Math.max(Pt.rise,.01),zeta:$(1-Pt.riseBounce,.05,1)}:{omega:2*Math.PI/Math.max(Pt.fade,.01),zeta:1},a)},Qe=":is([role=option],[role=menuitem],[data-glass-item],[data-glass-pick])",vt=new Map,ro=(t,a=!1)=>{if(a)return{...ro(t),...ks};if(t<=0)return qo;if(t>=1)return xa;const r={...qo};for(const i of Object.keys(r))r[i]=Ke(qo[i],xa[i],t);return r},At=(t,a,r,i,n,h=!1,s=!1)=>{const M=je(t);if(!M)return null;let B=vt.get(t);B||vt.set(t,B={glow:{x:0,v:0},spread:{x:0,v:0},x:0,y:0,hold:0,level:0,small:0,height:0,by:-1,key:!1,choice:!1,halo:!1,brief:!1});const P=M.getBoundingClientRect();B.glow.x<.08&&(B.spread.x=B.spread.v=0),B.x=a===void 0?0:$(a-(P.left+P.width/2),-P.width/2,P.width/2),B.y=r===void 0?0:$(r-(P.top+P.height/2),-P.height/2,P.height/2),B.choice=!!i,B.halo=h,B.brief=s,B.height=(i??n??M).offsetHeight,B.small=i?0:1-Ot(2,2.4,(n??M).offsetWidth/Math.max(B.height,1));const _=ro(B.small,B.brief);return B.level=Math.min(Math.max(B.glow.x,0)+(i?_.select:1),_.stack),B.hold=_.hold,H(),B},Qo=(t,a,r)=>{const i=vt.get(t);if(!i)return!1;if(r){const P=i.glow.x!==0;return i.glow.x=i.glow.v=i.spread.x=i.spread.v=i.hold=0,P}const n=i.by!==-1||i.key||i.hold>0,h=i.hold>0;i.hold=Math.max(0,i.hold-a);const s=ro(i.small,i.brief),M=Tt(i.glow,n?i.level:0,{omega:n?s.riseSpeed:s.fadeSpeed,zeta:1},a),B=Tt(i.spread,n||i.glow.x>.004?1:0,{omega:s.spreadSpeed,zeta:1},a);return h||M||B&&i.glow.x>.004},Po=t=>{const a=vt.get(t);if(!a||a.glow.x<=.004)return;const r=ro(a.small,a.brief),i=Math.max(.5,t.grow??1),n=$(a.spread.x),h=a.choice?r.selectReach+r.selectSpread*n:r.reach+r.spread*n;return{x:a.x/i,y:a.y/i,r:a.height*h,amount:Math.max(0,a.glow.x)*r.amount,blob:1,halo:a.halo?{around:"body",amount:r.halo}:void 0}},ke=new Map,Do=t=>{let a=ke.get(t);return a||ke.set(t,a={x:{x:0,v:0},y:{x:0,v:0},by:null,driftX:0,driftY:0,own:null,moved:"",scaled:""}),a},zo=(t,a)=>{const r=t.getBoundingClientRect();return{x:r.left+r.width/2-a.x.x,y:r.top+r.height/2-a.y.x}},Oo=(t,a)=>{a.by=null,t.held=!1},Zo=(t,a,r)=>{const i=ke.get(t);if(!i&&t.grow===void 0)return!1;const n=je(t);if(!n)return!1;const h=i??Do(t);h.by&&t.pull!==!0&&Oo(t,h);let s=1,M=1,B=!1;if(r)h.x.x=h.x.v=h.y.x=h.y.v=h.driftX=h.driftY=0;else if(h.by||h.x.x!==0||h.y.x!==0||h.x.v!==0||h.y.v!==0||h.driftX!==0||h.driftY!==0){const te=Math.max(n.offsetWidth,1),q=Math.max(n.offsetHeight,1),le=Math.max(te,q),Q=le<=Re.smallUntil;let be=0,z=0;const D=h.by;if(D){const Se=zo(n,h),Mt=Q?D.nowX-D.x-(Se.x-D.cx):D.nowX-$(D.nowX,Se.x-te/2,Se.x+te/2),gt=Q?D.nowY-D.y-(Se.y-D.cy):D.nowY-$(D.nowY,Se.y-q/2,Se.y+q/2),Nt=Q?Re.smallReach+Re.smallReachPerPx*le:Math.min(Re.reachMax,Re.reach+Re.reachPerPx*le);be=Ka(Mt,Nt,Re.resistance),z=Ka(gt,Nt,Re.resistance),a>0&&(h.driftX+=((Se.x-D.lastX)/a-h.driftX)*Math.min(1,a*Re.driftIn),h.driftY+=((Se.y-D.lastY)/a-h.driftY)*Math.min(1,a*Re.driftIn)),D.lastX=Se.x,D.lastY=Se.y}else h.driftX=Math.abs(h.driftX)<1?0:h.driftX*Math.exp(-a*Re.driftOut),h.driftY=Math.abs(h.driftY)<1?0:h.driftY*Math.exp(-a*Re.driftOut);const Me=D?{omega:2*Math.PI/(Re.follow+Re.followPerPx*D.size),zeta:1}:{omega:2*Math.PI/Re.release,zeta:1-Re.releaseBounce},he=Tt(h.x,be,Me,a),Ue=Tt(h.y,z,Me,a),We=Q?Re.smallStretchMax:Re.stretchMax,K=(Se,Mt,gt)=>Math.min(We,Re.stretch*Math.abs(Se.x)/Mt+Re.stretchPerSpeed*Math.abs(Se.v)+Re.stretchPerDrift*Math.abs(gt)),Y=K(h.x,te,h.driftX),Xe=K(h.y,q,h.driftY);s=(1+Y)/Math.sqrt(1+Xe),M=(1+Xe)/Math.sqrt(1+Y),B=!!D||he||Ue||h.driftX!==0||h.driftY!==0}const P=Math.abs(h.x.x)>.01||Math.abs(h.y.x)>.01,_=`${h.x.x.toFixed(3)}px`,L=`${h.y.x.toFixed(3)}px`,y=P?h.own?`calc(${h.own[0]} + ${_}) calc(${h.own[1]??"0px"} + ${L})`:`${_} ${L}`:"",f=t.grow??1,F=Math.abs(s-1)<1e-4&&Math.abs(M-1)<1e-4,N=F?f===1?"":f.toFixed(4):`${(f*s).toFixed(5)} ${(f*M).toFixed(5)}`;(y!==h.moved||N!==h.scaled)&&(B=!0),y!==h.moved&&(n.style.translate=h.moved=y),N!==h.scaled&&(n.style.scale=h.scaled=N);const oe=t.pulled??(t.pulled={x:0,y:0,sx:1,sy:1});return oe.x=P?h.x.x:0,oe.y=P?h.y.x:0,oe.sx=F?1:s,oe.sy=F?1:M,B},ee=t=>{const a=se.x-t.screenX,r=se.y-t.screenY,i=Math.hypot(a,r),n=t.cursorLight?se.mix:0;return{aim:n>0&&i>.5?Math.round(Math.atan2(r,a)*(360/Math.PI))*Math.PI/360:-Math.PI/2,mix:n}},Ze=(t,a)=>{const r=a.pointerLight!==!1?$(t.glow.x):0;if(r<=0)return null;const i=.2126*a.surface[0]+.7152*a.surface[1]+.0722*a.surface[2],n=t.onBlob&&t.blob?Math.max(t.blob.hx,t.blob.hy):Math.max(a.hx,a.hy),h=$(Pt.size*2*n,Pt.sizeMin,Math.max(Pt.sizeMin,Pt.sizeMax));return[t.x,t.y,h,r*$(Ke(Pt.strengthDark,Pt.strength,Ot(.25,.6,i)))]},Le=4,Oe=Array.from({length:Le},(t,a)=>["uNear","uNearShape","uNearTint","uNearLine","uNearLook","uNearShade","uNearMirror","uNearGlow","uNearLight"].map(r=>`${r}[${a}]`)),et=Array.from({length:Le},(t,a)=>`uNearPair[${a}]`),Ie=Oe[0].length*4+2,tt=t=>{var a;return t.refraction?t.strength*Math.max(0,((a=t.tune)==null?void 0:a.mirror)??1)*$((1-t.refraction.frost)/.4):0},io=t=>{const a=t.reflection?$(t.reflection.height*ae.reach,ae.reachMin,Math.max(ae.reachMin,ae.reachMax)):0;return{deep:Math.max(.01,ae.depth)*Math.max(1,Math.min(t.hx,t.hy,a||1/0)),reach:tt(t)>0&&t.reflection?a:0,soft:Math.max(0,ae.soft)*a}},it=new Map;let Yt=new Set,jt=!1;const qe=(t,a)=>{const r=je(t);if(!r||!a||a.width<2||a.height<2)return null;const i=a.scale&&a.scale>0?a.scale:1,n=Math.max(0,Math.min(a.radius,a.hx-.5,a.hy-.5)),h=a.refraction?(a.band??0)*a.unit:0;return{v:t,m:a,host:r,g:i,sx:a.screenX,sy:a.screenY,x:a.screenX+a.bodyX*i,y:a.screenY,hx:Math.max(a.hx,.5*a.unit)*i,hy:Math.max(a.hy,.5*a.unit)*i,r:n*i,fr:Math.min(Math.max(n,h),Math.max(0,Math.min(a.hx,a.hy)-.5))*i,rest:Yo*a.unit*i,du:a.unit*i}},lt=t=>Number.parseInt(getComputedStyle(t).zIndex)||0,lo=(t,a,r,i,n)=>{const h=1/t.du,s=a.m,M=s.refraction,B=s.border?Math.max(0,s.borderWidth??1):0,P=s.border??s.color;n.push((a.x-t.sx)*h,(a.y-t.sy)*h,a.hx*h,a.hy*h),n.push(a.r*h,a.fr*h,Math.max(r*h,.001),Math.max(s.bevel,2)*a.du*h),n.push(s.color[0],s.color[1],s.color[2],M?$(M.frost):0),n.push(P[0],P[1],P[2],B>0?$(s.borderAlpha??1):0),n.push(((M==null?void 0:M.refract)??0)*a.du*h,M?1:0,B*a.g*h,ee(s).aim),n.push(s.shadow*s.strength,s.shadowSoftness*a.du*h,s.shadowOffset*a.du*h,a.du*h);const _=io(s),L=tt(t.m);n.push(_.deep*a.g*h,_.reach*a.g*h,_.soft*a.g*h,L>0?tt(s)/L:0);const y=s.glow??Po(a.v);y?n.push((a.sx+y.x*a.g-t.sx)*h,(a.sy+y.y*a.g-t.sy)*h,y.r*a.g*h,Math.max(0,y.amount)):n.push(0,0,1,0);const f=rt.get(a.v),F=f?Ze(f,s):null;F?n.push((a.sx+F[0]*a.g-t.sx)*h,(a.sy+F[1]*a.g-t.sy)*h,F[2]*a.g*h,F[3]):n.push(0,0,1,0);const[N,oe]=[lt(t.host),lt(a.host)];n.push((N!==oe?oe>N:t.host.compareDocumentPosition(a.host)&Node.DOCUMENT_POSITION_FOLLOWING)?1:0,i)},bo=t=>{const a=[],r=new Set;for(const s of Ye){if(s.button!==!0||!s.visible)continue;r.add(s);let M=t.get(s);M===void 0&&t.set(s,M=s.lens(!1));const B=qe(s,M);B&&a.push(B)}Yt=r;const i=new Set,n=new Set,h=new Set;for(const s of a){const M=[];for(const y of a){if(y===s||s.host.contains(y.host)||y.host.contains(s.host))continue;const f=ls(Math.min(s.rest,y.rest));if(f<=0)continue;const F=Math.max(Math.abs(y.x-s.x)-s.hx-y.hx,Math.abs(y.y-s.y)-s.hy-y.hy),N=f*(1-Ot(.5,1,F/f));N>.05&&M.push({b:y,gap:F,k:N,join:(1-Ot(f/4,f/2,F))*$(oo.light)})}M.sort((y,f)=>y.gap-f.gap);const B=[],P=[];for(const{b:y,k:f,join:F}of M.slice(0,Le))lo(s,y,f,F,B),P.push(y.host);const _=it.get(s.v);(((_==null?void 0:_.length)??0)!==B.length||B.some((y,f)=>y!==_[f]))&&i.add(s.v),B.length?(it.set(s.v,B),h.add(s.v)):it.delete(s.v);const L=s.v.near??[];(L.length!==P.length||P.some(y=>!L.includes(y)))&&(s.v.near=P.length?P:void 0,n.add(s.v))}for(const s of[...it.keys()])h.has(s)||(it.delete(s),i.add(s));return{changed:i,regrouped:n}},qt={grain:32,most:.85},Ne=(t,a,r,i,n,h)=>{var le,Q;const s=a.refraction;if(!(s!=null&&s.part)||h||(s.blur??0)>0||(s.radial??0)>0||s.bezel&&s.bezel.depth>0||s.magnify<=-1||a.blob||a.droplet&&a.droplet.r>0||(le=a.droplets)!=null&&le.length||t.button===!0&&oo.on&&((Q=it.get(t))!=null&&Q.length))return null;const M=a.unit,B=s.magnify>=0?1:1/(1+s.magnify),P=Math.max(a.hx,M/2)+2,_=Math.max(a.hy,M/2)+2,L=Math.abs(s.refract)*(1+.35*Math.abs(s.dispersion))*M,y=Math.max(s.blurCenter,s.blurEdge)+Math.log2(Math.max(M*r/2.27,.001)),f=2**(Math.ceil(Math.max(y,0))+2)+4,F=(be,z,D)=>{const Me=Math.max(0,Math.floor($(be*r,0,D)-f)),he=Math.min(D,Math.ceil($(z*r,0,D)+f)),Ue=Math.min(D,Math.ceil((he-Me)/qt.grain)*qt.grain);return[Math.max(0,Math.min(Me,D-Ue)),Ue]},[N,oe]=F(a.cx+Math.min(0,B*(a.bodyX-P))-L,a.cx+Math.max(0,B*(a.bodyX+P))+L,i),[te,q]=F(a.cy-B*_-L,a.cy+B*_+L,n);return oe*q<qt.most*i*n?{x:N,y:te,w:oe,h:q}:null},ct=(t,a)=>!t||!!a&&t.x<=a.x&&t.y<=a.y&&t.x+t.w>=a.x+a.w&&t.y+t.h>=a.y+a.h,Xt={pad:3,most:.85},ea=(t,a,r,i,n,h)=>{var le;if(n||h||t.blob||t.droplet&&t.droplet.r>0||(le=t.droplets)!=null&&le.length)return null;const s=t.unit,M=Math.max(t.hx/s,.5),B=Math.max(t.hy/s,.5);let P=M,_=B,L=B;if(t.shadow*t.strength>0){const Q=t.shadowSoftness,be=t.shadowOffset;if(!(Q>0)||!Number.isFinite(be))return null;P=M+1.5*Q,_=B+Math.max(0,Q-be,1.5*Q-1.6*be),L=B+Math.max(0,Q+be,1.5*Q+1.6*be)}const y=s*a,f=(t.cx+t.bodyX)/s,F=t.cy/s,N=Math.max(0,Math.floor((f-P)*y)-Xt.pad),oe=Math.min(r,Math.ceil((f+P)*y)+Xt.pad),te=Math.max(0,Math.floor((F-_)*y)-Xt.pad),q=Math.min(i,Math.ceil((F+L)*y)+Xt.pad);return oe>N&&q>te&&(oe-N)*(q-te)<Xt.most*r*i?{x:N,y:te,w:oe-N,h:q-te}:null},ne=(t,a,r,i,n=!1,h=!1)=>{var Ra,Ta,ka,Ba,Ca,La,Fa,Aa,Na,Pa,Da,za,Oa,Ia;const s=i!==void 0?i:t.lens(a);let M=so.get(t);if(M||so.set(t,M={sent:[],box:""}),!s||s.width<2||s.height<2){t.ctx.clearRect(0,0,t.canvas.width,t.canvas.height),M.sent.length=0;return}const B=`${s.left}|${s.top}|${s.width}|${s.height}`;if(B!==M.box){M.box=B;const x=t.canvas.style;x.left=`${s.left}px`,x.top=`${s.top}px`,x.width=`${s.width}px`,x.height=`${s.height}px`}const P=Math.min(window.devicePixelRatio||1,2),_=Math.max(2,Math.round(s.width*P)),L=Math.max(2,Math.round(s.height*P));(t.canvas.width!==_||t.canvas.height!==L)&&(t.canvas.width=_,t.canvas.height=L,M.sent.length=0);const y=s.unit,f=s.refraction;let F=!0,N,oe;const te=!!f&&f.paint.length>1,q=Fe(s,P),le=f!=null&&f.part?Ne(t,s,P,_,L,q):null;if(f){N=Ae.get(t),N||Ae.set(t,N={back:{tex:null,w:0,h:0},front:{tex:null,w:0,h:0},w:0,h:0,skip:0,at:0,held:null,near:-1/0});const x=performance.now(),Ve=N.w===_&&N.h===L&&N.skip===q,$e=ct(N.held,le);se.active&&Math.abs(se.x-s.screenX)<=s.width/2+mt.reach&&Math.abs(se.y-s.screenY)<=s.height/2+mt.reach&&(N.near=x);const ht=h&&x-N.near>mt.after;if(F=!r&&Ve&&$e&&(n||ht||x-N.at<It),!F){const Et=q?Math.max(2,Math.ceil(_/2**q)):_,Rt=q?Math.max(2,Math.ceil(L/2**q)):L,Pe=b(Et,Rt,te?_:0,te?L:0);Pe.back.ctx.setTransform(1,0,0,1,0,0),Pe.back.ctx.clearRect(0,0,Et,Rt),q?Pe.back.ctx.setTransform(Et/s.width,0,0,Rt/s.height,0,0):Pe.back.ctx.setTransform(P,0,0,P,0,0),te&&Pe.front&&(Pe.front.ctx.setTransform(1,0,0,1,0,0),Pe.front.ctx.clearRect(0,0,_,L),Pe.front.ctx.setTransform(P,0,0,P,0,0)),F=f.paint(Pe.back.ctx,(Pe.front??de).ctx)===!1&&Ve&&$e,F||(oe=Pe,N.w=_,N.h=L,N.skip=q,N.at=x)}}nt.length=Je.length=me.length=0;const Q=f?$((1-f.frost)/.4):0,be=s.strength*Math.max(0,((Ra=s.tune)==null?void 0:Ra.mirror)??1)*Q,z=be>.001?s.reflection:void 0;if(a&&s.reflection&&!z){const x=ge.get(t);x&&(x.due=!0)}let D,Me=!1,he,Ue=-1;if(z){let x=ge.get(t);x||(ft(),ge.set(t,x={pic:{tex:null,w:0,h:0},was:{tex:null,w:0,h:0},next:{tex:null,w:0,h:0},since:0,over:0,even:!1,dx:0,dy:0,glance:null,w:0,h:0,at:0,left:0,top:0,reach:0,due:!0,timer:0,busy:!1})),he=x;const Ve=x,$e=$(z.height*ae.reach,ae.reachMin,Math.max(ae.reachMin,ae.reachMax)),ht=Math.max(2,Math.ceil((s.width+2*$e)*O)),Et=Math.max(2,Math.ceil((s.height+2*$e)*O)),Rt=performance.now();if((a||z.live&&r||x.w!==ht||x.h!==Et||x.reach!==$e)&&(x.due=!0),!(x.due&&x.w&&t.around==="moving"&&!z.live)){if(x.due&&x.w&&ut&&!z.live&&Rt-x.at<kt)x.busy=!0;else if(x.due&&x.w&&Rt-x.at<He)x.timer||(x.timer=window.setTimeout(()=>{Ve.timer=0,ge.get(t)===Ve&&(t.repaint=!0,H())},He-(Rt-x.at)));else if(x.due){x.due=!1,(ce.canvas.width!==ht||ce.canvas.height!==Et)&&(ce.canvas.width=ht,ce.canvas.height=Et);const Pe=ce.ctx;Pe.setTransform(1,0,0,1,0,0),Pe.clearRect(0,0,ht,Et),Pe.setTransform(O,0,0,O,$e*O,$e*O),z.paint(Pe,$e),D=x,x.since&&Rt-x.since>=x.over&&ie(x);const Ua=Math.max(0,z.live?Math.min(ae.fade,He):ae.fade),Xa=x.pic.tex!==null&&x.w===ht&&x.h===Et&&x.reach===$e,ca=Ua>0?W(ce.canvas):null;Xa&&ca&&x.glance&&ze(ca,x.glance)&&ft()?(Me=!0,x.since=Rt,x.over=Ua,x.even=!!z.live,x.dx=(s.left-x.left)*O/ht,x.dy=-(s.top-x.top)*O/Et):Xa||(x.since=0),x.glance=ca,x.w=ht,x.h=Et,x.at=Rt,x.left=s.left,x.top=s.top,x.reach=$e,Ge.push(x),F=!1}}if(x.since){F=!1;const Pe=(Rt-x.since)/x.over;Ue=Pe>=1?1:x.even?Pe:.5-.5*Math.cos(Math.PI*Pe),Pe<1&&C.add(t)}E("uAroundBox",(x.left-s.left-x.reach)/y,(x.top-s.top-x.reach)/y,x.w/O/y,x.h/O/y),E("uAroundScale",O*y),E("uReach",$e/y)}else E("uAroundBox",0,0,1,1),E("uAroundScale",1),E("uReach",0);E("uTextured",f?1:0),E("uRefract",(f==null?void 0:f.refract)??0),E("uMag",(f==null?void 0:f.magnify)??0),E("uDisp",(f==null?void 0:f.dispersion)??0),E("uBlurCenter",(f==null?void 0:f.blurCenter)??0),E("uBlurEdge",(f==null?void 0:f.blurEdge)??0),E("uBlurShift",Math.log2(Math.max(y*P/2.27,.001))),E("uFrost",(f==null?void 0:f.frost)??0),E("uBackSkip",q),E("uFrostBlur",Math.max(0,(f==null?void 0:f.blur)??0)/y),E("uFrostMix",$((f==null?void 0:f.blurMix)??1));const We=Math.max(0,(f==null?void 0:f.radial)??0);E("uRadial",We*window.innerWidth/y,We*window.innerHeight/y);const K=f!=null&&f.bezel&&f.bezel.depth>0?f.bezel:void 0;E("uBezel",K?K.depth/y:0,K?K.bend/y:0,K?$(K.zoom??1,.25,8):1,K?Math.max(0,K.split??0):0),E("uBezelShine",K?$(K.shine??0):0),E("uCssPx",1/y),E("uSize",_,L),E("uRoom",Math.max(0,((Ta=s.room)==null?void 0:Ta.x)??0)*P,Math.max(0,((ka=s.room)==null?void 0:ka.top)??0)*P),E("uUnit",y*P),E("uDevicePx",1/(y*P)),E("uCenter",s.cx/y,s.cy/y),E("uHalf",Math.max(s.hx/y,.5),Math.max(s.hy/y,.5));const Y=Math.max(0,Math.min(s.radius,s.hx-.5,s.hy-.5)/y);E("uRadius",Y);const Xe=f?K?K.depth/y:s.band??0:0;E("uBand",Xe);const Se=x=>Math.min(Math.max(x,Xe),Math.max(0,(Math.min(s.hx,s.hy)-.5)/y));E("uFieldRadius",Se(Y));const[Mt,gt,Nt,Wt]=s.corners?s.corners.map(x=>Math.max(0,Math.min(x,s.hx-.5,s.hy-.5)/y)):[Y,Y,Y,Y];E("uCorners",Mt,gt,Nt,Wt),E("uFieldCorners",Se(Mt),Se(gt),Se(Nt),Se(Wt)),E("uBodyX",s.bodyX/y),E("uDrop",(((Ba=s.droplet)==null?void 0:Ba.x)??0)/y,(((Ca=s.droplet)==null?void 0:Ca.r)??0)/y,(((La=s.droplet)==null?void 0:La.k)??0)/y);const St=s.droplets,Xo=St?Math.min(Ja.length,St.length):0;E("uDropCount",Xo);for(let x=0;x<Xo;x++)E(Ja[x],St[x].x/y,St[x].y/y,St[x].r/y,St[x].k/y);const G=s.blob;E("uBlob",((G==null?void 0:G.x)??0)/y,((G==null?void 0:G.y)??0)/y,((G==null?void 0:G.hx)??0)/y,((G==null?void 0:G.hy)??0)/y),E("uBlobShape",((G==null?void 0:G.r)??0)/y,((G==null?void 0:G.k)??0)/y),E("uBlobNeck",(((Fa=G==null?void 0:G.neck)==null?void 0:Fa.x)??0)/y,(((Aa=G==null?void 0:G.neck)==null?void 0:Aa.w)??0)/y),E("uBlobFade",((Na=G==null?void 0:G.fade)==null?void 0:Na.amount)??0,((Pa=G==null?void 0:G.fade)==null?void 0:Pa.reach)??.5);const ue=G==null?void 0:G.material;E("uBlobMat",$((ue==null?void 0:ue.frost)??0),Math.max(0,(ue==null?void 0:ue.blur)??0)/y,Math.max(.05,(ue==null?void 0:ue.bendCurve)??1.6),.35*Math.max(.05,(ue==null?void 0:ue.bendDepth)??1)),E("uBlobLine",Math.max(0,(ue==null?void 0:ue.borderWidth)??0)/y,$((ue==null?void 0:ue.borderAlpha)??0),ue?1:0,$((ue==null?void 0:ue.borderShade)??1));const To=(ue==null?void 0:ue.color)??s.color;E("uBlobLook",To[0],To[1],To[2],Math.max(0,(ue==null?void 0:ue.saturation)??((Da=s.tune)==null?void 0:Da.saturation)??1)),E("uBevel",Math.max(s.bevel,2));const we=s.tune??{};E("uRim",.55*s.strength*(we.rim??1)),E("uCaustic",.08*s.strength*(we.caustic??1)),E("uInner",.1*s.strength*(we.inner??1)),E("uTopRefl",.3*s.strength*(we.reflection??1)),E("uTopBase",.02*s.strength*(we.reflection??1)),E("uRimWidth",Math.max(.05,we.rimWidth??1)),E("uFresnel",.02*(we.fresnel??1));const ot=s.reflection?$(s.reflection.height*ae.reach,ae.reachMin,Math.max(ae.reachMin,ae.reachMax)):0,ko=Math.max(.01,ae.depth)*Math.max(1,Math.min(s.hx,s.hy,ot||1/0))/y;E("uMirror",$(ae.line)*be,ae.band*be,ko,$(ae.dim)),E("uSoft",Math.max(0,ae.soft)*ot/y);const eo=Math.max(ae.near+ae.mid+ae.far,.001);E("uSeen",ae.near/eo,ae.mid/eo,ae.far/eo,Math.max(0,ae.gain)),E("uBounce",Math.max(0,ae.bounce),$(ae.tint)*Q),E("uFall",Math.max(.05,ae.fall)),E("uUnder",Math.max(0,ae.under),Math.max(ae.under+.001,ae.underFull)),E("uBendCurve",Math.max(.05,we.bendCurve??1.6)),E("uEdgeBand",.35*Math.max(.05,we.bendDepth??1)),E("uSaturation",Math.max(0,we.saturation??1)),E("uFrostEdge",Math.max(.05,we.frostEdge??1)),E("uShadow",s.shadow*s.strength),E("uShadowSoft",s.shadowSoftness),E("uShadowOffset",s.shadowOffset),E("uShadowFlush",s.shadowFlush?1:0),E("uSurface",...s.surface),E("uColor",...s.color),E("uEdgeClear",s.edgeClear),E("uBorder",...s.border??s.color);const _o=s.outline&&s.outline.alpha>0?Math.max(0,s.outline.width):0;E("uBorderWidth",s.border?(Math.max(0,s.borderWidth??1)+_o)/y:0),E("uOutline",...((za=s.outline)==null?void 0:za.color)??s.color,_o?$(s.outline.alpha):0),E("uOutlineWidth",_o/y),E("uBorderAlpha",$(s.borderAlpha??1));const{aim:uo,mix:fo}=ee(s);E("uLightDir",Math.cos(uo),Math.sin(uo)),E("uLightMix",fo);const re=s.glow??Po(t);E("uGlow",((re==null?void 0:re.x)??0)/y,((re==null?void 0:re.y)??0)/y,((re==null?void 0:re.r)??0)/y,Math.max(0,(re==null?void 0:re.amount)??0)),E("uGlowHalo",re!=null&&re.halo?re.halo.around==="blob"&&G?2:1:0,$(((Oa=re==null?void 0:re.halo)==null?void 0:Oa.amount)??0)),E("uGlowBlob",$((re==null?void 0:re.blob)??1));let Z=rt.get(t);const mo=s.lightOf&&s.lightOf!==t?rt.get(s.lightOf):void 0;if(mo)Z={...mo,x:mo.x+mo.sx-mo.bodyX-s.screenX,y:mo.y+mo.sy-s.screenY};else if(s.pointerLight!==!1){if(!Z){const Ve=je(t);Z={glow:{x:0,v:0},x:0,y:0,press:!1,key:!1,free:!!Ve&&getComputedStyle(Ve).pointerEvents==="none",sx:0,sy:0,hx:0,hy:0,bodyX:0,blob:null,onBlob:!1},rt.set(t,Z)}Z.sx=s.screenX+s.bodyX,Z.sy=s.screenY,Z.hx=s.hx,Z.hy=s.hy,Z.bodyX=s.bodyX,Z.blob=G?{x:G.x,y:G.y,hx:G.hx,hy:G.hy}:null;const x=Z.press||xe.id!==-1&&wo(t,Z)&&Ee(t);x!==Z.press&&(xo=!0,x&&(Z.x=xe.x-s.screenX,Z.y=xe.y-s.screenY,Z.onBlob=No(Z)&&(Math.abs(xe.x-Z.sx)>Z.hx||Math.abs(xe.y-Z.sy)>Z.hy))),Z.press=x}const Wo=Z?Ze(Z,s):null;Wo?E("uLight",Wo[0]/y,Wo[1]/y,Wo[2]/y,Wo[3]):E("uLight",0,0,1,0);const to=t.button===!0&&oo.on?it.get(t):void 0,aa=to?Math.min(Le,to.length/Ie):0;E("uNearCount",aa),aa&&E("uNearFade",Math.max(.01,oo.lightFade));for(let x=0;x<aa;x++){const Ve=Oe[x];for(let $e=0;$e<Ve.length;$e++){const ht=x*Ie+$e*4;E(Ve[$e],to[ht],to[ht+1],to[ht+2],to[ht+3])}E(et[x],to[x*Ie+Ie-2],to[x*Ie+Ie-1])}if(F&&M.sent.length===nt.length&&nt.every((x,Ve)=>x===M.sent[Ve]))return;M.sent=nt.slice(),(o.width<_||o.height<L)&&(o.width=Math.max(o.width,_),o.height=Math.max(o.height,L)),e.viewport(0,0,_,L),e.activeTexture(e.TEXTURE0),N&&oe?N.held=U(N.back,oe.back.canvas,!0,le):e.bindTexture(e.TEXTURE_2D,(N==null?void 0:N.back.tex)??Te.back),e.activeTexture(e.TEXTURE1),N&&(oe!=null&&oe.front)&&te?U(N.front,oe.front.canvas,!1):e.bindTexture(e.TEXTURE_2D,te&&(N==null?void 0:N.front.tex)||Te.front),D&&Me?([D.pic,D.was]=[D.was,D.pic],e.activeTexture(e.TEXTURE5),U(D.next,ce.canvas,!0)):D&&(e.activeTexture(D.since?e.TEXTURE5:e.TEXTURE2),U(D.since?D.next:D.pic,ce.canvas,!0)),he!=null&&he.since&&(Ue>=1?ie(he):xt(he,Ue,_,L)),e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,(he==null?void 0:he.pic.tex)||Te.back),Ao();const Ma=f&&!(G!=null&&G.material)?Math.max(0,f.blur??0)*Math.min(1,Math.max(.05,we.frostEdge??1))*P:0,$t=Ma>=dt.sigma&&4*s.hx*s.hy*P*P>=dt.area?Math.min(dt.most,Math.floor(Ma/dt.texel)):0,Sa=$t>=2?Math.ceil(_/$t)+1:0,Ea=$t>=2?Math.ceil(L/$t)+1:0;if($t>=2&&ao(Sa,Ea)){const x=1/($t*p.w),Ve=1/($t*p.h);e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,Te.front),e.bindFramebuffer(e.FRAMEBUFFER,p.fbo),e.invalidateFramebuffer(e.FRAMEBUFFER,[e.COLOR_ATTACHMENT0]),e.viewport(0,0,Sa,Ea),e.uniform4f(pt,1,$t,x,Ve),e.drawArrays(e.TRIANGLES,0,3),e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,_,L),e.bindTexture(e.TEXTURE_2D,p.tex),e.uniform4f(pt,2,$t,x,Ve),Bt=2}else Bt&&(e.uniform4f(pt,0,1,0,0),Bt=0);const at=ea(s,P,_,L,aa,!!(re!=null&&re.halo));at&&(e.enable(e.SCISSOR_TEST),e.scissor(at.x,L-at.y-at.h,at.w,at.h)),e.drawArrays(e.TRIANGLES,0,3),t.ctx.clearRect(0,0,_,L),at?(e.disable(e.SCISSOR_TEST),t.ctx.drawImage(o,at.x,o.height-L+at.y,at.w,at.h,at.x,at.y,at.w,at.h)):t.ctx.drawImage(o,0,o.height-L,_,L,0,0,_,L),(Ia=t.drawn)==null||Ia.call(t)},Vt=new Set,Io=t=>{let a=!1;for(const r of[...Vt])r(t)?a=!0:Vt.delete(r);return a};let vo=!1,Kt=0;const yo=t=>{const a=Kt?Math.min((t-Kt)/1e3,.03333333333333333):.016666666666666666;Kt=t,vo=Io(a),vo?requestAnimationFrame(yo):Kt=0},co=()=>{vo||!Vt.size||(vo=!0,requestAnimationFrame(yo))};let Jt=0,ho=0;const ta=t=>{if(Jt=0,Lt)return;const a=ho?Math.min((t-ho)/1e3,1/30):1/60;ho=t;const r=go.matches,i=se.active&&!r?1:0,n=se.mix;se.mix+=(i-se.mix)*Math.min(1,a*6),Math.abs(se.mix-i)<.002&&(se.mix=i);const h=se.moved||se.mix!==n;se.moved=!1;let s=se.mix!==i;ut=wt||s,Io(a)&&(s=ut=!0);const M=[];let B=!1,P=!1,_=jt;jt=!1;for(const L of Ye){const y=L.step(a,r),f=Zo(L,a,r),F=y||f,N=Jo(L,a,r),oe=Qo(L,a,r),te=N||oe;(F||te)&&(s=ut=!0);const q=L.button===!0;q&&L.visible!==Yt.has(L)&&(_=!0);let le=C.delete(L);if(!L.visible)continue;const Q=L.repaint===!0;if(L.around==="changed"){const be=ge.get(L);be&&B?P=!0:(L.around=void 0,be&&(B=le=be.due=!0))}if(F||te||L.dirty||Q||h||le){const be=!(F||te||L.dirty||Q||h),z=L.dirty;L.dirty=!1,L.repaint=!1;const D=!(F||te||z||Q);q?M.push({v:L,refresh:z,repaint:F||z||Q,kept:be,lightOnly:D}):ne(L,z,F||z||Q,void 0,be,D)}}if(M.length||_){const L=new Map;for(const F of M)L.set(F.v,F.v.lens(F.refresh));const{changed:y,regrouped:f}=bo(L);for(const F of M)ne(F.v,F.refresh,F.repaint||f.has(F.v),L.get(F.v),F.kept,F.lightOnly&&!y.has(F.v)&&!f.has(F.v));for(const F of y)F.visible&&!M.some(N=>N.v===F)&&ne(F,!1,f.has(F),L.get(F))}if(xo&&(s=!0),xo=!1,s)for(const L of Ge)L.busy=!0;if(Ge.length=0,wt=s,s)H();else{Jt||(ho=0);let L=!1;for(const[y,f]of ge)f.busy&&(f.busy=!1,f.due=!0,f.at=0,y.repaint=!0,L=!0);L&&H()}(C.size||P)&&H()},H=()=>{!Jt&&!Lt&&(Jt=requestAnimationFrame(ta))},_t=()=>{for(const t of Ye)t.dirty=!0;H()},yt=120,ve={at:0,timer:0,boxes:new Set,beside:new Set},oa=()=>{const t=yt-(performance.now()-ve.at);if(t>1){ve.timer=window.setTimeout(oa,t);return}ve.timer=0,ve.boxes.clear();let a=!1;for(const r of ve.beside)Ye.has(r)&&(r.around="changed",a=!0);ve.beside.clear(),a&&H()};window.addEventListener("scroll",t=>{const a=t.target instanceof Element?t.target:null;if(!(!a||!ge.size)){if(!ve.boxes.has(a)){ve.boxes.add(a);let r;for(const[i,n]of ge){if(!i.visible||!n.w||ve.beside.has(i)||a.contains(i.canvas))continue;r??(r=a.getBoundingClientRect());const h=i.canvas.getBoundingClientRect();r.right>h.left-n.reach&&r.left<h.right+n.reach&&r.bottom>h.top-n.reach&&r.top<h.bottom+n.reach&&(ve.beside.add(i),i.around="moving")}}ve.at=t.timeStamp,ve.timer||(ve.timer=window.setTimeout(oa,yt))}},{passive:!0,capture:!0}),window.addEventListener("pointermove",t=>{t.pointerType==="mouse"&&(se.x=t.clientX,se.y=t.clientY,se.active=!0,se.moved=!0,H())},{passive:!0}),document.documentElement.addEventListener("pointerleave",()=>{se.active=!1,se.moved=!0,H()}),window.addEventListener("pointerdown",t=>{var h;if(t.button!==0||go.matches||!(t.target instanceof Node)||da.has(t))return;let a=null,r=null;for(const s of Ye){const M=je(s);if(!(s.pull!==!0||!M||!M.contains(t.target)||M.matches(':disabled, [data-disabled], [aria-disabled="true"]'))){if((h=ke.get(s))!=null&&h.by)return;(!r||r.contains(M))&&(a=s,r=M)}}if(!a||!r)return;const i=Do(a);if(!i.moved){const s=getComputedStyle(r).translate;i.own=!s||s==="none"?null:s.split(" ")}const n=zo(r,i);i.by={id:t.pointerId,x:t.clientX,y:t.clientY,nowX:t.clientX,nowY:t.clientY,cx:n.x,cy:n.y,lastX:n.x,lastY:n.y,size:Math.max(r.offsetWidth,r.offsetHeight)},i.driftX=i.driftY=0,a.held=!0,H()},{passive:!0,capture:!0}),window.addEventListener("pointermove",t=>{var a;for(const r of ke.values())((a=r.by)==null?void 0:a.id)===t.pointerId&&(r.by.nowX=t.clientX,r.by.nowY=t.clientY,H())},{passive:!0,capture:!0});const Mo=t=>{var a;for(const[r,i]of ke)((a=i.by)==null?void 0:a.id)===t.pointerId&&(Oo(r,i),H())};window.addEventListener("pointerup",Mo,{passive:!0,capture:!0}),window.addEventListener("pointercancel",Mo,{passive:!0,capture:!0});const So=()=>{se.moved=!0,H()};window.addEventListener("pointermove",t=>{t.pointerId===xe.id&&(xe.x=t.clientX,xe.y=t.clientY,xe.over=t.target,So())},{passive:!0,capture:!0}),window.addEventListener("pointerdown",t=>{t.button!==0||da.has(t)||(xe.x=t.clientX,xe.y=t.clientY,xe.over=t.target,xe.id=t.pointerId,So())},{passive:!0,capture:!0});const Eo=t=>{if(t.pointerId===xe.id){xe.id=-1;for(const a of rt.values())a.press=!1;So()}};window.addEventListener("pointerup",Eo,{passive:!0,capture:!0}),window.addEventListener("pointercancel",Eo,{passive:!0,capture:!0}),window.addEventListener("pointerdown",t=>{if(t.button!==0||da.has(t)||!(t.target instanceof Node))return;const a=t.target instanceof Element?t.target.closest(Qe):null,r=a&&!a.matches('[data-disabled], [aria-disabled="true"]')?a:null;let i=null,n=null;for(const s of Ye){const M=je(s);!M||M.matches(':disabled, [data-disabled], [aria-disabled="true"]')||(s.button===!0?!(s.pressArea??M).contains(t.target):!r||s.choices===!1||!s.visible||!M.contains(r))||(!n||n.contains(M))&&(i=s,n=M)}const h=i&&At(i,t.clientX,t.clientY,i.button===!0?void 0:r??void 0);h&&(h.by=t.pointerId)},{passive:!0,capture:!0});const Qt=t=>{for(const a of vt.values())a.by===t.pointerId&&(a.by=-1,H())};window.addEventListener("pointerup",Qt,{passive:!0,capture:!0}),window.addEventListener("pointercancel",Qt,{passive:!0,capture:!0});const Zt=t=>{if(t.key!==" "&&t.key!=="Enter")return;const a=t.type==="keydown";if(a&&t.repeat)return;if(!a){for(const M of vt.values())M.key=!1;return H()}const r=document.activeElement;if(!r)return;const i=r.closest(Qe),n=i&&!i.matches('[data-disabled], [aria-disabled="true"]')?i:null;let h=null,s=null;for(const M of Ye){const B=je(M);if(!(!B||B.matches(':disabled, [data-disabled], [aria-disabled="true"]')))if(M.button===!0){if(!r.contains(M.canvas))continue;const P=At(M);P&&(P.key=!0)}else n&&M.choices!==!1&&M.visible&&B.contains(n)&&(!s||s.contains(B))&&(h=M,s=B)}if(h&&n){const M=n.getBoundingClientRect(),B=At(h,M.left+M.width/2,M.top+M.height/2,n);B&&(B.key=!0)}H()};window.addEventListener("keydown",Zt,!0),window.addEventListener("keyup",Zt,!0),window.addEventListener("focusout",()=>{for(const t of vt.values())t.key=!1;H()},!0);const Uo=t=>{if(t.key!==" "&&t.key!=="Enter")return;const a=t.type==="keydown";if(a&&t.repeat)return;const r=document.activeElement;for(const[i,n]of rt){const h=a&&!n.free&&!!r&&r.contains(i.canvas);h&&!n.key&&!n.press&&(n.x=n.bodyX,n.y=0),n.key=h}H()};return window.addEventListener("keydown",Uo,!0),window.addEventListener("keyup",Uo,!0),window.addEventListener("focusout",()=>{for(const t of rt.values())t.key=!1;H()},!0),new MutationObserver(_t).observe(document.documentElement,{attributes:!0,attributeFilter:["class","data-theme","style"]}),new MutationObserver(_t).observe(document.body,{attributes:!0,attributeFilter:["data-theme"],subtree:!0}),window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change",_t),window.addEventListener("resize",_t,{passive:!0}),o.addEventListener("webglcontextlost",()=>{Lt=!0;for(const t of Ye)t.lost(),t.ctx.clearRect(0,0,t.canvas.width,t.canvas.height);for(const[t,a]of ke){const r=je(t);t.held=!1,r&&a.moved&&(r.style.translate=""),r&&a.scaled&&(r.style.scale="")}ke.clear(),co(),ia=void 0}),{add:t=>{Ye.add(t),jt=!0,H()},remove:t=>{Ye.delete(t),rt.delete(t),vt.delete(t),t.button===!0&&(jt=!0,H()),it.delete(t),Yt.delete(t),t.near=void 0;const a=ke.get(t);if(a){ke.delete(t),t.held=!1;const n=je(t);n&&a.moved&&(n.style.translate=""),n&&a.scaled&&(n.style.scale="")}const r=ge.get(t);r&&(ge.delete(t),C.delete(t),clearTimeout(r.timer),e.deleteTexture(r.pic.tex),e.deleteTexture(r.was.tex),e.deleteTexture(r.next.tex));const i=Ae.get(t);i&&(Ae.delete(t),e.deleteTexture(i.back.tex),e.deleteTexture(i.front.tex))},wake:H,light:(t,a)=>{t.button===!0||a!=null&&a.press?At(t,void 0,void 0,void 0,a==null?void 0:a.on,(a==null?void 0:a.press)===!0&&t.button!==!0,a==null?void 0:a.brief):At(t,void 0,void 0,(a==null?void 0:a.on)??je(t)??void 0,void 0,!1,a==null?void 0:a.brief)},lit:t=>{var a,r;return(((a=vt.get(t))==null?void 0:a.glow.x)??0)>.004||(((r=rt.get(t))==null?void 0:r.glow.x)??0)>.004},drive:t=>(Vt.add(t),Lt?co():H(),()=>void Vt.delete(t)),resolveColor:Ko}}let ia;function cs(){return typeof window>"u"?null:(ia===void 0&&(ia=Is()),ia)}const Qa=1.08,Us=1.04,Za=.08,Xs=6,_s=.25,wa=new WeakMap,qs=o=>{var e;return(e=wa.get(o))==null?void 0:e()},es=.16,ts=.15,ra={x:24,y:20},Ho={amount:.5,in:30,out:5,even:4,back:12},la={after:120,apart:50};let os=0,hs=0;function Ws(o,e){const c=()=>{const u=Math.max(os,hs+la.after)-performance.now();if(u>0)return o(window.setTimeout(c,u));os=performance.now()+la.apart,o(0),e()};o(window.setTimeout(c,la.after))}const fa=24,ma=128,$s=`
${Fs}
/* Layered, so a utility class on the host (absolute, fixed) still wins over relative. */
@layer components{:where([data-glass-host]){position:relative;isolation:isolate}}
/* Unlayered on purpose: once the glass draws, it must beat the host's own fill utilities. */
/* No grey flash on a tap: the glass answers the press itself. */
[data-glass-host],[data-glass-anchor]{-webkit-tap-highlight-color:transparent}
[data-glass-host][data-glass-ready]{background:transparent!important;border-color:transparent!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
@keyframes glass-marquee{to{transform:translateX(-50%)}}
[data-glass-marquee]{animation:glass-marquee var(--glass-marquee-duration,5s) linear infinite}
/* Swapped labels and icons rise from a soft blur; a check draws itself in. */
@keyframes glass-in{from{opacity:0;filter:blur(3px);transform:translateY(4px)}}
[data-glass-in]{animation:glass-in var(--glass-swap-time,.38s) var(--glass-swap-ease,cubic-bezier(.2,.8,.2,1)) both}
/* What a button says changes letter by letter, each letter out of a blur and the dark (GlassSwap). */
@keyframes glass-letter{from{opacity:0;filter:blur(10px) brightness(0)}}
[data-glass-letter]{animation:glass-letter var(--glass-letter-time,.4s) var(--glass-letter-ease,ease-out) both;animation-delay:calc(var(--glass-c,0) * .01s)}
@keyframes glass-draw{from{stroke-dashoffset:25}}
[data-glass-draw]{stroke-dasharray:25;animation:glass-draw .42s cubic-bezier(.65,0,.35,1) .12s both}
@keyframes glass-spin{to{transform:rotate(1turn)}}
[data-glass-spin]{animation:glass-spin .8s linear infinite}
[data-glass-ready] [data-glass-fallback]{visibility:hidden}
/* A hidden fallback stops moving too. Its marquee ran on unseen, on the main thread, and made the browser work out the page's layers again on every frame of anything else on the page. */
[data-glass-ready] [data-glass-fallback] [data-glass-marquee]{animation:none}
/* Reduced motion keeps what is not movement: a swap fades, a spinner breathes instead of turning. */
@keyframes glass-fade{from{opacity:0}}
@keyframes glass-breathe{50%{opacity:.35}}
@media (prefers-reduced-motion:reduce){[data-glass-marquee],[data-glass-draw]{animation:none}[data-glass-in],[data-glass-letter]{animation:glass-fade .15s ease-out both}[data-glass-spin]{animation:glass-breathe 1.6s ease-in-out infinite}}
`;function ba(o,e){if(Object.is(o,e))return!0;if(Array.isArray(o)&&Array.isArray(e))return o.length===e.length&&o.every((l,d)=>ba(l,e[d]));if(!De.isValidElement(o)||!De.isValidElement(e)||o.type!==e.type||o.key!==e.key)return!1;const c=o.props,u=e.props;for(const l of new Set([...Object.keys(c),...Object.keys(u)])){const d=c[l],w=u[l];if(l==="children"){if(!ba(d,w))return!1}else if((l==="icon"||(d===null||typeof d!="object")&&typeof d!="function"||(w===null||typeof w!="object")&&typeof w!="function")&&!Object.is(d,w)&&!(typeof d=="function"&&typeof w=="function"))return!1}return!0}function Vs(o){return De.useSyncExternalStore(Cs,()=>Ls(o),()=>o??"default")}function Gs({children:o}){const[e,c]=De.useState({look:o,turn:0}),u=Array.isArray(o);if(!u&&!ba(e.look,o)&&c({look:o,turn:e.turn+1}),u)return Be.jsx(Be.Fragment,{children:o.map((l,d)=>Be.jsx(Gs,{children:l},d))});if(e.turn===0||o===null||o===void 0||typeof o=="boolean")return Be.jsx(Be.Fragment,{children:o});if(typeof o=="string"||typeof o=="number"){const l=String(o);return Be.jsxs(Be.Fragment,{children:[Be.jsx("span",{"aria-hidden":!0,children:Array.from(l,(d,w)=>Be.jsx("span",{"data-glass-letter":"",style:{"--glass-c":w},children:d},w))},e.turn),Be.jsx("span",{className:"sr-only",children:l})]})}return Be.jsx("span",{"data-glass-in":"",style:{display:"inline-flex"},children:o},e.turn)}const pa="duration-[320ms] ease-[cubic-bezier(0.4,0,0.6,1)] motion-reduce:transition-none";function Ks({word:o,shown:e,keep:c=!1,children:u}){const l=De.useRef(null),d=De.useRef(null),[w,g]=De.useState();if(De.useLayoutEffect(()=>{const m=l.current,v=d.current;if(!m)return;const R=()=>{const U=parseFloat(getComputedStyle(m).width),j=v?parseFloat(getComputedStyle(v).width):0;U>0&&(j>0||!v)&&g(de=>de&&de.word===U&&de.icon===j?de:{word:U,icon:j})};R();const A=new ResizeObserver(R);return A.observe(m),v&&A.observe(v),()=>A.disconnect()},[c]),c){const m=`max(var(--glass-open, 0), ${e?1:0})`;return Be.jsxs("span",{className:"inline-flex items-center",children:[u,Be.jsx("span",{"aria-hidden":!e,className:`block overflow-hidden [interpolate-size:numeric-only] transition-[width,opacity] ${pa}`,style:w?{width:`calc(${w.word}px * ${m})`,opacity:m}:{maxWidth:`calc(999px * ${m})`,opacity:m},children:Be.jsx("span",{ref:l,className:"block w-max ps-[var(--glass-gap,0.5em)] whitespace-nowrap",children:o})})]})}const k=w||e?"":"w-0",S=`col-start-1 row-start-1 transition-opacity ${pa}`;return Be.jsxs("span",{className:`relative grid items-center overflow-hidden [interpolate-size:numeric-only] transition-[width] ${pa}`,style:{width:w&&(e?w.word:w.icon)},children:[Be.jsx("span",{"aria-hidden":!e,className:`block ${S} ${k}`,style:{opacity:e?1:0},children:Be.jsx("span",{ref:l,className:"block w-max whitespace-nowrap",children:o})}),Be.jsx("span",{ref:d,"aria-hidden":e,className:`flex w-max items-center justify-self-start ${S}`,style:{opacity:e?0:1},children:u})]})}const ga=new WeakSet;function Js(o){const e=cs();if(!e||ga.has(o))return;ga.add(o);const c=new Map;let u=0;e.drive(l=>{let d=!1;const w=o.querySelectorAll("[data-glass-host]");for(const g of o.matches("[data-glass-host]")?[o,...w]:w){const k=g.getBoundingClientRect(),S=`${k.left.toFixed(2)}|${k.top.toFixed(2)}|${k.width.toFixed(2)}|${k.height.toFixed(2)}`;S!==c.get(g)&&(c.set(g,S),g.dispatchEvent(new Event("glass-measure")),d=!0)}return u=d?0:u+l,u<.25&&o.isConnected?!0:(ga.delete(o),!1)})}function Hs(){return Be.jsx("style",{href:"liquid-glass",precedence:"default",children:$s})}function Qs({material:o="clear",droplet:e="none",tint:c=.6,blur:u=0,backdrop:l,live:d=!1,slack:w=0,except:g,trigger:k,disabled:S=!1,swell:m=!0,pulse:v,pulseHold:R,pull:A=!0,restHeight:U,optics:j}){const de=De.useRef(null),fe=De.useRef(e);fe.current=e;const T=Math.max(0,typeof w=="number"?w:w.x??0),X=Math.max(0,typeof w=="number"?w:w.y??0),ye=typeof w=="object"&&!!w.fixedWidth,b=De.useRef({tint:c,blur:u,optics:j,restHeight:U});b.current={tint:c,blur:u,optics:j,restHeight:U};const pe=De.useRef(null);De.useEffect(()=>{var O;return(O=pe.current)==null?void 0:O.call(pe)},[e,c,u,j,U]);const Fe=De.useRef(null),Ae=De.useRef(R);Ae.current=R;const ce=De.useRef(null),Ge=De.useRef(e);De.useEffect(()=>{var C;const O=Ge.current;Ge.current=e,O!==e&&O!=="none"&&e!=="none"&&((C=ce.current)==null||C.call(ce))},[e]);const ge=De.useRef(v);return De.useEffect(()=>{var O;Object.is(ge.current,v)||(ge.current=v,(O=Fe.current)==null||O.call(Fe))},[v]),De.useEffect(()=>{const O=de.current,C=O==null?void 0:O.parentElement,V=O==null?void 0:O.getContext("2d"),J=S?null:cs();if(!O||!C||!V||!J)return;const Ce=o==="clear";let I=0,W=0,ze=!1,_e=null,ft=null,ie=[1,1,1],xt=[[1,1,1],[1,1,1]],He=null,kt=1,ut=null,wt=!1,Te=1,It=!1,mt=!1,dt=!1,pt=!1,Bt=!1;const p={canvas:document.createElement("canvas"),ctx:null,key:"",at:0,stale:!0,fill:"",size:"",lx:0,ly:0,sx:0,sy:0,pinned:[],painted:[],pins:[],rigid:!1,ex:0,ey:0,a:1,d:1,e:0,f:0,box:{left:0,top:0,right:0,bottom:0},read:"",scrolled:!1,timer:0,near:void 0},ao={x:0,v:0},st={x:0,v:0},Ct={x:0,v:0},nt={x:1,v:0},Je={x:0,v:0};let me=[];const E=[],Vo=(ee,Ze,Le,Oe)=>{const et=`${Ze.toFixed(1)}|${Le.toFixed(3)}|${Oe.toFixed(3)}`;if(E[ee]===et)return;E[ee]=et;const Ie=me[ee].el.style;Ie.setProperty("--glass-drop-x",`${Ze.toFixed(1)}px`),Ie.setProperty("--glass-drop-size",Le.toFixed(3)),Ie.setProperty("--glass-drop-out",Oe.toFixed(3))};let Ao=0,so=0,Ye=0,go=0;const Lt=[];let Ut=0,bt=0,no=0,Ft=!1;const Ko=()=>{Ft=!1,pt?(st.v+=ra.x,Ct.v+=ra.y):no=es};let se=0,xe=0,rt="",xo="",je="";const No=ee=>{rt!==ee&&(rt=ee,ee?C.style.setProperty("--glass-bend",ee):C.style.removeProperty("--glass-bend"))},wo=()=>1+2*Xs/Math.max(I,1),Ee={canvas:O,ctx:V,dirty:!0,visible:!1,button:m,pull:A&&m,grow:1,step:(ee,Ze)=>{if(Ze){ao.x=st.x=Ct.x=ao.v=st.v=Ct.v=0,Je.x=ze&&fe.current==="apart"?1:0,Je.v=0;for(const Ne of Lt)Ne.x=Je.x,Ne.v=0;return Ut=Je.x?0:1,xe=pt?1:0,bt=no=se=0,Ft=!1,No(""),nt.x=1,Ee.grow=1,Te!==1&&(Ee.dirty=!0),Te=1,!1}const Le=bt>0;bt=Math.max(0,bt-ee);const Oe=no>0;no=Math.max(0,no-ee);const et=pt||Le||Oe?1:0,Ie=dt||m&&Ee.held===!0||Le,tt=Ie?Math.min(Qa,wo()):et?Math.min(Us,wo()):1,io=Tt(ao,Ie?1:0,Dt.press,ee),it=Tt(st,et,Dt.hoverX,ee),Yt=Tt(Ct,et,Dt.hoverY,ee),jt=Tt(nt,tt,Dt.press,ee),qe=fe.current==="apart"&&Ee.visible&&!dt,lt=me.length>0;let lo=ze?Tt(Je,qe?1:0,lt?qe?Dt.budBody:Dt.budIn:qe?Dt.dropletOut:Dt.dropletIn,ee):!1;go=lt&&qe?go+ee:0;for(let Ne=0;Ne<me.length;Ne++){const ct=qe&&go>=zt.wait+(Ne?zt.lead+(Ne-1)*zt.stagger:0);(Tt(Lt[Ne]??(Lt[Ne]={x:0,v:0}),ct?1:0,ct?Dt.budOut:Dt.budIn,ee)||qe&&!ct)&&(lo=!0)}Ut=$(Ut+(qe?-1:1)*ee*12),Ft&&(qe||Je.x<ts)&&Ko(),se=$(se+((Le?1:0)-se)*Math.min(1,ee*(Le?Ho.in:Ho.out))),!Le&&se<.004&&(se=0),xe=$(xe+(et-xe)*Math.min(1,ee*(et>xe?Ho.even:Ho.back)));const bo=se*Ho.amount*2*Za;No(se?`${(1+bo*(st.x-xe)*W/Math.max(I,1)).toFixed(4)} ${(1+bo*(Ct.x-xe)).toFixed(4)}`:""),Ee.grow=nt.x;const qt=1-Te>.004;return Te=qt?Te+(1-Te)*Math.min(1,ee*14):1,io||it||Yt||jt||lo||Le||Oe||Ft||se>0||qt||Ce&&d&&Ee.visible},lens:ee=>{var P,_,L,y;if(ee){I=C.offsetWidth,W=C.offsetHeight;const f=getComputedStyle(C),F=z=>z.endsWith("%")?Math.min(I,W)*parseFloat(z)/100:parseFloat(z)||0,N=F(f.borderTopLeftRadius);_e=N>=Math.min(I,W)/2-.5?null:N;const oe=[N,F(f.borderTopRightRadius),F(f.borderBottomRightRadius),F(f.borderBottomLeftRadius)];ft=_e!==null&&oe.some(z=>Math.abs(z-N)>.01)?oe:null;const te=ze,q=fe.current==="none"?[]:[...C.children].filter(z=>z.hasAttribute("data-glass-drop"));ze=q.length>0;const le=q.length===1?q[0].dataset.glassDrop:"",Q=le==="above"||le==="beside";me=q.length>1||Q?q.map(z=>({x:z.offsetLeft+C.clientLeft+z.offsetWidth/2-I/2,y:z.offsetTop+C.clientTop+z.offsetHeight/2-W/2,r:z.offsetWidth/2,el:z})).sort((z,D)=>z.x-D.x).slice(0,4):[],E.length=0,Ao=me.length>1?Math.max(0,I/2-(me[0].x-me[0].r-Math.max(0,me[1].x-me[1].r-me[0].x-me[0].r))):0,so=le==="above"?Math.max(0,-W/2-(me[0].y-me[0].r)):0,Ye=le!=="beside"?0:me[0].x<0?-Math.max(0,-I/2-(me[0].x-me[0].r)):Math.max(0,me[0].x+me[0].r-I/2),ze!==te&&J.wake();const be=J.resolveColor(Ps(C.parentElement));if(ie=[be[0],be[1],be[2]],Ce){const z=b.current.optics,D=.2126*ie[0]+.7152*ie[1]+.0722*ie[2],Me=(z==null?void 0:z.tintColor)||getComputedStyle(C).getPropertyValue("--glass-tint").trim()||(D>.5?"":((P=z==null?void 0:z.dark)==null?void 0:P.tintColor)??""),he=Me?J.resolveColor(Me):null,Ue=he?[he[0],he[1],he[2]]:D>.5?[1,1,1]:[0,0,0],We=.2126*Ue[0]+.7152*Ue[1]+.0722*Ue[2]>.5?"light":"dark";C.dataset.glassTone!==We&&(C.dataset.glassTone=We),wt=We==="dark",xt=[Ue,Ue];const K=wt?{...z,...z==null?void 0:z.dark}:z,Y=K!=null&&K.borderColor&&(K.borderAlpha??0)>0?J.resolveColor(K.borderColor):null;He=Y?[[Y[0],Y[1],Y[2]],[Y[0],Y[1],Y[2]]]:null,kt=Y?$(((K==null?void 0:K.borderAlpha)??0)*Y[3]):1;const Xe=((K==null?void 0:K.outlineAlpha)??0)>0?J.resolveColor((K==null?void 0:K.outlineColor)||"#000000"):null;ut=Xe?{color:[Xe[0],Xe[1],Xe[2]],alpha:$(((K==null?void 0:K.outlineAlpha)??0)*Xe[3])}:null,Te=1,mt=!0}else{const z="glassReady"in C.dataset,D=C.style.transition;C.style.transition="none",z&&delete C.dataset.glassReady;const Me=getComputedStyle(C),he=J.resolveColor(Me.backgroundColor),Ue=Me.borderTopStyle==="solid"&&parseFloat(Me.borderTopWidth)||0,We=J.resolveColor(Me.borderTopColor),K=Me.backgroundImage!=="none"||Me.borderTopStyle!=="solid"&&Me.borderTopStyle!=="none";z&&(C.dataset.glassReady="",getComputedStyle(C).backgroundColor),C.style.transition=D;const Y=Lo(ie,[he[0],he[1],he[2]],he[3]),Xe=Ue>0&&We[3]>.02?Lo(Y,[We[0],We[1],We[2]],We[3]):null;It=K||he[3]<.02&&!Xe;const Se=mt?Lo(xt[0],xt[1],Te):Y,Mt=mt&&He?Lo(He[0],He[1],Te):Xe??Y,gt=mt&&(Se.some((Nt,Wt)=>Math.abs(Nt-Y[Wt])>.004)||!!He!=!!Xe);xt=[Se,Y],He=Xe?[Mt,Xe]:null,Te=gt?0:1,mt=!0,gt&&J.wake()}}if(I<2||W<2)return null;if(It)return Bt&&(Bt=!1,delete C.dataset.glassReady),null;const Ze=$(ao.x,-.12,1.15),Le=Math.max(.5,nt.x),Oe=Ke(1,Math.min(Qa,wo()),Ze)/Le,et=W*Za/Le,Ie=me.length>0,tt=ze?$(Je.x,0,Ie?1.2:1.06):0,io=Ie?Ao*tt:W*(1+_s)*tt,it=so*(1-tt),Yt=Math.abs(Ye)*(1-tt),jt=Math.sign(Ye),qe=Math.max(1,b.current.restHeight??W),lt=W/2*Oe+et*Ct.x,lo=(I/2-W/2)*Oe+et*Ke(st.x-Ct.x,st.x*.5,Ot(0,.15,tt)),bo=Ie?Math.ceil((me[me.length-1].x-(I/2-Ao))*zt.overshoot)+2:0,qt=Math.max(I/2*Oe+et*st.x,!Ie&&tt>.001?lo+lt:0),Ne=((_=Ee.pulled)==null?void 0:_.sx)??1,ct=((L=Ee.pulled)==null?void 0:L.sy)??1,Xt=Ne===1&&ct===1?0:Math.max(I,W)<=Re.smallUntil?Re.smallStretchMax:Re.stretchMax,ea=m?Math.ceil(ls(W)/4)+3:0,ne=b.current.optics,Vt=((ne==null?void 0:ne.shadow)??1)>0,Io=(m?34:34*.6)*Math.max(.05,(ne==null?void 0:ne.shadowSoftness)??1)*1.5,vo=((m?22:22*.5)*Math.max(0,(ne==null?void 0:ne.shadowOffset)??1)*1.6+Io)/Yo,Kt=Vt&&((ne==null?void 0:ne.shadowSoftness)??1)>1?Math.ceil(qe*Io/Yo)+8:0,yo=(ne==null?void 0:ne.bendMode)!=="bezel"?0:ne.bendDepth===void 0?Math.min(.3*Math.min(I,W),36):$(ne.bendDepth)*Math.min(I,W)/2,co=yo>0?{depth:yo,bend:((ne==null?void 0:ne.refraction)??2)*.5*yo,zoom:ne==null?void 0:ne.zoom,split:.2*Math.max(0,(ne==null?void 0:ne.dispersion)??.6),shine:ne==null?void 0:ne.rimShine}:void 0,Jt=co&&co.bend<0?Math.ceil(-co.bend)+2:0,ho=f=>Math.max(8,Math.ceil(qt*(1+f)-I/2+2),ea,bo,Kt,Jt,Ye?Math.ceil(Math.abs(Ye))+10:0),ta=f=>Math.max(10,Math.ceil(lt*(1+f)-W/2+2),ea,Math.ceil(Kt/3),Jt,so?Math.ceil(so)+10:0),H=ho(Xt),_t=ta(Xt),yt=Math.max(Vt?Math.round(qe*Math.max(.8,vo+.08)+4)+(Kt?8:0):_t,Jt),ve=_t+(T>0||X>0?(fa-(Math.ceil(W)+_t+yt)%fa)%fa:0),oa=Xt?{x:H-ho(0),top:_t-ta(0)}:void 0,Mo=T>0&&!ye?(ma-(Math.ceil(I)+2*H)%ma)%ma:0,So=`${H+I/2}px ${ve+W/2}px`,Eo=Ne===1&&ct===1?"":`${(1/Ne).toFixed(6)} ${(1/ct).toFixed(6)}`;(Eo!==xo||Eo&&So!==je)&&(O.style.transformOrigin=je=So,O.style.scale=xo=Eo);const Qt=C.getBoundingClientRect(),Zt=$(ao.x),Uo=qe/Yo,Ro=Ke(Yo*.42,62,Zt),t=_e===null?999:_e*(lt/(W/2)),a=ft?ft.map(f=>f*(lt/(W/2))):void 0,{tint:r,blur:i,optics:n}=b.current,h=Math.max($((n==null?void 0:n.light)??1,0,3),1e-4),s=W*.34*ct*Ot(0,.15,tt)*(1-Ot(.8,1,tt)),M=Math.hypot(lt*ct,io*Oe*Ne/2)-lt*ct,B=Ie?me.flatMap((f,F)=>{var le;const N=Math.min(((le=Lt[F])==null?void 0:le.x)??0,1+zt.overshoot),oe=Ke(zt.seed,1,Ot(0,Math.min(1,zt.grown+F*zt.grownStep),N)),te=Ke(Ke(me[0].x,f.x,$(zt.from)),f.x,N);if(Vo(F,te-f.x,oe,$(N)),N<=.001)return[];const q=qe*zt.softness*Ot(0,.15,N)*(1-Ot(.8,1,N));return[{x:te,y:f.y+it/2,r:f.r*oe,k:q*(1-.6*Ut)}]}):void 0;return{left:-H-C.clientLeft,top:-ve-C.clientTop,width:I+2*H+Mo,height:W+ve+yt,room:oa,unit:Uo,cx:H+I/2,cy:ve+W/2-it/2,hx:((I/2-io/2)*Oe+et*st.x)*Ne+Yt/2,hy:lt*ct+it/2,radius:t,corners:a,bodyX:-io/2*Oe*Ne+jt*Yt/2,droplets:B,droplet:!Ie&&tt>.001?{x:lo*Ne,r:lt*ct,k:Ke(s,Math.min(s,4*M),Ut)}:void 0,bevel:(_e===null?Ro:Math.min(Ro,t/Uo*1.2))*Math.max(.05,(n==null?void 0:n.bevel)??1),band:_e===null||ze?void 0:Ro*.35*Math.max(.05,(n==null?void 0:n.bendDepth)??1),shadow:.12*Ke(.55,1,Zt)*Math.max(0,(n==null?void 0:n.shadow)??1)/h,shadowSoftness:34*Ke(.6,1,Zt)*Math.max(.05,(n==null?void 0:n.shadowSoftness)??1),shadowOffset:22*Ke(.5,1,Zt)*Math.max(0,(n==null?void 0:n.shadowOffset)??1),shadowFlush:n==null?void 0:n.shadowFlush,strength:h,tune:n&&{rim:n.rim,rimWidth:n.rimWidth,fresnel:n.fresnel,inner:n.inner,reflection:n.reflection,caustic:n.caustic,mirror:n.mirror,bendCurve:n.bendCurve,bendDepth:n.bendDepth,saturation:n.saturation,frostEdge:n.frostEdge},color:Lo(xt[0],xt[1],Te),border:He?Lo(He[0],He[1],Te):void 0,borderAlpha:Ce?kt:void 0,borderWidth:Ce?n==null?void 0:n.borderWidth:void 0,outline:Ce&&ut?{...ut,width:Math.max(0,(n==null?void 0:n.outlineWidth)??1)}:void 0,surface:ie,edgeClear:.2,cursorLight:(n==null?void 0:n.cursorLight)??!0,pointerLight:!0,reflection:Ce?{height:qe,live:d,paint:(f,F)=>{const N=C.getBoundingClientRect(),oe={left:N.left+(N.width-I)/2-H,top:N.top+(N.height-W)/2-ve,width:I+2*H+Mo,height:W+ve+yt};Ts(f,(l?C.closest(l):null)??document.body,oe,F,{skip:te=>te===C||te.hasAttribute("data-glass-skip")||!!g&&te.matches(g),onStale:Qe})}}:void 0,refraction:Ce?{paint:f=>{f.translate(H,ve);const F=As(ie),N=F!==p.fill;p.fill=F,f.fillStyle=F,f.fillRect(-H,-ve,I+2*H+Mo,W+ve+yt);const oe=(l?C.closest(l):null)??document.body,te=C.getBoundingClientRect(),q=te.left+(te.width-I)/2,le=te.top+(te.height-W)/2,Q=f.canvas,be=`${Q.width}:${Q.height}:${Math.round(q*2)}:${Math.round(le*2)}:${Math.round(scrollX)}:${Math.round(scrollY)}`,z=performance.now();p.ctx||(p.ctx=p.canvas.getContext("2d"));const D={left:q-H,top:le-ve,right:q+I+H,bottom:le+W+yt},Me=q-p.lx+scrollX-p.sx,he=le-p.ly+scrollY-p.sy,Ue=p.pinned.filter(we=>{const ot=we.getBoundingClientRect();return ot.width>0&&ot.height>0&&ot.right>D.left&&ot.left<D.right&&ot.bottom>D.top&&ot.top<D.bottom}),We=scrollX===p.sx&&scrollY===p.sy?Ue.every(we=>p.painted.includes(we)):p.rigid&&!Ue.length&&!p.pins.some(we=>we.right>Me-H&&we.left<Me+I+H&&we.bottom>he-ve&&we.top<he+W+yt),K=!d&&We&&p.size===`${Q.width}:${Q.height}`&&Math.abs(Me)<.05&&Math.abs(he)<.05,Y=f.getTransform(),Xe=be!==p.key,Se=!d&&p.ex+p.ey>0&&We&&Y.a===p.a&&Y.d===p.d&&Me-H>p.box.left-.05&&he-ve>p.box.top-.05&&Me+I+H<p.box.right+.05&&he+W+yt<p.box.bottom+.05,Mt=p.scrolled;p.scrolled=!1,p.near!==Ee.near&&(p.near=Ee.near,p.stale=!0);const gt=z-p.at>(d?12:120),Nt=K&&Mt,Wt=!!p.ctx&&(p.stale||(Se?N:Xe&&!K||gt&&!Nt));if(clearTimeout(p.timer),p.timer=0,p.ctx&&Wt){p.stale=!1,p.key=be,p.at=z,p.size=`${Q.width}:${Q.height}`,p.lx=q,p.ly=le,p.sx=scrollX,p.sy=scrollY;const we=d?0:T,ot=d?0:X,ko=Math.round(we*Y.a),eo=Math.round(ot*Y.d);p.ex=ko,p.ey=eo,p.a=Y.a,p.d=Y.d,p.e=Y.e,p.f=Y.f,p.box={left:-H-we,top:-ve-ot,right:I+H+we,bottom:W+yt+ot};const _o={left:D.left-we,top:D.top-ot,right:D.right+we,bottom:D.bottom+ot};(p.canvas.width!==Q.width+2*ko||p.canvas.height!==Q.height+2*eo)&&(p.canvas.width=Q.width+2*ko,p.canvas.height=Q.height+2*eo);const uo=p.ctx;uo.setTransform(1,0,0,1,0,0),uo.clearRect(0,0,p.canvas.width,p.canvas.height),uo.setTransform(Y.a,Y.b,Y.c,Y.d,Y.e+ko,Y.f+eo);const fo={pinned:[],touched:!1,loose:!1};is(uo,oe,{origin:{left:q,top:le},region:_o,pinnedIn:D,skip:re=>{var Z;return re===C||re.hasAttribute("data-glass-skip")||!!((Z=Ee.near)!=null&&Z.includes(re))||!!g&&re.matches(g)},onStale:()=>{p.stale=!0,Ee.dirty=!0,J.wake()},found:fo}),p.pinned=fo.pinned,p.rigid=!fo.loose,p.painted=[],p.pins=[];for(const re of fo.touched?fo.pinned:[]){const Z=re.getBoundingClientRect();Z.width>0&&Z.height>0&&Z.right>D.left&&Z.left<D.right&&Z.bottom>D.top&&Z.top<D.bottom&&(p.painted.push(re),p.pins.push({left:Z.left-q,top:Z.top-le,right:Z.right-q,bottom:Z.bottom-le}))}}f.save(),f.setTransform(1,0,0,1,0,0);const St=Se&&!Wt,Xo=St?-Math.round(p.ex+p.a*Me+p.e-Y.e):-p.ex,G=St?-Math.round(p.ey+p.d*he+p.f-Y.f):-p.ey;f.drawImage(p.canvas,Xo,G),f.restore(),(St?!K||!Mt&&z-p.at>la.after:Nt&&gt&&!Wt)&&Ws(we=>p.timer=we,()=>{p.stale=!0,Ee.repaint=!0,J.wake()});const ue=`${Q.width}:${Q.height}:${Xo}:${G}`,To=ue!==p.read;return p.read=ue,St&&To&&(hs=z),Wt||N||To},refract:Ke(44,37,Zt)*Math.max(0,(n==null?void 0:n.refraction)??1),magnify:Math.max(0,(n==null?void 0:n.magnify)??0),dispersion:Math.max(0,(n==null?void 0:n.dispersion)??.12),blurCenter:Math.max(0,(n==null?void 0:n.clearBlur)??.35),blurEdge:Math.max(0,(n==null?void 0:n.clearBlurEdge)??2.2),frost:$(wt?((y=n==null?void 0:n.dark)==null?void 0:y.tint)??r:r),blur:i,blurMix:n==null?void 0:n.frostMix,radial:(n==null?void 0:n.bendMode)==="radial"?.065*Math.max(0,(n==null?void 0:n.refraction)??1):void 0,bezel:co}:void 0,screenX:Qt.left+Qt.width/2,screenY:Qt.top+Qt.height/2,scale:Qt.width/Math.max(I*Ne,.001)}},drawn:()=>{Bt||(Bt=!0,C.dataset.glassReady="")},lost:()=>{delete C.dataset.glassReady,Ee.grow=1}},Jo=()=>C.matches(":disabled, [aria-disabled='true']"),Qe=()=>{Ee.dirty=!0,J.wake()};pe.current=Qe,ce.current=()=>{!m||C.matches(":disabled")||(ze&&fe.current==="merged"&&Je.x>=ts?Ft=!0:Ko(),Qe())},Fe.current=()=>{!m||C.matches(":disabled")||(pt&&(st.v+=ra.x,Ct.v+=ra.y),bt=Math.max(0,Ae.current??es),J.light(Ee),Qe())},wa.set(C,()=>{J.light(Ee),Qe()});const vt=()=>wa.delete(C),ro=()=>{!m||Jo()||(dt=!0,J.wake())},At=()=>{dt=!1,J.wake()},Qo=ee=>{!m||ee.pointerType!=="mouse"||Jo()||(pt=!0,Qe())},Po=()=>{dt=!1,pt=!1,Qe()},ke=(k?C.closest(k):null)??C;ke!==C&&(Ee.pressArea=ke),ke.addEventListener("pointerdown",ro),ke.addEventListener("pointerup",At),ke.addEventListener("pointercancel",At),ke.addEventListener("pointerenter",Qo),ke.addEventListener("pointerleave",Po);const Do=new IntersectionObserver(([ee])=>{Ee.visible=ee.isIntersecting,Qe()});Do.observe(C);const zo=new ResizeObserver(Qe);zo.observe(C),C.addEventListener("glass-measure",Qe);const Oo=new MutationObserver(Qe);Oo.observe(C,{childList:!0,attributes:!0,attributeFilter:["class","disabled","aria-pressed","aria-checked","aria-selected","aria-expanded","data-state"]});const Zo=ee=>{const Ze=ee.target instanceof Element?ee.target:null;if(!Ze)p.scrolled=!0;else if(Ze.contains(C))p.stale=!0;else{const Le=Ze.getBoundingClientRect(),Oe=O.getBoundingClientRect();if(!(Le.right>Oe.left&&Le.left<Oe.right&&Le.bottom>Oe.top&&Le.top<Oe.bottom))return}Ee.repaint=!0,J.wake()};return Ce&&addEventListener("scroll",Zo,{passive:!0,capture:!0}),J.add(Ee),()=>{J.remove(Ee),clearTimeout(p.timer),V.clearRect(0,0,O.width,O.height),Do.disconnect(),zo.disconnect(),C.removeEventListener("glass-measure",Qe),Oo.disconnect(),removeEventListener("scroll",Zo,{capture:!0}),ke.removeEventListener("pointerdown",ro),ke.removeEventListener("pointerup",At),ke.removeEventListener("pointercancel",At),ke.removeEventListener("pointerenter",Qo),ke.removeEventListener("pointerleave",Po),delete C.dataset.glassReady,delete C.dataset.glassTone,C.style.removeProperty("--glass-bend");for(const ee of me)for(const Ze of["--glass-drop-x","--glass-drop-size","--glass-drop-out"])ee.el.style.removeProperty(Ze);O.style.scale="",pe.current=null,Fe.current=null,ce.current=null,vt()}},[o,l,d,T,X,ye,g,k,S,m,A]),Be.jsxs(Be.Fragment,{children:[Be.jsx(Hs,{}),Be.jsx("canvas",{ref:de,"aria-hidden":!0,style:{position:"absolute",zIndex:-1,maxWidth:"none",pointerEvents:"none",width:0,height:0}})]})}export{$s as GLASS_CSS,pa as GLASS_REVEAL,Qs as GlassLayer,Ks as GlassReveal,Hs as GlassStyles,Gs as GlassSwap,Qs as default,Js as followGlass,qs as lightGlass,Vs as useGlassTempo,Ws as whenSettled};

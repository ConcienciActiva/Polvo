window.SHOT=async function(opts={}){const g=window.__game,R=g.renderer,C=g.camera,A=g.AL,P=g.P;
 let root=A.root||A.U;let sc=root;while(sc.parent)sc=sc.parent;
 const W=360,H=560;const cv=document.createElement('canvas');cv.width=W*4;cv.height=H;const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,H);
 const hidden=[];sc.traverse(o=>{if(o.isMesh||o.isPoints||o.isLine||o.isSprite){let p=o,mine=false;while(p){if(p===root||p===A.root){mine=true;break;}p=p.parent;}if(!mine&&o.visible){o.visible=false;hidden.push(o);}}});
 const bg=sc.background,fog=sc.fog;const Col=A.body.material.color.constructor;sc.background=new Col(0xffffff);sc.fog=null;
 const save={p:C.position.clone(),q:C.quaternion.clone(),l:C.left,r:C.right,t:C.top,b:C.bottom,z:C.zoom,near:C.near,far:C.far};
 const wp=new C.position.constructor();root.getWorldPosition(wp);const yaw=P.yaw;
 const views=opts.views||[0,0.6,Math.PI/2,Math.PI];
 try{for(let i=0;i<views.length;i++){const fw=new C.position.constructor(0,0,1).transformDirection(root.matrixWorld);const a=Math.atan2(fw.x,fw.z)+views[i];const d=400;
  // dirección hacia delante del alien: ajustada abajo con FW
  const fx=Math.sin(a)*(opts.fs||1),fz=Math.cos(a)*(opts.fs||1);
  C.position.set(wp.x+fx*d,wp.y+(opts.h||40)*(opts.k||1)+(opts.el||0)*d,wp.z+fz*d);C.lookAt(wp.x,wp.y+(opts.h||40)*(opts.k||1),wp.z);
  const asp=R.domElement.width/R.domElement.height,hh=(opts.half||62)*(opts.k||1);C.left=-hh*asp;C.right=hh*asp;C.top=hh;C.bottom=-hh;C.zoom=1;C.near=1;C.far=2000;C.updateProjectionMatrix();
  R.render(sc,C);const src=R.domElement,sw=src.width,shh=src.height,cw=shh*W/H;cx.drawImage(src,(sw-cw)/2,0,cw,shh,i*W,0,W,H);}}finally{
 Object.assign(C,{left:save.l,right:save.r,top:save.t,bottom:save.b,zoom:save.z,near:save.near,far:save.far});C.position.copy(save.p);C.quaternion.copy(save.q);C.updateProjectionMatrix();
 hidden.forEach(o=>o.visible=true);sc.background=bg;sc.fog=fog;}
 let im=document.getElementById('__shotimg');if(!im){im=document.createElement('img');im.id='__shotimg';im.style.cssText='position:fixed;left:0;top:0;width:100%;height:100%;object-fit:contain;background:#fff;z-index:99999';document.body.appendChild(im);}
 im.src=cv.toDataURL();im.style.display='block';return [wp.x|0,wp.y|0,wp.z|0,C.isOrthographicCamera];};
window.UNSHOT=()=>{const im=document.getElementById('__shotimg');if(im)im.style.display='none';};
window.STUDIO=async function(views){const g=window.__game,P=g.P;T.place(300,260);window.__hy=true;const lp=()=>{if(!__hy)return;P.hyaw=P.yaw;P.idle=0;requestAnimationFrame(lp)};lp();for(let i=0;i<90;i++){P.hyaw=P.yaw;g.sim(1/60,1);}await new Promise(r=>setTimeout(r,500));return SHOT({h:25,half:29,views:views||[0,0.6,Math.PI/2,Math.PI]});};
window.PAL=function(x0=0,w=360){const im=document.getElementById('__shotimg');const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(x0,0,w,560).data;const hist={};for(let i=0;i<d.length;i+=4){const r=d[i],gg=d[i+1],b=d[i+2];if(r>240&&gg>240&&b>240)continue;const k=[r>>3<<3,gg>>3<<3,b>>3<<3].join(',');hist[k]=(hist[k]||0)+1;}return Object.entries(hist).sort((a,b)=>b[1]-a[1]).slice(0,8).map(e=>e[0]).join(' | ');};

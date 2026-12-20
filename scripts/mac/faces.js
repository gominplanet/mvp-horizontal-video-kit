// faces.js DIR FPS : scores every frame (f_00001.jpg...) in DIR: time, face size, smile, eyes, mouth shape, capture quality
ObjC.import('Vision'); ObjC.import('CoreImage'); ObjC.import('AppKit');
function dbl(nd){const b=ObjC.unwrap(nd.base64EncodedStringWithOptions(0)); const k='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'; const o=[]; let v=0,n=0; for(const c of b){if(c==='=')break; v=(v<<6)|k.indexOf(c); n+=6; if(n>=8){n-=8;o.push((v>>n)&255);v&=(1<<n)-1;}} return new Float64Array(new Uint8Array(o).buffer);}
function run(a){ const dir=a[0], fps=parseFloat(a[1]); const fm=$.NSFileManager.defaultManager;
  const files=ObjC.deepUnwrap(fm.contentsOfDirectoryAtPathError(dir,null)).filter(f=>/^f_\d+\.jpg$/.test(f)).sort();
  const det=$.CIDetector.detectorOfTypeContextOptions('CIDetectorTypeFace',null,$({CIDetectorAccuracy:'CIDetectorAccuracyHigh'})); const out=[];
  for(const f of files){ const url=$.NSURL.fileURLWithPath(dir+'/'+f); const n=parseInt(f.slice(2)); const t=(n-1)/fps;
    const ci=$.CIImage.imageWithContentsOfURL(url); if(ci.isNil()) continue; const W=ci.extent.size.width, H=ci.extent.size.height;
    const h=$.VNImageRequestHandler.alloc.initWithURLOptions(url,$({})); const q=$.VNDetectFaceCaptureQualityRequest.alloc.init, l=$.VNDetectFaceLandmarksRequest.alloc.init;
    h.performRequestsError($([q,l]),null); let best=null; const lr=l.results; if(lr.isNil()||lr.count==0) continue;
    for(let i=0;i<lr.count;i++){const o=lr.objectAtIndex(i); if(!best||o.boundingBox.size.height>best.boundingBox.size.height)best=o;}
    let cq=0; for(let i=0;i<q.results.count;i++){const v=q.results.objectAtIndex(i).faceCaptureQuality; const x=ObjC.unwrap(v); if(x>cq)cq=x;}
    const bb=best.boundingBox; const lm=best.landmarks; const pts=r=>{const p=[]; if(r.isNil())return p; const c=r.pointCount; const d=dbl($.NSData.dataWithBytesLength(r.normalizedPoints,c*16)); for(let i=0;i<c;i++)p.push([d[2*i]*bb.size.width*W,d[2*i+1]*bb.size.height*H]); return p;};
    const span=(p,k)=>p.length?Math.max(...p.map(v=>v[k]))-Math.min(...p.map(v=>v[k])):0, avg=(p,k)=>p.reduce((s,v)=>s+v[k],0)/(p.length||1);
    const ol=pts(lm.outerLips), il=pts(lm.innerLips), le=pts(lm.leftEye), re=pts(lm.rightEye), lb=pts(lm.leftEyebrow), rb=pts(lm.rightEyebrow);
    const fh=bb.size.height*H, ed=Math.hypot(avg(le,0)-avg(re,0),avg(le,1)-avg(re,1))||1;
    const eye=(span(le,1)/(span(le,0)||1)+span(re,1)/(span(re,0)||1))/2; const mw=span(ol,0)/ed, mo=span(il,1)/ed;
    const L=ol.reduce((m,v)=>v[0]<m[0]?v:m,[1e9,0]), R=ol.reduce((m,v)=>v[0]>m[0]?v:m,[-1e9,0]); const curve=((L[1]+R[1])/2-avg(ol,1))/ed; const brow=((avg(lb,1)+avg(rb,1))/2-(avg(le,1)+avg(re,1))/2)/ed;
    const yaw=best.yaw.isNil()?0:ObjC.unwrap(best.yaw); let smile=0,bl=0; const fs=det.featuresInImageOptions(ci,$({CIDetectorSmile:true,CIDetectorEyeBlink:true})); for(let i=0;i<fs.count;i++){const x=fs.objectAtIndex(i); if(x.hasSmile)smile=1; if(x.leftEyeClosed||x.rightEyeClosed)bl=1;}
    out.push([t.toFixed(2),(fh/H).toFixed(3),((bb.origin.x+bb.size.width/2)).toFixed(3),(1-bb.origin.y-bb.size.height/2).toFixed(3),smile,bl,eye.toFixed(3),mw.toFixed(3),mo.toFixed(3),curve.toFixed(3),brow.toFixed(3),yaw.toFixed(2),cq.toFixed(3)].join('\t'));
  } return out.join('\n'); }

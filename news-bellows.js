// The two edges and the valley of each panel move along separate profiles.
// All folds that meet at a rib share a point, even partway through a drag.
function createBellows(svg, stories) {
  const NS = 'http://www.w3.org/2000/svg';
  const defs = svg.querySelector('defs');
  const surfaces = svg.querySelector('#surfaces');
  const trim = svg.querySelector('#ribs');
  const compact = matchMedia('(max-width:950px), (max-aspect-ratio:11/10)');
  const center = 718.5, floor = 834;
  const clamp = t => Math.max(0, Math.min(1, t));
  const mix = (a,b,t) => a+(b-a)*t;
  const mod = n => (n % stories.length + stories.length) % stories.length;
  function add(parent, tag, attrs = {}) {
    const el = document.createElementNS(NS, tag);
    for (const [key,value] of Object.entries(attrs)) el.setAttribute(key, value);
    parent.append(el);
    return el;
  }
  function set(el, key, value) {
    if (el.getAttribute(key) !== String(value)) el.setAttribute(key, value);
  }
  // Only ridges set their own bottom offset. Each valley shares a single
  // perspective between the two ridges on either side of it.
  const wide = {
    ridges: [[307.5,16,244.5], [622,125,476.5], [830,169,647]],
    valleys: [[0,16], [397.5,193], [715.5,221], [916,261]]
  };
  const phone = {
    ridges: [[238,16,194], [354,111,270], [514,157,394]],
    valleys: [[0,16], [266,151], [398,200], [536,232]]
  };
  let profile;
  function point(points, position, offset) {
    const n = Math.max(0, Math.abs(position)-offset);
    const i = Math.min(points.length-2, Math.floor(n));
    const a = points[i], b = points[i+1], k=n-i;
    const sign = offset && Math.abs(position)<offset ? position / offset : Math.sign(position);
    return {
      x:center + mix(a[0],b[0],k)*sign,
      y:mix(a[1],b[1],k),
      base:offset ? center + mix(a[2],b[2],k)*sign : center
    };
  }
  const ridge = x => point(profile.ridges,x,.5);
  function valley(x,left=ridge(x-.5),right=ridge(x+.5)) {
    const v=point(profile.valleys,x,0);
    // Solve for the shared bottom point and perspective depth. This pins all
    // four corners of each half to the frame, even during an unfinished swipe.
    const shift=edge=>(edge.base-edge.x)*(floor-v.y)/(floor-edge.y);
    const leftShift=shift(left);
    v.depth=(leftShift-shift(right))/(right.base-left.base);
    v.base=(v.x+leftShift+left.base*v.depth)/(1+v.depth);
    return v;
  }
  const top = p => p.x + ',' + p.y;
  const bottom = p => p.base + ',' + floor;
  const path = (node, d) => set(node,'d',d);
  const fade = (node, value) => set(node,'opacity',clamp(value).toFixed(3));
  const clip = add(defs,'clipPath',{id:'fan-window'});
  const windowShape = add(clip,'path');
  set(surfaces,'clip-path','url(#fan-window)');
  set(trim,'clip-path','url(#fan-window)');

  // The image planes live below the SVG metalwork, in the same 1440 × 834
  // space. CSS transforms keep the full resolution originals on the compositor.
  const photos = svg.parentElement.querySelector('.photos');
  function fit() {
    // Frame the entire phone fan, including both dark half-panels.
    const width=compact.matches ? 850 : 1440;
    const left=compact.matches ? center-width/2 : 0;
    set(svg,'viewBox',left+' 0 '+width+' 834');
    photos.style.transform='scale('+svg.getBoundingClientRect().width/width+') translateX('+(-left)+'px)';
  }
  fit();
  new ResizeObserver(fit).observe(svg);
  const smooth = x => {const t=clamp(x);return t*t*(3-2*t)};
  const xy = (x,y) => x+'px '+y+'px';
  const polygon = (...vertices) => 'polygon('+vertices.join(',')+')';

  function makeFacet(dir) {
    const facet=document.createElement('div');
    facet.className='facet';
    const image=document.createElement('img');
    image.alt=''; image.draggable=false;
    facet.append(image);
    photos.append(facet);
    return function project(story,edge,seam,visible) {
      facet.hidden=!visible;
      if (!visible) return;
      if (image.getAttribute('src')!==story.cover) image.src=story.cover;
      // The source is always split at x=512 of 1024. Only the perspective
      // changes, never the crop, zoom, or location of the crease on the photo.
      const g=(floor-seam.y)/(floor-edge.y)-1;
      const h=seam.depth;
      const a=edge.x*(1+g)-seam.x, b=seam.base*(1+h)-seam.x;
      const d=g*floor, e=floor*(1+h)-seam.y;
      // The narrower mobile frame uses a constant symmetric crop.
      const halfWidth=profile===phone ? 432 : 512;
      const u=dir/halfWidth, v=1/1536, origin=-512*u;
      const matrix=[
        a*u, d*u, 0, g*u,
        b*v, e*v, 0, h*v,
        0, 0, 1, 0,
        seam.x+a*origin, seam.y+d*origin, 0, 1+g*origin
      ];
      image.style.transform='matrix3d('+matrix.join(',')+')';
      // Underlap the right clip by at least one screen pixel on small phones.
      // Its visible edge still starts at the exact projected midpoint.
      const bleed=dir<0 ? 3:0;
      facet.style.clipPath=polygon(xy(edge.x,edge.y),xy(seam.x+bleed,seam.y),
        xy(seam.base+bleed,floor),xy(edge.base,floor));
    };
  }

  // Three front panels plus a real half of the following image at each end.
  // Recycle a node only after its last edge has left the viewing aperture.
  function pane(index) {
    const group = add(surfaces,'g');
    const mask = add(add(defs,'clipPath',{id:'glass-'+index}),'path');
    const shape = add(group,'path',{fill:'transparent'});
    const layer = add(group,'g',{'clip-path':'url(#glass-'+index+')'});
    const leftPhoto=makeFacet(-1), rightPhoto=makeFacet(1);
    const shade = add(layer,'rect',{width:1440,height:830,y:8,fill:'url(#fall)'});
    const vignette = add(layer,'rect',{width:1440,height:734,y:100,fill:'url(#sideFall)'});
    const light = add(layer,'path',{fill:'url(#pleat)'});
    const dark = add(layer,'path',{fill:'url(#return)'});
    const flank = add(layer,'path',{fill:'url(#flank)'});
    const seam = add(group,'path',{stroke:'#0b0704','stroke-width':1.8});
    const edge = add(group,'path',{stroke:'#e7bc85','stroke-opacity':'.27','stroke-width':.95});
    return function drawPane(slot, number) {
      const l=ridge(slot-.5), r=ridge(slot+.5), v=valley(slot,l,r);
      const distance=Math.abs(slot), fold=clamp(distance);
      const story=stories[mod(number)];
      const outline='M'+top(l)+'L'+top(v)+' '+top(r)+' '+bottom(r)+' '+bottom(l)+'Z';
      path(mask,outline);
      path(shape,outline);
      path(edge,'M'+top(l)+'L'+top(v)+' '+top(r));
      const visible=distance<2.5;
      const aperture=valley(2);
      if (visible) set(group, 'data-side', Math.round(slot));
      else group.removeAttribute('data-side');
      leftPhoto(story,l,v,visible && l.x<aperture.x && v.x>2*center-aperture.x);
      rightPhoto(story,r,v,visible && r.x>2*center-aperture.x && v.x<aperture.x);
      fade(shade,story.uk.title ? 1-fold : 0);
      fade(vignette,fold);
      const outer=slot<0?l:r, inner=slot<0?r:l;
      const direction=slot>0?-1:1;
      function plane(node,a,b) {
        // Mirror gradient directions as well as the silhouettes.
        const ax=direction*a.x, bx=direction*b.x;
        set(node,'transform','scale('+direction+' 1)');
        path(node,'M'+ax+','+a.y+'L'+bx+','+b.y+' '+direction*b.base+','+floor+' '+direction*a.base+','+floor+'Z');
      }
      plane(light,outer,v);
      plane(dark,v,inner);
      // Follow both slopes of the V; a straight cap would leave a bright
      // triangle when the valley is below the two adjacent crowns.
      path(flank,outline);
      fade(light,fold); fade(dark,fold);
      fade(flank,.79*smooth(distance-1));
      path(seam,'M'+top(v)+'L'+bottom(v));
      fade(seam,.52*fold*clamp(2-distance));
    };
  }
  function rib() {
    const group=add(trim,'g');
    const metal=add(group,'g');
    const d='M-8.4 0H8.4L6.3 830H-6.3Z';
    add(metal,'path',{d,stroke:'#090503','stroke-width':8,'stroke-opacity':.45});
    add(metal,'path',{d,stroke:'#271405','stroke-width':2,fill:'url(#gilt)'});
    add(metal,'path',{d,fill:'url(#gleam)'});
    const cap=add(group,'use',{href:'#cap'});
    return function drawRib(q) {
      const p=ridge(q);
      const f=clamp(Math.abs(q)-.5);
      const trimScale=profile===phone ? .60 : .84;
      const s=trimScale*(1-.16*f);
      const h=(floor-p.y)/818;
      const lean=(p.base-p.x)/(floor-p.y);
      set(group,'transform','translate('+top(p)+')');
      set(metal,'transform','matrix('+[s,0,lean*h,h,0,0].join(' ')+')');
      // A single metal corner rotates edge-on over the centre rib.
      // Its lip follows the slope of the adjoining crown throughout the turn.
      const dir=q>0 ? -1 : 1;
      const tip=valley(q+dir*.5);
      const slope=(tip.y-p.y)/Math.max(1,Math.abs(tip.x-p.x));
      const reach=s*smooth(Math.abs(q)/.23);
      set(cap,'transform','matrix('+[dir*reach,slope*reach,lean*h*trimScale,h*trimScale,0,0].join(' ')+')');
      fade(group,1-smooth((Math.abs(q)-1.51)/.51));
    };
  }
  const panes=Array.from({length:5},(_,i)=>pane(i));
  const ribs=Array.from({length:6},rib);
  let position=0;
  function draw(value) {
    position=value;
    profile=compact.matches?phone:wide;
    const end=valley(-2);
    const endR=valley(2);
    const outer=ridge(-1.5);
    const boundary='M'+top(end)+'L'+(outer.x-35)+',66 340,0 1097,0 '+(1437-outer.x+35)+',66 '+top(endR)+' '+bottom(endR)+' '+bottom(end)+'Z';
    path(windowShape,boundary);
    photos.style.clipPath=polygon(xy(end.x,end.y),xy(outer.x-35,66),xy(340,0),
      xy(1097,0),xy(1437-outer.x+35,66),xy(endR.x,endR.y),xy(endR.base,floor),xy(end.base,floor));
    const i=Math.round(value);
    for(let j=-2;j<=2;j++) {
      const index=i+j;
      panes[(index%5+5)%5](index-value,index);
    }
    for(let j=0;j<6;j++) ribs[j](j-2.5-(value-i));
  }
  compact.addEventListener('change',()=>{fit();draw(position)});
  draw(0);
  return draw;
}

# Simplifies countries.geo (size-proportional tolerance, diag/1500). Input: orig.json = the GeoJSON object from countries.geo.full.js (strip "export const COUNTRIES_GEO = " and the trailing ";"). Output: rel1500.json -> prefix with "export const COUNTRIES_GEO = " into js/data/countries.geo.js.
import json,math,sys
d=json.load(open('orig.json'))
def allpts(c,out):
    if isinstance(c[0],(int,float)): out.append(c); return
    for x in c: allpts(x,out)
def rdp(pts,tol):
    n=len(pts)
    keep=[False]*n; keep[0]=keep[-1]=True
    stack=[(0,n-1)]
    while stack:
        a,b=stack.pop()
        if b<=a+1: continue
        ax,ay=pts[a]; bx,by=pts[b]
        dx,dy=bx-ax,by-ay; L=math.hypot(dx,dy)
        md=-1; mi=-1
        for i in range(a+1,b):
            px,py=pts[i]
            if L==0: dd=math.hypot(px-ax,py-ay)
            else: dd=abs(dx*(ay-py)-(ax-px)*dy)/L
            if dd>md: md=dd; mi=i
        if md>tol:
            keep[mi]=True; stack.append((a,mi)); stack.append((mi,b))
    return [i for i in range(n) if keep[i]]
def simplify_ring(ring,tol,k):
    # work in local planar coords (x scaled by cos lat)
    lat0=sum(p[1] for p in ring)/len(ring); s=math.cos(math.radians(lat0))
    pts=[(p[0]*s,p[1]) for p in ring]
    # closed ring: split at farthest point so RDP doesn't collapse
    if len(ring)<=5: return ring
    far=max(range(len(pts)),key=lambda i:math.hypot(pts[i][0]-pts[0][0],pts[i][1]-pts[0][1]))
    i1=rdp(pts[:far+1],tol); i2=[far+j for j in rdp(pts[far:],tol)]
    idx=sorted(set(i1+i2))
    out=[ring[i] for i in idx]
    if out[0]!=out[-1]: out.append(out[0])
    if len(out)<4: return ring[:4] if len(ring)>=4 else ring
    return out
def rnd(p): return [round(p[0],4),round(p[1],4)]
def run(div):
    res={'type':d['type'],'features':[]}
    for f in d['features']:
        g=f['geometry']; pl=[]; allpts(g['coordinates'],pl)
        xs=[p[0] for p in pl]; ys=[p[1] for p in pl]; lat=(min(ys)+max(ys))/2
        w=(max(xs)-min(xs))*111*math.cos(math.radians(lat)); h=(max(ys)-min(ys))*111
        diag=math.hypot(w,h); tol_deg=max(diag/div,0.02)/111  # floor 20 m
        def do(c,depth):
            if depth==0:
                return [rnd(p) for p in simplify_ring(c,tol_deg,0)]
            return [do(x,depth-1) for x in c]
        depth=2 if g['type']=='MultiPolygon' else 1
        ng={'type':g['type'],'coordinates':do(g['coordinates'],depth+0)}
        res['features'].append({'type':'Feature','properties':f['properties'],'geometry':ng})
    return res
for div in (1500,700):
    r=run(div)
    json.dump(r,open(f'rel{div}.json','w'),separators=(',',':'))
    import os; print(div, os.path.getsize(f'rel{div}.json')/1e6,'MB')

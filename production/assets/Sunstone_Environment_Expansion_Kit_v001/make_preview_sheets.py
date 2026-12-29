"""Actual GLB mesh front/side/top QA sheets and rendered scene overview."""
import pathlib,json,math,os,sys
from PIL import Image,ImageDraw,ImageFont,ImageStat
import numpy as np
ROOT=pathlib.Path(__file__).resolve().parent;sys.path.insert(0,str(ROOT))
import validate_expansion as val
m=val.m;j,b=val.kj,val.kb
ns={n['name']:n for n in j['nodes'] if 'mesh' in n}
def f(sz,bold=False):
 p='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
 return ImageFont.truetype(p,sz)
def srgb(z):return max(0,min(255,round(255*(12.92*z if z<=.0031308 else 1.055*z**(1/2.4)-.055))))
for pg,assets in enumerate([m['assets'][:17],m['assets'][17:]],1):
 W=1440;rh=151;header=95;H=header+len(assets)*rh+36
 im=Image.new('RGB',(W,H),'#f4efe5');d=ImageDraw.Draw(im)
 d.text((30,16),f'SUNSTONE EXPANSION / MESH TURNAROUNDS {pg}/2',font=f(29,True),fill='#4b4037')
 d.text((30,52),'Actual GLB geometry. Equal per-row scale. Original matte materials, no external image or mesh dependency.',font=f(18),fill='#75685c')
 for x,t in [(558,'FRONT'),(908,'SIDE'),(1258,'TOP')]:d.text((x,79),t,font=f(14,True),fill='#75685c',anchor='mm')
 for row,a in enumerate(assets):
  y=header+row*rh;d.rounded_rectangle((12,y,W-12,y+rh-4),radius=12,fill='#e8e0d2' if row%2 else '#eee7db')
  d.text((26,y+19),a['node'],font=f(18,True),fill='#573f30');d.text((26,y+45),f"{a['triangles']:,} triangles • {a['category']}",font=f(14),fill='#65574b')
  q=a['dimensions_xyz_m'];d.text((26,y+68),f"{q[0]:.2f} × {q[1]:.2f} × {q[2]:.2f} m",font=f(14),fill='#65574b')
  yy=y+90;s=''
  for word in a['description'].split():
   k=(s+' '+word).strip()
   if d.textlength(k,font=f(13))>325 and s:d.text((26,yy),s,font=f(13),fill='#857364');yy+=16;s=word
   else:s=k
  if s:d.text((26,yy),s,font=f(13),fill='#857364')
  tris=[]
  for p in j['meshes'][ns[a['node']]['mesh']]['primitives']:
   v=val.acc(j,b,p['attributes']['POSITION']);ix=val.acc(j,b,p['indices']).ravel().reshape((-1,3));c=j['materials'][p['material']]['pbrMetallicRoughness'].get('baseColorFactor',[.7,.7,.7,1]);rgb=np.array([srgb(z) for z in c[:3]])
   for t in v[ix]:tris.append((t,rgb))
  vv=np.vstack([t for t,c in tris]);mid=(vv.max(axis=0)+vv.min(axis=0))/2;scale=112/max(np.ptp(vv,axis=0).max(),.00001)
  for i,(a0,a1,dep) in enumerate([(0,1,2),(2,1,0),(0,2,1)]):
   cx=558+i*350;cy=y+rh/2;d.line((cx-125,cy+57,cx+125,cy+57),fill='#c9baab',width=1)
   for t,c in sorted(tris,key=lambda tc:float(tc[0][:,dep].mean())):
    pp=(t-mid)*scale;n=np.cross(t[1]-t[0],t[2]-t[0]);n/=max(np.linalg.norm(n),1e-6);shade=.72+.28*abs(n@np.array([.43,.82,.38]));fill=tuple(int(np.clip(k*shade,0,255)) for k in c)
    d.polygon([(round(cx+v[a0]),round(cy-v[a1])) for v in pp],fill=fill)
 d.text((30,H-30),'Orthographic mesh QA only. In-engine lighting and gameplay behavior are not represented.',font=f(15),fill='#75685c')
 im.save(ROOT/f'sunstone_expansion_turnarounds_{pg}.png')
labels={'M03_CONVOY':'M03 / Canyon convoy route','M06_UNDERBELLY':'M06 / Rain-dark industrial refuges','M12_DAM_DRY':'M12 / Dry ring dam','M12_DAM_WET':'M12 / Restored ring dam','M15_RESTORED_COMMUNITY':'M15 / Restored market & workshop'}
W=1960;pad=24;w=944;h=531;rh=590;H=120+rh*3+20
im=Image.new('RGB',(W,H),'#f1eadd');d=ImageDraw.Draw(im)
d.text((pad,16),'SUNSTONE / ENVIRONMENT LIBRARY EXPANSION',font=f(35,True),fill='#483b30')
d.text((pad,65),'Five real Blender renders of authored terrain/architecture geometry • source + batched GLBs + separate proxies',font=f(23),fill='#726257')
for i,s in enumerate(m['scenes']):
 q=Image.open(ROOT/s['render']).convert('RGB');a=ImageStat.Stat(q);assert sum(a.mean)/3>20,(s['id'],'black frame')
 q.thumbnail((w,h));x=pad+(i%2)*(w+pad);y=110+(i//2)*rh
 im.paste(q,(x,y));d.text((x+4,y+q.height+6),labels[s['id']],font=f(25,True),fill='#4b4037')
 d.text((x+4,y+q.height+34),f"{s['triangles']:,} triangles • environment blockout only",font=f(17),fill='#75685c')
x=pad+w+pad;y=110+2*rh
d.rounded_rectangle((x,y,W-pad,y+h),radius=15,fill='#e7ddcd')
d.text((x+30,y+30),'Handoff',font=f(30,True),fill='#573f30')
for i,t in enumerate(['33 NEW modular meshes','M02 catalog reused, not duplicated','Named + material-batched runtime geometry','M12 dry/wet collision parity','Static route contacts verified','No game integration or paid tools']):
 d.text((x+30,y+95+i*56),f'• {t}',font=f(25),fill='#65574b')
im.save(ROOT/'sunstone_expansion_scene_previews.png')
print('PREVIEW_SHEETS_DONE')


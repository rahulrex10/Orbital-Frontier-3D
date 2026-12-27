"""Blender 4.3. Run from repo root: blender -b -t 4 -P tools/vanguard.py
Author coordinates in metres, Z up, +Y forward. The old kit supplies the
sidearm, sword, star mask, belt and hard surfaces. All joints use rest axes.
"""
import bpy as b, sys, math, random
from math import sin,cos,pi,tau
from mathutils import Vector, Matrix
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
import pilot
b.ops.wm.read_factory_settings(use_empty=True)
scene=b.context.scene
out=Path(__file__).resolve().parents[1]
work=out/'build'/'vanguard'
work.mkdir(exist_ok=True,parents=True)
mats={}
pilot.build(mats)
kit=dict(scene.objects.items())
for o in kit.values():o.parent=None
def material(name,c,rough=.6,metal=0):
    mat=b.data.materials.new(name)
    mat.use_nodes=True
    inp=mat.node_tree.nodes['Principled BSDF'].inputs
    rgb=tuple((int(c[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
    inp['Base Color'].default_value=rgb
    inp['Roughness'].default_value=rough
    inp['Metallic'].default_value=metal
    mat.diffuse_color=rgb
    mats[name]=mat
    return mat
for name,c in [('FlightKnit','263353'),('Iris','1b7682'),('Skin','da926e'),('Shade','a1564a'),('Midnight','151428'),('Indigo','292343'),('Gleam','494064'),('Parchment','fff1db')]:
    material(name,c,.86 if name=='FlightKnit' else .55)
mats['Skin'].node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value=.07
for n in ['Fabric','Hem','Violet','Weave','Pearl','Porcelain','Gunmetal','Steel','Titanium']:
    spec=mats[n].node_tree.nodes['Principled BSDF'].inputs
    if n in ['Fabric','Hem','Violet','Weave']:spec['Roughness'].default_value=.86
    else:
        spec['Roughness'].default_value=.4
        spec['Coat Weight'].default_value=.14
        spec['Metallic'].default_value=.85 if n in ['Gunmetal','Steel','Titanium'] else .1

def activate(o):
    b.ops.object.select_all(action='DESELECT')
    b.context.view_layer.objects.active=o
    o.select_set(True)
def create(n,d):
    o=b.data.objects.new(n,d);scene.collection.objects.link(o)
    return o
bones={}
def bone(n,parent,xyz):bones[n]=(parent,Vector(xyz))
bone('Hips',None,(0,0,.939))
for name,parent,z,y in [('Spine','Hips',1.026,0),('Spine1','Spine',1.15,.014),('Chest','Spine1',1.28,-.01),
                         ('Neck','Chest',1.501,0),('Head','Neck',1.576,.023)]:
    bone(name,parent,(0,y,z))
sides=[(-1,'L'),(1,'R')]
for k,s in sides:
    for name,parent,x,y,z in [
        ('Clavicle','Chest',.06,0,1.453),('UpperArm','Clavicle'+s,.225,0,1.433),
        ('Forearm','UpperArm'+s,.294,0,1.123),('Hand','Forearm'+s,.31,.017,.868),
        ('Thigh','Hips',.098,0,.939),('Shin','Thigh'+s,.105,.011,.504),
        ('Foot','Shin'+s,.11,0,.094),('Toe','Foot'+s,.11,.118,.045)]:
        bone(name+s,parent,(k*x,y,z))
    for j,f in enumerate(['Thumb','Index','Middle','Ring','Little']):
        last='Hand'+s
        for i in range(3):
            name=f+str(i+1)+s
            bone(name,last,(k*(.278 if j==0 else .323-i*.013),.073-.021*j,.819-i*.016+(.019 if not j else 0)))
            last=name
    bone('Fringe'+s,'Head',(k*.073,.061,1.76))
for i in range(5):bone('Silk'+str(i),'Silk'+str(i-1) if i else 'Chest',(-.081,-.149-i*.171,1.532))
arm=create('Vanguard',b.data.armatures.new('Pilot'))
activate(arm);b.ops.object.mode_set(mode='EDIT')
for n,(parent,p) in bones.items():
    j=arm.data.edit_bones.new(n);j.head=p;j.tail=p+Vector((0,0,.014 if parent and len(n)>6 else .047))
    if parent:j.parent=arm.data.edit_bones[parent]
b.ops.object.mode_set(mode='OBJECT')
arm.show_in_front=True
def bind(o,fn):
    groups={}
    for v in o.data.vertices:
        for n,w in fn(*v.co).items():
            if w<=0:continue
            if n not in groups:groups[n]=o.vertex_groups.new(name=n)
            groups[n].add([v.index],w,'REPLACE')
    o.parent=arm;o.modifiers.new('Deform','ARMATURE').object=arm
def smooth(t):
    t=max(0,min(1,t));return t*t*(3-2*t)
def chain(z,levels):
    for lo,hi,a,d in levels:
        if z<=hi:
            w=smooth((z-lo)/(hi-lo))
            return {a:1-w,d:w}
    return {levels[-1][3]:1}
def suit(x,y,z):
    s='L' if x<0 else 'R'
    a=abs(x)
    if z<.99 and a<.218:
        d=chain(z,[(.063,.131,'Foot'+s,'Shin'+s),(.437,.564,'Shin'+s,'Thigh'+s),(.821,.97,'Thigh'+s,'Hips')])
        # Fade inner thighs into one pelvic influence across the centre seam.
        if .762<z<=.97:
            share=smooth(a/.065)
            weight=d.get('Thigh'+s,0)*(1-share)*smooth((z-.762)/.086)
            d['Thigh'+s]-=weight;d['Hips']=d.get('Hips',0)+weight
        return d
    torso=chain(z,[(.966,1.072,'Hips','Spine'),(1.075,1.22,'Spine','Spine1'),(1.221,1.344,'Spine1','Chest'),
                    (1.466,1.534,'Chest','Neck'),(1.537,1.602,'Neck','Head')])
    if a<.119:return torso
    # The axilla blends across the shoulder girdle only where the upper
    # sleeve meets the chest. Below the armpit the two surfaces move freely.
    high=smooth((z-1.211)/.084)
    outer=smooth((a-.18)/.016)
    armShare=(1-high)*outer+high*smooth((a-.155)/.103)
    shoulder=high*smooth((a-.113)/.081)
    d=chain(z,[(.832,.906,'Hand'+s,'Forearm'+s),(1.064,1.184,'Forearm'+s,'UpperArm'+s)])
    weights={n:v*armShare for n,v in d.items()}
    weights['Clavicle'+s]=(1-armShare)*shoulder
    weights.update({n:v*(1-armShare)*(1-shoulder) for n,v in torso.items()})
    return weights
class Sculpt:
    def __init__(self):
        self.points=[];self.faces=[];self.colors=[]
    def grid(self,c,rows,closed=True):
        n=len(rows[0]);a=len(self.points)
        for r in rows:self.points.extend(r)
        def face(idx):
            self.faces.append(idx);self.colors.append(c)
        if closed:face(list(reversed(range(a,a+n))))
        for i in range(len(rows)-1):
            for j in range(n if closed else n-1):
                u=a+i*n+j;v=a+i*n+(j+1)%n
                face((u,v,v+n,u+n))
        if closed:face(list(range(len(self.points)-n,len(self.points))))
    def profile(self,c,levels,n=24,power=1):
        def curve(v):return math.copysign(abs(v)**power,v)
        self.grid(c,[[(x+w*curve(sin(tau*i/n)),y-d*curve(cos(tau*i/n)),z) for i in range(n)]
                      for x,y,z,w,d in levels])
    def tube(self,c,path,n=8):
        rows=[]
        for i,(p,r) in enumerate(path):
            d=Vector(path[min(len(path)-1,i+1)][0])-Vector(path[max(0,i-1)][0])
            q=d.to_track_quat('Z','Y')
            rows.append([Vector(p)+q@Vector((r*cos(tau*j/n),r*sin(tau*j/n),0)) for j in range(n)])
        self.grid(c,rows)
    def make(self,n):
        mesh=b.data.meshes.new(n)
        mesh.from_pydata(self.points,[],self.faces)
        names=list(dict.fromkeys(self.colors))
        for k in names:mesh.materials.append(mats[k])
        for poly,c in zip(mesh.polygons,self.colors):
            poly.material_index=names.index(c);poly.use_smooth=True
        mesh.update()
        return create(n,mesh)

# Sculpt the whole pressure suit as a union, then retopologize a single skin.
a=Sculpt()
def shape(rows):a.profile('FlightKnit',rows,32)
shape([(0,y,z,w,d) for z,w,d,y in [(.832,.076,.082,0),(.876,.16,.118,-.013),(.949,.17,.12,-.01),
    (1.008,.151,.097,0),(1.09,.133,.094,.012),(1.189,.15,.109,.006),(1.29,.184,.13,-.007),
    (1.37,.204,.141,-.003),(1.433,.201,.124,-.008),(1.473,.164,.099,0),(1.517,.074,.069,.008),
    (1.565,.064,.066,.02),(1.642,.068,.07,.022)]])
for k,s in sides:
    def limb(rows):shape([(k*x,y,z,w,d) for z,x,y,w,d in rows])
    limb([(.758,.308,.022,.032,.049),(.807,.309,.019,.043,.055),(.866,.31,.017,.036,.036),
          (.902,.307,.013,.04,.042),(.99,.303,.002,.055,.062),(1.047,.3,-.007,.064,.071),
          (1.112,.294,-.007,.049,.056),(1.145,.289,.002,.054,.058),(1.217,.281,.007,.07,.078),
          (1.26,.27,.011,.073,.083),(1.31,.258,.005,.067,.078),(1.391,.237,-.004,.083,.097),
          (1.445,.222,0,.079,.088),(1.478,.213,0,.059,.068),(1.496,.209,0,.014,.026)])
    limb([(.023,.11,.049,.054,.113),(.07,.11,.035,.061,.108),(.111,.11,0,.048,.054),
          (.174,.109,-.004,.046,.054),(.24,.108,-.009,.055,.069),(.341,.109,-.018,.074,.088),
          (.385,.11,-.011,.072,.081),(.47,.106,.007,.054,.069),(.51,.105,.019,.061,.073),
          (.57,.102,.014,.071,.081),(.65,.107,.007,.083,.094),(.744,.107,.003,.092,.114),
          (.824,.103,-.01,.094,.119),(.916,.093,-.016,.087,.111),(.959,.094,0,.062,.078)])
    # Pronounced outer quad, inner teardrop and the long deltoid insertion.
    limb([(.568,.079,.068,.012,.018),(.627,.075,.069,.041,.036),(.719,.097,.058,.035,.041),(.79,.108,.068,.012,.016)])
    limb([(1.278,.302,0,.019,.024),(1.372,.278,0,.049,.084),(1.442,.25,0,.035,.039)])
body=a.make('FlightSuit')
activate(body)
body.data.remesh_voxel_size=.007
b.ops.object.voxel_remesh()
def apply(o,kind,**kw):
    activate(o);mod=o.modifiers.new(kind,kind)
    for key,value in kw.items():setattr(mod,key,value)
    b.ops.object.modifier_apply(modifier=mod.name)
apply(body,'SMOOTH',factor=.81,iterations=6)
for f in body.data.polygons:f.use_smooth=True
body.data.calc_loop_triangles()
hi=body.copy();hi.data=body.data.copy();scene.collection.objects.link(hi)
print('Sculpt triangles',len(body.data.loop_triangles),flush=True)
apply(body,'DECIMATE',ratio=11800/len(body.data.loop_triangles))
body.data.calc_loop_triangles()
print('Game skin triangles',len(body.data.loop_triangles),flush=True)
activate(body)
b.ops.object.mode_set(mode='EDIT');b.ops.mesh.select_all(action='SELECT')
b.ops.uv.smart_project(angle_limit=1.12,island_margin=.004)
b.ops.object.mode_set(mode='OBJECT')

# Bake high-to-low tangent detail and ambient occlusion with Cycles on CPU.
# A woven warp and weft micro-normal is added at the texel scale.
def bake():
    import numpy as np
    scene.render.engine='CYCLES';scene.cycles.samples=5
    scene.render.bake.margin=4
    side=1024
    for o in scene.objects:o.hide_render=o not in (hi,body)
    tree=mats['FlightKnit'].node_tree
    inputs=tree.nodes['Principled BSDF'].inputs
    for mode in ('NORMAL','AO'):
        name='Knit'+mode
        path=work/(name+'.png')
        tex=tree.nodes.new('ShaderNodeTexImage');tex.location=(-850,200 if mode=='NORMAL' else -180)
        if '--cached' in sys.argv and path.exists() and int.from_bytes(path.read_bytes()[16:20],'big')==side:
            img=b.data.images.load(str(path));img.colorspace_settings.name='Non-Color'
        else:
            img=b.data.images.new(name,width=side,height=side,alpha=False)
            img.colorspace_settings.name='Non-Color'
            tex.image=img;tree.nodes.active=tex
            activate(body);hi.select_set(True)
            b.ops.object.bake(type=mode,use_selected_to_active=True,cage_extrusion=.018,max_ray_distance=.047)
            pixels=np.array(img.pixels[:]).reshape((side,side,4))
            y,x=np.indices((side,side))
            weave=np.sin((x+y)*2.35)*np.cos((x-y)*1.12)
            if mode=='NORMAL':
                pixels[:,:,0]+=.047*weave
                pixels[:,:,1]+=.041*np.cos((x+y)*2.35)
            else:
                pixels[:,:,0]=.38+.62*pixels[:,:,0]
                pixels[:,:,1]=.85+.042*weave
                pixels[:,:,2]=.035
            img.pixels.foreach_set(np.clip(pixels,0,1).astype('f').ravel())
            img.filepath_raw=str(path);img.file_format='PNG';img.save()
        tex.image=img;img.pack()
        if mode=='NORMAL':
            norm=tree.nodes.new('ShaderNodeNormalMap');norm.location=(-450,200)
            tree.links.new(tex.outputs[0],norm.inputs['Color']);tree.links.new(norm.outputs[0],inputs['Normal'])
        else:
            split=tree.nodes.new('ShaderNodeSeparateColor');split.location=(-470,-180)
            tree.links.new(tex.outputs[0],split.inputs[0])
            tree.links.new(split.outputs[1],inputs['Roughness']);tree.links.new(split.outputs[2],inputs['Metallic'])
            group=b.data.node_groups.new('glTF Material Output','ShaderNodeTree')
            group.interface.new_socket(name='Occlusion',in_out='INPUT',socket_type='NodeSocketFloat')
            sink=tree.nodes.new('ShaderNodeGroup');sink.node_tree=group;sink.location=(-190,-440)
            tree.links.new(split.outputs[0],sink.inputs[0])
    for o in scene.objects:o.hide_render=False
bake()
b.data.objects.remove(hi,do_unlink=True)
bind(body,suit)

# Accumulate solid components by joint in one skin to batch materials.
parts=Sculpt()
assign=[]
def attach(piece,boneName):
    off=len(parts.points)
    parts.points.extend(piece.points)
    parts.faces.extend([tuple(off+i for i in f) for f in piece.faces])
    parts.colors.extend(piece.colors)
    assign.extend([boneName]*len(piece.points))
def reuse(name,joint,skip=(),accept=lambda c,z:True):
    piece=Sculpt();mesh=kit[name].data
    used={}
    for p in mesh.polygons:
        c=mesh.materials[p.material_index].name
        if c in skip or not accept(c,p.center.z):continue
        if name=='Torso' and c=='Gunmetal' and p.center.y<0:continue
        idx=[]
        for i in p.vertices:
            if i not in used:
                used[i]=len(piece.points)
                piece.points.append(mesh.vertices[i].co+bones[joint][1])
            idx.append(used[i])
        piece.faces.append(idx);piece.colors.append(c)
    attach(piece,joint)
reuse('Root','Hips',['Weave'])
# Restore the belt's author-space height.
parts.points=[p-bones['Hips'][1] for p in parts.points]
reuse('Torso','Spine',['Ink'],lambda c,z:z<.19 and c not in ('Copper','Strap','Porcelain','Saddle','Gunmetal'))
reuse('Torso','Chest',['Ink'],lambda c,z:z>=.19 or c in ('Copper','Strap','Porcelain','Saddle','Gunmetal'))
for i,n in enumerate(assign):
    if n=='Chest':parts.points[i]+=bones['Spine'][1]-bones['Chest'][1]+Vector((0,0,.006))
    if n=='Spine':parts.points[i].z+=.006
# Four-point harness on the back, illuminated spine, leather keeper seams.
detail=Sculpt()
for k,s in sides:
    for y,r,c in [(-.146,.019,'Strap'),(-.164,.003,'Saddle')]:
        detail.tube(c,[((k*.183,-.085,1.471),r),((k*.123,y,1.422),r),((k*.052,y-.029,1.303),r)])
    for i in range(3):
        detail.tube('Copper',[((k*.023,-.169,1.402-.014*i),.003),((k*.057,-.169,1.402-.014*i),.003)])
    old='L' if k>0 else 'R'
    reuse('Hip'+old,'Thigh'+s,['Weave'])
    reuse('Elbow'+old,'Forearm'+s,['Ink','Strap','Gunmetal'],lambda c,z:z>-.277)
    # A faceted elbow leaf, inset edge and twin illuminated vents on each cuff.
    cuff=Sculpt()
    for c,r in [('Gunmetal',0),('Steel',.004)]:
        rows=[]
        for z,w,depth in [(-.076,.024,.071),(-.029,.056,.082),(.014,.049,.081),(.034,.025,.065)]:
            rows.append([(k*.294+w*u,-depth-r+.021*u*u,1.123+z) for u in (-1,-.72,.06,.82,1)])
        cuff.grid(c,rows,False)
    for j in range(3):
        cuff.tube('Ice' if j==0 else 'Copper',[
           ((k*.278,-.068,.996-.015*j),.0028),((k*.332,-.063,1.009-.015*j),.0028)])
    attach(cuff,'Forearm'+s)
    reuse('Knee'+old,'Shin'+s,accept=lambda c,z:z>-.4 and not (c=='Ink' and z>-.34))
    # Structured angled flight plates with cut-back armpits and layered borders.
    pad=Sculpt()
    for j in range(3):
        for c,lower,upper,extra in [('Titanium',0,1,0),('Porcelain' if j==0 else 'Gunmetal',.08,.94,.004),('Copper',.09,.14,.007)]:
            rows=[]
            for v in (lower,(lower+upper)/2,upper):
                row=[]
                for h in range(15):
                    u=(h/14-.5)*3.52
                    r=.101+.014*j+extra-.044*v*v
                    row.append((k*(.236+r*cos(u)),.005+r*sin(u),1.411+.104*v-.039*j-.021*cos(u)+.009*sin(2*u)))
                rows.append(row if k>0 else row[::-1])
            pad.grid(c,rows,False)
    for h in range(3):
        pad.tube('Ice' if not h else 'Steel',[((k*.341,-.054,1.383+h*.01),.0027),((k*.346,-.019,1.389+h*.01),.0027)])
    attach(pad,'UpperArm'+s)
    boot=Sculpt()
    boot.profile('Ink',[(k*.11,.05,.006,.075,.142),(k*.11,.05,.06,.079,.144),(k*.11,.05,.093,.069,.128),(k*.11,.013,.143,.059,.076)],16,.6)
    boot.profile('Titanium',[(k*.11,.053,z,.078,.146) for z in (.001,.028)],16,.45)
    boot.profile('Gunmetal',[(k*.11,.138,z,w,d) for z,w,d in [(.032,.073,.065),(.068,.072,.065),(.098,.056,.04)]],16,.68)
    attach(boot,'Foot'+s)

    for j,f in enumerate(['Thumb','Index','Middle','Ring','Little']):
        for i in range(3):
            pt=bones[f+str(i+1)+s][1]
            end=bones[f+str(i+2)+s][1] if i<2 else pt+Vector((-k*.017,0,.002))
            finger=Sculpt()
            finger.tube('Gunmetal' if i==0 else 'Ink',[(pt,.012),(end,.011)],7)
            attach(finger,f+str(i+1)+s)
attach(detail,'Chest')
armor=parts.make('Sunbreak')
for n in set(assign):
    armor.vertex_groups.new(name=n).add([i for i,j in enumerate(assign) if j==n],1,'REPLACE')
armor.parent=arm;armor.modifiers.new('Deform','ARMATURE').object=arm

# Continuous folded scarf. Two lobes share five successive deform bones.
fabric=Sculpt()
for j in (0,1):
    for c,lo,hi in [('Fabric' if not j else 'Violet',-.99,1),('Hem',-.91,-.8),('Copper',.8,.84)]:
        rows=[]
        for i in range(36):
            t=i/7
            def silk(u):
                tail=max(0,t-4)
                return (-.081+u*(.072-.005*t)+j*.075+.013*sin(t),-.149-.171*t+tail*(j*.097+u*.057),
                        1.532+.016*sin(4*u+.88*t)+j*.023+(.002 if c in ['Copper','Hem'] else 0))
            rows.append([silk(lo+(hi-lo)*h/10) for h in range(11)])
        fabric.grid(c,rows,False)
cloth=fabric.make('Mantle')
def hem(x,y,z):
    t=max(0,min(3.999,(-y-.149)/.171-.45))
    return {'Silk'+str(int(t)):1-t%1,'Silk'+str(int(t)+1):t%1}
bind(cloth,hem)

# The jaw, temples and brow use a continuous profile. Eyes lie on curved lids.
face=Sculpt()
levels=[(1.574,.02,.029,.079),(1.59,.042,.05,.059),(1.62,.071,.08,.032),(1.645,.082,.091,.023),
        (1.677,.093,.102,.018),(1.702,.092,.096,.016),(1.721,.095,.106,.014),(1.757,.096,.11,.009),
        (1.791,.087,.095,.003),(1.813,.063,.072,.004),(1.826,.033,.036,.004),(1.829,.004,.005,.004)]
face.profile('Skin',[(0,y,z,w,d) for z,w,d,y in levels],40,.84)
face.profile('Skin',[(0,y,z,w,d) for z,w,d,y in [(1.647,.003,.006,.116),(1.655,.015,.01,.123),
    (1.663,.012,.014,.125),(1.691,.008,.01,.114),(1.718,.005,.006,.112)]],12)
face.tube('Shade',[((x,.116-.003*abs(x)/.026,1.624+.003*abs(x)/.026),r) for x,r in [(-.026,.001),(0,.0027),(.026,.001)]])
for k,s in sides:
    def eye(u,v):
        return (k*(.014+.052*u),.116-.019*u*u+.002*sin(v*pi),1.681+.011*u+.017*v*sin(pi*u)**.56)
    face.grid('Parchment',[[eye(i/16,j/4) for i in (range(16,-1,-1) if k>0 else range(17))] for j in range(5)],False)
    for c,u,w,h,dep in [('Midnight',.43,.010,.010,.004),('Iris',.43,.008,.008,.005),('Ink',.43,.004,.006,.006),('Pearl',.36,.002,.002,.008)]:
        x,y,z=eye(u,.53)
        face.profile(c,[(x,y+dep,z+h*sin(i*pi/8)+(.004 if c=='Pearl' else 0),w*cos(i*pi/8),.002*cos(i*pi/8)) for i in range(-4,5)],10)
    face.tube('Midnight',[(eye(i/10,1),.0023) for i in range(11)])
    face.tube('Midnight',[((k*.012,.12,1.7),.003),((k*.053,.111,1.717),.006),((k*.078,.087,1.717),.001)])
    face.profile('Skin',[(k*.092,.012,z,w,d) for z,w,d in [(1.635,.009,.009),(1.674,.019,.026),(1.694,.012,.012)]],12)
    face.tube('Titanium',[((k*.101,.012,1.634),.011),((k*.109,.012,1.679),.017)])
    face.tube('Ice',[((k*.116,.012,1.654),.006),((k*.123,.012,1.677),.005)])
faceMesh=face.make('Unmasked')
bind(faceMesh,lambda *p:{'Head':1})
hair=Sculpt()
hair.profile('Midnight',[(0,-.026,z,w,d) for z,w,d in [(1.637,.059,.072),(1.719,.105,.119),(1.778,.111,.126),(1.832,.083,.074),(1.853,.008,.011)]])
rng=random.Random(97)
# Sweep each lock across the skull, then curl the tip away from the silhouette.
for i in range(28):
    a=tau*i/28;u=sin(a);v=cos(a)
    z=1.776+.037*sin(2*a)+rng.uniform(-.024,.018)
    pts=[((.06*u,.074*v,1.778),.04),((.093*u,.109*v,z+.029),.038),
         ((.111*u-.016,.12*v,z+.009),.026),((.153*u-.046,.144*v,z+(.015 if v<.62 else -.061)),.001)]
    hair.tube('Indigo' if i%3 else 'Midnight',pts)
    if not i%2:hair.tube('Gleam',[((x+.015*u,y+.017*v,h+r*.76),.003 if r>.01 else .0004) for (x,y,h),r in pts[1:]],5)
for j in range(-4,5):
    x=j*.021
    hair.tube('Midnight' if j%2 else 'Indigo',[((x,0,1.793),.035),((x,.087,1.802),.031),
        ((x-.018,.115,1.765),.021),((x-.044,.133,1.717+.022*sin(j*2)),.0007)],9)
    hair.tube('Indigo',[((x,.013,1.797),.035),((x-.021,-.018,1.842),.027),
        ((x-.063,-.054,1.896+.026*cos(j*3)),.0009)])
# Back comb and nape. Keep an asymmetric break against the moon rim.
for layer in range(3):
    for i in range(12):
        a=(i-5.5)*.252+.08*(layer%2)
        x,y=sin(a),-cos(a)
        z=1.793-.046*layer+.014*sin(i*1.61)
        tip=(.158*x-.035,.187*y,z+.043-.046*layer+.018*cos(i))
        hair.tube(['Indigo','Midnight','Indigo'][layer],[
            ((.084*x,.082*y,z+.026),.034),((.108*x,.131*y,z+.012),.037),
            ((.132*x-.012,.165*y,z-.004),.021),(tip,.0008)])
        hair.tube('Gleam',[((.123*x,.153*y,z+.024),.002),
            ((.139*x-.012,.177*y,z+.008),.003),(tip,.0002)],5)
hairMesh=hair.make('Crown')
def fringe(x,y,z):
    w=smooth((abs(x)-.073)/.046)
    return {'Head':1-w,'FringeR' if x>0 else 'FringeL':w}
bind(hairMesh,fringe)
for n,target,offset in [('Head','Head',(0,0,-.006)),('Sidearm','HandR',(0,0,-.067)),('Sabre','HandL',(0,0,-.067))]:
    o=kit.pop(n);o.name='Helmet' if n=='Head' else n
    if n=='Head':o.scale=(.96,.96,.94)
    o.parent=arm;o.parent_type='BONE';o.parent_bone=target
    b.context.view_layer.update()
    o.matrix_world=Matrix.Translation(bones[target][1]+Vector(offset)) @ Matrix.Diagonal((*o.scale,1))
for o in kit.values():b.data.objects.remove(o,do_unlink=True)
activate(arm)
scene.render.fps=60
b.ops.wm.save_as_mainfile(filepath=str(out/'blender'/'Vanguard.blend'),compress=True)
b.ops.export_scene.gltf(filepath=str(out/'web'/'vanguard.glb'),export_format='GLB',export_animations=False,export_tangents=True)

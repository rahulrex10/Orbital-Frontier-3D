"""Generate the flight line, equipment and the orrery. Units are metres, nose is +X."""
import bpy as b
from math import sin, cos, pi, tau
from mathutils import Vector, Euler
from pathlib import Path
b.ops.wm.read_factory_settings(use_empty=True)
root=Path.cwd()
lib={}
for name,hexcode,metal,rough,light in [
    ('porcelain','ede6d6',.26,.31,0),('signal','be2830',.42,.34,0),('carbon','182135',.48,.45,0),
    ('gunmetal','526075',.68,.31,0),('titanium','a3aab2',.57,.38,0),('copper','d48243',.68,.32,0),
    ('glass','142d44',.74,.13,0),('sea','429697',.42,.32,0),('amber','ffb14e',.22,.28,3.5),
    ('ion','53e4fd',.18,.26,3),('pearl','ffefbe',.18,.23,1.4),('jade','7bccb1',.35,.33,0)]:
    mat=b.data.materials.new(name)
    mat.use_nodes=True
    n=mat.node_tree.nodes.get('Principled BSDF').inputs
    col=tuple((int(hexcode[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
    n['Base Color'].default_value=col
    n['Metallic'].default_value=metal
    n['Roughness'].default_value=rough
    if rough<.34:n['Coat Weight'].default_value=.68
    if light:
        n['Emission Color'].default_value=col
        n['Emission Strength'].default_value=light
    lib[name]=mat
models=[]
def begin():
    global verts,faces,colors
    verts=[];faces=[];colors=[]
def end(name,pos):
    mesh=b.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    for c in dict.fromkeys(colors):mesh.materials.append(lib[c])
    for p,c in zip(mesh.polygons,colors):p.material_index=mesh.materials.find(c)
    mesh.update()
    o=b.data.objects.new(name,mesh);b.context.collection.objects.link(o)
    o.location=pos
    mod=o.modifiers.new('Machined edge','BEVEL')
    mod.width=.013
    mod.segments=2
    mod.angle_limit=.5
    o.modifiers.new('Plate normals','WEIGHTED_NORMAL')
    models.append(o)
def loft(c,p,layers,n=8,rot=(0,0,0)):
    # Each station is (x, half beam, half height, lateral offset, vertical offset).
    start=len(verts)
    M=Euler(rot).to_matrix()
    for x,w,h,*off in layers:
        for j in range(n):
            a=tau*(j+.5)/n
            y=w*cos(a)/cos(pi/n)+(off[0] if off else 0)
            z=h*sin(a)/cos(pi/n)+(off[1] if off else 0)
            verts.append(Vector(p)+M@Vector((x,y,z)))
    faces.append([start+j for j in reversed(range(n))]);colors.append(c)
    for i in range(len(layers)-1):
        for j in range(n):
            a=start+i*n+j;d=start+i*n+(j+1)%n
            faces.append([a,d,d+n,a+n]);colors.append(c)
    faces.append(list(range(len(verts)-n,len(verts))));colors.append(c)
def box(c,x,y,z,l,w,h,r=(0,0,0)):
    loft(c,(x,y,z),[(-l/2,w/2,h/2),(l/2,w/2,h/2)],4,r)
def tube(c,x,y,z,l,r,r2=None,n=20,rot=(0,0,0)):
    t=r if r2 is None else r2
    loft(c,(x,y,z),[(-l/2,r,r),(l/2,t,t)],n,rot)
def engine(x,y,z,r,flame='amber'):
    for i,w,a,d,c in [(-1.12,.48,.62,.94,'gunmetal'),(-.84,.12,1,1,'copper'),
        (-.5,.58,.89,.89,'carbon'),(-.48,.37,.91,.91,flame),(-.12,.16,1,1,'titanium'),
        (.45,1,.96,.91,'gunmetal'),(1.04,.22,.91,.78,'carbon'),(-1.39,.08,.57,.54,'carbon'),
        (-1.44,.025,.43,.42,flame)]:
        tube(c,x+i*r,y,z,w*r,a*r,d*r)
    for j in range(12):
        a=tau*j/12
        box('carbon',x-.48*r,y+.92*r*cos(a),z+.92*r*sin(a),.67*r,.085*r,.12*r,(a,0,0))
        box('titanium',x+.45*r,y+.94*r*cos(a),z+.94*r*sin(a),.78*r,.042*r,.14*r,(a,0,0))
def fighter(name,pos,paint,stripe):
    begin()
    loft(paint,(0,0,0),[(-2.3,.49,.44),(-1.83,.69,.54),(-.7,.71,.54),(.65,.52,.452),(1.52,.388,.308,0,-.044),(3.1,.093,.063,0,-.123)],12)
    engine(-2.14,0,0,.51,'ion' if name!='Kestrel' else 'amber')
    for k in (-1,1):
        # Positive local X is span, local Y points towards the trailing edge on port.
        def wing(c,layers):
            loft(c,(0,0,0),[(span,width,h,-k*center,z) for span,width,h,center,z in layers],4,(0,0,k*pi/2))
        wing(paint,[(.38,1.68,.14,-.34,0),(2.74,.475,.06,-1.78,-.1),(3.32,.19,.035,-2.24,-.22)])
        for a,b in [(.98,1.34),(1.49,1.57)]:
            wing(stripe,[(w,1.64-.51*(w-.38),.026,-.34-.608*(w-.38),.142-.034*(w-.38)) for w in (a,b)])
        wing(stripe,[(1.1,.083,.02,.161,.122),(2.7,.061,.02,-1.63,-.034)])
        box('gunmetal',-1.71,k*1.89,.009,.028,1.52,.018,(0,0,k*.21))
        box('carbon',-1.16,k*.681,.135,1.54,.24,.27)
        for j in range(6):
            box('titanium',-.77-j*.132,k*.68,.283,.052,.19,.027,(0,-.23,0))
        tube('ion',-2.185,k*3.239,-.18,.22,.032)
        box(stripe,1.884,k*.203,.17,.27,.251,.042,(k*-.3,.265,0))
        if name!='Kestrel':
            box(paint,-1.71,k*.58,.75,.8,.095,.91,(-k*.52,-.41,0))
            tube('carbon',-.2,k*1.29,-.21,1.75,.083,.05)
            tube('ion',.69,k*1.29,-.21,.095,.049)
    loft('carbon',(0,0,.414),[(-1.16,.14,.073),(-.54,.413,.176),(.57,.354,.096),(1.44,.074,.016,0,-.098)])
    loft('glass',(0,0,.47),[(-.75,.21,.064),(-.48,.325,.217),(-.16,.348,.261),(.36,.321,.206),(.94,.213,.08,0,-.039),(1.28,.06,.017,0,-.124)],20)
    for x,w,h in [(-.475,.333,.229),(.39,.32,.214)]:
        loft('gunmetal',(x,0,.47),[(-.02,w,h),(.02,w,h)],20)
    box(stripe,-1.55,0,.544,.842,.189,.034)
    end(name,pos)
fighter('Kestrel',(0,0,0),'porcelain','signal')
fighter('Firewing',(0,8,0),'signal','carbon')
fighter('Nightjar',(0,-8,0),'gunmetal','jade')
for i,name in enumerate(['Freighter','Bulwark','Dreadnought','Shuttle']):
    begin()
    y0=[0,6,12,-6][i]
    skin=['titanium','copper','carbon','sea'][i]
    length=[4,3,5,2.5][i]
    loft('gunmetal',(0,0,0),[(-length,1.13,.68),(-length+.55,1.61,.96),(length-.72,1.32,.85),(length,.9,.63)])
    for k in [-1,1]:
        engine(-length+.12,k*.89,0,.64,'ion' if i==3 else 'amber')
        box(skin,-length+1,k*1.49,.12,1.79,.72,1.38)
        for j in range(5):
            box('carbon',-length+.4+j*.21,k*1.864,.12,.112,.052,.81)
        if i==2:
            loft('carbon',(0,k*1.15,0),[(-4,1.55,.69),(-1,1.58,.95),(2,1.17,.73),(7.82,.41,.21)])
            box('gunmetal',2.28,k*1.19,.68,5.6,.04,.031,(0,.085,0))
            for j in range(12):
                box('amber',1.58+.41*j,k*(2.413-.129*j),.07,.19,.052,.049)
            box('carbon',-2.61,k*1.041,1.41,1.91,.19,1.37,(-k*.21,-.37,0))
        elif i==0:
            for j in range(4):
                x=-1.71+j*1.365
                for z in (-.49,.49):
                    tube('titanium',x,k*1.091,z,1.242,.54,n=8)
                    tube('copper',x-.37,k*1.091,z,.098,.558,n=8)
                    box('carbon',x,k*1.634,z,.472,.04,.196)
                    box('amber',x,k*1.659,z,.24,.03,.043)
        else:
            for j in range(3):
                tube(skin,-.69+j*.968,k*.66,0,.899,1.01,n=8)
                box('gunmetal',-.64+j*.969,k*1.7,0,.68,.09,1.29)
                box('amber',-.64+j*.969,k*1.761,.33,.28,.068,.058)
        box('amber',length+.02,k*.568,-.261,.14,.254,.15)
    loft(skin,(0,0,.89),[(-length*.74,.6,.19),(-1,.94,.67),(.3,.74,.59),(1.22,.32,.18)])
    box('glass',.316,0,1.36,.479,1.29,.231,(0,.29,0))
    if i in [1,2]:
        for x in (-1.14,1.97):
            tube('gunmetal',x,0,1.63 if x<0 else 1.02,.38,.51,.38,n=10,rot=(0,pi/2,0))
            for k in (-1,1):tube('carbon',x+.67,k*.16,1.73 if x<0 else 1.116,1.42,.069)
    end(name,(13,y0,0))
begin()
for k in (-1,1):
    tube('carbon',-.23,k*.36,0,1.38,.14,.029)
    box('gunmetal',-.28,k*.293,.152,.56,.077,.42,(-k*.45,-.43,0))
tube('gunmetal',0,0,0,.86,.29,.343)
tube('carbon',.45,0,0,.112,.32)
tube('amber',.525,0,0,.078,.213,.16)
end('Wisp',(3,5,0))
begin()
for j in range(7):
    a=tau*j/6
    h=2.7 if j==6 else 1.4+j%3*.22
    r=0 if j==6 else .74
    loft('pearl' if j==6 else 'amber',(0,r*cos(a),r*sin(a)),[(-h,.01,.01),(-h*.61,.31,.31),(h*.61,.31,.31),(h,.01,.01)],6)
end('Heart',(0,15,0))
for j,name in enumerate(['MeridianRing','EquatorRing','PolarRing']):
    begin()
    for i in range(48):
        if i%12==0:continue
        a=tau*i/48;r=2.16+j*.47
        box('gunmetal',0,r*cos(a),r*sin(a),.34,.24,r*.129,(a,0,0))
        for q in (-1,1):
            box('copper',q*.177,r*cos(a),r*sin(a),.032,.187,r*.122,(a,0,0))
        box('amber' if i%4 else 'ion',0,(r+.135)*cos(a),(r+.135)*sin(a),.081,.04,.118,(a,0,0))
    end(name,(0,15,0))
    models[-1].rotation_euler=(0,j*pi/3,j*pi/4)
for j,name in enumerate(['FinKit','Plating','Railguns','TwinBoost','MissileRack','FluxCell']):
    begin()
    for k in [-1,1]:
        if j<2:
            loft('carbon' if j==0 else 'copper',(0,k*.48,0),[(-.8,.44,.083),(.23,.41,.141),(.88,.118,.046, -k*.21,0)])
            box('gunmetal',-.12,k*.49,.127,.73,.061,.066)
        elif j==2:
            box('carbon',0,k*.51,0,2.42,.34,.32)
            box('ion',.29,k*.51,.173,1.79,.124,.061)
            tube('titanium',-.84,k*.51,0,.41,.26)
        elif j==3:engine(0,k*.62,0,.51)
        elif j==4:
            for z in (-.19,.19):
                tube('titanium',0,k*.43,z,1.41,.164)
                tube('carbon',.73,k*.43,z,.147,.141)
        else:
            engine(.1,0,0,.68,'ion')
            break
    end(name,(-7,j*3-7,0))
b.ops.wm.save_as_mainfile(filepath=str(root/'blender/Foundry.blend'),compress=True)
b.ops.export_scene.gltf(filepath=str(root/'web/foundry.glb'),export_format='GLB',export_apply=True,export_animations=False)

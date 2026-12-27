"""Articulated armoured courier and the Sunstone flying cathedral. All dimensions in metres. Forward is Blender +Y."""
import bpy as b
import math as m
import os
from mathutils import Vector, Euler
b.ops.wm.read_factory_settings(use_empty=True)
scene=b.context.scene
palette={}
for k,c in dict(carbon='233342',warm='d89a75',bronzeSkin='a16b54',violet='433063',graphite='393948',teal='2c777f',copper='cf813d',silver='eee7dd',petrol='153e50',khaki='c2a784',ink='111327',steel='303751',blue='293163',ivory='fff1c6',orange='ff8230',trim='ffce54',scarf='e62643',ruby='9b1f36',lamp='ffb038',bronze='bd783b',slate='484460',arch='ad7661',lining='88183c',skin='ba6547',hair='1b1833',streak='453058',glow='63fbfa',visor='16384b',eye='ffe9bc').items():
    mat=b.data.materials.new(k)
    mat.use_nodes=True
    bs=mat.node_tree.nodes.get('Principled BSDF')
    rgb=tuple((int(c[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
    bs.inputs['Base Color'].default_value=rgb
    if k in ('steel','blue','bronze','trim','visor','ivory','ruby','orange'):
        bs.inputs['Metallic'].default_value=.48
        bs.inputs['Coat Weight'].default_value=.75
        bs.inputs['Roughness'].default_value=.3
    if k=='lamp':
        bs.inputs['Emission Color'].default_value=rgb
        bs.inputs['Emission Strength'].default_value=3
    if k=='glow':
        bs.inputs['Emission Color'].default_value=rgb
        bs.inputs['Emission Strength'].default_value=1.7
    palette[k]=mat
def joint(name,pos,parent):
    global vertices,faces,colors
    vertices=[];faces=[];colors=[]
    mesh=b.data.meshes.new(name)
    o=b.data.objects.new(name,mesh)
    scene.collection.objects.link(o)
    o.parent=parent
    o.location=pos
    return o
def finish(o):
    mesh=o.data
    mesh.from_pydata(vertices,[],faces)
    for key in dict.fromkeys(colors):mesh.materials.append(palette[key])
    for p,col in zip(mesh.polygons,colors):p.material_index=mesh.materials.find(col)
    mesh.update()
    bevel=o.modifiers.new('Rolled edges','BEVEL')
    bevel.width=.004 if o.name!='Citadel' else .045
    bevel.segments=3 if o.name!='Citadel' else 1
    bevel.limit_method='ANGLE'
    bevel.angle_limit=.52
    o.modifiers.new('Surface normals','WEIGHTED_NORMAL')
def stack(color,p,levels,n=16,tilt=(0,0,0)):
    # Elliptical rings give every segment deliberately cut angular facets.
    start=len(vertices)
    rot=Euler(tilt).to_matrix()
    for z,w,d,*offset in levels:
        for j in range(n):
            a=m.tau*(j+.5)/n
            x=w*m.cos(a)+(offset[0] if offset else 0)
            y=d*m.sin(a)+(offset[1] if offset else 0)
            vertices.append(Vector(p)+rot@Vector((x,y,z)))
    faces.append([start+j for j in reversed(range(n))]);colors.append(color)
    for level in range(len(levels)-1):
        for j in range(n):
            q=start+n*level
            a=q+j;d=q+(j+1)%n
            faces.append([a,d,d+n,a+n]);colors.append(color)
    faces.append(list(range(len(vertices)-n,len(vertices))));colors.append(color)
def shell(c,x,y,z,w,d,h,r=(0,0,0),n=16):
    stack(c,(x,y,z),[(-h/2,w*.78,d*.8),(-h*.33,w,d),(h*.33,w,d),(h/2,w*.8,d*.8)],n,r)
def plate(c,x,y,z,w,d,h,r=(0,0,0)):
    shell(c,x,y,z,w*1.414,d*1.414,h,r,4)
import sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from pilot import build
build(palette)

# Gothic island in local metres. Front faces Blender -Y.
palace=joint('Citadel',(46,0,0),None)
def spire(x,y,z,r,h):
    stack('slate',(x,y,z),[(0,r,r),(.64*h,.84*r,.84*r),(.69*h,.93*r,.93*r)],8)
    stack('ink',(x,y,z),[(.69*h,r,r),(.82*h,r*.41,r*.41),(h,.015,.015)],8)
    for frac in (.19,.66,.78):
        shell('bronze',x,y,z+frac*h,r*(1.05 if frac<.7 else .62),r*(1.05 if frac<.7 else .62),.16,n=8)
    for side in (-1,1):
        stack('lamp',(x+side*r*.29,y-.82*r,z+.32*h),[(0,.09,.11),(.24*h,.09,.11),(.31*h,.015,.015)],4)
for k in (-1,1):
    for j in range(1,4):
        x=k*(5+6*j)
        plate('arch',x,0,0,3.12,1.43,.82)
        plate('bronze',x,0,.49,3.02,1.51,.14)
        for a in range(15):
            t=(a+.5)*m.pi/15
            plate('slate',x+3*m.cos(t),0,-3+3*m.sin(t),.45,1.18,.67,(0,-t,0))
        stack('slate',(x+k*3,0,0),[(-9.4,.01,.01),(-3.2,.74,1.27),(-.38,.49,.9)],8)
        spire(x+k*3,0,.32,.59,4.5 if j==2 else 2.6)
    for j in range(3):
        spire(k*(4+j*1.8),.5,.22,1.42-j*.17,18-j*3.2)
        spire(k*(4+j*1.8),-2,.22,.55,8-j*1.6)
    for j in range(4):
        spire(k*(.63+j),-2,.25,.39,5)
    plate('ruby',k*14,-1.35,-1.1,.88,.09,4.3)
    plate('trim',k*14,-1.48,-1,.4,.07,.82,(0,.785,0))
    plate('ink',k*1.9,0,11.4,2.72,2.9,.55,(0,k*.69,0))
stack('ink',(0,0,0),[(-9,.42,.52),(-3,7,3),(0,9.8,4)],10)
plate('bronze',0,0,0,9,3.6,.52)
plate('slate',0,0,5,3.97,2.14,10)
spire(0,1,4,2.42,15)
for j in range(12):
    a=m.tau*j/12
    plate('lamp',2*m.cos(a),-2.3,7.61+2*m.sin(a),.43,.09,1.35,(0,-a,0))
    plate('bronze',1.66*m.cos(a),-2.46,7.61+1.66*m.sin(a),1.13,.084,.16,(0,-a,0))
    plate('trim',2.72*m.cos(a),-2.37,7.61+2.72*m.sin(a),.12,.13,1.49,(0,-a,0))
shell('lamp',0,-2.43,7.61,1.21,1.21,.13,(m.pi/2,0,0),24)
finish(palace)
# Distinct silhouettes and clothing for the five speaking roles.
for i,(name,cloth,accent,hair) in enumerate([
    ('Jora','violet','trim','silver'),('Cael','graphite','ruby','hair'),
    ('Lira','teal','copper','petrol'),('Astronomer','petrol','lamp','ink'),
    ('Taro','khaki','teal','lining')]):
    unit=joint(name,(3+i*2,0,0),None)
    bulky=i in (1,4)
    full=i in (0,3)
    for k in (-1,1):
        x=k*.123
        shell('ink',x,0,.13,.107,.124,.24)
        shell('graphite',x,.073,.066,.112,.187,.129)
        shell(cloth if i==4 else 'graphite',x,0,.62,.123,.129,.72)
        shell('steel',x,0,.313,.119,.145,.32)
        shell(accent,x,.006,.388,.121,.146,.049)
    stack(cloth,(0,0,0),[(.054 if full else .8,.45 if full else .26,.276 if full else .167),
        (.968,.216,.149),(1.27,.323 if bulky else .289,.19),(1.416,.348 if bulky else .273,.152),(1.5,.163,.127)])
    if full:
        for k in (-1,1):
            plate(accent,k*.092,.204,.532,.009,.022,.936,(-.14,-k*.072,0))
        shell(accent,0,0,.112,.448,.278,.027)
    shell('ink',0,0,.96,.252,.184,.106)
    plate(accent,0,.186,.963,.061,.008,.055)
    for k in (-1,1):
        x=k*(.347 if bulky else .306)
        if i in (0,3):
            plate(accent,k*.098,.187,1.325,.012,.014,.334,(.06,k*.596,0))
            shell(cloth,k*.263,-.154,.789,.154,.134,1.27,(0,-k*.17,0))
        if i==4:
            plate('copper',k*.241,.095,.993,.065,.071,.159)
            plate('teal',k*.113,.207,1.277,.092,.027,.134)
    if i==1:
        # Cael's split parade coat, gold rank cords and high undercollar.
        for k in [-1,1]:
            stack('graphite',(k*.161,-.098,0),[(.26,.122,.076,k*.055,-.066),
                (.52,.156,.117,k*.024,-.052),(.96,.121,.106)],10)
            plate('ruby',k*.211,-.059,.59,.013,.016,.654,(0,-k*.087,0))
            plate('steel',k*.156,.159,1.386,.018,.024,.222,(0,k*.89,0))
            plate('ruby',k*.162,.155,1.526,.031,.062,.162,(.29,-k*.37,0))
            for j in range(5):
                shell('trim',k*(.125+.031*j),.186,1.313-.043*m.sin(j*.72),.016,.012,.031)
        plate('ruby',-.094,.186,1.217,.009,.014,.412)
        for j in range(5):shell('trim',-.048,.191,1.109+.061*j,.014,.013,.025)
        for j in range(3):plate('silver',.139,.189,1.315-.034*j,.058,.015,.012)
    shell(cloth,0,0,1.483,.208,.174,.148)
    shell(accent,0,0,1.553,.205,.173,.023)
    if i==3:
        for j in range(4):shell('teal',0,0,1.416-j*.056,.34,.215,.076,(0,(-1)**j*.31,0))
    if i==2:plate('carbon',0,.178,1.195,.135,.027,.263)
    finish(unit)
    for k,side in [(-1,'L'),(1,'R')]:
        x=k*(.333 if bulky else .292)
        arm=joint(name+'Arm'+side,(x,0,1.403),unit)
        stack(cloth,(0,0,0),[(-.344,.071,.078,k*.06,0),(-.24,.087,.098,k*.047,0),
            (-.127,.101,.111,k*.034,0),(.014,.117,.125),(.073,.085,.094),(.102,.013,.028)],14)
        for j in range(2 if i==1 else 1):
            shell(accent,k*.034,0,-.086-j*.039,.112,.124,.023,(0,k*.08,0))
        if i==1:
            plate('steel',k*.024,0,.078,.119,.096,.029,(0,k*.21,0))
            for j in range(3):plate('trim',k*(.015+j*.028),.087,.086,.006,.021,.027)
        finish(arm)
        wrist=joint(name+'Wrist'+side,(k*.058,0,-.314),arm)
        stack('graphite',(0,0,0),[(-.266,.054,.061),(-.204,.061,.067),(-.089,.082,.085),(.014,.068,.075)],12)
        shell(accent,0,0,-.216,.068,.073,.034)
        shell('ink',0,0,-.315,.061,.063,.135)
        for j in range(4):shell('steel',k*.042,.044-j*.026,-.341,.021,.014,.042)
        shell('ink',-k*.031,.048,-.309,.029,.031,.072)
        finish(wrist)
        wrist.rotation_euler.x=.42
    face=joint(name+'Head',(0,0,1.533),unit)
    stack('ink' if i==3 else 'bronzeSkin' if i==4 else 'warm',(0,0,0),[(.02,.057,.084,0,.036),(.103,.127,.14),(.236,.148,.141),(.327,.116,.109),(.354,.04,.051)],16)
    if i==3:
        for x,z in [(-.063,.168),(.063,.168),(0,.252)]:
            shell('bronze',x,.133,z,.046,.032,.092)
            shell('lamp',x,.151,z,.032,.023,.067)
    else:
        shell(hair,0,-.049,.255,.166,.151,.234)
        for k in [-1,1]:
            plate('eye',k*.058,.134,.161,.038,.011,.025,(0,-.17*k,-.29*k))
            plate('ink',k*.056,.147,.161,.011,.008,.024)
            plate(hair,k*.059,.142,.194,.051,.009,.02,(0,-.28*k,-.26*k))
            shell('bronze',k*.142,.007,.126,.016,.027,.047)
            if i in (0,2):
                stack(hair,(k*.128,.01,.254),[(-.219,.009,.012,k*.034,.04),(-.03,.039,.069),(.045,.033,.05)],7)
        plate('lining',0,.139,.079,.033,.01,.009)
        for n in range(8):
            x=(n-3.5)*.033
            stack(hair,(x,.054,.266),[(-.042-.016*m.sin(n),.003,.004,.048,.07),(.031,.049,.061),(.143 if i==1 else .11,.007,.007,-.049,-.085)],7)
        # Sculpted nose, cheek planes, brows and cut lip.
        stack('bronzeSkin' if i==4 else 'warm',(0,.139,.099),[(0,.019,.01),(.016,.014,.027),(.065,.009,.009)],9)
        for k in [-1,1]:
            plate('lining',k*.024,.141,.078,.021,.006,.005,(0,-k*.09,0))
            plate(hair,k*.055,.146,.186,.039,.012,.008,(0,-.24*k,-.22*k))
        if i==1:
            plate('lining',-.077,.137,.143,.003,.007,.064,(0,.29,0))
            for k in [-1,1]:
                stack('silver',(k*.137,.028,.22),[(-.069,.008,.012),(.01,.018,.051),(.061,.011,.047)],7)
            for j in range(6):
                stack('hair',(-.11+.043*j,.079,.265),[(0,.016,.039),(.071,.039,.073),(.119,.019,.055,.018,-.084),(.094,.007,.01,.04,-.213)],8)
        if i==2:
            for k in [-1,1]:
                shell('bronze',k*.081,.123,.305,.073,.033,.137)
                shell('visor',k*.081,.146,.305,.057,.026,.104)
        if i==0:
            shell('silver',0,-.156,.328,.13,.137,.241)
            plate('trim',-.146,-.037,.239,.011,.084,.021,(.42,0,0))
        if i==4:
            for k in [-1,1]:shell('khaki',k*.171,-.017,.178,.065,.166,.309)
            shell('khaki',0,-.019,.371,.216,.194,.116)
            shell('steel',0,.001,.019,.237,.197,.082)
    finish(face)
# Salvage chest. Cross-braces, corner shoes, deck ribs and inset latches.
chest=joint('Lockbox',(0,0,0),None)
plate('carbon',0,0,0,.532,.532,1.05)
for k in (-1,1):
    for j in range(-2,3):
        plate('arch' if j%2 else 'bronze',j*.19,k*.516,0,.092,.023,.91)
        plate('bronze',k*.514,j*.19,0,.027,.091,.92)
        plate('arch',j*.19,0,k*.522,.092,.48,.038)
    for u in (-1,1):
        plate('copper',0,k*.537,0,.061,.028,1.22,(0,u*.79,0))
        plate('copper',k*.537,0,0,.028,.061,1.22,(u*.79,0,0))
        plate('steel',k*.489,u*.489,0,.066,.066,1.084)
        plate('steel',0,u*.482,k*.49,.51,.073,.15)
        plate('steel',u*.482,0,k*.49,.073,.51,.15)
        for v in (-1,1):
            plate('silver',k*.489,u*.489,v*.476,.086,.086,.186)
            shell('carbon',k*.491,u*.575,v*.476,.029,.029,.021,(m.pi/2,0,0),8)
    plate('steel',0,k*.556,0,.138,.014,.225)
    plate('lamp',0,k*.571,0,.068,.009,.033)
finish(chest)
# Radial proximity mine. Socket collars share the surface normal of each spike.
mine=joint('Thorn',(0,0,0),None)
stack('steel',(0,0,0),[(.75*m.sin(a),.75*m.cos(a),.75*m.cos(a))
    for a in [i*m.pi/20 for i in range(-9,10)]],24)
for i in range(14):
    pole=i>=12
    zenith=[0,m.pi][i-12] if pole else [.81,m.pi/2,m.pi-.81][i//4]
    a=(i%4)*m.pi/2+(.785 if i//4==1 else 0)
    tilt=(0,zenith,a)
    stack('ink',(0,0,0),[(.636,.255,.255),(.738,.221,.221),(.818,.193,.193)],10,tilt)
    stack('ruby',(0,0,0),[(.782,.187,.187),(.85,.19,.19),(.905,.154,.154)],10,tilt)
    stack('lamp',(0,0,0),[(.839,.191,.191),(.856,.191,.191)],10,tilt)
    stack('scarf',(0,0,0),[(.891,.15,.15),(1.31,.009,.009)],10,tilt)
for i in range(4):
    tilt=(0,m.pi/2,i*m.pi/2)
    stack('graphite',(0,0,0),[(.65,.277,.277),(.8,.24,.24)],12,tilt)
    stack('scarf',(0,0,0),[(.8,.192,.192),(.834,.161,.161)],12,tilt)
    stack('lamp',(0,0,0),[(.827,.102,.102),(.855,.082,.082)],12,tilt)
finish(mine)
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('blender/Wayfinder.blend'),compress=True)
b.ops.export_scene.gltf(filepath=os.path.abspath('web/wayfinder.glb'),export_format='GLB',export_animations=False,export_apply=True)

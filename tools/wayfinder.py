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
base=joint('Root',(0,0,0),None)
shell('ink',0,0,.904,.215,.145,.19)
shell('steel',0,0,.976,.216,.16,.093)
plate('trim',0,-.153,.98,.057,.024,.07)
for k in [-1,1]:plate('ink',k*.21,-.03,.914,.059,.089,.134)
finish(base)
body=joint('Torso',(0,0,.98),base)
stack('ink',(0,0,0),[(0,.18,.14),(.22,.222,.166),(.43,.317,.185),(.52,.24,.118)])
stack('blue',(0,0,0),[(.145,.233,.182),(.403,.321,.207),(.5,.262,.147)])
for k in [-1,1]:
    plate('ivory',k*.158,0,.408,.134,.186,.161,(0,k*.16,0))
    plate('orange',k*.168,-.178,.412,.101,.021,.048,(0,-k*.57,0))
    plate('steel',k*.17,-.081,.149,.058,.08,.18)
plate('ink',0,-.19,.313,.121,.044,.27)
plate('steel',0,-.23,.309,.098,.025,.198)
plate('orange',0,-.25,.32,.066,.01,.133,(0,.785,0))
plate('glow',0,-.262,.321,.034,.01,.07,(0,.785,0))
for y in [-.12,.12]:plate('trim',0,y,.49,.11,.08,.042)
shell('lining',0,0,.521,.219,.204,.145)
shell('scarf',0,0,.571,.233,.208,.129,(0,.14,0))
# Back-mounted vector turbines, front lapels and split coat
for k in (-1,1):
    shell('steel',k*.158,-.227,.31,.079,.093,.39,(0,k*.2,0))
    for z,w,h,c in [(.13,.073,.052,'glow'),(.16,.088,.064,'ink'),(.21,.086,.022,'trim'),(.336,.083,.222,'ruby'),(.443,.086,.045,'trim'),(.483,.061,.068,'steel')]:
        shell(c,k*(.158+(z-.31)*.2),-.243,z,w,w,h,(0,k*.2,0))
    for j in range(4):
        plate('steel',k*(.15+.006*j),-.321,.28+.03*j,.044,.008,.014,(0,k*.2,0))
    plate('ruby',k*.143,.16,.345,.091,.046,.32,(.04,k*.37,0))
    plate('trim',k*.087,.204,.34,.012,.014,.256,(.04,k*.37,0))
    for j in range(3):
        plate('bronze',k*.166,.186,.226+j*.052,.017,.017,.021)
    plate('ink',k*.245,-.04,.07,.04,.128,.22,(0,-k*.13,0))
    shell('ruby',k*.181,-.119,-.088,.106,.066,.398,(-.31,-k*.28,0))
    plate('trim',k*.221,-.178,-.24,.082,.022,.025,(-.31,-k*.28,0))
plate('glow',0,.199,.382,.043,.019,.087,(0,.785,0))
finish(body)
head=joint('Head',(0,0,.58),body)
stack('skin',(0,0,0),[(.016,.084,.09,0,.046),(.117,.167,.168),(.29,.159,.146),(.33,.1,.093)],10)
shell('hair',0,-.039,.229,.194,.18,.277)
for k in [-1,1]:
    plate('eye',k*.067,.154,.164,.047,.009,.027,(0,-.17*k,-.26*k))
    plate('ink',k*.061,.166,.164,.013,.009,.027)
    plate('ink',k*.066,.164,.192,.055,.011,.02,(0,-.27*k,-.3*k))
    shell('ink',k*.159,-.02,.134,.043,.069,.144)
    plate('orange',k*.19,-.024,.145,.015,.046,.099)
    plate('glow',k*.21,-.024,.155,.009,.025,.043)
plate('lining',0,.145,.079,.036,.013,.009)
# Swept locks, asymmetric fringe and single copper pin
for j in range(13):
    a=m.tau*j/13
    x=.115*m.cos(a);y=.104*m.sin(a)
    stack('streak' if j in (2,7,9) else 'hair',(x,y,.221),[
        (-.038,.089,.076),(.088,.086,.091),
        (.19+.058*m.sin(j*14),.002,.002,x*.77+.068,y*.84-.082)],5)
for k in range(4):
    stack('hair',(-.12+k*.061,.123,.21),[(-.092+.026*k,.001,.001,-.051,.063),(.07,.077,.06)],5)
plate('trim',-.167,.065,.248,.025,.073,.018,(-.54,0,0))
# A segmented respirator, swept luminous eye slit and twin radio vanes.
stack('steel',(0,.09,0),[(.021,.064,.076),(.08,.136,.129),(.158,.158,.094)],16)
shell('visor',0,.118,.18,.18,.098,.126,n=24)
for k in (-1,1):
    plate('glow',k*.077,.208,.179,.077,.012,.024,(0,-k*.22,-k*.265))
    plate('bronze',k*.111,.181,.22,.081,.017,.018,(0,-k*.27,-k*.33))
    plate('ruby',k*.135,.156,.11,.037,.038,.107,(0,k*.52,0))
    stack('trim',(k*.181,-.04,.18),[(0,.021,.044),(.13,.022,.033,k*.02,-.041),(.203,.002,.004,k*.047,-.119)],6)
    for j in range(3):
        plate('ink',k*(.026+j*.019),.213-j*.005,.084,.005,.011,.049,(0,k*.21,-k*.2))
plate('orange',0,.213,.146,.021,.01,.06,(0,.785,0))
finish(head)
parent=body
for i in range(5):
    part=joint('Tail'+str(i),(-.122,-.168,.576) if i==0 else (0,-.195,0),parent)
    plate('scarf',0,-.098,0,.087-i*.007,.105,.025)
    plate('orange',.066-i*.007,-.096,.015,.008,.102,.008)
    finish(part)
    parent=part
for k,side in [(-1,'R'),(1,'L')]:
    upper=joint('Shoulder'+side,(k*.303,0,.415),body)
    shell('ink',0,0,-.149,.094,.097,.37)
    shell('ivory',k*.025,0,-.023,.139,.158,.197,(0,k*.15,0))
    shell('orange',k*.033,0,-.072,.141,.16,.036,(0,k*.15,0))
    shell('blue',0,0,-.186,.104,.109,.105)
    for j in range(3):
        plate('ruby' if j<2 else 'trim',k*.149,.012,.054-j*.043,.02,.099,.038,(0,k*.22,0))
    finish(upper)
    arm=joint('Elbow'+side,(0,0,-.295),upper)
    shell('steel',0,0,-.145,.106,.109,.265)
    shell('ivory',0,0,-.148,.114,.113,.156)
    shell('ink',0,.013,-.339,.085,.091,.175)
    if side=='R':
        plate('ink',-.086,.005,-.255,.071,.102,.446)
        plate('orange',-.093,.007,-.243,.076,.108,.215)
        plate('glow',-.165,0,-.221,.009,.045,.114)
        plate('steel',-.086,0,-.457,.081,.102,.122)
        plate('glow',-.086,0,-.521,.051,.057,.026)
    else: shell('trim',0,0,-.23,.11,.115,.057)
    finish(arm)
    hip=joint('Hip'+side,(k*.126,0,.897),base)
    stack('ink',(0,0,0),[(-.443,.086,.083),(-.293,.116,.14),(-.084,.132,.135),(.044,.104,.103)])
    shell('blue',0,0,-.18,.135,.15,.16)
    shell('orange',0,0,-.219,.136,.152,.029)
    plate('steel',k*.077,0,-.162,.075,.129,.172)
    finish(hip)
    knee=joint('Knee'+side,(0,0,-.417),hip)
    shell('ink',0,0,-.177,.101,.106,.44)
    shell('ivory',0,0,-.209,.112,.125,.272)
    shell('steel',0,.081,-.056,.106,.087,.153)
    shell('orange',0,0,-.303,.117,.129,.047)
    plate('ink',0,.056,-.403,.113,.199,.142)
    plate('orange',0,.053,-.451,.116,.202,.045)
    plate('glow',0,-.137,-.394,.058,.009,.021)
    shell('ruby',0,.091,-.095,.092,.061,.14)
    shell('steel',0,-.11,-.277,.077,.073,.284)
    for j,col in enumerate(['glow','trim','ink']):
        shell(col,0,-.124,-.418+j*.025,.069+j*.007,.067,.028)
    for j in range(3):
        plate('ink',0,.131,-.197-j*.03,.064,.014,.014)
    finish(knee)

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
        shell(cloth,x,0,1.277,.135 if bulky else .104,.127,.359,(0,-k*.23,0))
        shell(accent,x,.005,1.389,.127,.134,.032,(0,-k*.23,0))
        shell('graphite',x*1.076,.062,.997,.096,.101,.287,(.38,k*.164,0))
        shell('ink',x*1.033,.146,.822,.086,.091,.163)
        if i in (0,3):
            plate(accent,k*.098,.187,1.325,.012,.014,.334,(.06,k*.596,0))
            shell(cloth,k*.263,-.154,.789,.154,.134,1.27,(0,-k*.17,0))
        if i==4:
            plate('copper',k*.241,.095,.993,.065,.071,.159)
            plate('teal',k*.113,.207,1.277,.092,.027,.134)
    if i==1:
        plate('ruby',-.094,.186,1.217,.009,.014,.412)
        for j in range(5):shell('trim',-.048,.191,1.109+.061*j,.014,.013,.025)
        for j in range(3):plate('silver',.139,.189,1.315-.034*j,.058,.015,.012)
    shell(cloth,0,0,1.483,.208,.174,.148)
    shell(accent,0,0,1.553,.205,.173,.023)
    if i==3:
        for j in range(4):shell('teal',0,0,1.416-j*.056,.34,.215,.076,(0,(-1)**j*.31,0))
    if i==2:plate('carbon',0,.178,1.195,.135,.027,.263)
    finish(unit)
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
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('blender/Wayfinder.blend'),compress=True)
b.ops.export_scene.gltf(filepath=os.path.abspath('web/wayfinder.glb'),export_format='GLB',export_animations=False,export_apply=True)

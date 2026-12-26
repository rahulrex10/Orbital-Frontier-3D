"""Verrin, with continuous contoured armour panels and independent joint pivots.
Blender coordinates in metres. +Y is the actor's forward direction.
"""
import bpy
from math import sin, cos, radians, tau, pi, sqrt
from mathutils import Vector, Euler

def build(palette):
    for name,code,metal,rough,emission in [
        ('Ink','111829',.14,.54,0),('Weave','242c4a',.04,.76,0),
        ('Gaiter','393858',.12,.67,0),('Fabric','403784',.03,.65,0),
        ('Hem','7163bb',.1,.5,0),('Violet','272050',0,.75,0),
        ('Porcelain','e3dfd7',.27,.32,0),('Pearl','fff7dd',.21,.27,0),
        ('Gunmetal','647086',.64,.35,0),('Steel','adb7c8',.69,.3,0),
        ('Titanium','343d55',.67,.35,0),('Visor','202454',.4,.19,0),
        ('Strap','684337',.06,.61,0),('Saddle','aa6941',.1,.46,0),
        ('Copper','ed9642',.65,.33,0),('Ember','ff801a',.16,.32,1.5),
        ('Sun','ffdf7a',.1,.24,4),('Ice','53dfff',.14,.27,2.5),
        ('Edge','defeff',.15,.15,3),('Plasma','199fcf',.38,.29,1.4)]:
        mat=bpy.data.materials.new(name)
        mat.use_nodes=True
        rgb=tuple((int(code[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
        mat.diffuse_color=rgb
        bs=mat.node_tree.nodes.get('Principled BSDF').inputs
        bs['Base Color'].default_value=rgb
        bs['Metallic'].default_value=metal
        bs['Roughness'].default_value=rough
        if rough<.4:bs['Coat Weight'].default_value=.52
        if emission:
            bs['Emission Color'].default_value=rgb
            bs['Emission Strength'].default_value=emission
        palette[name]=mat
    verts=[]; faces=[]; colors=[]; smooth=[]
    def begin(name,pos,parent=None):
        verts.clear();faces.clear();colors.clear();smooth.clear()
        o=bpy.data.objects.new(name,bpy.data.meshes.new(name))
        bpy.context.collection.objects.link(o)
        o.location=pos
        o.parent=parent
        return o
    def finish(o):
        mesh=o.data
        mesh.from_pydata(verts,[],faces)
        keys=list(dict.fromkeys(colors))
        for key in keys: mesh.materials.append(palette[key])
        for p,key,sm in zip(mesh.polygons,colors,smooth):
            p.material_index=keys.index(key)
            p.use_smooth=sm
        mesh.update()
    def face(c,idx,sm=False):
        colors.append(c);faces.append(idx);smooth.append(sm)
    def grid(c,rows,wrap=True,soft=True):
        n=len(rows[0]);start=len(verts)
        for row in rows:verts.extend(row)
        if wrap:face(c,list(reversed(range(start,start+n))))
        for i in range(len(rows)-1):
            for j in range(n if wrap else n-1):
                a=start+i*n+j; d=start+i*n+(j+1)%n
                face(c,[a,d,d+n,a+n],soft)
        if wrap:face(c,list(range(len(verts)-n,len(verts))))
    def loft(c,p,levels,n=20,r=(0,0,0),power=1):
        origin=Vector(p);rot=Euler(r).to_matrix()
        def curve(x):return abs(x)**power*(1 if x>0 else -1)
        rows=[]
        for z,w,d,*shift in levels:
            center=Vector((*(shift or (0,0)),z))
            rows.append([origin+rot@(center+Vector((w*curve(sin(tau*j/n)),-d*curve(cos(tau*j/n)),0))) for j in range(n)])
        grid(c,rows)
    def oval(c,p,w,d,h,r=(0,0,0),n=16):
        loft(c,p,[(h*sin(a*pi/10),w*cos(a*pi/10),d*cos(a*pi/10)) for a in (-4.85,-4,-3,-2,-1,0,1,2,3,4,4.85)],n,r)
    def band(c,p,w,d,h,r=(0,0,0),power=.76,n=16):
        loft(c,p,[(-h*.5,w*.94,d*.94),(-.39*h,w,d),(.39*h,w,d),(.5*h,w*.94,d*.94)],n,r,power)
    def box(c,p,w,d,h,r=(0,0,0)):
        band(c,p,w*.5,d*.5,h,r,.16,12)
    def line(c,p,q,width,depth=None):
        a=Vector(p);b=Vector(q)
        band(c,(a+b)*.5,width,depth or width,(a-b).length+.001,(b-a).to_track_quat('Z','Y').to_euler(),.65 if depth else 1,8)
    def patch(c,fn,u,v,nu=12,nv=5):
        # u increases from viewer's right to left across the front surface.
        grid(c,[[fn(u[0]+(u[1]-u[0])*j/nu,v[0]+(v[1]-v[0])*i/nv) for j in range(nu,-1,-1)] for i in range(nv+1)],False)
    X=(pi/2,0,0)
    Y=(0,pi/2,0)
    root=begin('Root',(0,0,0))
    loft('Weave',(0,0,0),[(.836,.101,.081),(.875,.157,.104),(.926,.17,.12),(.996,.157,.107),(1.055,.142,.097)])
    band('Strap',(0,0,.995),.175,.128,.069)
    band('Saddle',(0,0,1.024),.176,.13,.007)
    box('Steel',(0,.132,1),.092,.017,.058)
    box('Titanium',(0,.143,1),.075,.009,.042)
    box('Copper',(0,.15,1),.038,.004,.015)
    for k in (-1,1):
        for j in range(2):
            x=k*(.093+.046*j)
            box('Strap',(x,.109-.038*j,.994),.049,.036,.081,(0,.08*k,-k*.67))
            box('Saddle',(x,.122-.038*j,1.016),.051,.026,.028,(0,.08*k,-k*.67))
        box('Strap',(k*.165,.003,.922),.054,.094,.168,(.07,k*.04,0))
        box('Saddle',(k*.192,.006,.957),.01,.089,.041)
    for c,w,y in [('Copper',.049,.134),('Visor',.041,.141),('Ice',.032,.148),('Titanium',.029,.15)]:
        band(c,(.142,y,.945),w,w,.009,X,1,28)
    line('Pearl',(.125,.159,.922),(.159,.159,.97),.0025)
    finish(root)
    torso=begin('Torso',(0,0,1.032),root)
    loft('Ink',(0,0,0),[(-.036,.145,.103),(.09,.131,.098),(.18,.153,.109),(.295,.195,.143),(.41,.221,.136),(.46,.193,.112),(.515,.075,.074)],28)
    for j in range(3):
        z=.032+j*.059
        loft('Titanium',(0,.008,z),[(-.028,.121+.008*j,.101),(.009,.14+.009*j,.111),(.027,.14+.01*j,.106)],20,power=.77)
        for k in [-1,1]:
            line('Ice',(k*(.085+j*.009),.107,z-.018),(k*(.091+j*.009),.111,z+.018),.0031)
    # Overlapping ceramic pectoral plates with a sternum seam.
    for k in [-1,1]:
        def breast(u,v):
            w=.142+.04*sin(v*pi*.79)
            x=.006+u*w
            return (k*x,.117+.045*sin(.31+v*pi*.71)-.089*u**3,.195+.077*u+.243*v-.047*u*v)
        def ceramic(u,v):
            return breast(u if k>0 else 1-u,v)
        patch('Porcelain',ceramic,(0,1),(0,1),16,12)
        for v in (0,.024):
            for j in range(10):
                line('Gunmetal',breast(j/10,v),breast((j+1)/10,v),.004)
        for j in range(8):
            line('Copper',breast(.82,j/8),breast(.82,(j+1)/8),.006)
        for u in [.57,.68]:
            line('Copper',breast(u,.51),breast(u-.06,.61),.009)
        oval('Gunmetal',(k*.163,-.073,.366),.075,.066,.113)
        line('Saddle',(k*.179,.064,.46),(k*.146,.126,.285),.019,.011)
        for j in range(3):
            box('Steel',(k*.151,-.136,.402-.022*j),.049,.009,.009,(0,.16*k,0))
    loft('Titanium',(0,-.114,.32),[(-.139,.04,.021),(-.096,.106,.048),(.077,.136,.05),(.13,.08,.021)],16,power=.48)
    for k in [-1,1]:
        line('Ice',(0,-.168,.264),(k*.071,-.168,.347),.005)
        line('Steel',(0,-.166,.241),(k*.085,-.166,.337),.006)
    # Diagonal cross belt and recessed gold keeper.
    for i in range(12):
        def belt(j):
            t=j/12
            return (.167-.311*t,.119+.056*sin(t*pi),.46-.301*t)
        line('Strap',belt(i),belt(i+1),.024,.01)
    box('Copper',(.039,.18,.337),.062,.017,.047,(0,.79,0))
    box('Strap',(.039,.192,.337),.041,.01,.029,(0,.79,0))
    # Folded scarf follows the clavicles with a low triangular bib.
    for j in range(5):
        def collar(a,t):
            front=max(0,-cos(a))
            r=.184-.011*j+.01*sin(t*pi)
            return (r*sin(a),-r*cos(a)+.015,.475+.024*j+.046*t-.11*front**3+.016*sin(2*a+j*.51))
        grid(['Violet','Fabric','Fabric','Violet','Fabric'][j],[[collar(tau*i/40,t) for i in range(40)] for t in (0,.18,.54,.86,1)])
    finish(torso)
    head=begin('Head',(0,0,.538),torso)
    # Interpolate the helmet profile. All visor inlays share its curved surface.
    profile=[(.003,.05,.075,.027),(.028,.078,.101,.023),(.067,.095,.12,.012),(.112,.11,.128,.004),(.17,.119,.134,0),(.218,.115,.121,-.004),(.257,.094,.1,-.008),(.28,.061,.068,-.01),(.293,.022,.027,-.011),(.295,.003,.004,-.01)]
    loft('Porcelain',(0,0,0),[(z,w,d,0,y) for z,w,d,y in profile],48)
    def surface(u,z,offset=.004):
        i=next(i for i in range(1,len(profile)) if profile[i][0]>=z)
        a=profile[i-1];b=profile[i];t=(z-a[0])/(b[0]-a[0])
        w,d,y=[a[k]+(b[k]-a[k])*t for k in (1,2,3)]
        return ((w+offset)*sin(u),y+(d+offset)*cos(u),z)
    def shield(u,v,pad):
        a=abs(u)
        lo=.017+.098*a**1.32
        hi=.231-.044*max(0,1-3.5*a)-.038*a**4
        return surface(u*1.213,lo+(hi-lo)*v,pad)
    patch('Ink',lambda u,v:shield(u,v,.003),(-1,1),(0,1),44,20)
    patch('Visor',lambda u,v:shield(u,v,.005),(-.966,.966),(.032,.96),44,22)
    for c,size,pad in [('Ember',1,.008),('Sun',.57,.01)]:
        patch(c,lambda u,v:surface(u*.73*size,.14+.022*v*size*(1-abs(u)**.48),pad),(-1,1),(-1,1),40,4)
        patch(c,lambda u,v:surface(.148*u*size*(1-abs(v)**.48),.14+v*(.047 if v>0 else .085)*size,pad+.001),(-1,1),(-1,1),6,38)
    for k in [-1,1]:
        for j in range(8):
            a=.039+.014*j
            line('Titanium',surface(k*1.29,a),surface(k*1.29,a+.014),.0023)
        for c,x,w in [('Ink',.111,.051),('Steel',.124,.043),('Titanium',.13,.033),('Ice',.133,.018)]:
            band(c,(k*x,-.018,.113),w,w,.009,Y,1,24)
        line('Gunmetal',(k*.07,-.107,.18),(k*.099,-.064,.202),.004)
        line('Copper',(k*.012,-.137,.14),(k*.063,-.116,.18),.004)
    finish(head)
    parent=torso
    for i in range(5):
        flap=begin('Tail'+str(i),(-.092,-.129,.488) if not i else (0,-.172,0),parent)
        for j in (0,1):
            def silk(u,v):
                t=i+v
                return (u*(.074-.007*t)+j*.082+.034*sin(.89*t),-.172*v+(max(0,t-4)*.093*(u*.42+j)),.018*cos(4*u+t)+.052*j)
            patch('Fabric' if not j else 'Violet',silk,(-1,1),(-.022,1.023),9,4)
            patch('Hem',silk,(.87,.953),(0,1),2,4)
        finish(flap);parent=flap
    for k,side in [(-1,'R'),(1,'L')]:
        upper=begin('Shoulder'+side,(k*.227,0,.401),torso)
        loft('Weave',(0,0,0),[(-.344,.048,.052),(-.278,.054,.058),(-.189,.069,.078),(-.146,.075,.081),(-.083,.078,.078),(-.034,.089,.093),(.019,.08,.086),(.063,.044,.049),(.073,.011,.014)])
        band('Saddle',(0,0,-.179),.077,.083,.039)
        band('Strap',(0,0,-.171),.078,.084,.017)
        loft('Porcelain',(0,0,0),[(-.077,.097,.093,k*.009,0),(-.039,.102,.101,k*.013,0),(.025,.088,.097,k*.006,0),(.065,.069,.067),(.081,.027,.029),(.083,.006,.007)],24,(0,-k*.26,0))
        band('Gunmetal',(k*.024,0,-.074),.1,.096,.022,(0,-k*.26,0))
        line('Copper',(k*.106,-.041,-.028),(k*.092,-.039,.023),.009)
        for j in (-1,1):oval('Steel',(k*.073,j*.074,-.025),.008,.008,.008,n=8)
        finish(upper)
        arm=begin('Elbow'+side,(0,0,-.31),upper)
        loft('Ink',(0,0,0),[(-.293,.041,.045),(-.201,.043,.049),(-.094,.063,.072),(-.03,.053,.063),(.036,.049,.051)])
        oval('Gunmetal',(0,-.043,.001),.055,.035,.061)
        loft('Titanium',(k*.013,0,0),[(-.25,.051,.054),(-.197,.055,.056),(-.094,.066,.069),(-.065,.063,.061)],16,power=.68)
        band('Copper',(k*.009,0,-.249),.056,.054,.022)
        line('Ice',(k*.077,-.02,-.104),(k*.066,-.02,-.203),.005)
        oval('Ink',(0,.001,-.321),.044,.047,.065)
        for i in range(4):
            oval('Gunmetal',(k*.019,.027,-.29-i*.021),.032,.029,.013,n=10)
        oval('Strap',(-k*.028,.037,-.309),.024,.023,.034)
        finish(arm)
        hip=begin('Hip'+side,(k*.093,0,.939),root)
        loft('Weave',(0,0,0),[(-.469,.059,.069),(-.389,.068,.078),(-.343,.078,.081),(-.237,.089,.1),(-.134,.096,.112),(-.044,.092,.113),(.031,.081,.084)],24)
        band('Strap',(0,0,-.185),.095,.11,.041)
        band('Saddle',(0,0,-.17),.096,.111,.007)
        box('Titanium',(k*.094,-.002,-.155),.047,.106,.185,(.11,0,0))
        box('Strap',(k*.111,.01,-.118),.026,.113,.079)
        box('Steel',(k*.128,.013,-.138),.012,.046,.019)
        line('Ice',(k*.071,.083,-.068),(k*.064,.082,-.151),.003)
        finish(hip)
        knee=begin('Knee'+side,(0,0,-.435),hip)
        loft('Ink',(0,0,0),[(-.437,.048,.058),(-.32,.051,.061),(-.162,.073,.091,0,-.012),(-.084,.072,.082),(.045,.066,.067)])
        loft('Gunmetal',(0,.009,0),[(-.392,.056,.061),(-.303,.06,.068),(-.194,.076,.083),(-.124,.078,.079)],16,power=.78)
        loft('Steel',(0,.069,0),[(-.357,.026,.013),(-.273,.046,.017),(-.17,.055,.029),(-.114,.046,.016)],10,power=.61)
        band('Titanium',(0,0,-.094),.078,.088,.038)
        loft('Gunmetal',(0,.066,0),[(-.083,.037,.033),(-.033,.072,.053),(.038,.069,.056),(.067,.041,.039)],10,power=.64)
        band('Steel',(0,.093,0),.057,.031,.088,(.13,0,0),.51)
        for c,w,z,h in [('Titanium',.053,-.267,.191),('Copper',.055,-.345,.033),('Ink',.048,-.382,.047),('Ice',.043,-.409,.017)]:
            band(c,(0,-.093,z),w,w,h,power=1)
        for c,x,w in [('Titanium',.062,.042),('Ice',.079,.024)]:
            band(c,(k*x,-.019,-.359),w,w,.019,Y,1)
        loft('Ink',(0,.05,0),[(-.496,.075,.142),(-.445,.079,.144),(-.407,.069,.128),(-.371,.059,.076,0,-.037)],16,power=.6)
        band('Titanium',(0,.05,-.487),.078,.146,.031,power=.52)
        oval('Gunmetal',(0,.136,-.44),.073,.064,.041)
        for i in range(3):box('Steel',(0,.085-i*.024,-.4+i*.009),.102,.012,.009)
        finish(knee)
    # Weapon local -Z points out from the lowered hand.
    gun=begin('Sidearm',(0,.017,-.322),bpy.data.objects['ElbowR'])
    box('Ink',(0,-.014,-.009),.062,.15,.072,(.17,0,0))
    box('Titanium',(0,.083,-.103),.081,.111,.286)
    box('Gunmetal',(0,.123,-.097),.084,.043,.253)
    box('Steel',(0,.148,-.1),.037,.009,.196)
    box('Ink',(0,.03,-.195),.064,.056,.164)
    for k in (-1,1):
        for i in range(3):line('Ice',(k*.043,.122,-.079-i*.021),(k*.043,.096,-.058-i*.021),.004)
    for y,z,w in [(.096,-.25,.045),(.034,-.267,.029)]:
        for c,offset,size in [('Titanium',0,1),('Steel',-.02,.86),('Ice',-.029,.69)]:
            band(c,(0,y,z+offset),w*size,w*size,.019,power=1,n=20)
    finish(gun)
    sword=begin('Sabre',(0,.021,-.324),bpy.data.objects['ElbowL'])
    band('Ink',(0,0,0),.023,.023,.33,power=1)
    for j in range(8):band('Gunmetal',(0,0,.122-j*.029),.024,.024,.009,(0,-.26,0))
    band('Steel',(0,0,.166),.033,.033,.04)
    band('Titanium',(0,0,-.169),.081,.052,.033)
    band('Copper',(0,0,-.185),.068,.046,.01)
    loft('Plasma',(0,0,0),[(-1.247,.002,.002,.061,0),(-1.143,.035,.011,.021,0),(-.264,.042,.013),(-.18,.03,.013)],8)
    for k in (-1,1):
        line('Edge',(k*.035,0,-.196),(.021+k*.032,0,-1.141),.005)
        line('Edge',(.021+k*.032,0,-1.141),(.061,0,-1.247),.005)
    line('Ice',(0,.016,-.203),(.02,.014,-1.142),.004)
    finish(sword)

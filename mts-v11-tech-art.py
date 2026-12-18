import bpy, math, os
from mathutils import Vector
from math import sin,cos,pi
OUT=os.path.dirname(os.path.abspath(__file__))
def reset(name,cam=(6,-8,7),scale=6.8,hero=False):
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=28;s.cycles.use_denoising=False;s.cycles.max_bounces=4
 s.render.resolution_x=1000;s.render.resolution_y=600;s.render.resolution_percentage=100
 s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.film_transparent=True
 s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.16,.20,.25,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.65
 s.view_settings.view_transform='AgX'
 bpy.ops.object.camera_add(location=cam); c=bpy.context.object;c.rotation_euler=(-c.location).to_track_quat('-Z','Y').to_euler();c.data.type='ORTHO';c.data.ortho_scale=scale*1.2;s.camera=c
 for pos,pow,size,col in [((-5,-5,9),1750,6,(.9,.96,1)),((5,5,5),2100,5,(.48,.76,1)),((3,-5,3),1100,4,(.93,.94,1)),((-5,4,1),900,4,(.45,.73,1))]:
  bpy.ops.object.light_add(type='AREA',location=pos);l=bpy.context.object;l.data.energy=pow;l.data.shape='DISK';l.data.size=size;l.data.color=col;l.rotation_euler=(-l.location).to_track_quat('-Z','Y').to_euler()
 return s
def mat(name,col,metal=.25,rough=.25):
 a=bpy.data.materials.get(name) or bpy.data.materials.new(name);a.diffuse_color=(*col,1);a.use_nodes=True;p=a.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*col,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;return a
cyan=mat('cyan enamel',(.012,.68,.76),.42,.29)
blue=mat('cobalt ceramic',(.025,.17,.67),.40,.24)
silver=mat('silver satin',(.62,.73,.80),.78,.26)
navy=mat('graphite enamel',(.018,.034,.065),.45,.25)
white=mat('porcelain',(.83,.89,.91),.15,.28)
black=mat('obsidian display',(.012,.018,.026),.55,.18)
mint=mat('sea glass',(.04,.53,.46),.38,.22)
orange=mat('amber accent',(.80,.29,.055),.35,.28)
def box(name,loc,dim,m,bev=.06,rot=None):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);a=bpy.context.object;a.name=name;a.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);a.data.materials.append(m)
 if bev:
  b=a.modifiers.new('Rounded edges','BEVEL');b.width=bev;b.segments=4;a.modifiers.new('Normals','WEIGHTED_NORMAL')
 if rot:a.rotation_euler=rot
 return a
def cyl(name,loc,r,depth,m,rot=None):
 bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=r,depth=depth,location=loc);a=bpy.context.object;a.name=name;a.data.materials.append(m);b=a.modifiers.new('Edge','BEVEL');b.width=min(.04,depth*.16);b.segments=3;a.modifiers.new('Normals','WEIGHTED_NORMAL')
 if rot:a.rotation_euler=rot
 return a
def sphere(name,loc,r,m,scale=(1,1,1)):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=r,location=loc);a=bpy.context.object;a.name=name;a.scale=scale;a.data.materials.append(m);bpy.ops.object.shade_smooth();return a
def tube(name,pts,r,m,closed=False):
 c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=4;sp=c.splines.new('POLY');sp.points.add(len(pts)-1)
 for p,v in zip(sp.points,pts):p.co=(*v,1)
 sp.use_cyclic_u=closed;a=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(a);a.data.materials.append(m);return a
def rounded(points,ratio=.19):
 p=[Vector(v) for v in points];res=[p[0]]
 for i in range(1,len(p)-1):
  a,b,c=p[i-1:i+2];d=min((b-a).length,(c-b).length)*ratio;u=b+(a-b).normalized()*d;v=b+(c-b).normalized()*d
  for k in range(13):t=k/12;res.append((1-t)**2*u+2*t*(1-t)*b+t*t*v)
 res.append(p[-1]);return [tuple(v) for v in res]
def ribbon(name,points,width,depth,z,m):
 # Solid rounded rectangular-section curve, an original machined path.
 pts=rounded([(x,y,z) for x,y in points],.23);verts=[]
 for i,p in enumerate(pts):
  t=Vector(pts[min(i+1,len(pts)-1)])-Vector(pts[max(i-1,0)]);n=Vector((-t.y,t.x,0)).normalized()*width/2
  a=Vector(p)
  for k,h in [(-1,-1),(1,-1),(1,1),(-1,1)]:verts.append(tuple(a+n*k+Vector((0,0,h*depth/2))))
 faces=[(3,2,1,0)]
 for i in range(len(pts)-1):
  for j in range(4):faces.append((4*i+j,4*i+(j+1)%4,4*(i+1)+(j+1)%4,4*(i+1)+j))
 faces.append(tuple(range(4*(len(pts)-1),4*len(pts))));mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update();a=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(a);a.data.materials.append(m);be=a.modifiers.new('Rounded cross-section','BEVEL');be.width=.035;be.segments=4
 a.modifiers.new('Weighted normals','WEIGHTED_NORMAL');return a
def finish(s,name):
 s.render.filepath=os.path.join(OUT,'mts-v11-tech-'+name+'.png');bpy.ops.render.render(write_still=True);print('DONE',name,flush=True)
# Each scene represents a different engineering discipline. No copied UI or template.
# Use actual geometric forms, transparent artwork, and rich physical shading.
glass=mat('Pale blue polymer',(.14,.42,.60),.30,.22)
ink=mat('Circuit board graphite',(.013,.032,.057),.35,.36)
light=mat('Ice white ceramic',(.68,.86,.92),.34,.26)
def wire(name,pts,matl=cyan,r=.028):
 return tube(name,rounded(pts,.26) if len(pts)>2 else pts,r,matl)
def board(name,loc,dim,m=ink):
 return box(name,loc,dim,m,.13)
def label(text,loc,size=.17,material=white,rot=(0,0,0)):
 cu=bpy.data.curves.new('label','FONT');cu.body=text;cu.size=size;cu.align_x='CENTER';cu.align_y='CENTER';cu.extrude=.0015
 ob=bpy.data.objects.new(text,cu);bpy.context.collection.objects.link(ob);ob.location=loc;ob.rotation_euler=rot;cu.materials.append(material);return ob
def pin(x,y,z=0,m=cyan,r=.08):
 cyl('contact',(x,y,z),r,.06,m)
# Software engineering: version-control paths entering a compact executable assembly.
s=reset('software-development',cam=(4,-7,9),scale=7.6)
board('Machined software topology surface',(0,0,-.35),(6.3,3.7,.3),ink)
for i in range(17):
 y=-1.48+i*.18;pts=[(-3.0,y,-.17),(-2.1,y,-.17),(-1.45,y*.74,-.17),(-.6,y*.74,-.17)]
 wire('Source repository trace',pts,blue if i%3 else cyan,.019)
 if i%4==0: pin(-2.85,y,-.13,cyan,.05)
for i in range(12):
 y=-1.24+i*.22;wire('Runtime bus',[(.64,y*.52,-.17),(1.4,y*.52,-.17),(2.0,y,-.17),(3.0,y,-.17)],glass if i%3 else cyan,.022)
for x,m in [(-.70,glass),(.0,blue),(.70,cyan)]:
 board('Runtime compute assembly',(x,0,.04),(.61,1.76,.35),navy)
 box('Machined surface',(x,0,.248),(.47,1.53,.07),m,.055)
 for j in range(8):box('Fine trace contacts',(x,-.65+j*.18,.296),(.27,.044,.035),silver,.012)
# Elevated code chevrons, deliberately dimensional and legible
p=[(-1.25,.52),(-1.76,0),(-1.25,-.52)]
ribbon('Code left chevron',p,.25,.27,.67,cyan)
p=[(1.25,.52),(1.76,0),(1.25,-.52)]
ribbon('Code right chevron',p,.25,.27,.67,blue)
ribbon('Code slash',[(-.18,-.70),(.18,.70)],.19,.34,.70,silver)
label('SOURCE',(-2.47,-1.68,-.14),.19,light);label('DEPLOY',(2.45,-1.68,-.14),.19,light)
finish(s,'software-development')
# Consulting: calibrated architectural decision paths and planning board.
s=reset('it-consulting',cam=(3,-7,10),scale=7.5)
board('Architecture reference plane',(0,0,-.52),(6.15,3.8,.22),navy)
for x in [-2.65+i*.38 for i in range(15)]:wire('etched coordinate',[(x,-1.65,-.396),(x,1.65,-.396)],glass,.009)
for y in [-1.5+i*.32 for i in range(10)]:wire('etched coordinate',[(-2.85,y,-.396),(2.85,y,-.396)],glass,.009)
for i,(x,y,r,m) in enumerate([(-2.1,.85,.48,blue),(-.35,.8,.61,cyan),(1.70,.90,.45,glass),(-1.25,-.88,.47,glass),(1.2,-.91,.55,blue)]):
 cyl('Decision point base',(x,y,-.21),r,.27,m);cyl('machined ring',(x,y,-.055),r*.82,.06,silver);cyl('inner face',(x,y,-.015),r*.65,.055,navy);pin(x,y,.05,m,r*.18)
for a,b in [((-2.1,.85),(-.35,.8)),((-.35,.8),(1.70,.90)),((-.35,.8),(-1.25,-.88)),((-.35,.8),(1.2,-.91)),((-1.25,-.88),(1.2,-.91))]:
 wire('decision route',[(a[0],a[1],-.28),((a[0]+b[0])/2,a[1],-.28),((a[0]+b[0])/2,b[1],-.28),(b[0],b[1],-.28)],cyan,.045)
label('DISCOVERY',(-2.0,-1.56,-.39),.17,light);label('ARCHITECTURE',(0,-1.56,-.39),.17,light);label('DELIVERY',(2.0,-1.56,-.39),.17,light)
finish(s,'it-consulting')
# Digital product: tactile modular experience design on folded surfaces, not a KPI dashboard.
s=reset('digital-platforms',cam=(6,-8,8),scale=7.6)
for x,y,z,ww,hh,mm in [(-1.6,.3,-.05,2.2,3,navy),(.78,.65,.23,2.28,2.75,blue),(2.02,-.75,.57,1.02,1.74,silver)]:
 box('Product interaction surface',(x,y,z),(ww,hh,.22),mm,.16)
 box('Interface glass',(x,y,z+.13),(ww-.17,hh-.17,.055),light,.09)
 box('Navigation rail',(x,y+hh*.34,z+.169),(ww*.83,.16,.03),blue,.06)
 for j in range(3):
  box('Content surface',(x,y+hh*.08-j*.23,z+.171),(ww*.70-j*.11,.10,.025),glass,.025)
 box('Primary affordance',(x,y-hh*.30,z+.175),(ww*.57,.23,.045),cyan,.08)
for i in range(4):wire('Experience connector',[(-2.0,-1.5+i*.20,-.2),(-.4,-1.5+i*.20,-.2),(.05,-.8+i*.16,.1),(1.7,-.8+i*.16,.38)],blue if i%2 else cyan,.027)
finish(s,'digital-platforms')
# CRM: distinct relational graph around a data repository, directed link routes, physical records.
s=reset('business-systems-crm',cam=(4,-8,8),scale=7.5)
for z in [-.66,-.26,.14,.54]:
 cyl('Data store disk',(0,0,z),1.23,.30,navy if z<.4 else blue);cyl('Metal rim',(0,0,z+.18),1.19,.075,silver)
 for k in range(13):
  a=k*2*pi/13;box('Data strip',(1.19*cos(a),1.19*sin(a),z),(.12,.13,.09),cyan,.018,rot=(0,0,a))
for i,(x,y) in enumerate([(-2.30,-.86),(2.25,-.85),(-1.85,1.50),(1.85,1.50)]):
 box('Connected record store',(x,y,-.25),(.91,.79,.5),silver,.15);box('Data face',(x,y,-.0),(.75,.64,.08),blue if i%2 else glass,.1)
 for k in range(3):box('Data record',(x,y-.24+k*.24,.061),(.52,.08,.04),light,.025)
 for z in [-.49,-.24]:wire('Bi-directional data bus',[(x*.5,y*.5,z),(x*.73,y*.5,z),(x*.73,y,z),(x,y,z)],cyan,.042)
finish(s,'business-systems-crm')
# Applied AI: articulated neural computation field across three depth planes.
s=reset('ai-automation',cam=(4,-10,6.5),scale=8.05)
coords=[]
for k,x in enumerate([-2.65,-1.38,0,1.38,2.65]):
 n=[5,7,9,7,5][k];col=[]
 for j in range(n):
  y=(j-(n-1)/2)*.45;z=.52*cos((j-(n-1)/2)*.58+k*.4)
  col.append((x,y,z));sphere('Neural processing node',(x,y,z),.105 if k not in (0,4) else .15,cyan if (j+k)%3==0 else silver)
 coords.append(col)
for k in range(4):
 for i,a in enumerate(coords[k]):
  for j,b in enumerate(coords[k+1]):
   if abs(i/(len(coords[k])-1)-j/(len(coords[k+1])-1))<.26:
    wire('weighted inference connection',[a,((a[0]+b[0])/2,(a[1]+b[1])/2,.65*(a[2]+b[2])),b],blue if (i+j)%5 else cyan,.014 if (i+j)%5 else .027)
for k,x in enumerate([-2.65,0,2.65]):
 label(['INPUT','INFERENCE','OUTPUT'][k],(x,-2.1,-.4),.19,light)
finish(s,'ai-automation')
# Website engineering: a web viewport and responsive mobile composition, carefully built geometry.
s=reset('web-development',cam=(4,-9,7),scale=7.2)
box('Browser viewport',(-.55,.2,.1),(4.35,.18,2.86),navy,.15)
box('Viewport face',(-.55,.093,.10),(4.13,.045,2.64),white,.10)
box('Browser bar',(-.55,.062,1.25),(3.95,.045,.22),blue,.055)
for i in range(3):sphere('Browser control',(-2.35+i*.15,.01,1.25),.04,light)
box('Editorial content cover',(-1.20,.058,.55),(2.28,.06,.88),glass,.09)
for i in range(4):box('Editorial text rhythm',(.85-i*.06,.059,.78-i*.18),(1.03-i*.11,.04,.07),silver,.025)
for i in range(3):box('Web content block',(-1.93+i*1.25,.058,-.60),(1.13,.055,.68),blue if i==1 else silver,.08)
box('Mobile device',(2.03,-.48,.04),(1.14,.16,2.18),navy,.16);box('Mobile display',(2.03,-.58,.04),(.98,.04,1.99),white,.11);box('Mobile cover',(2.03,-.61,.62),(.78,.03,.61),glass,.08)
for i in range(4):box('Mobile content rhythm',(2.03,-.61,.1-i*.17),(.72-i*.09,.025,.055),silver,.02)
box('Mobile action',(2.03,-.61,-.73),(.74,.03,.19),blue,.07)
finish(s,'web-development')
# Cloud: densely engineered rack and deployment tracks, a different composition from the hero.
s=reset('cloud-infrastructure',cam=(5,-8,7),scale=7.65)
for b,x in enumerate([-1.7,0,1.7]):
 box('Cloud rack housing',(x,0,0),(1.49,1.8,2.65),navy,.13)
 for j in range(7):
  z=-1.08+j*.36;box('Rack server blade',(x,-.92,z),(1.28,.18,.26),blue if b==1 and j%3==0 else silver,.05)
  for k in range(5):box('vent slot',(x-.44+k*.18,-1.025,z),(.09,.045,.06),black,.011)
  pin(x+.53,-1.014,z,cyan,.04)
 for k in range(3):wire('Network backplane',[(x-.45+k*.43,0,1.4),(x-.45+k*.43,.65,1.52),(x-.45+k*.43,1.25,1.52),(x-.45+k*.43,1.45,.35)],cyan if k%2 else blue,.038)
finish(s,'cloud-infrastructure')
# Cybersecurity: interleaved access token geometry within a protective machined ring.
s=reset('cybersecurity',cam=(3,-9,9),scale=6.9)
for rad,z,m in [(1.73,-.45,navy),(1.67,-.02,blue),(1.57,.36,silver)]:
 pts=[(rad*cos(i*2*pi/100),rad*sin(i*2*pi/100),z) for i in range(100)]
 tube('Segmented security boundary',pts,.09,m,True)
for i in range(20):
 a=i*2*pi/20;box('Trust boundary segment',(1.67*cos(a),1.67*sin(a),-.05),(.14,.25,.20),cyan if i%4==0 else navy,.04,rot=(0,0,a))
box('Authentication token',(-.32,.02,.08),(1.17,2.5,.46),navy,.18)
box('Token face',(-.32,.02,.34),(1.02,2.27,.07),blue,.14)
cyl('Touch verification pad',(-.32,.29,.40),.37,.08,cyan);cyl('Fingerprint recess',(-.32,.29,.45),.27,.04,silver)
for i in range(4):
 r=.075+i*.045;pts=[(-.32+r*cos(a),.29+r*sin(a),.48) for a in [j*pi/28 for j in range(42)]]
 tube('Fingerprint trace',pts,.012,navy)
box('USB metal connector',(-.32,-1.48,.08),(.68,.57,.22),silver,.065)
for j in range(6):wire('Credential signals',[(.32,.8-j*.27,.17),(.78,.8-j*.27,.17),(1.42,.8-j*.22,.17)],cyan,.024)
finish(s,'cybersecurity')
# Information architecture: document facets and their connected search index.
s=reset('web-presence-content',cam=(3,-8,10),scale=7.5)
for idx,(x,y) in enumerate([(-1.95,.8),(-.15,1.05),(1.64,.70),(-.95,-1.15),(1.03,-1.10)]):
 z=.05+(idx%3)*.13
 box('Indexed document',(x,y,z),(1.51,1.72,.16),navy,.12)
 box('Document sheet',(x,y,z+.10),(1.36,1.56,.045),white,.08)
 box('Section heading',(x,y+.50,z+.13),(1.03,.18,.045),blue,.038)
 for k in range(4):box('Content line',(x-.14*k/4,y+.17-k*.21,z+.13),(1.03-k*.1,.07,.035),glass,.022)
for a,b in [((-1.95,.8),(-.15,1.05)),((-.15,1.05),(1.64,.70)),((-.15,1.05),(-.95,-1.15)),((-.15,1.05),(1.03,-1.10))]:
 wire('Search index relation',[(a[0],a[1],-.10),((a[0]+b[0])/2,a[1],-.10),((a[0]+b[0])/2,b[1],-.1),(b[0],b[1],-.1)],cyan,.037)
finish(s,'web-presence-content')
# Integration engineering: a wide, dense network backplane with clearly distinct endpoints.
s=reset('integration',cam=(2,-7,11),scale=8)
board('Engineered integration substrate',(0,0,-.52),(6.8,3.65,.25),ink)
# Differing endpoints: source API, central orchestration, target systems
for x,y,r,m in [(-2.62,.9,.46,glass),(-2.62,-.9,.46,blue),(0,0,.86,blue),(2.62,.9,.46,blue),(2.62,-.9,.46,glass)]:
 cyl('Integration port collar',(x,y,-.26),r,.37,navy);cyl('Precision interface',(x,y,-.035),r*.87,.11,m)
 cyl('Optical interface center',(x,y,.035),r*.52,.05,silver)
 for k in range(8):
  a=k*2*pi/8;pin(x+r*.72*cos(a),y+r*.72*sin(a),.043,cyan,.029)
for i in range(12):
 sy=1 if i<6 else -1;k=i%6;y=sy*(.6+k*.12)
 for side in [-1,1]:
  wire('Multiplexed integration pathway',[(side*2.62,y,-.32),(side*2.05,y,-.32),(side*1.3,sy*.64-k*.065*sy,-.32),(side*.55,sy*.64-k*.065*sy,-.32)],cyan if k in [1,4] else blue,.026)
for i in range(22):
 x=-2.85+i*.27
 wire('Diagnostic traces',[(x,-1.55,-.37),(x,-1.35,-.37)],glass,.013);pin(x,-1.56,-.345,cyan if i%4==0 else silver,.028)
label('API',(-2.63,-1.52,-.37),.19,light);label('ORCHESTRATION',(0,-1.52,-.37),.19,light);label('SYSTEMS',(2.63,-1.52,-.37),.19,light)
finish(s,'integration')

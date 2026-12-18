import bpy, math, os, sys
from mathutils import Vector
from math import pi,sin,cos
# Original Multi Techs Solutions motion sculpture collection, created from parametric geometry.
root=os.path.dirname(os.path.abspath(__file__));out=os.path.join(root,'v4-renders')
os.makedirs(out,exist_ok=True)
def mat(name,color,metal=.3,rough=.28,em=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*color,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 if em:p.inputs['Emission Color'].default_value=(*color,1);p.inputs['Emission Strength'].default_value=em
 return m
def setup():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for d in list(bpy.data.materials):bpy.data.materials.remove(d)
 scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.use_denoising=False;scene.cycles.max_bounces=3;scene.cycles.diffuse_bounces=1;scene.cycles.glossy_bounces=2
 scene.render.resolution_x=1000;scene.render.resolution_y=760;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.film_transparent=True
 scene.world.color=(.16,.19,.22);scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.16,.21,.3,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.38
 scene.view_settings.view_transform='AgX'
 def light(name,pos,power,size,col):
  bpy.ops.object.light_add(type='AREA',location=pos);l=bpy.context.object;l.name=name;l.data.energy=power;l.data.shape='DISK';l.data.size=size;l.data.color=col;l.rotation_euler=(-l.location).to_track_quat('-Z','Y').to_euler()
 light('Large studio softbox',(-4,-5,8),1750,5.5,(.85,.94,1));light('Warm rim',(4,2,6),1500,3.4,(.92,.97,1));light('Teal reflected light',(2,-4,1),520,3.5,(.33,.81,1));light('Rear blue rim',(-5,4,1),780,3.1,(.19,.45,1))
 bpy.ops.object.camera_add(location=(7,-9,6));c=bpy.context.object;c.rotation_euler=(-c.location).to_track_quat('-Z','Y').to_euler();c.data.type='ORTHO';c.data.ortho_scale=8.0;scene.camera=c
 return scene
def mesh(name,verts,faces,m):
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);o.data.materials.append(m)
 for p in me.polygons:p.use_smooth=True
 return o
def tube(name,pts,r,m,closed=False,sides=12):
 # Parallel transport approximation using stable local frame, gives seamless smooth cross sections
 n=len(pts);vv=[];ff=[]
 for i,p in enumerate(pts):
  pos=Vector(p);t=Vector(pts[(i+1)%n] if closed or i<n-1 else pts[i])-Vector(pts[(i-1)%n] if closed or i>0 else pts[i]);t.normalize()
  ref=Vector((0,0,1)) if abs(t.z)<.94 else Vector((1,0,0));u=t.cross(ref).normalized();v=t.cross(u).normalized()
  rr=r(i/(n-1)) if callable(r) else r
  for j in range(sides):
   a=2*pi*j/sides;vv.append(tuple(pos+rr*(cos(a)*u+sin(a)*v)))
 for i in range(n if closed else n-1):
  for j in range(sides):ff.append((i*sides+j,i*sides+(j+1)%sides,((i+1)%n)*sides+(j+1)%sides,((i+1)%n)*sides+j))
 if not closed:ff.extend([tuple(range(sides-1,-1,-1)),tuple((n-1)*sides+j for j in range(sides))])
 return mesh(name,vv,ff,m)
def sample(fn,n=180,closed=True):return [fn(2*pi*i/(n if closed else n-1)) for i in range(n)]
def sphere(name,loc,r,m,scale=None):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=36,ring_count=18,radius=r,location=loc);o=bpy.context.object;o.name=name;o.data.materials.append(m)
 if scale:o.scale=scale
 for p in o.data.polygons:p.use_smooth=True
 return o
def ring(name,R,r,z,m,tilt=(0,0,0),a=0,b=2*pi):
 pts=[(R*cos(a+(b-a)*i/179),R*sin(a+(b-a)*i/179),z) for i in range(180 if b-a<6.27 else 179)]
 o=tube(name,pts,r,m,b-a>=6.27,16);o.rotation_euler=tilt;return o
def ribbon(name,fn,width,thick,m,twist=1,n=180):
 # A solid tapered, gently twisting ribbon with real thickness and softened edges.
 verts=[];faces=[]
 for i in range(n):
  t=2*pi*i/n;p=Vector(fn(t));tangent=(Vector(fn(t+.002))-Vector(fn(t-.002))).normalized()
  side=tangent.cross(Vector((0,0,1))).normalized();up=tangent.cross(side).normalized()
  a=twist*t+.28*sin(2*t);s=cos(a)*side+sin(a)*up;u=tangent.cross(s).normalized()
  w=width*(.83+.17*cos(2*t+.5))
  for sign,z in [(-1,-1),(1,-1),(1,1),(-1,1)]:verts.append(tuple(p+sign*w/2*s+z*thick/2*u))
 for i in range(n):
  for j in range(4):faces.append((i*4+j,i*4+(j+1)%4,((i+1)%n)*4+(j+1)%4,((i+1)%n)*4+j))
 o=mesh(name,verts,faces,m);be=o.modifiers.new('Machined edge radius','BEVEL');be.width=min(thick*.44,.08);be.segments=4
 o.modifiers.new('Weighted normals','WEIGHTED_NORMAL');return o
def panel(name,fn,material,nu=70,nv=20):
 verts=[fn(i/(nu-1),j/(nv-1)) for i in range(nu) for j in range(nv)]
 faces=[(i*nv+j,(i+1)*nv+j,(i+1)*nv+j+1,i*nv+j+1) for i in range(nu-1) for j in range(nv-1)]
 o=mesh(name,verts,faces,material);s=o.modifiers.new('Solid shell','SOLIDIFY');s.thickness=.095;b=o.modifiers.new('Soft edge','BEVEL');b.width=.045;b.segments=3;return o
def model(kind,variant):
 blue=mat('Cerulean anodized alloy',(.015,.16,.54),.53,.26);teal=mat('Ice cyan ceramic',(.015,.65,.72),.35,.25);white=mat('Pearlescent ceramic',(.7,.86,.92),.32,.29);dark=mat('Midnight titanium',(.02,.045,.09),.65,.27);silver=mat('Satin platinum',(.48,.57,.68),.7,.29);lit=mat('Signal inlay',(.02,.75,.72),.14,.26,.6)
 if kind=='ribbon':
  def path(t):return ((1.95+.66*cos(3*t))*cos(2*t),(1.95+.66*cos(3*t))*sin(2*t),.72*sin(3*t))
  ribbon('Continuous interwoven engineering band',path,.65,.15,blue,1)
  def companion(t):return ((1.75+.56*cos(3*t+pi))*cos(2*t+.2),(1.75+.56*cos(3*t+pi))*sin(2*t+.2),.76*sin(3*t+pi))
  tube('Continuous ceramic counterpart',sample(companion,240),.165,white,True,18)
  # Delicate trace follows a different radius, conveying the path of information.
  tube('Outer information trace',sample(lambda t:(2.80*cos(t),2.80*sin(t),.17*sin(3*t)),180),.028,teal,True)
  for t in [.4,2.6,5.1]:sphere('Signal node',(2.80*cos(t),2.80*sin(t),.17*sin(3*t)),.10,lit)
 elif kind=='intelligence':
  sphere('Inference nucleus',(0,0,0),.72,white)
  for j in range(7):
   ang=j*2*pi/7
   def orbital(t,j=j,ang=ang):
    r=1.45+.19*sin(3*t+j);x=r*cos(t);y=r*sin(t);z=.36*sin(2*t+j);return (cos(ang)*x-sin(ang)*z,y,sin(ang)*x+cos(ang)*z)
   tube('Curved computation path',sample(orbital,130),.060 if j%2 else .095,[blue,teal,silver][j%3],True,12)
   for t in [j*.6,j*.6+pi]:sphere('Inference transition',orbital(t),.15 if j%2 else .19,teal if j%2 else white)
  for j in range(8):
   a=j*2*pi/8;sphere('Satellite', (2.4*cos(a),2.4*sin(a),.35*cos(3*a)),.09,lit)
 elif kind=='shell':
  for j in range(4):
   off=(j-1.5)*.42
   panel('Bent responsive surface '+str(j),lambda u,v,j=j,off=off: ((u-.5)*4.4,1.05*sin((u-.5)*pi)+off+.16*cos(v*pi), (v-.5)*(2.9-j*.37)+.72*cos((u-.5)*pi)+off*.65),[white,teal,blue,silver][j])
   tube('Surface edge',[( (u-.5)*4.4,1.05*sin((u-.5)*pi)+off+.16*cos(pi),.5*(2.9-j*.37)+.72*cos((u-.5)*pi)+off*.65) for u in [i/100 for i in range(101)]],.033,dark)
 elif kind=='cloud':
  for j in range(5):
   z=(j-2)*.59;R=2.10-.23*abs(j-2)
   ring('Distributed compute layer',R,.18,z,[white,teal,blue,white,silver][j],a=.3+j*.55,b=5.4+j*.55)
   for a in [1.05+j*.55,3.6+j*.55]:sphere('Infrastructure node',(R*cos(a),R*sin(a),z),.13,lit)
  tube('Continuous vertical orchestration',sample(lambda t:(1.30*cos(2*t),1.30*sin(2*t),-1.58+t/pi*1.58),200,False),.11,blue,False,18)
  sphere('Central compute',(0,0,0),.54,white,scale=(1,1,1.35))
 elif kind=='lens':
  for j in range(3):
   # Three orthogonal precision lenses reveal a single core.
   ring('Analytical lens',2.0-.24*j,.16,0,[blue,silver,teal][j],tilt=(.7+1.0*j,.5*j,.55*j))
   ring('Fine measurement track',2.27-.23*j,.032,0,[teal,white,white][j],tilt=(.7+1.0*j,.5*j,.55*j))
  sphere('Decision core',(0,0,0),.54,white,scale=(1.1,.84,1.2))
  for t in [0,.9,2.4,4.4,5.4]:sphere('Reference marker',(2.33*cos(t),2.33*sin(t),0),.085,lit)
 elif kind=='links':
  for j in range(3):
   x=(j-1)*1.53
   def fn(t,x=x,j=j):return (x+1.26*cos(t),1.0*sin(t)*cos(j*pi/2+.23),1.0*sin(t)*sin(j*pi/2+.23))
   tube('Seamless business connection',sample(fn,160),.24,[blue,white,teal][j],True,18)
   sphere('Record exchange',(x,0,0),.15,lit)
  tube('Trace across connected systems',[( -2.95+i*5.9/150,.14*sin(i/150*4*pi),-.69+.19*cos(i/150*2*pi)) for i in range(151)],.05,silver)
 elif kind=='guard':
  sphere('Protected core',(0,0,0),.9,blue)
  for j in range(7):
   a=j*2*pi/7
   panel('Segmented security shell',lambda u,v,a=a:(2.02*sin(.65+u*1.84)*cos(a+(v-.5)*.64),2.02*sin(.65+u*1.84)*sin(a+(v-.5)*.64),2.02*cos(.65+u*1.84)),white if j%2 else dark,60,14)
   sphere('Policy verification',(2.04*cos(a),2.04*sin(a),0),.115,lit)
  ring('Identity boundary',2.33,.062,0,teal,tilt=(.2,.1,.5))
 elif kind=='signal':
  for j in range(6):
   ring('Search signal',.58+j*.34,.075+j*.012,-.30+j*.125,[white,teal,blue,silver,white,teal][j],tilt=(.13,.34,.12),a=.22*j,b=2*pi-.18+.22*j)
  sphere('Discoverability beacon',(0,0,.52),.36,blue)
  for j in range(5):
   a=j*2*pi/5;sphere('Index point',(2.47*cos(a),2.47*sin(a),.36),.11,lit)
 elif kind=='helix':
  for j in range(2):
   pts=[(1.21*cos(t+j*pi),1.21*sin(t+j*pi),-2.19+4.38*i/240) for i,t in enumerate([4*pi*i/240 for i in range(241)])]
   tube('Twinned controlled data path',pts,.16,[blue,teal][j],False,16)
  for i in range(15):
   z=-2.05+i*4.10/14;t=(z+2.19)/4.38*4*pi;pts=[(1.18*cos(t)*(1-2*j/10),1.18*sin(t)*(1-2*j/10),z) for j in range(11)]
   tube('Verified information link',pts,.051,white)
  for j in range(3):ring('Context ring',1.60,.043,-1.4+1.4*j,silver)
 elif kind=='route':
  for j in range(4):
   pts=[(-2.65+5.30*i/180,.60*sin(i/180*2*pi+j*.65)+(j-1.5)*.42,.60*sin(i/180*pi)*(j-1.5)+.19*cos(i/180*2*pi)) for i in range(181)]
   tube('Directed transport channel',pts,.105,[blue,teal,white,silver][j],False,16)
   for i in [28+j*15,105+j*11]:sphere('Transit event',pts[i],.18,[teal,white,blue,teal][j])
  for x in [-2.65,2.65]:
   ring('Exchange terminal',1.15,.06,0,dark,tilt=(0,pi/2,0)).location.x=x
 elif kind=='architecture':
  for j in range(5):
   R=1.0+j*.29
   panel('Curved architecture tier',lambda u,v,j=j,R=R: (R*cos((u-.5)*4.8+j*.35),R*sin((u-.5)*4.8+j*.35),(j-2)*.55+(v-.5)*.45+.1*cos(u*2*pi)),[white,blue,silver,teal,white][j],72,10)
  for j in range(3):sphere('Connected site node',(1.8*cos(j*2*pi/3),1.8*sin(j*2*pi/3),.0),.19,lit)
 elif kind=='commerce':
  for j in range(5):
   R=.72+j*.28;z=(j-2)*.49
   ring('Stock movement layer',R,.13,z,[blue,teal,silver,blue,white][j],a=j*.8,b=j*.8+5.5)
   sphere('Transaction', (R*cos(j*.8),R*sin(j*.8),z),.22,[white,white,teal,teal,blue][j])
  tube('Order trajectory',sample(lambda t:(2.21*cos(t),2.21*sin(t),.58*sin(2*t)),180),.055,blue,True)
 elif kind=='finance':
  for j in range(4):
   ring('Reconciliation ring',1.66,.18,(j-1.5)*.49,[white,blue,teal,silver][j],tilt=(.2,.25,j*.14),a=j*.63,b=j*.63+5.33)
   sphere('Auditable event',(1.66*cos(j*.63),1.66*sin(j*.63),(j-1.5)*.49),.14,lit)
  tube('Ledger path',sample(lambda t:(2.2*cos(t),2.2*sin(t),.28*sin(4*t)),160),.042,teal,True)
 elif kind=='tenant':
  for j in range(3):
   a=j*2*pi/3;center=Vector((1.5*cos(a),1.5*sin(a),.0))
   for k in range(3):
    o=ring('Independent tenant '+str(j),.8-.13*k,.08,(k-1)*.45,[blue,teal,white][j],tilt=(.28,.25,0));o.location=center
   sphere('Tenant record',center,.25,[white,blue,teal][j])
  ring('Shared platform boundary',2.48,.065,0,silver)
 elif kind=='partnership':
  for j in range(2):
   pts=sample(lambda t,j=j:((1.32*cos(t))+(j-.5)*1.60,1.32*sin(t)*cos(j*pi/2+.3),1.32*sin(t)*sin(j*pi/2+.3)),180)
   tube('Collaboration without overlap',pts,.27,[blue,teal][j],True,20)
  sphere('Shared commitment',(0,0,0),.34,white)
  ring('Agreed boundaries',2.5,.027,0,silver,tilt=(.05,.1,.1))
 elif kind=='process':
  for j in range(4):
   pts=[(-2.5+5*i/180,.4*cos(i/180*2*pi+j*.6)+(j-1.5)*.5,.36*sin(i/180*3*pi+j*.4)) for i in range(181)]
   tube('Delivery progression',pts,.12,[white,blue,teal,silver][j],False,16)
   for t in [45,90,135]:sphere('Review milestone',pts[t],.11,lit)
 elif kind=='web':
  for j in range(3):
   panel('Sculpted digital surface',lambda u,v,j=j: ((u-.5)*4.5, (v-.5)*2.5+.48*sin(u*pi*1.7+j*.4), (j-1)*.36+.65*sin(u*pi*1.5)*(v-.45)),[blue,white,teal][j],70,25)
  for j in range(5):
   tube('Expressive content path',[( -2.05+4.1*i/150,-1.03+j*.49+.35*sin(i/150*pi*1.5),.49+.22*sin(i/150*pi)) for i in range(151)],.026,lit)
 elif kind=='dispatch':
  for j in range(2):
   ribbon('Crossing routes',lambda t,j=j:((1.6+.52*cos(3*t+j*pi))*cos(t),(1.6+.52*cos(3*t+j*pi))*sin(t),.42*sin(3*t+j*pi)),.34,.125,[blue,white][j],j+1)
  for j in range(5):
   a=j*2*pi/5;sphere('Scheduled stop',(2.20*cos(a),2.20*sin(a),.12),.16,teal)
 elif kind=='appointment':
  for j in range(4):
   ring('Appointment routing',1.2+j*.27,.095,-.2+j*.2,[blue,white,teal,silver][j],tilt=(.4*j,.12,.42),a=j*.7,b=j*.7+5.0)
  sphere('Confirmed event',(0,0,0),.65,white)
 elif kind=='ledger':
  for j in range(3):
   z=(j-1)*.7
   panel('Contoured ledger leaf',lambda u,v,j=j,z=z: ((u-.5)*4.55,(v-.5)*(2.35+.35*sin(pi*u)),z+.45*sin(pi*u)*cos((v-.5)*pi)+.17*sin(2*pi*u+j)),[blue,white,teal][j],75,23)
   for k in range(3):
    pts=[(-2.03+i*4.06/130,-.58+k*.58,z+.45*sin(pi*i/130)*cos((-.58+k*.58)/2.5*pi)+.17*sin(2*pi*i/130+j)+.09) for i in range(131)]
    tube('Validated ledger trace',pts,.034,silver if j%2 else lit)
    sphere('Reconciled entry',pts[30+k*22],.10,white)
 elif kind=='scanner':
  for j in range(3):
   r=1.52+j*.32
   tube('Curved transaction gateway',[(r*cos(pi*i/150),-.54+j*.54,r*sin(pi*i/150)-.8) for i in range(151)],.12,[blue,white,teal][j],False,18)
  for j in range(4):
   pts=[(-2.5+i*5.0/140,-1.05+j*.7,-.85+.30*sin(pi*i/140)*(j+1)/4) for i in range(141)]
   tube('Inventory path',pts,.045,blue if j%2 else silver)
   sphere('Item in transit',pts[36+25*j],.26,[white,teal,blue,white][j],scale=(1.15,1.15,.72))
  sphere('Approved sale',(0,0,.42),.34,lit)
 elif kind=='hub':
  sphere('Shared record core',(0,0,0),.56,white)
  for j in range(4):
   a=j*2*pi/4+.35
   pts=[((.45+1.85*i/160)*cos(a+.32*sin(pi*i/160)),(.45+1.85*i/160)*sin(a+.32*sin(pi*i/160)),.30*sin(pi*i/160)+.35*cos(a)*i/160) for i in range(161)]
   tube('Sculpted integration branch',pts,lambda u:.16+.09*sin(pi*u),[blue,teal,silver,white][j],False,18)
   sphere('Integrated service',pts[-1],.37,[blue,teal,silver,white][j],scale=(1.2,1.2,.82))
   sphere('Validation signal',pts[110],.11,lit)
  tube('Auditable signal pathway',sample(lambda t:(1.76*cos(t),1.76*sin(t),.16*cos(3*t)),150),.035,teal,True)
 elif kind=='capsules':
  for j in range(3):
   a=j*2*pi/3;center=Vector((1.48*cos(a),1.48*sin(a),.0));col=[blue,teal,white][j]
   sphere('Isolated tenant module',center,.69,col,scale=(.94,.94,1.28))
   for k in range(2):o=ring('Scoped access band',.73-.06*k,.065,(k-.5)*.68,silver,tilt=(.2,.15,a));o.location=center
   sphere('Tenant audit point',center+Vector((0,0,.93)),.14,lit)
   tube('Shared orchestration interface',[(center.x*(1-i/80),center.y*(1-i/80),-.65+.10*sin(pi*i/80)) for i in range(81)],.075,white)
  sphere('Common application services',(0,0,-.63),.43,blue)
 elif kind=='identity':
  # Offset, interrupted ovoid membranes, rather than repeating the shield sphere.
  for j in range(3):
   r=1.1+.42*j;phi=.8+j*1.1
   panel('Controlled identity membrane',lambda u,v,r=r,phi=phi,j=j:(r*sin(.45+u*2.25)*cos(phi+(v-.5)*2.65),r*sin(.45+u*2.25)*sin(phi+(v-.5)*2.65),r*1.14*cos(.45+u*2.25)),[teal,white,blue][j],72,25)
  sphere('Verified identity core',(0,0,0),.68,white,scale=(.78,.86,1.26))
  for i in range(4):
   t=i*pi/2+.4;sphere('Access check',(1.8*cos(t),1.8*sin(t),.25*cos(t)),.14,lit)
 elif kind=='petals':
  for j in range(4):
   a=j*pi/2+.3
   panel('Curved experience surface',lambda u,v,j=j,a=a: ((.35+u*2.43)*cos(a)+(v-.5)*1.94*sin(pi*(.12+.76*u))*sin(a),(.35+u*2.43)*sin(a)-(v-.5)*1.94*sin(pi*(.12+.76*u))*cos(a),.15+j*.13+.75*sin(pi*u)+.45*(v-.5)**2+.23*cos(a)*u),[blue,teal,white,silver][j],60,25)
  sphere('Journey start',(0,0,.23),.38,white)
 elif kind=='contact':
  ring('Communication signal',2.1,.13,0,blue,tilt=(.9,.25,0),a=.45,b=5.6)
  ring('Communication counterpart',1.6,.17,0,teal,tilt=(.18,.9,.35),a=.65,b=5.85)
  sphere('Conversation point',(0,0,0),.56,white)
  for i in range(4):
   t=i*2*pi/4;sphere('Connection',(2.3*cos(t),2.3*sin(t),.32*sin(t)),.11,lit)
 else:model('lens',variant)
# All source models rendered at a cohesive angle, with mild variation for visual families.
jobs=[('software-development','ribbon'),('ai-automation','intelligence'),('digital-platforms','petals'),('cloud-infrastructure','cloud'),('it-consulting','lens'),('business-systems-crm','links'),('web-development','web'),('cybersecurity','guard'),('web-presence-content','signal'),('financial-services','ledger'),('healthcare','helix'),('retail-ecommerce','commerce'),('logistics','route'),('real-estate','architecture'),('technology','capsules'),('hvac-plumbing-growth-audit','dispatch'),('appointment-assistant','appointment'),('gohighlevel-funnels-crm','web'),('crm-business-management','hub'),('urapra','identity'),('pos-system','scanner'),('approach','process'),('partner','partnership'),('contact','contact')]
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
exportonly='--export-only' in args
args=[x for x in args if x!='--export-only']
if args:jobs=[x for x in jobs if x[0] in args]
def export_mesh(slug,scene):
 import struct,gzip
 v=bytearray();inds=[];count=0;depsgraph=bpy.context.evaluated_depsgraph_get()
 for obj in list(scene.objects):
  if obj.type!='MESH':continue
  evaluated=obj.evaluated_get(depsgraph);me=evaluated.to_mesh();me.calc_loop_triangles()
  if not len(me.vertices):evaluated.to_mesh_clear();continue
  mw=obj.matrix_world;nm=mw.to_3x3().inverted().transposed()
  color=tuple(me.materials[0].diffuse_color[:3]) if len(me.materials) and me.materials[0] else (.5,.5,.5)
  col=[max(0,min(255,round(x*255))) for x in color]
  for vt in me.vertices:
   p=mw@vt.co;no=(nm@vt.normal).normalized()
   v.extend(struct.pack('<hhhbbbBBBBBxx',*[max(-32767,min(32767,round(x*1000))) for x in p],*[max(-127,min(127,round(x*127))) for x in no],*col,145,77))
  for tri in me.loop_triangles:inds.extend([count+x for x in tri.vertices])
  count+=len(me.vertices);evaluated.to_mesh_clear()
 cam=scene.camera
 header=struct.pack('<IIffff',count,len(inds),*cam.location,cam.data.ortho_scale)
 outpath=os.path.join(root,'v4-models',slug+'.mesh.gz');os.makedirs(os.path.dirname(outpath),exist_ok=True)
 with gzip.open(outpath,'wb',compresslevel=7) as stream:stream.write(header);stream.write(v);stream.write(struct.pack('<'+'I'*len(inds),*inds))
 print('MTS_MESH',slug,count,len(inds),flush=True)

for idx,(slug,kind) in enumerate(jobs):
 scene=setup();model(kind,idx)
 scene.render.filepath=os.path.join(out,'mts-v4-'+slug+'.png')
 # Tight, balanced composition, enough margin for responsive placements.
 scene.camera.data.ortho_scale=6.9 if kind in ['helix','ribbon','route','process','links'] else 6.5
 if kind=='helix':
  scene.camera.location=(6,-10,4.6);scene.camera.rotation_euler=(-scene.camera.location).to_track_quat('-Z','Y').to_euler()
 if slug in ['gohighlevel-funnels-crm','crm-business-management','urapra','pos-system']:
  scene.camera.location=(9,-6,5.5);scene.camera.rotation_euler=(-scene.camera.location).to_track_quat('-Z','Y').to_euler()
 export_mesh(slug,scene)
 if not exportonly:bpy.ops.render.render(write_still=True);print('MTS_COMPLETE',slug,flush=True)

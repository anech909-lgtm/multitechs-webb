import bpy, math, os, struct, gzip
from mathutils import Vector
from math import sin,cos,pi
OUT=os.path.dirname(os.path.abspath(__file__))
def reset(name,cam=(6,-8,7),scale=6.8,hero=False):
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=36;s.cycles.use_denoising=False;s.cycles.max_bounces=4
 s.render.resolution_x=1000 if hero else 800;s.render.resolution_y=800 if hero else 500;s.render.resolution_percentage=100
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
 deps=bpy.context.evaluated_depsgraph_get(); vertices=bytearray(); indices=[];offset=0
 for obj in list(s.objects):
  if obj.type not in ('MESH','CURVE','SURFACE','FONT'):continue
  ev=obj.evaluated_get(deps);mesh=ev.to_mesh()
  if not mesh:continue
  mesh.calc_loop_triangles();world=obj.matrix_world;normal=world.to_3x3().inverted().transposed()
  color=obj.data.materials[0].diffuse_color[:3] if len(obj.data.materials) and obj.data.materials[0] else (.5,.5,.5)
  rgb=[round(max(0,min(1,x))*255) for x in color]
  for v in mesh.vertices:
   p=world@v.co;n=(normal@v.normal).normalized()
   vertices.extend(struct.pack('<hhhbbbBBBBBxx',*[max(-32767,min(32767,round(x*1000))) for x in p],*[max(-127,min(127,round(x*127))) for x in n],*rgb,145,77))
  for tri in mesh.loop_triangles:indices.extend([offset+i for i in tri.vertices])
  offset+=len(mesh.vertices);ev.to_mesh_clear()
 with gzip.open(os.path.join(OUT,'mts-v11-'+name+'.mesh.gz'),'wb',compresslevel=7) as f:
  f.write(struct.pack('<IIffff',offset,len(indices),*s.camera.location,s.camera.data.ortho_scale))
  f.write(vertices);f.write(struct.pack('<'+'I'*len(indices),*indices))
 print('MESH',name,offset,len(indices),flush=True)
# Brand mark is rebuilt as a sculptural interlocked routed metal assembly.
s=reset('signature',cam=(3,-5,11),scale=5.6,hero=True)
p1=[(-1.75,-1.65),(-1.75,1.65),(1.18,1.65)]
p2=[(-1.75,-1.65),(1.72,-1.65),(1.72,.65),(.38,.65)]
p3=[(-1.20,-.23),(-1.20,1.04),(.14,1.04),(.14,-.28)]
p4=[(-.66,.65),(-.66,-.96),(1.04,-.96),(1.04,-.16)]
for i,(p,m,z) in enumerate([(p1,cyan,.24),(p2,blue,-.18),(p3,cyan,.52),(p4,blue,.12)]):
 ribbon('Machined monogram body '+str(i),p,.40,.44,z,navy)
 ribbon('Anodised face '+str(i),p,.31,.10,z+.25,m)
 for x,y in [p[-1]]:
  cyl('Terminal collar',(x,y,z+.08),.32,.48,navy);cyl('Terminal surface',(x,y,z+.35),.28,.10,m);cyl('Inset',(x,y,z+.412),.14,.04,silver)
finish(s,'signature')
# Hero 2: an evolving data wave, distinct from the monogram.
s=reset('signal',cam=(4,-7,6),scale=6.9,hero=True)
for j in range(8):
 pts=[(-2.7+5.4*i/100,(j-3.5)*.20,.76*sin(i/100*2.6*pi+j*.30)+.18*cos(i/100*5*pi)) for i in range(101)]
 tube('Continuous optical signal',pts,.069 if j%3==0 else .044,cyan if j%2==0 else silver)
for loc in [(-2.35,-.7,.50),(0.25,0,-.52),(2.45,.5,.55)]:sphere('Signal pickup',loc,.27,blue)
finish(s,'signal')
# Hero 3: engineering/deployment infrastructure, physical network switch.
s=reset('connect',cam=(4,-7,6),scale=6.2,hero=True)
for row,z in enumerate([-.55,.05,.65]):
 box('Routed network module',(0,0,z),(4.1,2.35,.4),navy,.11)
 box('Aluminium face',(0,-1.12,z),(3.9,.13,.32),silver,.05)
 for j in range(7):
  box('Port',(-1.55+j*.48,-1.2,z),(.28,.11,.16),black,.022)
  box('Indicator',(-1.55+j*.48,-1.25,z+.10),(.14,.04,.03),cyan,.01)
 for j in range(3):
  x=-1.4+j*1.4;tube('Fibre cable',rounded([(x,-1.25,z),(x,-1.65,z),(x+.35,-1.85,z+.30),(x+.35,-2.25,z+.43)],.35),.055,cyan if j%2==0 else blue)
finish(s,'connect')

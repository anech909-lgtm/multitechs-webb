import bpy, math, os
from mathutils import Vector
from math import pi
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.samples=56;scene.cycles.use_denoising=False;scene.cycles.max_bounces=4;scene.cycles.diffuse_bounces=2;scene.cycles.glossy_bounces=2
scene.render.resolution_x=1100;scene.render.resolution_y=940;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.film_transparent=True
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.12,.17,.24,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.5
scene.view_settings.view_transform='AgX'
def mat(name,color,m=.0,r=.35,em=0):
 a=bpy.data.materials.new(name);a.diffuse_color=(*color,1);a.use_nodes=True;p=a.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Metallic'].default_value=m;p.inputs['Roughness'].default_value=r
 if em:p.inputs['Emission Color'].default_value=(*color,1);p.inputs['Emission Strength'].default_value=em
 return a
graphite=mat('Graphite composite',(.022,.036,.052),.45,.28)
pcb=mat('Deep blue laminated PCB',(.017,.075,.15),.35,.34)
silver=mat('Brushed nickel',(.55,.64,.73),.87,.3)
darkmetal=mat('Gunmetal heat sink',(.08,.13,.19),.87,.25)
gold=mat('Copper trace',(.64,.32,.105),.72,.29)
cyan=mat('Signal cyan',(.015,.62,.78),.48,.25,1.35)
blue=mat('Blue anodized aluminium',(.018,.19,.48),.74,.23)
black=mat('Semiconductor black',(.016,.025,.032),.22,.3)
def box(name,loc,dim,m,bevel=.035):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);a=bpy.context.object;a.name=name;a.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);a.data.materials.append(m)
 if bevel:
  v=a.modifiers.new('Machined edges','BEVEL');v.width=bevel;v.segments=3;v=a.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
 return a
def line(name,pts,r,m):
 curve=bpy.data.curves.new(name,'CURVE');curve.dimensions='3D';curve.resolution_u=1;curve.bevel_depth=r;curve.bevel_resolution=3;s=curve.splines.new('POLY');s.points.add(len(pts)-1)
 for p,v in zip(s.points,pts):p.co=(*v,1)
 ob=bpy.data.objects.new(name,curve);bpy.context.collection.objects.link(ob);ob.data.materials.append(m);return ob
def cylinder(name,loc,r,depth,m):
 bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=r,depth=depth,location=loc);a=bpy.context.object;a.name=name;a.data.materials.append(m);be=a.modifiers.new('Beveled edges','BEVEL');be.width=.015;be.segments=3;return a
# An exploded engineered assembly; not an abstract sculpture.
box('Lower metal carrier',(0,0,-1.33),(4.65,3.8,.18),darkmetal,.10)
box('Printed circuit assembly',(0,0,-.91),(4.42,3.56,.18),pcb,.07)
for x in [-1.91,1.91]:
 for y in [-1.48,1.48]:
  cylinder('Nickel mounting boss',(x,y,-.77),.14,.10,silver);cylinder('Recessed screw',(x,y,-.69),.077,.06,graphite)
# Traces with 45 degree routing, real chips and passive components.
for sy in [-1,1]:
 for sx in [-1,1]:
  for i in range(7):
   a=.50+i*.105;b=.64+i*.115
   line('Gold routed signal',[(sx*a,sy*.53,-.807),(sx*a,sy*b,-.807),(sx*(a+.24),sy*(b+.24),-.807),(sx*1.77,sy*(b+.24),-.807)],.018,gold if i%3 else cyan)
  for i in range(3):
   box('Passive component',(sx*(1.44+i*.16),sy*.44,-.71),(.10,.22,.12),black,.018)
   box('Terminal',(sx*(1.44+i*.16),sy*.57,-.69),(.1,.04,.10),silver,.008)
 for k in range(12):
  box('I/O edge connector',(-1.54+k*.28,sy*1.72,-.79),(.14,.18,.045),gold,.009)
box('Central substrate',(0,0,-.61),(2.16,1.92,.17),darkmetal,.08)
box('Processor socket',(0,0,-.39),(1.65,1.52,.21),silver,.047)
for k in range(12):
 for sy in [-1,1]:box('Socket pin',(-.70+k*.127,sy*.83,-.38),(.045,.12,.08),gold,.009)
# Floating upper substrate and compute die
box('Interposer',(0,0,.05),(3.1,2.5,.17),blue,.065)
box('Chip substrate',(0,0,.24),(2.27,1.98,.18),graphite,.05)
for j in range(3):
 for i in range(4):
  x=-.63+i*.42;y=-.49+j*.48
  box('Chiplet',(x,y,.40),(.32,.35,.14),silver if (i+j)%3 else blue,.025)
  line('Chiplet neon border',[(x-.12,y-.105,.475),(x+.12,y-.105,.475),(x+.12,y+.105,.475)],.017,cyan)
# Top lid separated, edge-fin structure, etched circuit logo motif
box('Heat-spreader lid',(0,0,1.07),(2.7,2.35,.30),darkmetal,.095)
box('Machined aluminium inset',(0,0,1.25),(2.23,1.88,.09),graphite,.06)
for i in range(6):
 x=-1.08+i*.43
 box('Heat sink ridge',(x,1.01,1.275),(.16,.34,.15),silver,.025)
 box('Heat sink ridge',(x,-1.01,1.275),(.16,.34,.15),silver,.025)
# Two interlocking MTS-like circuit paths on the heatspreader instead of any fake text.
z=1.31
pts=[(-.87,-.58,z),(-.87,.57,z),(.48,.57,z),(.48,.20,z)]
line('Cyan engraved circuit',pts,.048,cyan)
pts=[(-.52,-.35,z),(-.52,.20,z),(.03,.20,z),(.03,-.37,z),(.81,-.37,z),(.81,.54,z)]
line('Blue engraved circuit',pts,.045,blue)
for x,y,m in [(.48,.20,cyan),(.81,.54,blue),(-.87,-.58,cyan)]:cylinder('Circuit node',(x,y,z),.079,.03,m)
# Side connectors and fine cylindrical standoffs between layers.
for x in [-1.28,1.28]:
 for y in [-.95,.95]:
  cylinder('Layer alignment guide',(x,y,-.22),.042,.58,silver)
for x in [-1.54,1.54]:
 box('Connector housing',(x,0,-.68),(.25,.62,.25),graphite,.035)
 for k in range(4):box('Connector contact',(x,.22-k*.14,-.56),(.1,.06,.045),gold,.008)
# Studio lighting with hard-edged detail and cool rim.
def light(name,pos,p,size,col):
 bpy.ops.object.light_add(type='AREA',location=pos);l=bpy.context.object;l.name=name;l.data.energy=p;l.data.shape='DISK';l.data.size=size;l.data.color=col;l.rotation_euler=(-l.location).to_track_quat('-Z','Y').to_euler()
light('Softbox',(-5,-5,8),1550,5.5,(.88,.96,1));light('Rear rim',(5,3,6),1800,4,(.38,.73,1));light('Warm accent',(3,-4,3),950,3,(1,.77,.48));light('Front edge',(-4,0,2),800,3,(.23,.62,1))
bpy.ops.object.camera_add(location=(6,-8.4,6.4));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,-.05))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=6.9;scene.camera=cam
scene.render.filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)),'mts-v6-core.png');bpy.ops.render.render(write_still=True)

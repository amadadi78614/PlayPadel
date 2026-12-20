"""Original rotation-only ready pose, authored via Blender's mathutils.
Usage: blender -b -t 1 --python tools/blender-court-ready.py -- web/models
No root motion; retains existing rig and racket grip, not a mocap claim.
"""
import json, math, struct, sys
from pathlib import Path
from mathutils import Vector, Quaternion
root=Path(sys.argv[sys.argv.index('--')+1])
source=root/'a_idle.glb'
raw=source.read_bytes(); n=struct.unpack_from('<I',raw,12)[0]
doc=json.loads(raw[20:20+n]); bin_data=raw[28+n:]
nodes=doc['nodes']; parents={child:i for i,node in enumerate(nodes) for child in node.get('children',[])}
byname={node.get('name','').replace(':',''):i for i,node in enumerate(nodes)}
def quat(q): return Quaternion((q[3],q[0],q[1],q[2])).normalized()
def seq(q): return [q.x,q.y,q.z,q.w]
rest=[quat(o.get('rotation',[0,0,0,1])) for o in nodes]
offsets=[Vector(o.get('translation',[0,0,0])) for o in nodes]
def accessor(index):
 a=doc['accessors'][index];v=doc['bufferViews'][a['bufferView']]
 return (v.get('byteOffset',0)+a.get('byteOffset',0),a['count'])
pose=[q.copy() for q in rest]
for ch in doc['animations'][0]['channels']:
 if ch['target']['path']!='rotation':continue
 off,_=accessor(doc['animations'][0]['samplers'][ch['sampler']]['output'])
 pose[ch['target']['node']]=quat(struct.unpack_from('<4f',bin_data,off))
def world(i,qs):
 parent=parents.get(i)
 if parent is None:return offsets[i].copy(),qs[i].copy()
 pos,rot=world(parent,qs);return pos+rot@offsets[i],rot@qs[i]
def aim(qs,i,child,goal):
 p,rot=world(parents[i],qs);loc=p+rot@offsets[i]
 a=rot.inverted()@(goal-loc); b=qs[i]@offsets[child]
 qs[i]=(b.normalized().rotation_difference(a.normalized())@qs[i]).normalized()
def ik(qs,side,goal,orientation):
 h,k,f=[byname['mixamorig'+side+n] for n in ['UpLeg','Leg','Foot']]
 H,_=world(h,qs); u=offsets[k].length;l=offsets[f].length;d=goal-H;dist=min(u+l-.002,max(abs(u-l)+.002,d.length));direction=d.normalized();goal=H+direction*dist
 pole=Vector((.12 if side=='Left' else -.12,0,1));pole=(pole-direction*pole.dot(direction)).normalized()
 along=(u*u-l*l+dist*dist)/(2*dist); knee=H+direction*along+pole*math.sqrt(max(0,u*u-along*along))
 aim(qs,h,k,knee);aim(qs,k,f,goal)
 qs[f]=(world(k,qs)[1].inverted()@orientation).normalized()
 return (world(f,qs)[0]-goal).length
# 1.8 m avatar scale for the source skeleton; design in metres, then convert.
scale=.47617
# Exact rest foot orientations keep the shoe soles flat, not tiptoe.
feet={s:world(byname['mixamorig'+s+'Foot'],rest)[1] for s in ['Left','Right']}
# Preserve the owner's existing familiar racket guard; subtle breathing only,
# with no swaying of the hips or lateral wandering of the feet.
count=37; duration=1.2; samples=[]
for frame in range(count):
 u=frame/(count-1); qs=[q.copy() for q in pose]
 for name in ['Spine','Spine1','Spine2']:
  i=byname['mixamorig'+name]; qs[i]=(qs[i]@Quaternion((1,0,0),math.radians(1.0*math.sin(2*math.pi*u)/3))).normalized()
 for side,sign in [('Left',1),('Right',-1)]:
  # Moderate open stance, slight stagger. Original stance measured up to .60m wide
  # with shifting feet; here the support width is fixed at .49m.
  target=Vector((sign*.245,.168,.045 if sign>0 else .005))/scale
  ik(qs,side,target,feet[side])
 samples.append(qs)
# Export animation-only GLB with all rotation tracks. Node hierarchy is unchanged.
out={k:doc[k] for k in ['scene','scenes','nodes'] if k in doc}
out['asset']={'version':'2.0','generator':'PlayPadel original court ready pose / Blender mathutils'}
out['accessors']=[];out['bufferViews']=[]; payload=bytearray()
def add(data,typ,n,low=None,high=None):
 off=len(payload);payload.extend(data);v=len(out['bufferViews']);out['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':len(data)})
 a={'bufferView':v,'componentType':5126,'count':n,'type':typ}
 if low is not None:a.update(min=low,max=high)
 i=len(out['accessors']);out['accessors'].append(a);return i
times=add(struct.pack('<'+'f'*count,*[duration*i/(count-1) for i in range(count)]),'SCALAR',count,[0],[duration])
anim={'name':'ready_athletic','channels':[],'samplers':[]}
for i,node in enumerate(nodes):
 if not node.get('name','').startswith('mixamorig'):continue
 vals=[]; prev=None
 for qs in samples:
  q=qs[i].copy()
  if prev is not None and q.dot(prev)<0:q.negate()
  vals.extend(seq(q));prev=q
 idx=add(struct.pack('<'+'f'*len(vals),*vals),'VEC4',count)
 anim['channels'].append({'sampler':len(anim['samplers']),'target':{'node':i,'path':'rotation'}})
 anim['samplers'].append({'input':times,'output':idx,'interpolation':'LINEAR'})
out['animations']=[anim];out['buffers']=[{'byteLength':len(payload)}]
j=json.dumps(out,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
blob=struct.pack('<III',0x46546c67,2,28+len(j)+len(payload))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(payload),0x004e4942)+payload
(root/'a_ready_athletic.glb').write_bytes(blob)
print('Created original Blender-authored',len(blob),'bytes,',len(anim['channels']),'rotation channels')

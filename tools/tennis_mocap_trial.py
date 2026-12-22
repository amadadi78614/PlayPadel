#!/usr/bin/env python3
"""Offline capture-to-PlayPadel animation-only GLB trial (not enabled in gameplay).
Requires numpy and scipy. Input: original unmodified BVH files fetched from the
Tennis-MoCap repository. See web/models/tennis-mocap/ATTRIBUTION.md.
"""
import argparse, hashlib, json, struct
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation as R, Slerp

ROOT = Path(__file__).resolve().parents[1]
REPO = 'https://github.com/jdpulgarin/Tennis-MoCap'
# Capture window bounds in ORIGINAL 100 Hz sample indices; contact candidate is
# wrist-speed peak, NOT a measured ball/racket impact.
TAKES = {
    'fore': ('lvargas_Derecha_4seg.bvh','1296f406b5b623d919624496420cbb92a5962fda',184,364,274),
    'back': ('jgacosta_Reves.bvh','829b950d7c03cf89c8d3ccd87d5c499d2c15a7de',153,333,243),
    'smash': ('jgacosta_Remate.bvh','a95f3c13d1384033d2e5863f5b214ad18c2d0784',627,807,717),
    'forevolley': ('jgacosta_VDerecha.bvh','b98df2e22dd9ba6c06b2afdf610c5f0920c3670d',184,364,274),
    'backvolley': ('jgacosta_VReves.bvh','4aef0665323b4c2712f073e0e8a24ff16659c49f',503,683,593),
}

def parse_bvh(raw):
    tokens=raw.decode('ascii').split(); i=0; joints=[]; stack=[]
    while tokens[i]!='MOTION':
        t=tokens[i]
        if t in ('ROOT','JOINT','End'):
            joints.append({'name':tokens[i+1] if t!='End' else None,'parent':stack[-1] if stack else -1});i+=2;continue
        if t=='{':stack.append(len(joints)-1)
        elif t=='}':stack.pop()
        elif t=='OFFSET':joints[-1]['off']=np.array(list(map(float,tokens[i+1:i+4])));i+=4;continue
        elif t=='CHANNELS':
            n=int(tokens[i+1]);joints[-1]['ch']=tokens[i+2:i+2+n];i+=2+n;continue
        i+=1
    n=int(tokens[i+2]);dt=float(tokens[i+5]);v=np.array(list(map(float,tokens[i+6:]))).reshape(-1,sum(len(j.get('ch',[])) for j in joints))
    if len(v)!=n:
        # The exact forehand file has one trailing frame beyond its declared count.
        assert len(v)==n+1, (len(v),n)
        print('Source header mismatch:',n,'declared,',len(v),'actual; discard trailing frame')
        v=v[:n]
    c=0; G=[]; P=[]
    for j in joints:
        ch=j.get('ch',[]);pos=np.tile(j['off'],(n,1));r=R.identity(n)
        if ch:
            cols=v[:,c:c+len(ch)];c+=len(ch);rc=[(a[0],cols[:,k]) for k,a in enumerate(ch) if a.endswith('rotation')]
            if rc:r=R.from_euler(''.join(a for a,_ in rc),np.stack([x for _,x in rc],1),degrees=True)
            for k,a in enumerate(ch):
                if a.endswith('position'):pos[:, 'XYZ'.index(a[0])]=cols[:,k]
        p=j['parent'];G.append(r if p<0 else G[p]*r);P.append(pos if p<0 else P[p]+G[p].apply(pos))
    return joints,G,np.stack(P,axis=1),dt

def unit(v):return v/np.linalg.norm(v)
def align(a,b):
    a,b=unit(a),unit(b); cross=np.cross(a,b); s=np.linalg.norm(cross); c=np.clip(a@b,-1,1)
    if s<1e-9:
        if c>0:return R.identity()
        axis=unit(np.cross(a,[1,0,0] if abs(a[0])<.9 else [0,1,0]));return R.from_rotvec(axis*np.pi)
    return R.from_rotvec(cross/s*np.arctan2(s,c))

def load_template(path):
    b=path.read_bytes();length=struct.unpack_from('<I',b,12)[0]
    nodes=json.loads(b[20:20+length])['nodes']
    # Use only rig hierarchy/rest TRS, not old animation, meshes or textures.
    nodes=[{k:v for k,v in n.items() if k in ['name','children','rotation','translation','scale']} for n in nodes]
    names=[n['name'].replace('mixamorig:','') for n in nodes]; parents=[-1]*len(nodes)
    for k,n in enumerate(nodes):
        for child in n.get('children',[]):parents[child]=k
    rest=[R.from_quat(n.get('rotation',[0,0,0,1])) for n in nodes];glob=[]
    for k,r in enumerate(rest):glob.append(r if parents[k]<0 else glob[parents[k]]*r)
    return nodes,names,parents,rest,glob

def export_glb(out,nodes,parents,name,times,local,meta):
    views=[];access=[];chunks=[];offset=0
    def add(a,typ):
        nonlocal offset
        a=np.asarray(a,dtype='<f4');b=a.tobytes()
        views.append({'buffer':0,'byteOffset':offset,'byteLength':len(b)})
        d={'bufferView':len(views)-1,'componentType':5126,'count':len(a),'type':typ}
        if typ=='SCALAR':d.update(min=[float(a.min())],max=[float(a.max())])
        access.append(d);chunks.append(b);offset+=len(b);return len(access)-1
    it=add(times,'SCALAR');channels=[];samplers=[]
    for k,r in local.items():
        if parents[k]<0:continue
        q=r.as_quat()
        for f in range(1,len(q)):
            if q[f]@q[f-1]<0:q[f]*=-1
        samplers.append({'input':it,'output':add(q,'VEC4'),'interpolation':'LINEAR'})
        channels.append({'sampler':len(samplers)-1,'target':{'node':k,'path':'rotation'}})
    gltf={'asset':{'version':'2.0','generator':'PlayPadel Tennis-MoCap trial','copyright':'Motion: Tennis-MoCap authors, CC BY-SA 3.0; retargeted by PlayPadel.'},
          'nodes':nodes,'scenes':[{'nodes':[i for i,p in enumerate(parents) if p<0]}],'scene':0,
          'animations':[{'name':name,'channels':channels,'samplers':samplers,'extras':meta}],
          'accessors':access,'bufferViews':views,'buffers':[{'byteLength':offset}]}
    jb=json.dumps(gltf,separators=(',',':')).encode();jb+=b' '*((-len(jb))%4);bb=b''.join(chunks)
    out.write_bytes(struct.pack('<III',0x46546c67,2,28+len(jb)+len(bb))+struct.pack('<I4s',len(jb),b'JSON')+jb+struct.pack('<I4s',len(bb),b'BIN\x00')+bb)

def convert(key,src,out,template):
    filename,sha,start,end,peak=TAKES[key];raw=src.read_bytes()
    assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==sha, 'BVH checksum mismatch'
    joints,G,P,dt=parse_bvh(raw);assert abs(dt-.01)<1e-8
    ix={j['name']:k for k,j in enumerate(joints) if j['name']}
    nodes,names,parents,rest,glob=load_template(template);ti={n:i for i,n in enumerate(names)}
    # Keep capture at original duration, sample for game at 60 Hz.
    n=round((end-start)*dt*60)+1; times=np.linspace(0,(end-start)*dt,n); source_times=np.arange(len(P))*dt; st=times+start*dt
    srcrot={name:Slerp(source_times,G[k])(st) for name,k in ix.items()}
    # Source rest basis: +Y up, +Z forward, -X right; no mirror or arbitrary root heading.
    # Map source anatomical segments to Mixamo bones, aligning segment directions
    # in the rest pose before applying the measured global rotations.
    mapping={'Hips':'Hips','Spine2':'Chest','Neck':'Neck','Head':'Head'}
    segments={}
    for side in ['Left','Right']:
        for target,source,childtarget,childsource in [
            ('Shoulder','Collar','Arm','Shoulder'),('Arm','Shoulder','ForeArm','Elbow'),
            ('ForeArm','Elbow','Hand','Wrist'),('UpLeg','Hip','Leg','Knee'),
            ('Leg','Knee','Foot','Ankle')]:
            t=side+target;s=side+source;mapping[t]=s;segments[t]=(side+childtarget,side+childsource)
        mapping[side+'Hand']=side+'Wrist';mapping[side+'Foot']=side+'Ankle'
    desired={};local={};global_r={};direction_error=[]
    pelvis=srcrot['Hips'];chest=srcrot['Chest'];delta=(pelvis.inv()*chest).as_rotvec()
    desired['Spine']=pelvis*R.from_rotvec(delta*.32)*glob[ti['Spine']]
    desired['Spine1']=pelvis*R.from_rotvec(delta*.65)*glob[ti['Spine1']]
    for t,s in mapping.items():
        k=ti[t];basis=glob[k]
        if t in segments:
            childtarget,childsource=segments[t]; child=ti[childtarget]
            target_dir=basis.apply(nodes[child]['translation']);source_dir=joints[ix[childsource]]['off']
            basis=align(target_dir,source_dir)*basis
            direction_error.append(float(np.max(np.linalg.norm(srcrot[s].apply(unit(source_dir))-(srcrot[s]*basis).apply(unit(np.array(nodes[child]['translation']))),axis=1))))
        elif t.endswith('Hand'):
            # BVH end-site is the only measured hand axis. Roll and racket grip
            # cannot be verified from this dataset; this is a visual trial only.
            direction=basis.apply([0,1,0]);endsite=next(j['off'] for j in joints if j['parent']==ix[s] and j['name'] is None)
            basis=align(direction,endsite)*basis
        desired[t]=srcrot[s]*basis
    for k,nm in enumerate(names):
        p=parents[k];parent=global_r[p] if p>=0 else R.identity(n)
        if nm in desired:global_r[k]=desired[nm];local[k]=parent.inv()*global_r[k]
        else:
            r=rest[k]
            # No captured fingers. Leave neutral rest fingers, not unrelated animation.
            local[k]=R.from_quat(np.tile(r.as_quat(),(n,1)));global_r[k]=parent*local[k]
    assert max(direction_error)<1e-6
    meta={'source':REPO+'/blob/main/data/'+filename,'gitBlob':sha,'sourceFrameRate':100,'startFrame':start,'endFrame':end,'wristPeakFrame':peak,'wristPeakSeconds':(peak-start)*dt,'contactVerified':False,'rootTranslation':'removed','license':'CC BY-SA 3.0','captureKind':key,'changes':'trimmed; resampled 60Hz; joint-aligned retarget; no translation; neutral finger pose'}
    export_glb(out,nodes,parents,'tennis_'+key,times,local,meta)
    print(key, 'frames',n,'duration',round(times[-1],2),'bytes',out.stat().st_size,'segment direction max error',round(max(direction_error),8))
    return meta

def main():
    p=argparse.ArgumentParser();p.add_argument('--input',type=Path,required=True);p.add_argument('--output',type=Path,default=ROOT/'web/models/tennis-mocap');args=p.parse_args();args.output.mkdir(parents=True,exist_ok=True)
    metadata={}
    for key,(filename,*_) in TAKES.items():metadata[key]=convert(key,args.input/filename,args.output/('a_'+key+'.glb'),ROOT/'web/models/a_fore.glb')
    (args.output/'manifest.json').write_text(json.dumps(metadata,indent=2)+'\n')
if __name__=='__main__':main()

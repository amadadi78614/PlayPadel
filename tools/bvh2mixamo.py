# Retarget a CMU BVH clip onto PlayPadel's Mixamo rig and write an animation-only GLB in the same layout
# as web/models/a_*.glb (node hierarchy + one animation). Rotation-offset retarget (both rest poses are T-poses),
# in place (horizontal root motion removed), facing +Z, fingers held from a reference clip (racket grip).
import sys, json, struct, numpy as np
from scipy.spatial.transform import Rotation as Rot, Slerp

def parse_bvh(path):
    toks = open(path).read().split(); i = 0; joints = []; stack = []
    while toks[i] != 'MOTION':
        t = toks[i]
        if t in ('ROOT', 'JOINT'):
            j = {'name': toks[i+1], 'parent': stack[-1] if stack else -1}; joints.append(j); i += 2; continue
        if t == 'End': j = {'name': None, 'parent': stack[-1], 'end': True}; joints.append(j); i += 2; continue
        if t == '{': stack.append(len(joints)-1); i += 1; continue
        if t == '}': stack.pop(); i += 1; continue
        if t == 'OFFSET': joints[-1]['off'] = np.array(list(map(float, toks[i+1:i+4]))); i += 4; continue
        if t == 'CHANNELS': n = int(toks[i+1]); joints[-1]['ch'] = toks[i+2:i+2+n]; i += 2+n; continue
        i += 1
    n = int(toks[i+2]); dt = float(toks[i+5]); vals = np.array(list(map(float, toks[i+6:])))
    nch = sum(len(j.get('ch', [])) for j in joints); data = vals.reshape(n, nch)
    return joints, data, dt

def fk(joints, data):
    F = data.shape[0]; J = len(joints); R = [None]*J; P = np.zeros((F, J, 3)); c = 0
    for k, j in enumerate(joints):
        ch = j.get('ch', []); pos = np.tile(j['off'], (F, 1)); rot = Rot.identity(F)
        if ch:
            cols = data[:, c:c+len(ch)]; c += len(ch)
            rc = [(a[0], cols[:, m]) for m, a in enumerate(ch) if a.endswith('rotation')]
            if rc: rot = Rot.from_euler(''.join(a for a, _ in rc).upper(), np.stack([v for _, v in rc], 1), degrees=True)
            for m, a in enumerate(ch):
                if a.endswith('position'): pos[:, 'XYZ'.index(a[0])] = cols[:, m]
        p = j['parent']
        if p < 0: R[k] = rot; P[:, k] = pos
        else: R[k] = R[p] * rot; P[:, k] = P[:, p] + R[p].apply(pos)
    return R, P

def read_glb(path):
    b = open(path, 'rb').read(); L = struct.unpack_from('<I', b, 12)[0]; j = json.loads(b[20:20+L]); bin_ = b[20+L+8:]
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; n = {'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']]
        return np.frombuffer(bin_, '<f4', a['count']*n, v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'], n) if n > 1 else np.frombuffer(bin_, '<f4', a['count'], v.get('byteOffset',0)+a.get('byteOffset',0))
    return j, acc

import os
KEEP_ARMS = os.environ.get('ARMS', 'keep') == 'keep'
LOOP = True
MAP = {'Hips':'Hips','LowerBack':'Spine','Spine':'Spine1','Spine1':'Spine2','Neck':'Neck','Head':'Head',
       'LeftShoulder':'LeftShoulder','LeftArm':'LeftArm','LeftForeArm':'LeftForeArm','LeftHand':'LeftHand',
       'RightShoulder':'RightShoulder','RightArm':'RightArm','RightForeArm':'RightForeArm','RightHand':'RightHand',
       'LeftUpLeg':'LeftUpLeg','LeftLeg':'LeftLeg','LeftFoot':'LeftFoot','LeftToeBase':'LeftToeBase',
       'RightUpLeg':'RightUpLeg','RightLeg':'RightLeg','RightFoot':'RightFoot','RightToeBase':'RightToeBase'}

def convert(bvh, ref_glb, grip_glb, out, start, end, fps=30, mirror=False):
    joints, data, dt = parse_bvh(bvh); idx = {j['name']: k for k, j in enumerate(joints) if j['name']}
    f0, f1 = int(start/dt), min(int(end/dt), data.shape[0]); step = max(1, round(1/(fps*dt)))
    data = data[f0:f1:step]; F = data.shape[0]
    R, P = fk(joints, data)
    if LOOP:
        legs = [idx[n] for n in ('LeftUpLeg','LeftLeg','LeftFoot','RightUpLeg','RightLeg','RightFoot')]
        V = np.concatenate([P[:, k] - P[:, idx['Hips']] for k in legs], 1); best = (1e9, 0, F)
        for i in range(0, F):
            for j in range(i + int(.6*fps), min(F, i + int(1.6*fps))):
                d = np.linalg.norm(V[i] - V[j]); best = min(best, (d, i, j))
        _, a, b_ = best; data = data[a:b_+1]; F = data.shape[0]; R, P = fk(joints, data)
    # rest (zero rotation) globals of the source are identity: CMU zero pose is a T-pose
    # face +Z: average yaw of the pelvis' forward direction
    lr = P[:, idx['LeftUpLeg']] - P[:, idx['RightUpLeg']]; fwd = np.cross(lr, [0, 1, 0]) * -1
    yaw = np.arctan2(fwd[:, 0], fwd[:, 2]); ym = np.arctan2(np.sin(yaw).mean(), np.cos(yaw).mean())
    Y = Rot.from_euler('y', np.pi - ym)
    # target rig
    gj, acc = read_glb(ref_glb); nodes = gj['nodes']; name = [n['name'].replace('mixamorig:', '') for n in nodes]
    par = [-1]*len(nodes)
    for k, n in enumerate(nodes):
        for c in n.get('children', []): par[c] = k
    restL = [Rot.from_quat(n.get('rotation', [0,0,0,1])) for n in nodes]; restT = [np.array(n.get('translation', [0,0,0]), float) for n in nodes]
    restG = [None]*len(nodes); posG = [None]*len(nodes)
    for k in range(len(nodes)):
        p = par[k]
        if p < 0: restG[k] = restL[k]; posG[k] = restT[k]
        else: restG[k] = restG[p] * restL[k]; posG[k] = posG[p] + restG[p].apply(restT[k])
    # finger grip from a reference clip's first frame
    gg, gacc = read_glb(grip_glb); grip = {}
    for ch in gg['animations'][0]['channels']:
        nm = gg['nodes'][ch['target']['node']]['name'].replace('mixamorig:', '')
        if ch['target']['path'] == 'rotation' and ('Hand' in nm and nm not in ('LeftHand', 'RightHand')):
            grip[nm] = gacc(gg['animations'][0]['samplers'][ch['sampler']]['output'])[0]
    hipsT = name.index('Hips'); tgtHipY = posG[hipsT][1]
    srcHipY = -min(P[0, idx[n], 1] - P[0, idx['Hips'], 1] for n in ('LeftToeBase', 'RightToeBase')) + 0.0
    sc = tgtHipY / max(srcHipY, 1e-6)
    inv = {v: k for k, v in MAP.items()}
    G = {}  # target globals per node: Rot(F)
    out_rot = {}; hips_t = None
    for k in range(len(nodes)):
        nm = name[k]; p = par[k]
        if nm in inv and not (nm in grip):
            Gs = Y * R[idx[inv[nm]]]
            G[k] = Gs * restG[k]                                   # offset retarget: src_global * inv(src_rest=I) * tgt_rest
        else:
            loc = Rot.from_quat(np.tile(grip.get(nm, restL[k].as_quat()), (F, 1)))
            G[k] = (G[p] if p >= 0 and p in G else Rot.from_quat(np.tile(restG[p].as_quat() if p >= 0 else [0,0,0,1], (F,1)))) * loc
        if p >= 0 and p in G: L = G[p].inv() * G[k]
        elif p >= 0: L = restG[p].inv() * G[k]
        else: L = G[k]
        out_rot[k] = L
    hp = Y.apply(P[:, idx['Hips']]); hp[:, [0, 2]] -= hp[:, [0, 2]].mean(0) if True else 0
    hp[:, [0, 2]] = 0                                             # in place: the game moves the player
    hp[:, 1] = hp[:, 1] - srcHipY
    hips_t = np.stack([np.zeros(F), tgtHipY + hp[:, 1] * sc, np.zeros(F)], 1)
    # write GLB: same nodes (rest TRS), one animation
    times = (np.arange(F) / fps).astype('<f4'); blobs = []; accessors = []; views = []; off = 0
    def add(arr, typ):
        nonlocal off
        a = np.ascontiguousarray(arr, '<f4'); by = a.tobytes(); views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(by)})
        acc_ = {'bufferView': len(views)-1, 'componentType': 5126, 'count': a.shape[0], 'type': typ}
        if typ == 'SCALAR': acc_['min'] = [float(a.min())]; acc_['max'] = [float(a.max())]
        accessors.append(acc_); blobs.append(by); off += len(by); pad = (-off) % 4; blobs.append(b'\0'*pad); off += pad
        return len(accessors)-1
    ti = add(times, 'SCALAR'); chans = []; samps = []
    samps.append({'input': ti, 'output': add(hips_t, 'VEC3'), 'interpolation': 'LINEAR'}); chans.append({'sampler': 0, 'target': {'node': hipsT, 'path': 'translation'}})
    for k, L in out_rot.items():
        if name[k] == 'RootNode': continue
        q = L.as_quat()
        for f in range(1, F):                                       # keep quaternion signs continuous
            if np.dot(q[f], q[f-1]) < 0: q[f] = -q[f]
        samps.append({'input': ti, 'output': add(q, 'VEC4'), 'interpolation': 'LINEAR'}); chans.append({'sampler': len(samps)-1, 'target': {'node': k, 'path': 'rotation'}})
    js = {'asset': {'version': '2.0', 'generator': 'cmu-bvh2mixamo (CMU Graphics Lab Motion Capture Database, mocap.cs.cmu.edu)'},
          'nodes': nodes, 'scenes': [{'nodes': [0]}], 'scene': 0, 'animations': [{'name': 'cmu', 'channels': chans, 'samplers': samps}],
          'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': off}]}
    jb = json.dumps(js, separators=(',', ':')).encode(); jb += b' ' * ((-len(jb)) % 4); bin_ = b''.join(blobs)
    with open(out, 'wb') as fh:
        fh.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(jb) + 8 + len(bin_)))
        fh.write(struct.pack('<II', len(jb), 0x4E4F534A) + jb + struct.pack('<II', len(bin_), 0x004E4942) + bin_)
    return F, sc

if __name__ == '__main__':
    bvh, out, s, e = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
    ref = sys.argv[5] if len(sys.argv) > 5 else '/home/claude/audit/pp/web/models/a_side.glb'
    print(convert(bvh, '/home/claude/audit/pp/web/models/a_side.glb', ref, out, s, e))

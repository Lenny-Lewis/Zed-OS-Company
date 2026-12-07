"""OBJ tree -> GLB with named parts: branches, garland (alpha-masked), star, ornaments, presents, trunk.

Usage: unzip "Christmas Tree Set - Hand Painted.zip" into ./m-tree, then
    python3 tools/build-festive-tree.py festive-tree.raw.glb
    npx @gltf-transform/cli optimize festive-tree.raw.glb public/models/festive-tree/festive-tree.glb \
        --compress meshopt --texture-compress webp --texture-size 1024
Needs Pillow. The OBJ ships without its .mtl, so parts are told apart by UV region and height.
The colour texture is missing too, so gifts, baubles and branches get vertex colours (COLOR_0):
one colour per UV region for gifts and baubles, a height gradient for the pine.
"""
import json, struct, io, math, sys, collections
from PIL import Image
SRC='m-tree/model_0.obj'; TEX='m-tree/christmas.tga.png'; OUT=sys.argv[1]
V=[];T=[];N=[];F=[]
for line in open(SRC):
    if line.startswith('v '): V.append(tuple(map(float,line.split()[1:4])))
    elif line.startswith('vt '): T.append(tuple(map(float,line.split()[1:3])))
    elif line.startswith('vn '): N.append(tuple(map(float,line.split()[1:4])))
    elif line.startswith('f '): F.append([tuple(int(x) for x in p.split('/')) for p in line.split()[1:]])

# Trunk axis: centre of the star's footprint in x/z
def cen(f,k,j): return sum((V if k=='v' else T)[p[0 if k=='v' else 1]-1][j] for p in f)/3
CROP=(0.155,0.565,0.505,1.0)  # u0,v0,u1,v1 of the branch/garland block
def classify(f):
    u=cen(f,'t',0); v=cen(f,'t',1); y=cen(f,'v',1)
    if u<0.11 and v>0.88: return 'star'
    if CROP[0]<=u<=CROP[2] and v>=CROP[1]:
        return 'branches' if v>0.79 else 'garland'
    return 'solid'
cls=[classify(f) for f in F]
star=[f for f,c in zip(F,cls) if c=='star']
ax=sum(cen(f,'v',0) for f in star)/len(star); az=sum(cen(f,'v',2) for f in star)/len(star)
print('axis',round(ax),round(az))
# split solid faces by UV cell: an object's faces share UV islands. Train on faces that are clearly
# low (presents) or clearly high (ornaments), then let ambiguous heights follow their cell's majority.
G=64
def cell(f): return (int(cen(f,'t',0)*G), int(cen(f,'t',1)*G))
votes=collections.defaultdict(collections.Counter)
for i,c in enumerate(cls):
    if c!='solid': continue
    y=cen(F[i],'v',1)
    if y<70: votes[cell(F[i])]['presents']+=1
    elif y>200: votes[cell(F[i])]['ornaments']+=1
for i,c in enumerate(cls):
    if c!='solid': continue
    f=F[i]; y=cen(f,'v',1); r=math.hypot(cen(f,'v',0)-ax, cen(f,'v',2)-az)
    if r<30 and y>60: cls[i]='trunk'; continue
    if y<70: cls[i]='presents'; continue
    if y>130: cls[i]='ornaments'; continue
    v=votes.get(cell(f))
    cls[i]=v.most_common(1)[0][0] if v else ('presents' if y<120 else 'ornaments')
print(collections.Counter(cls))

# Vertex colours. The colour texture didn't ship, so colour comes from where each face sits in the
# texture: the artist painted each gift's paper and ribbon in their own region, so a coarse UV grid
# gives one colour per wrapping and a different one for its ribbon.
def lin(c): return c/12.92 if c<=0.04045 else ((c+0.055)/1.055)**2.4
def hexc(h): return tuple(lin(int(h[i:i+2],16)/255) for i in (1,3,5))  # glTF vertex colours are linear
GIFT=[hexc(c) for c in ('#c8102e','#1f7a4d','#f6c36a','#fd551d','#f4f1ea','#2a6fdb','#8e1b3a','#0f5c4a','#e9b949','#d94f3d')]
BAUBLE=[hexc(c) for c in ('#d4202c','#f6c36a','#fd551d','#f4f1ea','#1f7a4d','#e8a33d')]
PINE_TOP=hexc('#4f9a5f'); PINE_BASE=hexc('#1d5a3a')
ys_all=[q[1] for q in V]; Y0=min(ys_all); Y1=max(ys_all)
def uvcell(f,n):
    u=cen(f,'t',0); v=cen(f,'t',1)
    return int(u*n)%n, int(v*n)%n
def face_colour(part,f):
    if part=='presents':
        cu,cv=uvcell(f,GRID_GIFT); return GIFT[(cu*7+cv*3)%len(GIFT)]
    if part=='ornaments':
        cu,cv=uvcell(f,GRID_BAUBLE); return BAUBLE[(cu*5+cv*11)%len(BAUBLE)]
    if part=='branches':
        t=(cen(f,'v',1)-Y0)/(Y1-Y0)
        return tuple(PINE_BASE[i]+(PINE_TOP[i]-PINE_BASE[i])*t for i in range(3))  # mixed in linear: fine for a gradient
    return None
GRID_GIFT=int(sys.argv[2]) if len(sys.argv)>2 else 10
GRID_BAUBLE=int(sys.argv[3]) if len(sys.argv)>3 else 12

# texture: crop the branch block, grayscale, 1024 wide
im=Image.open(TEX).convert('L'); W,H=im.size
box=(round(CROP[0]*W), round((1-CROP[3])*H), round(CROP[2]*W), round((1-CROP[1])*H))
crop=im.crop(box); s=1024/crop.width; crop=crop.resize((1024, round(crop.height*s)), Image.LANCZOS)
buf=io.BytesIO(); crop.save(buf,'PNG',optimize=True); png=buf.getvalue()
print('texture',crop.size,len(png)//1024,'KB')

# geometry per part, re-indexed. Scale so the tree is 1 unit tall, base at y=0, centred on the trunk.
ys=[q[1] for q in V]; y0=min(ys); S=1/(max(ys)-y0)
order=['branches','garland','star','ornaments','presents','trunk']
bin_=bytearray(); views=[]; accs=[]; meshes=[]; nodes=[]
def add_view(data, target=None):
    while len(bin_)%4: bin_.append(0)
    views.append({'buffer':0,'byteOffset':len(bin_),'byteLength':len(data),**({'target':target} if target else {})}); bin_.extend(data); return len(views)-1
def add_acc(view, ctype, count, typ, mn=None, mx=None):
    a={'bufferView':view,'componentType':ctype,'count':count,'type':typ}
    if mn is not None: a['min']=mn; a['max']=mx
    accs.append(a); return len(accs)-1
for part in order:
    fs=[F[i] for i,c in enumerate(cls) if c==part]
    if not fs: continue
    textured = part in ('branches','garland')
    remap={}; pos=[]; nor=[]; uvs=[]; ind=[]; col=[]
    for f in fs:
        fc=face_colour(part,f)
        for p in f:
            key=(p if textured else (p[0],p[2]), fc)
            if key not in remap:
                remap[key]=len(pos)
                x,y,z=V[p[0]-1]; pos.append(((x-ax)*S,(y-y0)*S,(z-az)*S)); nor.append(N[p[2]-1])
                if fc: col.append(fc)
                if textured:
                    u,v=T[p[1]-1]; uvs.append(((u-CROP[0])/(CROP[2]-CROP[0]), 1-(v-CROP[1])/(CROP[3]-CROP[1])))
            ind.append(remap[key])
    attrs={}
    pb=struct.pack(f'<{len(pos)*3}f',*[c for q in pos for c in q])
    attrs['POSITION']=add_acc(add_view(pb,34962),5126,len(pos),'VEC3',[min(q[j] for q in pos) for j in range(3)],[max(q[j] for q in pos) for j in range(3)])
    attrs['NORMAL']=add_acc(add_view(struct.pack(f'<{len(nor)*3}f',*[c for q in nor for c in q]),34962),5126,len(nor),'VEC3')
    if col: attrs['COLOR_0']=add_acc(add_view(struct.pack(f'<{len(col)*3}f',*[c for q in col for c in q]),34962),5126,len(col),'VEC3')
    if textured: attrs['TEXCOORD_0']=add_acc(add_view(struct.pack(f'<{len(uvs)*2}f',*[c for q in uvs for c in q]),34962),5126,len(uvs),'VEC2')
    it=5123 if len(pos)<65536 else 5125
    ib=struct.pack(f'<{len(ind)}'+('H' if it==5123 else 'I'),*ind)
    ia=add_acc(add_view(ib,34963),it,len(ind),'SCALAR')
    meshes.append({'name':part,'primitives':[{'attributes':attrs,'indices':ia,'material':order.index(part)}]})
    nodes.append({'name':part,'mesh':len(meshes)-1})
    print(f'{part:10} tris={len(ind)//3:6} verts={len(pos)}')
img_view=add_view(png)
gltf={'asset':{'version':'2.0','generator':'zed-os build_glb.py'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,
 'materials':[{'name':p,'pbrMetallicRoughness':({'baseColorTexture':{'index':0}} if p in('branches','garland') else {}),**({'alphaMode':'MASK','doubleSided':True} if p in('branches','garland') else {})} for p in order],
 'textures':[{'source':0,'sampler':0}],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}],
 'images':[{'bufferView':img_view,'mimeType':'image/png'}],
 'accessors':accs,'bufferViews':views,'buffers':[{'byteLength':len(bin_)}]}
while len(bin_)%4: bin_.append(0)
gltf['buffers'][0]['byteLength']=len(bin_)
js=json.dumps(gltf,separators=(',',':')).encode()
while len(js)%4: js+=b' '
out=struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(bin_))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(bin_),0x004E4942)+bin_
open(OUT,'wb').write(out); print('glb',len(out)//1024,'KB')

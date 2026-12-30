"""blender -b --factory-startup --python-exit-code 1 -P scripts/bake-pricing.py
Forward photon bake of the shader-exported lenses. Each fin contributes one
transmission pass (air/glass/air), ignoring inter-fin shadowing and bounces.
Each channel records irradiance at a different receiver distance.
"""
from pathlib import Path
import bpy
from mathutils.bvhtree import BVHTree
import numpy as np
import sys
import tempfile

root = Path(__file__).resolve().parents[1]
data = np.fromfile(root/'review/fins.bin', dtype='<f4').reshape(42,19*96,6)
quality = int(sys.argv[-1]) if '--' in sys.argv else 18
size = 1536
energy = np.zeros((size,size,3))
rng = np.random.default_rng(91)
indices = []
for j in range(18):
    for k in range(96):
        a, b = 96*j+k, 96*j+(k+1)%96
        indices.extend([(a,b,b+96), (a,b+96,a+96)])
faces = np.array(indices)
sun = np.array([.12,-.08,-1.])
sun /= np.linalg.norm(sun)
ior = 1.49

def dot(a,b):
    return np.sum(a*b,axis=-1,keepdims=True)

def unit(v):
    return v/np.maximum(1.e-12,np.linalg.norm(v,axis=-1,keepdims=True))

def transmit(ray,n,ratio):
    c = -dot(ray,n)
    disc = 1-ratio**2*(1-c*c)
    return ratio*ray + (ratio*c-np.sqrt(np.maximum(disc,0)))*n, np.where(
        (disc>0)&(c>0), .96*(1-(1-c)**5), 0)

def trace(fin):
    xyz, normals = fin[:,:3], fin[:,3:]
    # Align the receiver with the resting hero's plane.
    c,s = np.cos(.67),np.sin(.67)
    rot = np.array([[1,0,0],[0,c,-s],[0,s,c]])
    xyz = xyz@rot
    normals = unit(normals@rot)
    mesh=bpy.data.meshes.new('Ribbed glass')
    mesh.from_pydata(xyz.tolist(),[],indices)
    mesh.update()
    tree=BVHTree.FromPolygons([v.co for v in mesh.vertices],indices,all_triangles=True)
    bpy.data.meshes.remove(mesh)
    tris=xyz[faces]
    a,b,c=tris.transpose(1,0,2)
    area=np.cross(b-a,c-a)
    weight=np.abs(area@sun)*.5*(normals[faces].mean(axis=1)@sun < 0)
    n=int(weight.sum()*quality)
    ids=rng.choice(len(weight),n,p=weight/weight.sum())
    r,t=rng.random((2,n,1))
    r=np.sqrt(r)
    bary=np.stack([1-r,r*(1-t),r*t],axis=1)
    origin=(tris[ids]*bary).sum(axis=1)
    normal=unit((normals[faces[ids]]*bary).sum(axis=1))
    incident=unit(sun + rng.normal(0,.002,(n,3)))
    inside,flux=transmit(incident,normal,1/ior)
    # Trace each ray to its second intersection with the closed Blender mesh.
    hits=np.array([(face,dist) if face is not None else (0,0)
                   for _,_,face,dist in map(tree.ray_cast,origin+inside*.002,inside)])
    ids=hits[:,0].astype(int)
    length=hits[:,1:]+.002
    point=origin+inside*length
    a,b,c=tris[ids].transpose(1,0,2)
    ab,ac,p=b-a,c-a,point-a
    cross=np.cross(ab,ac)
    denom=np.maximum(1.e-12,dot(cross,cross))
    u=dot(np.cross(p,ac),cross)/denom
    v=dot(np.cross(ab,p),cross)/denom
    normal=unit((normals[faces[ids]]*np.stack([1-u-v,u,v],axis=1)).sum(axis=1))
    out,f=transmit(inside,-normal,ior)
    power=(flux*f*np.exp(-length*.004))[:,0]
    for channel,z in enumerate([-135,-230,-370]):
        distance=(z-point[:,2])/np.minimum(out[:,2],-.0001)
        xy=point[:,:2]+out[:,:2]*distance[:,None]
        x,y=np.floor((xy.T/1080+.5)*size).astype(int)
        valid=(out[:,2]<0)&(distance>0)&(x>=0)&(x<size)&(y>=0)&(y<size)
        np.add.at(energy[:,:,channel],(y[valid],x[valid]),power[valid])

for i,fin in enumerate(data):
    trace(fin)
    if i%6==5: print(i+1,'of 42 fins',flush=True)
energy=(energy/quality)*(size/1080)**2
print('Flux percentiles',np.percentile(energy,[75,90,99,99.9,100]))
# A finite light source produces a penumbra. Encode core, scatter and
# broad spill separately for relighting on the web.
def blur(a,width):
    x=np.fft.fftfreq(size)**2
    return np.fft.ifft2(np.fft.fft2(a)*np.exp(-2*np.pi**2*width**2*(x[:,None]+x))).real
def save(rgb,name):
    image=bpy.data.images.new(name,size,size,alpha=False,float_buffer=True)
    image.colorspace_settings.name='Non-Color'
    rgba=np.ones((size,size,4),dtype='f')
    rgba[:,:,:3]=np.clip(rgb,0,1)
    image.pixels.foreach_set(rgba.ravel())
    image.filepath_raw=str(Path(tempfile.gettempdir())/('studio-'+name))
    image.file_format='PNG'
    image.save()
for i in range(3):
    a=energy[:,:,i]
    save(np.stack([blur(a,r) for r in [1.65,5,16]],axis=-1)/20,'transmission%d.png'%i)

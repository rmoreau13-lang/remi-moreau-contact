import numpy as np,gzip,json
from PIL import Image
S='/home/claude/story2/';O='/home/claude/v3/site/'
def lis(f,n): return np.fromfile(S+f,'<i2').reshape(n,n).astype(np.float32)/20
def ecr(nom,h):
    q=np.round(h*5).astype(np.int16); d=q.copy(); d[:,1:]-=q[:,:-1]; d[1:,0]-=q[:-1,0]
    b=d.astype('<i2').tobytes(); a=np.frombuffer(b,np.uint8); p=np.concatenate([a[0::2],a[1::2]]).tobytes()
    z=gzip.compress(p,9,mtime=0); open(O+nom,'wb').write(z); print(nom,h.shape,len(z)//1024,'Ko',h.min(),h.max())
near=lis('near.i16',480)[80:400,80:400]; ecr('pres.bin',near)
m=lis('mns.i16',1300); idx=(np.arange(500)*2.6+1.3).astype(int); ecr('milieu.bin',m[np.ix_(idx,idx)])
f=lis('far.i16',500); ecr('loin.bin',f[::3,::3][:167,:167])
im=Image.open(S+'ortho.jpg').convert('RGB').resize((2048,2048),Image.LANCZOS); im.save(O+'milieu.webp',quality=62,method=6)
n=Image.open(S+'near.jpg').convert('RGB'); w=n.size[0]; c=round(w*80/480); n.crop((c,c,w-c,w-c)).resize((1280,1280),Image.LANCZOS).save(O+'pres.webp',quality=74,method=6)
g=Image.open(S+'far.jpg').convert('RGB').resize((1024,1024),Image.LANCZOS); g.save(O+'loin.webp',quality=55,method=6)
q=json.load(open(S+'quartier.json')); json.dump([v/10 for v in q['p']],open(O+'parcelle.json','w'))

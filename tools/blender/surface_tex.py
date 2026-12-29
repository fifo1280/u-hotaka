# v11 tileable surface textures: wood grain, brushed steel, dough skin
import numpy as np, sys
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
out=sys.argv[1]; rng=np.random.default_rng(5)
def noise(h,w,sy,sx): n=gaussian_filter(rng.standard_normal((h,w)),(sy,sx),mode='wrap'); return (n-n.mean())/n.std()
H,W=512,1024                                   # 0.5 m × 1 m
yy=np.arange(H)[:,None]/H; warp=noise(H,W,40,160)*.045+noise(H,W,14,60)*.008
Y,X=np.mgrid[0:H,0:W].astype(float)
for kx,ky,s in [(260,150,26),(760,400,20),(560,60,14)]:           # knots push the grain aside
    dx=(X-kx+W/2)%W-W/2; dy=(Y-ky+H/2)%H-H/2; d=np.exp(-(dx/(s*3.2))**2-(dy/(s*1.5))**2); warp+=d*np.sign(dy)*.05*np.minimum(1,abs(dy)/6)
ph=(yy+warp)*14; ring=.5+.5*np.cos(2*np.pi*ph); ring=ring**1.7
fib=noise(H,W,.7,26); fib2=noise(H,W,1.6,70); big=noise(H,W,50,200)
v=.62+.17*ring+.055*fib+.05*fib2+.05*big
pores=noise(H,W,.6,9); v-=np.clip(pores-1.7,0,1)*.16
for kx,ky,s in [(260,150,26),(760,400,20),(560,60,14)]:
    dx=(X-kx+W/2)%W-W/2; dy=(Y-ky+H/2)%H-H/2; d=np.sqrt((dx/1.5)**2+dy**2)/s; v-=.3*np.exp(-d**2*1.6)*(1+.25*np.cos(d*16))
v=np.clip(v,.1,1.05); c=np.stack([v**.86,v**1.12*.9,v**1.45*.78],-1)
Image.fromarray((np.clip(c,0,1)*255).astype('uint8')).save(out+'/grain.jpg',quality=86)
s=.86+.035*noise(512,512,.5,40)+.02*noise(512,512,.5,9)+.012*noise(512,512,60,60)
c=np.stack([s,s*1.002,s*1.008],-1); Image.fromarray((np.clip(c,0,1)*255).astype('uint8')).save(out+'/brushed.jpg',quality=84)
n=noise(256,256,2,2)*.35+noise(256,256,7,7)*.5+noise(256,256,18,18)*.4; pits=np.clip(noise(256,256,1.2,1.2)-1.5,0,2); v=.8+.075*n-.12*pits
c=np.stack([v+.05,v*.93,v*.78],-1); Image.fromarray((np.clip(c,0,1)*255).astype('uint8')).save(out+'/dough.jpg',quality=84)

import cv2, numpy as np
P='fotos-reais/'
src={'front':'spin/front.jpg','right':P+'df01e4f2-image.jpg','rear':'spin/rear.jpg','left':P+'feca5c58-image.jpg'}
cy={'front':840,'right':790,'rear':870,'left':720}
cx={'front':343,'right':360,'rear':345,'left':360}
W,H=720,480
for k,f in src.items():
    im=cv2.imread(f); pad=60
    im=cv2.copyMakeBorder(im,pad,pad,pad,pad,cv2.BORDER_REFLECT_101)
    x0=cx[k]-W//2+pad; y0=cy[k]-H//2+pad
    c=im[y0:y0+H,x0:x0+W]
    lab=cv2.cvtColor(c,cv2.COLOR_BGR2LAB); L,a,b=cv2.split(lab)
    L=cv2.createCLAHE(clipLimit=1.6,tileGridSize=(6,6)).apply(L)
    m=L.mean(); gamma=np.log(100/255)/np.log(max(m,1)/255)
    L=np.clip(255*((L/255.0)**gamma),0,255).astype(np.uint8)
    c=cv2.cvtColor(cv2.merge([L,a,b]),cv2.COLOR_LAB2BGR)
    # leve vinheta para o olhar ir ao kart
    yy,xx=np.mgrid[0:H,0:W]; d=np.sqrt(((xx-W/2)/(W/2))**2+((yy-H/2)/(H/2))**2)
    c=(c*(1-0.28*np.clip(d-0.55,0,1))[...,None]).astype(np.uint8)
    c=cv2.resize(c,(1080,720),interpolation=cv2.INTER_CUBIC)
    bl=cv2.GaussianBlur(c,(0,0),1.2); c=cv2.addWeighted(c,1.35,bl,-0.35,0)
    cv2.imwrite(f'spin/kart-{k}.webp',c,[cv2.IMWRITE_WEBP_QUALITY,82])
    print(k, c.shape)

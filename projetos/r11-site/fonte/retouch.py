import cv2, numpy as np
def renumber(src, dst, digits, one, cx):
    im = cv2.imread(src); g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    x0,y0,x1,y1 = digits
    mask = np.zeros(g.shape, np.uint8)
    sub = (g[y0:y1, x0:x1] < 115).astype(np.uint8) * 255
    mask[y0:y1, x0:x1] = sub
    mask = cv2.dilate(mask, np.ones((3,3),np.uint8), 2)
    clean = cv2.inpaint(im, mask, 4, cv2.INPAINT_TELEA)
    # glifo do "1" original (só os pixels escuros)
    a,b,c,d = one
    glyph = im[b:d, a:c].copy(); gm = (g[b:d, a:c] < 115).astype(np.float32)
    gm = cv2.GaussianBlur(cv2.dilate(gm, np.ones((2,2),np.uint8)), (3,3), 0)[..., None]
    w = c - a; gap = max(2, int(w * 0.35)); total = 2*w + gap
    for k in range(2):
        px = int(cx - total/2 + k*(w+gap))
        roi = clean[b:d, px:px+w].astype(np.float32)
        clean[b:d, px:px+w] = (roi*(1-gm) + glyph.astype(np.float32)*gm).astype(np.uint8)
    cv2.imwrite(dst, clean)
P='fotos-reais/'
renumber(P+'f883fe27-image.jpg','spin/front.jpg',(314,682,368,725),(346,683,364,724),339)
renumber(P+'9a60a5c8-image.jpg','spin/rear.jpg',(322,844,370,881),(354,845,368,880),346)

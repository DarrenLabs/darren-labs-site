"""Draws the site's pictures: each one is a drawing of the thing it stands for.
Run: python3 src/art.py   (writes src/static/assets/art/*.svg, no dependencies)"""
import math
INK='#141410'; PAPER='#F4F1E6'; AMBER='#FFB224'
n=lambda v:('%.1f'%v).rstrip('0').rstrip('.')
def path(pts,close=False): return 'M'+'L'.join(f'{n(x)} {n(y)}' for x,y in pts)+('Z' if close else '')
def sheet(name,w,h,bg,body,no,title,fg=INK,dots=None):
    """One drawing sheet: border, ticks and a title block."""
    m=28; o=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">','<defs>']
    o.append(f'<pattern id="d" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="1.6" fill="{dots or fg}"/></pattern>')
    o.append(f'<pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="{fg}" stroke-opacity=".14"/></pattern></defs>')
    o.append(f'<rect width="{w}" height="{h}" fill="{bg}"/>'+body)
    o.append(f'<g fill="none" stroke="{fg}" stroke-width="1.5"><rect x="{m}" y="{m}" width="{w-2*m}" height="{h-2*m}"/>')
    t=[]
    for i in range(1,8):
        x=m+(w-2*m)*i/8; t.append(f'M{n(x)} {m}v-10M{n(x)} {h-m}v10')
    for i in range(1,8 if h>w else 5):
        y=m+(h-2*m)*i/(8 if h>w else 5); t.append(f'M{m} {n(y)}h-10M{w-m} {n(y)}h10')
    o.append(f'<path d="{"".join(t)}"/></g>')
    bw=300; x=w-m-bw; y=h-m-54
    o.append(f'<g><rect x="{x}" y="{y}" width="{bw}" height="54" fill="{bg}" stroke="{fg}" stroke-width="1.5"/><path d="M{x+92} {y}v54" stroke="{fg}" stroke-width="1.5"/><g font-family="IBM Plex Mono,ui-monospace,Menlo,monospace" font-size="15" fill="{fg}"><text x="{x+12}" y="{y+33}">{no}</text><text x="{x+106}" y="{y+33}">{title}</text></g></g></svg>')
    open(f'src/static/assets/art/{name}.svg','w').write('\n'.join(o)+'\n')

def volt(w,h):
    a,b='#F0B23E',INK; X=w*.56
    L=f'fill="none" stroke="{b}" stroke-width="5"'
    s=f'<path d="M0 0H{n(w*.3)}V{h}H0Z" fill="{b}"/><path d="M0 0H{n(w*.3)}V{h}H0Z" fill="url(#p)"/><rect x="{n(w*.3)}" width="{w}" height="{h}" fill="url(#g)"/>'
    s=s.replace(' fill="url(#p)"',' fill="none"')
    # three busbars crossing both fields
    for y in (150,172): s+=f'<path d="M28 {y}H{n(w*.3)}" stroke="{a}" stroke-width="9"/><path d="M{n(w*.3)} {y}H{w-28}" stroke="{b}" stroke-width="9"/>'
    s+=f'<g {L}><path d="M{n(X)} 172V250M{n(X)} 250l30 62M{n(X)} 318V372M{n(X)} 428V500"/><path d="M{n(X-28)} 372h56v56h-56Z" fill="{AMBER}"/><path d="m{n(X-28)} 372 56 56m0-56-56 56" stroke-width="3"/>'
    s+=f'<circle cx="{n(X)}" cy="318" r="6" fill="{b}"/><circle cx="{n(X)}" cy="250" r="6" fill="{b}"/>'
    s+=f'<circle cx="{n(X)}" cy="556" r="58"/><circle cx="{n(X)}" cy="634" r="58"/><path d="M{n(X)} 692V790M{n(X-170)} 790H{n(X+170)}" />'
    s+=f'<path d="M{n(X)} 556v28M{n(X)} 556l-24-16M{n(X)} 556l24-16M{n(X-22)} 654h44l-22-38Z" stroke-width="3.5"/>'
    for d in (-130,0,130): s+=f'<path d="M{n(X+d)} 790v62m-13-16 13 18 13-18"/>'
    s+=f'<path d="M{n(X+28)} 400h92v156h-62" stroke-width="2.5" stroke-dasharray="9 8"/><circle cx="{n(X+120)}" cy="470" r="34" fill="{a}" stroke-width="3"/></g>'
    s+=f'<g font-family="IBM Plex Mono,ui-monospace,Menlo,monospace" font-size="20" fill="{b}"><text x="{n(X+120)}" y="477" text-anchor="middle">87T</text><text x="{n(X+46)}" y="292">ISO1</text><text x="{n(X-88)}" y="407">BRK1</text><text x="{n(X-112)}" y="602">T1</text></g>'
    # the same circuit as a pulse on the dark field
    pts=[(56+i*(w*.3-84)/60, 470+ (70 if i<24 else 190 if i<34 else 70)*math.sin(i*.9)*(1 if i<34 else math.exp(-(i-34)/7))) for i in range(61)]
    s+=f'<path d="{path(pts)}" fill="none" stroke="{a}" stroke-width="3.5" stroke-linejoin="round"/>'
    sheet('volt',w,h,a,s,'DL-010','SINGLE LINE')
def mep(w,h,name='mep'):
    bg,f='#CBDDD6','#0F3B3A'; s=f'<rect width="{w}" height="{h}" fill="url(#g)"/>'
    x0,x1,y0,y1=70,w-60,h-130,90
    def sat(u): return y0-(y0-y1)*(math.exp(2.1*u)-1)/(math.exp(2.1)-1)
    def curve(k): return [(x0+(x1-x0)*i/40,y0-(y0-sat(i/40))*k) for i in range(41)]
    top=curve(1); s+=f'<path d="{path(top+[(x1,0),(0,0),(0,y0)],True)}" fill="{f}"/>'
    s+=f'<path d="{path(curve(1)+curve(.8)[::-1],True)}" fill="url(#d)"/>'
    for k in (1,.8,.6,.4,.2): s+=f'<path d="{path(curve(k))}" fill="none" stroke="{f}" stroke-width="{5 if k==1 else 2.2}"/>'
    for i in range(1,9):
        u=i/9; s+=f'<path d="M{n(x0+(x1-x0)*u)} {y0}V{n(sat(u))}" stroke="{f}" stroke-width="1.2"/>'
    s+=f'<path d="M{x0} {y0}H{x1}V{n(sat(1))}" fill="none" stroke="{f}" stroke-width="4"/>'
    A=(x0+(x1-x0)*.86, y0-(y0-sat(.86))*.46); B=(x0+(x1-x0)*.47, y0-(y0-sat(.47))*.93)
    s+=f'<path d="M{n(A[0])} {n(A[1])}L{n(B[0])} {n(B[1])}" stroke="#C8452B" stroke-width="7"/><circle cx="{n(A[0])}" cy="{n(A[1])}" r="15" fill="#C8452B"/><circle cx="{n(B[0])}" cy="{n(B[1])}" r="15" fill="{bg}" stroke="#C8452B" stroke-width="7"/>'
    # round duct and elbow on the dark field
    for i,r in enumerate((70,110,150,190,230)): s+=f'<path d="M0 {n(h*.40)}H{n(w*.10)}a{r} {r} 0 0 0 {r} {-r}V0" fill="none" stroke="#9CC4B8" stroke-width="{5 if i in(0,4) else 1.8}"/>'
    sheet(name,w,h,bg,s,'DL-020','AIR, COOLING',f)
def bench(w,h):
    bg='#C9543A'; s=f'<path d="M0 0H{w}V{n(h*.16)}H0Z" fill="#E9C9B4"/><path d="M0 0H{w}V{n(h*.16)}H0Z" fill="url(#d)" opacity=".5"/>'
    cols,rows=4,5; gx=(w-180)/(cols-1); gy=(h*.56)/(rows-1); y0=h*.25
    for r in range(rows):
        for c in range(cols):
            x,y=90+gx*c,y0+gy*r
            s+=f'<circle cx="{n(x)}" cy="{n(y)}" r="52" fill="{PAPER}"/><circle cx="{n(x)}" cy="{n(y)}" r="52" fill="none" stroke="{INK}" stroke-width="3"/><path d="M{n(x-20)} {n(y+2)}l14 15 27-34" fill="none" stroke="{INK}" stroke-width="6"/>'
    for c in range(cols): s+=f'<path d="M{n(90+gx*c)} {n(h*.16)}V{n(y0-52)}" stroke="{INK}" stroke-width="3"/>'
    s+=f'<g font-family="IBM Plex Mono,ui-monospace,Menlo,monospace" font-size="24" fill="{INK}" text-anchor="middle">'+''.join(f'<text x="{n(90+gx*c)}" y="{n(h*.16-34)}">{t}</text>' for c,t in enumerate(('CF-1','CF-2','DS-1','DS-2')))+'</g>'
    sheet('bench',w,h,bg,s,'DL-030','20 OF 20')
def note(w,h,name):
    bg,f='#1C2433','#DCE3EE'; s=''; rows=int((h-150)/34); rnd=7
    miss=int(rows*.55)
    for r in range(rows):
        y=70+r*34; x=70; segs=[]
        if r==miss:
            s+=f'<path d="M0 {y-17}H{w}v34H0Z" fill="{AMBER}"/>'
        while x<w-110:
            rnd=(rnd*48271)%2147483647; L=18+rnd%64
            segs.append(f'M{x} {y}h{min(L,w-90-x)}'); x+=L+14
        col=INK if r==miss else f; op=1 if r==miss else (.9 if r%3 else .45)
        s+=f'<path d="{"".join(segs)}" stroke="{col}" stroke-opacity="{op}" stroke-width="9"/>'
    cy=70+miss*34; cx=w*.66; R=min(w,h)*.3
    lens=f'<circle cx="{n(cx)}" cy="{n(cy-R*.9)}" r="{n(R)}" fill="{bg}" stroke="{f}" stroke-width="6"/>'
    for k in range(1,5): lens+=f'<circle cx="{n(cx)}" cy="{n(cy-R*.9)}" r="{n(R*k/5)}" fill="none" stroke="{f}" stroke-width="1.6"/>'
    for a in range(0,360,15):
        c,d=math.cos(math.radians(a)),math.sin(math.radians(a)); lens+=f'<path d="M{n(cx+c*R*.86)} {n(cy-R*.9+d*R*.86)}L{n(cx+c*R)} {n(cy-R*.9+d*R)}" stroke="{f}" stroke-width="2"/>'
    lens+=f'<path d="M{n(cx)} {n(cy-R*.9)}L{n(cx-R*.7)} {n(cy-R*.9-R*.71)}A{n(R)} {n(R)} 0 0 1 {n(cx)} {n(cy-R*1.9)}Z" fill="{f}" opacity=".85"/>'
    sheet(name,w,h,bg,s+lens,'NOTE 1','THE WATCHER',f)
def octa(cx,cy,r,rot=22.5): return [(cx+r*math.cos(math.radians(rot+45*i)),cy+r*math.sin(math.radians(rot+45*i))) for i in range(8)]
def academy(w,h):
    bg='#EFE3C6'; s=f'<rect x="{n(w*.5)}" width="{n(w*.5)}" height="{h}" fill="{INK}"/><rect width="{n(w*.5)}" height="{h}" fill="url(#g)"/>'
    cy=h*.45
    for i,(x,c,st) in enumerate(((.14,'#F7EFD9',INK),(.38,'#DDBB68',INK),(.62,'#C9962E',PAPER),(.86,INK,AMBER))):
        cx=w*x; r=h*(.20+.035*i)
        for k in range(6): s+=f'<path d="{path(octa(cx,cy,r*(1-k*.13)),True)}" fill="{c if k==0 else "none"}" stroke="{st}" stroke-width="{5 if k==0 else 1.6}"/>'
        s+=f'<text x="{n(cx)}" y="{n(cy+r*.11)}" text-anchor="middle" font-family="Georgia,serif" font-size="{n(r*.34)}" fill="{st}">{i+1}</text>'
    s+=f'<path d="M{n(w*.14)} {n(cy+h*.30)}H{n(w*.5)}" stroke="{INK}" stroke-width="4"/><path d="M{n(w*.5)} {n(cy+h*.30)}H{n(w*.86)}" stroke="{AMBER}" stroke-width="4"/>'
    for i,x in enumerate((.14,.38,.62,.86)): s+=f'<circle cx="{n(w*x)}" cy="{n(cy+h*.30)}" r="8" fill="{INK if i<2 else AMBER}"/>'
    sheet('academy-wide',w,h,bg,s,'DL-040','FOUR LEVELS',INK)
def models(w,h):
    bg='#AEBBDD'; s=f'<path d="M0 0H{w}V{n(h*.5)}H0Z" fill="#E8E6DC"/><path d="M0 0H{w}V{n(h*.5)}H0Z" fill="url(#g)"/>'
    full=w-190
    def tape(y,v,c,t):
        L=max(full*v/169,8); o=f'<rect x="70" y="{n(y)}" width="{n(L)}" height="52" fill="{c}" stroke="{INK}" stroke-width="3"/>'
        o+=''.join(f'<path d="M{n(70+full*k/33.8)} {n(y+52)}v{-18 if k%5==0 else -10}" stroke="{INK}" stroke-width="1.5"/>' for k in range(1,34) if full*k/33.8<L)
        return o+f'<text x="{n(70+L+14)}" y="{n(y+34)}" font-family="IBM Plex Mono,ui-monospace,Menlo,monospace" font-size="22" fill="{INK}">{t}</text>'
    s+=tape(74,8.8,INK,'7B  8.8')+tape(148,1.89,INK,'32B  1.89')+tape(h*.5+28,169,'#F0B23E','169')+tape(h*.5+98,54,'#F0B23E','54')
    sheet('models-wide',w,h,bg,s,'DL-050','TOKENS / SEC')
volt(800,1000); mep(800,1000); bench(800,1000); note(800,1000,'note'); note(800,450,'note-wide'); academy(800,450); models(800,450)

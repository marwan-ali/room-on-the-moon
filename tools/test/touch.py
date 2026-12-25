"""لمس العالم مثل اللاعب: نضغط «ابدأ»، وبعدها نلمس مكان الشي على الشاشة. الإحداثيات بمتر بشري ومحاور الغرفة."""
DOOR=(0,1,0); CLOSET=(1.65,1.1,0); PLATE=(2.275,1.3,.234)
def start(g):
    g.tap('#go'); g.wait_for_timeout(600)
def touch(g,spot):
    x,y,z=[v*.5/1.75 for v in spot]
    p=g.evaluate("([x,y,z])=>{const c=world.camera;c.updateMatrixWorld();const v=c.position.clone().set(x,y,z).project(c);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight,v.z]}",[x,y,z])
    w,h=g.evaluate('[innerWidth,innerHeight]')
    assert p[2]<1 and 0<p[0]<w and 0<p[1]<h,('خارج الشاشة',spot,p)
    g.touchscreen.tap(p[0],p[1])

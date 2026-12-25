"""الدرج الطويل: قطعة وحدة (صعدة واستراحة) تتكرر FLIGHTS مرة، وفوگها الباب. الباب نفسه باب غرفة المعلمين بالمدرسة.
محاور القطعة: z=0 أول درجة، y=0 الاستراحة الي قبلها، وx نفس المحطة."""
import math
from shapes import Shape, V
from station import STAIR, RUN, N, UP, LONG, SLOPE, CHROME, steps, fixture
X0, X1 = STAIR; CX = (X0 + X1) / 2; DOOR = 1.9; DW, DH = 1.0, 2.1; FRAME = '#59636a'
def flight(S):
    w = X1 - X0; q = S.quad; Z = RUN * N; steps(S, 0, 0, UP / N, X0, X1)
    q((X0, UP, LONG), (w, 0, 0), (0, 0, Z - LONG), 2, dens=40, gl=.3)
    q((X0, 0, LONG), (0, 0, -LONG), (0, 5.4, 0), 1, dens=36, gl=.42); q((X1, 0, 0), (0, 0, LONG), (0, 5.4, 0), 1, dens=36, gl=.42)
    for a, ya, b, yb in ((0, 2.55 + .3 * SLOPE, Z - .3, UP + 2.55), (Z - .3, UP + 2.55, LONG - .3, UP + 2.55), (LONG - .3, UP + 2.55, LONG, UP + 2.55 + .3 * SLOPE)): q((X0, ya, a), (w, 0, 0), (0, yb - ya, b - a), 3, dens=24, c='#fbf6ea')
    for x in (X0 + .07, X1 - .07, CX):
        S.tube([(x, .9, 0), (x, UP + .9, Z), (x, UP + .9, LONG)], .022, 9, c=CHROME, gl=.84, caps=False)
        for z, y in ((0, 0), (Z / 2, UP / 2), (Z, UP)): S.tube([(x, y + .9, z), (x, y, z)] if x == CX else [(x, y + .88, z), (x + (.07 if x > 10 else -.07), y + .84, z)], .016, 7, c=CHROME, gl=.8)
    fixture(S, CX, UP + 2.47, Z + .55, False, 15, across=True)
def top(S):
    w = X1 - X0; q = S.quad; q((X0, 0, DOOR), (w, 0, 0), (0, 0, -DOOR), 2, dens=46, gl=.3)
    q((X0, 0, DOOR), (0, 0, -DOOR), (0, 3, 0), 1, dens=40, gl=.42); q((X1, 0, 0), (0, 0, DOOR), (0, 3, 0), 1, dens=40, gl=.42)
    q((X0, 2.55 + .3 * SLOPE, 0), (w, 0, 0), (0, -.3 * SLOPE, .3), 3, dens=24, c='#fbf6ea'); q((X0, 2.55, .3), (w, 0, 0), (0, 0, DOOR - .3), 3, dens=24, c='#fbf6ea')
    a, b = CX - DW / 2, CX + DW / 2; S.grid([X0, X1], [0, 2.6], [(a, b, 0, DH)], lambda u, v: (X0 + X1 - u, v, DOOR), mat=1, dens=44, gl=.42)
    for x in (a - .04, b + .04): S.box(x, DH / 2, DOOR + .03, .08, DH, .16, .01, c=FRAME, gl=.3)
    S.box(CX, DH + .04, DOOR + .03, DW + .16, .08, .16, .01, c=FRAME, gl=.3)
    for x in (X0 + .07, X1 - .07): S.tube([(x, .9, 0), (x, .9, .3), (x + (.07 if x > 10 else -.07), .9, .3)], .022, 9, c=CHROME, gl=.84)
    S.tube([(CX, .9, 0), (CX, .9, .1), (CX, 0, .1)], .022, 9, c=CHROME, gl=.84, bend=.06)
    S.light(V(CX, .012, DOOR - .02), V(DW - .06, 0, 0), V(0, .03, -.06), 1.6, (1, .97, .9))   # النهار ينضح من جوّه الباب
def leaf(S, rust=False):                       # الدفة لوحدها، محورها المفصل. نفسها بالدرج وبالمدرسة
    S.box(DW / 2, DH / 2 + .006, 0, DW - .012, DH - .02, .045, .006, c='#7f8f98', gl=.32)
    for s in (-1, 1):
        for y0, y1 in ((.18, .92), (1.08, 1.94)):
            for (x, y, w, h) in ((DW / 2, y0, DW - .30, .03), (DW / 2, y1, DW - .30, .03), (.15, (y0 + y1) / 2, .03, y1 - y0), (DW - .15, (y0 + y1) / 2, .03, y1 - y0)): S.box(x, y, s * .025, w, h, .012, .004, c='#73838c', gl=.32)
        S.box(DW - .075, 1.02, s * .026, .045, .20, .01, .003, c='#b9b4a4', gl=.7); S.tube([(DW - .075, 1.04, s * .03), (DW - .075, 1.04, s * .075), (DW - .20, 1.04, s * .075)], .011, 8, bend=.02, c='#c9c4b4', gl=.75)
def make(rects, part):
    S = Shape(rects); part(S); return S

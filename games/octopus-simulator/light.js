// Project one moving interference pattern through the whole water column.
// The folded triangular lattice keeps caustic cost independent of cell count.
export const causticGLSL = `
float caustic(vec3 worldPos, float time) {
    vec2 p = (worldPos.xz + worldPos.y * vec2(.55556, .38889)) * vec2(.85,1.04);
    vec2 t = time * vec2(.61,-.47);
    vec2 swell = sin(p.yx * vec2(1.43,1.19) + t + .34*sin(p * 2.26 - t.yx));
    vec2 chop = sin(p * vec2(2.14,2.52) - p.yx*1.72 + t.yx);
    vec2 q = p + .46*swell + .18*chop + .047*sin(p.yx * 7.24 + 1.65*t + chop);
    q += vec2(.055,-.032)*time;
    vec2 tile = vec2(1.,1.73205);
    vec2 a = abs(fract(q / tile) - .5) * tile;
    vec2 b = .5*tile - a;
    vec2 r = dot(a,a) < dot(b,b) ? a : b;
    float d = .5 - max(r.x, dot(r,vec2(.5,.866025)));
    float focus = .55 + .23*(chop.x + swell.y);
    float f = max(d,0.)/(.023+.026*focus);
    return clamp((.34+.76*focus)/(1.+f*f) + .09*focus*focus,0.,1.);
}
`

// The order of real stress fringes, with the colours of a calm evening instead of raw interference: one set for every scene.
export const palette = /* glsl */ `
vec3 stop_(float i){
  i = mod(i, 7.);
  if (i < .5) return vec3(.165, .135, .345);
  if (i < 1.5) return vec3(.455, .300, .640);
  if (i < 2.5) return vec3(.850, .415, .560);
  if (i < 3.5) return vec3(.965, .655, .520);
  if (i < 4.5) return vec3(.970, .880, .690);
  if (i < 5.5) return vec3(.560, .830, .790);
  return vec3(.365, .525, .845);
}
vec3 fringe(float order){
  float t = max(order, 0.) * 3.55, i = floor(t), f = t - i;
  return mix(stop_(i), stop_(i + 1.), f * f * (3. - 2. * f));
}
`;

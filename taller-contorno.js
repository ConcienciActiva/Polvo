// Contorno por posprocesado (detección de bordes en pantalla), solo en el Taller, para comparar con el casco invertido.
// Cómo funciona: después de dibujar la escena, se dibuja el alien otra vez en un mapa invisible con su profundidad
// y hacia dónde mira cada superficie (normales). Un filtro pinta la línea negra donde ese mapa da un salto:
//   - salto de profundidad: silueta y una pieza delante de otra (la línea cae en la de detrás, como con el casco);
//   - salto de normal: pliegues fuertes (esquinas marcadas); los suaves no se dibujan, así las juntas entre piezas
//     que siguen la misma superficie (tela y suela, concha y panel) no hacen raya.
// Las texturas (fibra de carbono, grano) no cuentan: el filtro solo mira la forma.
export function montar({ THREE, g, TC }) {
  const r = g.renderer, tam = new THREE.Vector2();
  let rt = null;
  const nrm = new THREE.MeshNormalMaterial();
  const Q = new THREE.Scene(), OC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const U = {
    tN: { value: null }, tD: { value: null }, res: { value: new THREE.Vector2(1, 1) },
    px: { value: 1.7 }, cerca: { value: TC.near }, lejos: { value: TC.far },
    uD: { value: .035 }, uN: { value: .9 }, col: { value: new THREE.Color(0x1d211f) }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      uniform sampler2D tN, tD; uniform vec2 res; uniform float px, cerca, lejos, uD, uN; uniform vec3 col; varying vec2 vU;
      float lin(float d){ float z = d * 2. - 1.; return 2. * cerca * lejos / (lejos + cerca - z * (lejos - cerca)); }
      vec3 nor(vec2 p){ return texture2D(tN, p).xyz * 2. - 1.; }
      /* silueta y piezas que tapan a otras: salto de profundidad con un vecino más cerca (la línea cae por fuera, en lo de detrás) */
      float prof(vec2 o, float zc, float dc){
        vec2 p = vU + o / res; float dn = texture2D(tD, p).x; if (dn >= 1.) return 0.;
        if (dc >= 1.) return 1.; float zn = lin(dn); return smoothstep(uD, uD * 1.8, (zc - zn) / zn); }
      /* pliegues marcados de dentro: cambio fuerte de normal (más fino que la silueta) */
      float pli(vec2 o, vec3 nc, float dc){
        vec2 p = vU + o / res; if (dc >= 1. || texture2D(tD, p).x >= 1.) return 0.;
        return smoothstep(uN, uN + .2, 1. - dot(nc, nor(p))); }
      void main(){
        float dc = texture2D(tD, vU).x, zc = dc >= 1. ? 1e9 : lin(dc); vec3 nc = nor(vU); float e = 0.;
        for (int i = 0; i < 16; i++) { float a = float(i) * .3927; vec2 d = vec2(cos(a), sin(a));
          e = max(e, prof(d * px, zc, dc)); e = max(e, prof(d * px * .55, zc, dc)); e = max(e, .9 * pli(d * px * .45, nc, dc)); }
        if (e < .02) discard; gl_FragColor = vec4(col, e); }`
  });
  Q.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  const ocultos = [];
  const quitar = o => { const m = o.material; if (!o.visible || !(o.isMesh || o.isPoints || o.isLine)) return;
    /* fuera del mapa: lo transparente (hologramas, brillos, flechas) y lo que no escribe profundidad */
    const ms = Array.isArray(m) ? m : [m]; if (o.isPoints || o.isLine || ms.some(q => q && (q.depthWrite === false || (q.transparent && q.opacity < .99) || q.wireframe))) { o.visible = false; ocultos.push(o); } };
  let on = false;
  function pasar(scene) {
    if (!on) return;
    r.getDrawingBufferSize(tam);
    if (!rt || rt.width !== tam.x || rt.height !== tam.y) { if (rt) rt.dispose();
      rt = new THREE.WebGLRenderTarget(tam.x, tam.y, { depthTexture: new THREE.DepthTexture(tam.x, tam.y), type: THREE.UnsignedByteType });
      rt.depthTexture.type = THREE.UnsignedIntType; }
    const ac = r.autoClear, sa = r.shadowMap.autoUpdate, bg = scene.background, cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), fog = scene.fog, mask = TC.layers.mask;
    ocultos.length = 0; scene.traverse(quitar);
    r.shadowMap.autoUpdate = false; scene.overrideMaterial = nrm; scene.background = null; scene.fog = null; TC.layers.set(g.L_ALIEN);
    r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear(); r.render(scene, TC);
    r.setRenderTarget(null); scene.overrideMaterial = null; scene.background = bg; scene.fog = fog; TC.layers.mask = mask; r.setClearColor(cc, ca);
    for (const o of ocultos) o.visible = true;
    U.tN.value = rt.texture; U.tD.value = rt.depthTexture; U.res.value.set(tam.x, tam.y); U.cerca.value = TC.near; U.lejos.value = TC.far;
    U.px.value = 4.5 * r.getPixelRatio();
    r.autoClear = false; r.render(Q, OC); r.autoClear = ac; r.shadowMap.autoUpdate = sa;
  }
  return { pasar, U, activo: () => on, poner: v => { on = !!v; } };
}

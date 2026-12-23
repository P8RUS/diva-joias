// O mar dourado do banner e do carrossel: um desenho em WebGL, calculado na hora, sem vídeo para baixar.
// Mar.ligar(quadro, {lua, horizonte}): lua() diz onde ela está ([x, y, força], de 0 a 1 no quadro) e o caminho de luz a acompanha.
// Só trabalha quando está na tela. Sem WebGL, fica a foto parada do próprio mar (img/mar.webp), posta no estilo.css.
// Anda também com as animações do aparelho desligadas, a pedido: é devagar e tem o botão de pausa.
const Mar = (() => {
  const VERTICE = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const DESENHO = `precision highp float;
uniform vec2 R;uniform float T,H;uniform vec3 L;
const vec3 FUNDO=vec3(.105,.047,.017),CEU=vec3(.2,.098,.04),BEIRA=vec3(.5,.262,.112),OURO=vec3(1.,.57,.17);
// Ondas somadas, cada uma um pouco menor e em outra direção; o empurrão deixa a crista fina, como na água
float onda(vec2 p,int n){
  float ang=0.,f=1.,v=1.1,peso=1.,s=0.,t=0.;
  for(int i=0;i<18;i++){ if(i>=n)break;
    vec2 d=vec2(sin(ang),cos(ang));float x=dot(d,p)*f+T*v,o=exp(sin(x)-1.),dx=o*cos(x);
    p-=d*dx*peso*.34;s+=o*peso;t+=peso;peso*=.8;f*=1.2;v*=1.07;ang+=2.41;}
  return s/t;}
vec3 ceu(vec3 r,vec3 m){
  float c=max(dot(r,m),0.);
  vec3 k=mix(BEIRA,CEU,smoothstep(0.,.5,r.y));
  return k+OURO*L.z*(.16*pow(c,7.)+.1*pow(c,40.));}
void main(){
  vec2 p=(gl_FragCoord.xy-vec2(.5*R.x,H*R.y))/R.y;
  vec3 r=normalize(vec3(p,1.15)),m=normalize(vec3((L.x-.5)*R.x/R.y,max(L.y-H,.05),1.15)),cor;
  if(r.y>-.0015)cor=ceu(r,m);
  else{
    const float A=.62,O=1.75;
    float t=(O-A)/-r.y,fim=O/-r.y;vec3 q=vec3(0.,O,0.);
    for(int i=0;i<16;i++){float d=t*-r.y;float alt=q.y+r.y*t-A*onda((q+r*t).xz*.8,8);if(alt<.004*t||t>fim)break;t+=max(alt*.75/max(-r.y,.12),.01);}
    t=min(t,fim);vec2 x=(r*t).xz*.8;float e=.004+.0022*t;
    float a=onda(x,18),b=onda(x+vec2(e,0.),18),c=onda(x+vec2(0.,e),18);
    vec3 n=normalize(vec3((a-b)*A*.8/e,1.,(a-c)*A*.8/e));
    n=normalize(mix(n,vec3(0.,1.,0.),min(.86,.8*sqrt(t*.016))));
    float F=.03+.97*pow(1.-max(dot(n,-r),0.),5.);
    vec3 v=reflect(r,n);v.y=abs(v.y);
    float g=max(dot(v,m),0.);
    cor=mix(FUNDO*(.55+.9*a),ceu(v,m),F*.85);
    cor+=OURO*L.z*(1.7*pow(g,300.)+.5*pow(g,45.)+.1*pow(g,8.));
    cor=mix(cor,ceu(vec3(r.x,0.,r.z),m),.75*smoothstep(26.,190.,t));}
  cor=1.-exp(-cor*1.35);
  // Um grão quase invisível, para o degradê não formar faixas
  cor+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;
  gl_FragColor=vec4(cor,1.);}`;

  const ligar = (quadro, { lua, horizonte }) => {
    const gl = quadro.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return { parar() {} };
    const peca = (tipo, texto) => { const s = gl.createShader(tipo); gl.shaderSource(s, texto); gl.compileShader(s); return s; };
    let u = null, quadros = 0, custo = 0, escala = 1, naTela = false, parado = false, pedido = 0, antes = 0, tempo = 40;
    const montar = () => {
      const p = gl.createProgram();
      gl.attachShader(p, peca(gl.VERTEX_SHADER, VERTICE)); gl.attachShader(p, peca(gl.FRAGMENT_SHADER, DESENHO)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { u = null; return; }
      gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
      u = Object.fromEntries(['R', 'T', 'H', 'L'].map(n => [n, gl.getUniformLocation(p, n)]));
    };
    // Quantos pontos calcular: até 620 mil, e menos se o aparelho for lento
    const medir = () => {
      const w = quadro.clientWidth, h = quadro.clientHeight, k = Math.min(devicePixelRatio, 1.5, Math.sqrt(62e4 / Math.max(1, w * h))) * escala;
      quadro.width = Math.max(2, w * k); quadro.height = Math.max(2, h * k); gl.viewport(0, 0, quadro.width, quadro.height);
    };
    const pintar = () => {
      if (!u) return;
      const [x, y, forca] = lua();
      gl.uniform2f(u.R, quadro.width, quadro.height); gl.uniform1f(u.T, tempo); gl.uniform1f(u.H, horizonte); gl.uniform3f(u.L, x, 1 - y, forca);
      gl.drawArrays(gl.TRIANGLES, 0, 3); quadro.classList.add('vivo');
    };
    const andar = agora => {
      pedido = 0;
      const dt = agora - antes;
      // 30 quadros por segundo bastam para a água
      if (dt > 30) {
        antes = agora; if (!parado) tempo += Math.min(dt, 60) / 1000 * .8;
        pintar();
        custo += Math.min(dt, 200); if (++quadros === 40) { if (custo / 40 > 52 && escala > .45) { escala *= .75; medir(); } quadros = custo = 0; }
      }
      pedir();
    };
    const pedir = () => { if (naTela && !document.hidden && !pedido) pedido = requestAnimationFrame(andar); };
    montar();
    new ResizeObserver(() => { medir(); pintar(); }).observe(quadro);
    new IntersectionObserver(([x]) => { naTela = x.isIntersecting; quadros = custo = 0; pedir(); }).observe(quadro);
    document.addEventListener('visibilitychange', pedir);
    quadro.addEventListener('webglcontextlost', e => { e.preventDefault(); u = null; quadro.classList.remove('vivo'); });
    quadro.addEventListener('webglcontextrestored', () => { montar(); medir(); });
    return { parar(sim) { parado = sim; } };
  };
  return { ligar };
})();

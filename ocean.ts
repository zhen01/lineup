import * as THREE from 'three'

type Wave = { clock: number, t: number, d: number, peak: number, crowd: boolean, offset:number }
const { exp, sin, max, min } = Math
const clamp = (x: number) => min(1, max(x, 0))
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x))

const crest=(t:number)=>t<.86?-6+6*t/.86:3*(t-.86)/.38
const profile=(q:number,d:number)=>d?exp(-((q/(q<0?2.28:7.8))**2)):1
// Estimate support underneath the rear half of the board.
export function faceLift(x:number,t:number,peak:number,d:number){
 const shoulder=profile((x-peak)*16*d,d)
 const gap=-.45-crest(t)+.55*(1-shoulder)
 return gap>0?shoulder*exp(-gap*gap):0
}

// A moving strip of dense geometry surrounds the lip. The outer rows
// stretch away to the horizon, leaving the CPU budget for the near water.
export function createOcean(scene: THREE.Scene) {
  const nx = 192, nz = 120
  const surface = new THREE.PlaneGeometry(1, 1, nx, nz)
  const position = surface.getAttribute('position') as THREE.BufferAttribute
  const detail = new THREE.BufferAttribute(new Float32Array(position.count * 4), 4)
  surface.setAttribute('detail', detail)
  position.setUsage(THREE.DynamicDrawUsage)
  detail.setUsage(THREE.DynamicDrawUsage)

  let seed = 177
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const bytes = Uint8Array.from({ length: 128 * 128 }, () => random() * 256)
  const noise = new THREE.DataTexture(bytes, 128, 128, THREE.RedFormat)
  noise.minFilter = THREE.LinearMipmapLinearFilter
  noise.magFilter = THREE.LinearFilter
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping
  noise.generateMipmaps = true
  noise.needsUpdate = true

  const time = { value: 0 }
  const water = new THREE.Mesh(surface, new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { time, noiseMap: { value: noise } },
    vertexShader: `
      attribute vec4 detail;
      varying vec3 p; varying vec4 wave;
      void main(){
        p = position;
        wave = detail;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
      }`,
    fragmentShader: `
      uniform float time;
      uniform sampler2D noiseMap;
      varying vec3 p; varying vec4 wave;
      float noiseAt(vec2 uv) { return texture2D(noiseMap,uv/128.).r; }
      void main(){
        vec3 eye = normalize(cameraPosition-p);
        vec3 n = normalize(cross(dFdx(p),dFdy(p)));
        float face = wave.x;
        float distanceToLip = wave.y;
        float broken = wave.z;
        vec2 uv = p.xz - vec2(.1,.55)*time;
        vec2 flow = vec2(p.x, p.z-p.y*.9) - vec2(.2,.83)*time;
        float a = noiseAt(uv * vec2(1.7,5.5));
        float b = noiseAt(uv * vec2(4.,16.) + a*.7 + time*.32);
        float ripple = a*.64+b*.36;
        float grazing = pow(1.-clamp(dot(eye,n),0.,1.),3.);
        vec3 color = mix(vec3(.025,.33,.42),vec3(.09,.66,.64),
                         smoothstep(-9.,6.,p.z));
        color += vec3(.035,.075,.075)*(ripple-.5)*2.;
        color += vec3(.15,.15,.11)*grazing;
        color = mix(color,vec3(.63,.77,.74),smoothstep(20.,105.,-p.z));

        // Reflected sunset and long, wind-flattened glitter on the flats.
        float dx = (p.x-cameraPosition.x)/max(.1,cameraPosition.z-p.z) - .16;
        float sun = exp(-dx*dx*45.);
        float glint = smoothstep(.70,.77,ripple);
        color = mix(color,vec3(1.,.71,.46),sun*(.12+.58*glint));
        color += mix(vec3(.29,.32,.27),vec3(.93,.69,.49),sun)
                 *smoothstep(.75,.81,ripple);
        color += vec3(.08,.11,.095)*smoothstep(.56,.625,ripple);

        // A darker hollow, luminous green lip and streaks running up the face.
        float h = smoothstep(.15,3.4,p.y);
        vec3 wall = mix(vec3(.008,.23,.34),vec3(.015,.66,.65),h);
        wall = mix(wall,vec3(.41,.94,.79),smoothstep(.71,1.,h)*.84);
        float bands = noiseAt(flow*vec2(2.,7.)+.28*a);
        float veins = noiseAt(flow*vec2(7.,1.3)+bands*.32);
        wall += vec3(.06,.12,.095)*(bands-.46+veins*.85-.33);
        wall += vec3(.12,.17,.15)*smoothstep(.78,.93,bands);
        wall *= .86 + .2*clamp(n.y,0.,1.);
        color = mix(color,wall,smoothstep(.02,.55,face));

        // Two foam layers with scalloped edges, distinct from the open shoulder.
        vec2 froth = vec2(p.x,distanceToLip-p.y*.55-time*.56);
        float foam = noiseAt(froth*3.)*.5+noiseAt(froth*9.+a)*.3
                     +noiseAt(froth*23.+b)*.2;
        float spread = .19 + broken*2.3 + .34*(foam-.4);
        float edge = distanceToLip - spread + .25*(.47-bands);
        float foamAmount = max(smoothstep(.18,.62,face),broken*smoothstep(.24,.64,wave.w));
        float cap = foamAmount*(1.-smoothstep(.0,.09,edge))*smoothstep(-1.,-.15,distanceToLip);
        color = mix(color,vec3(.57,.88,.83),cap);
        color = mix(color,vec3(1.,.985,.89),cap*(1.-smoothstep(-.13,.01,edge))*
                     smoothstep(.26,.51,foam));
        gl_FragColor=vec4(color,1.);
      }`
  }))
  water.frustumCulled = false
  scene.add(water)

  const sprayCount = 580
  const droplets = Array.from({ length: sprayCount }, () =>
    ({ u: random(), phase: random(), speed: .7 + random(), lift: random() }))
  const sprayGeometry = new THREE.BufferGeometry()
  const sprayPos = new THREE.BufferAttribute(new Float32Array(sprayCount * 3), 3)
  sprayGeometry.setAttribute('position', sprayPos)
  const spray = new THREE.Points(sprayGeometry, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `
      void main(){
        vec4 view = modelViewMatrix*vec4(position,1.);
        gl_Position = projectionMatrix*view;
        gl_PointSize = clamp(53./(-view.z),1.,8.);
      }`,
    fragmentShader: `
      void main(){
        float r = length(gl_PointCoord-.5);
        gl_FragColor = vec4(1.,.985,.91,.88*(1.-smoothstep(.28,.5,r)));
      }`
  }))
  spray.frustumCulled = false
  scene.add(spray)

  return ({ clock, t, d, peak, offset }: Wave) => {
    time.value = clock
    const center = (peak - .5) * 16
    const line = offset+crest(t)
    function section(x: number) {
      const q = (x-center)*d

      const shoulder = profile(q,d)
      const broken = smooth((t-.84-max(0,q)*.064)/.21)
      const lip = line - .55*(1-shoulder) + .079*sin(x*1.65+clock)
      const height = (.55+2.81*shoulder) * (1-.67*broken)
                     * (1+.024*sin(x*2+clock*1.4)+.018*sin(x*4-clock))
      return { broken, lip, height, shoulder }
    }

    // Sample the same profile for buoyancy and the mesh. The forward face
    // steepens under the crest while the back remains a gentle slope.
    function swell(delta: number) {
      if (delta < 0) return exp(-delta*delta*.105)
      // A steep lip at the top blends into a long, flatter runout.
      return .48*exp(-delta*delta*1.86) + .52*exp(-delta*delta*.26)
    }
    function chop(x: number,z: number) {
      return .073*sin(z*2.2+x*.79-clock*1.4) + .041*sin(z*3.7-x*1.45-clock*1.9)
             + .031*sin(z*5+x*3+clock*1.5)
    }
    function sample(x: number,z: number) {
      const s = section(x)
      return s.height*swell(z-s.lip) + chop(x,z)
    }

    const depth = new Float32Array(nz+1)
    for (let j=0;j<=nz;j++) {
      const u = j/nz*2-1
      depth[j] = u*8 + u**5*(u<0 ? 110 : 15)
    }
    for (let i=0;i<=nx;i++) {
      const u = i/nx*2-1
      const x = u*12 + u**11*175
      const s = section(x)
      for (let j=0;j<=nz;j++) {
        const k = i+j*(nx+1)
        const delta = depth[j]
        const z = s.lip+delta
        const y = s.height*swell(delta)
        position.setXYZ(k,x,y+chop(x,z),z)
        detail.setXYZW(k,y/3.36,delta,s.broken,s.shoulder)
      }
    }
    position.needsUpdate = detail.needsUpdate = true
    droplets.forEach(({u,phase,speed,lift},i) => {
      const age = (clock*speed+phase)%1
      const x = d ? center + (u*9.6-2.3)*d : (u-.5)*26
      const s = section(x)
      const z = s.lip + age*(.3+1.5*s.broken)
      const rise = age*(1-age)*4*(.08+lift*(.32+s.broken)) * s.height/3.36
      sprayPos.setXYZ(i,x-.2*age,sample(x,z)+rise-.045,z)
    })
    sprayPos.needsUpdate = true
    return sample
  }
}

import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** The shore is fixed in world space. Sky gradients are evaluated by view direction. */
export function createSky(scene: THREE.Scene) {
  const time = { value: 0 }
  const sky = new THREE.Mesh(new THREE.SphereGeometry(195, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { time },
    vertexShader: `
      varying vec3 ray;
      void main(){
        ray = (modelMatrix * vec4(position,1.)).xyz - cameraPosition;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float time;
      varying vec3 ray;
      float hash(vec2 p){
        vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
        v+=dot(v,v.yzx+33.33);
        return fract((v.x+v.y)*v.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p), t=fract(p);
        t=t*t*(3.-2.*t);
        return mix(mix(hash(i),hash(i+vec2(1,0)),t.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),t.x),t.y);
      }
      void main(){
        vec3 v=normalize(ray);
        float h=v.y;
        vec3 c=mix(vec3(1.,.62,.38),vec3(1.,.49,.42),smoothstep(-.025,.055,h));
        c=mix(c,vec3(.30,.61,.84),smoothstep(.012,.198,h));
        c=mix(c,vec3(.075,.36,.71),smoothstep(.143,.325,h));
        float r=length(v-normalize(vec3(.155,.084,-1.)));
        c=mix(c,vec3(1.,.79,.42),.71*exp(-r*9.));
        vec2 p=vec2(v.x*8.-time*.014,h*49.);
        float f=.57*noise(p)+.28*noise(p*2.2)+.15*noise(p*5.);
        float cloud=smoothstep(.56,.71,f)*smoothstep(.012,.068,h);
        c=mix(c,vec3(1.,.88,.73),cloud*.77);
        c+=vec3(.42,.28,.14)*exp(-r*24.);
        c=mix(c,vec3(1.,.97,.73),1.-smoothstep(.034,.0355,r));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.renderOrder = -100
  scene.add(sky)

  // Bake the headlands into one mesh, with warm highlights facing the sunset.
  const pieces: THREE.BufferGeometry[] = []
  let seed = 315
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function add(g: THREE.BufferGeometry, x:number, y:number, z:number, hex:number) {
    const shape = g.index ? g.toNonIndexed() : g
    shape.translate(x,y,z)
    const normals = shape.getAttribute('normal')
    const colors = new Float32Array(normals.count*3)
    const tint = new THREE.Color(hex)
    for(let i=0;i<normals.count;i++){
      const light = .81+.26*normals.getY(i)-.11*normals.getZ(i)+.14*normals.getX(i)
      tint.clone().multiplyScalar(light).toArray(colors,i*3)
    }
    shape.setAttribute('color',new THREE.BufferAttribute(colors,3))
    pieces.push(shape)
  }
  function hill(x:number,y:number,z:number,w:number,h:number,depth:number,color:number){
    const g = new THREE.IcosahedronGeometry(1,1)
    g.rotateY(random()*3).scale(w,h,depth)
    add(g,x,y,z,color)
  }
  for(const side of [-1,1]){
    for(let i=0;i<8;i++){
      hill(side*(29+i*10),-2,-86,15,6+random()*6,9,0x87bac0)
    }
    for(let i=0;i<12;i++){
      const x = side*(17+i*3.3), z = -39+Math.sin(i*.6)*4
      const h = 2+Math.min(i,6)*1.05+Math.sin(i*1.4)*1.4
      hill(x,-1,z,5,h+1,5,0x367179)
      hill(x,h*.42,z,4.6,h*.65,4.9,0x448d7e)
      for(let j=0;j<6;j++){
        const dx = random()*5-2.5
        hill(x+dx,h*.9,z+random()*3,1.7,random()*1.6+.65,1.6,
          [0x81b87e,0x529d82,0x66ad87][j%3])
      }
      hill(x,0,z+5,4,1.4,2,0xffdaab)
      hill(x+random()*3,0,z+6.5,1.8,random()*1.5+.5,1.5,0x487984)
    }
  }
  // A visible destination and fixed landmarks for the shoreward view.
  hill(0,-.75,26,65,1.9,8,0xffdb9e)
  for(let i=-8;i<=8;i++){
    const x=i*4
    hill(x,0,32,7,2+random()*6,5,0x629b90)
    hill(x,1,26,3,1+random()*1.5,2,0x398669)
    if(i%3===0)continue
    add(new THREE.CylinderGeometry(.08,.18,3.4,7),x,2.4,22,0x965337)
    for(let k=0;k<6;k++){
      const leaf=new THREE.IcosahedronGeometry(1,1)
      leaf.scale(1.32,.16,.38).rotateZ(-.24).translate(1,.0,0).rotateY(k*Math.PI/3)
      add(leaf,x,4,22,k%2?0x4c9754:0x84bb54)
    }
  }
  const tower = (y:number,top:number,bottom:number,height:number,color:number) =>
    add(new THREE.CylinderGeometry(top,bottom,height,12),-18,y,-36,color)
  tower(4.35,.74,1,4.7,0xfff6dc)
  tower(5.4,.83,.90,1,0xe9614a)
  tower(6.75,1.04,1.04,.26,0x244055)
  tower(7.3,.63,.63,.9,0xffe89a)
  tower(8.06,.06,.99,.68,0xcc5147)
  tower(8.52,.06,.06,.5,0x264655)
  add(new THREE.BoxGeometry(.29,.5,.16),-18,4.41,-35.15,0x244055)
  scene.add(new THREE.Mesh(mergeGeometries(pieces),new THREE.MeshBasicMaterial({vertexColors:true})))
  pieces.forEach(g=>g.dispose())

  const wing = new THREE.BufferGeometry()
  wing.setAttribute('position',new THREE.Float32BufferAttribute([
    0,0,0,.28,.14,0,.65,.08,0, .28,.14,0,.65,.08,0,.68,.02,0
  ],3))
  const ink = new THREE.MeshBasicMaterial({color:0x456372,side:THREE.DoubleSide})
  const flock = Array.from({length:5},(_,i)=>{
    const bird = new THREE.Group()
    for(const sign of [-1,1]){
      const mesh = new THREE.Mesh(wing,ink)
      mesh.scale.x = sign
      bird.add(mesh)
    }
    bird.scale.setScalar(.46+random()*.28)
    bird.position.set(0,9+(i%3)*.5,-33-i*1.6)
    scene.add(bird)
    return bird
  })
  return (clock:number)=>{
    time.value = clock
    flock.forEach((bird,i)=>{
      bird.position.x = (clock*.88+30+i*1.34)%82-41
      bird.position.y = 9+(i%3)*.51+Math.sin(clock*.48+i)*.32
      const flap = .13+Math.sin(clock*3.6+i)*.34
      bird.children[0].rotation.z = -flap
      bird.children[1].rotation.z = flap
    })
  }
}

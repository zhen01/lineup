import * as THREE from 'three'

// Local +Z is shoreward. Keep the face aimed toward shore even in a bank.
export function createOtter(scene: THREE.Object3D, color = 0xff7626) {
  const {sin, cos, abs, PI} = Math
  const visitor = color !== 0xff7626
  const fur = visitor ? 0x80675c : 0xab5834
  const cocoa = visitor ? 0x57453f : 0x733821
  const cream = 0xffe7ba, ink = 0x301d22
  const sphere = new THREE.SphereGeometry(1, 24, 16)
  const paints = new Map<number, THREE.MeshStandardMaterial>()
  function paint(c:number) {
    if (!paints.has(c)) paints.set(c, new THREE.MeshStandardMaterial({
      color:c, roughness:c === ink || c === color ? .34 : .8
    }))
    return paints.get(c)!
  }
  function group(parent:THREE.Object3D) {
    const g = new THREE.Group()
    parent.add(g)
    return g
  }
  function oval(parent:THREE.Object3D, c:number, x:number,y:number,z:number,
                w:number,h:number,l:number) {
    const m = new THREE.Mesh(sphere,paint(c))
    m.position.set(x,y,z)
    m.scale.set(w,h,l)
    parent.add(m)
    return m
  }
  const root = group(scene), torso = group(root), head = group(root)

  // Broader rails than an ellipsoid, with the nose swept up out of the water.
  function boardLayer(c:number, lift:number, width:number, thickness:number) {
    const geo = new THREE.SphereGeometry(1,48,32)
    const p = geo.attributes.position
    for (let i=0;i<p.count;i++) {
      const z=p.getY(i)
      p.setXYZ(i, width*p.getX(i)*(1+.29*z*z),
        lift-thickness*p.getZ(i)+.14*z**4+.044*z, 1.56*z)
    }
    geo.computeVertexNormals()
    root.add(new THREE.Mesh(geo,paint(c)))
  }
  boardLayer(cream,.024,.565,.097)
  boardLayer(color,.07,.562,.076)
  boardLayer(cream,.079,.022,.074)
  for (const z of [1.03,1.15]) {
    const stripe = oval(root,cream,0,.155,z,.472,.012,.033)
    stripe.rotation.x = -.1
  }
  oval(root,0xb64321,0,.147,0,.36,.016,.76)
  const tail = oval(root,cocoa,0,.25,-.9,.16,.131,.51)
  oval(torso,fur,0,0,0,.345,.53,.327)
  oval(torso,cream,0,0,.174,.27,.444,.179)
  oval(torso,visitor ? 0x23949e : 0xffbd2a,0,.282,0,.339,.091,.34)

  oval(head,fur,0,0,0,.547,.453,.452)
  oval(head,cream,0,-.103,.138,.502,.311,.363)
  oval(head,ink,0,-.088,.501,.089,.055,.047)
  const arms:THREE.Group[] = [], legs:THREE.Mesh[] = [], eyes:THREE.Group[] = []
  for (const side of [-1,1]) {
    oval(head,cocoa,.4*side,.278,0,.154,.148,.102)
    oval(head,0xff9678,.411*side,.285,.063,.094,.094,.05)
    const eye = group(head)
    eye.position.set(side*.203,.014,.426)
    oval(eye,ink,0,0,0,.06,.079,.046)
    oval(eye,0xffffff,-.016,.028,.036,.019,.019,.014)
    eyes.push(eye)
    const cheek=oval(head,0xff947a,side*.315,-.115,.412,.086,.042,.018)
    cheek.rotation.y = side*.51
    const smile = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0,-.117,.502),
      new THREE.Vector3(side*.048,-.193,.5),
      new THREE.Vector3(side*.112,-.144,.488))
    head.add(new THREE.Mesh(new THREE.TubeGeometry(smile,10,.011,6,false),paint(ink)))
    const arm = group(root)
    oval(arm,fur,0,-.23,0,.128,.318,.142)
    oval(arm,cocoa,0,-.452,0,.131,.148,.143)
    arms.push(arm)
    legs.push(oval(root,cocoa,0,0,0,.144,.133,.229))
  }
  const sprout = group(head)
  sprout.position.y = .418
  oval(sprout,0x629540,.104,.084,0,.185,.072,.087).rotation.z=.53
  oval(sprout,0xa5ca47,-.101,.06,0,.141,.061,.069).rotation.z=-.36
  const foam = Array.from({length:14},()=>oval(root,0xeafdf9,0,0,0,1,1,1))
  let last = -1, stand = 0, turn = 0
  return (x:number,y:number,z:number,clock:number,steer:number,standing:boolean,first=false,paddle=false,pitch=0) => {
    const dt = last<0 || clock<last ? 1 : Math.min(.12,clock-last)
    last=clock
    stand += (Number(standing)-stand)*(1-Math.exp(-13*dt))
    turn += (steer-turn)*(1-Math.exp(-8*dt))
    head.visible=torso.visible=tail.visible=!first
    const move=paddle?1:abs(turn), bob=sin(clock*2.6), stride=sin(clock*9)
    root.position.set(x,y+.014*bob,z)
    root.rotation.set(pitch+.018*bob-.055*stand,turn*(.18+.82*stand),-.125*turn,'YXZ')
    torso.position.set(0,.443+.236*stand+.015*bob,-.123)
    torso.rotation.x = 1.04-.96*stand
    head.position.set(0,.921+.352*stand+.024*bob,.357-.409*stand)
    head.rotation.set(-.205+.028*bob,-turn*.26,.041*sin(clock*1.8)-turn*.054)
    sprout.rotation.z=.11*sin(clock*3.7)
    tail.rotation.y = .18*sin(clock*3)
    tail.rotation.x = .024+.34*stand
    for(let i=0;i<2;i++){
      const side=i*2-1
      eyes[i].scale.y = Math.min(1,.08+abs((clock+(visitor?1:0))%4.2-.12)*13)
      legs[i].visible=!first||standing
      legs[i].position.set(side*.14,.274,-.57+stand*(.57+side*.34))
      const arm=arms[i]
      arm.visible=!first||!standing
      arm.position.set(side*(first?.48:.288),.51+.36*stand,(first?.36:.12)-.2*stand)
      arm.rotation.set((1-stand)*(.12+side*stride*move*1.13),
        0,side*(.64+stand*.87+.07*bob)+stand*.25*turn,'ZXY')
    }
    foam.forEach((drop,i)=>{
      const side=i%2?1:-1
      const u=(clock*(.6+.55*stand)+i*.371)%1
      const vigour=Math.max(move,stand)
      const size=sin(PI*u)*(.016+.047*vigour)
      drop.position.set(side*(.51+.44*u+.05*sin(i)),.023+vigour*.129*sin(PI*u),.52-u*2.27)
      drop.scale.set(size,size*.61,size*(1.4+stand))
    })
  }
}

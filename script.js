gsap.registerPlugin(ScrollTrigger);

/* =========================
   SCENE SETUP
========================= */

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  70,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);

camera.position.z = 5;

const renderer = new THREE.WebGLRenderer({
  canvas: document.getElementById("bg"),
  antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

/* =========================
   SHADER OBJECT (WORLD CORE)
========================= */

const geo = new THREE.IcosahedronGeometry(2, 5);

const mat = new THREE.ShaderMaterial({
  uniforms: {
    time: { value: 0 },
    mouse: { value: new THREE.Vector2(0.5, 0.5) }
  },

  vertexShader: `
    uniform float time;
    uniform vec2 mouse;
    varying vec2 vUv;

    void main() {
      vUv = uv;
      vec3 pos = position;

      float dist = distance(uv, mouse);

      pos += normal * sin(time + dist * 8.0) * 0.4;

      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `,

  fragmentShader: `
    uniform float time;
    varying vec2 vUv;

    void main() {
      float glow = 0.5 + 0.5 * sin(time + vUv.x * 6.0);

      vec3 color = mix(
        vec3(0.05,0.0,0.1),
        vec3(0.6,0.2,1.0),
        glow
      );

      gl_FragColor = vec4(color, 1.0);
    }
  `
});

const mesh = new THREE.Mesh(geo, mat);
scene.add(mesh);

/* =========================
   PARTICLES (INTERACTIVE)
========================= */

const particleGeo = new THREE.BufferGeometry();
const count = 4000;

const positions = new Float32Array(count * 3);

for (let i = 0; i < count * 3; i++) {
  positions[i] = (Math.random() - 0.5) * 15;
}

particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

const particleMat = new THREE.PointsMaterial({
  size: 0.02,
  color: 0xffffff
});

const particles = new THREE.Points(particleGeo, particleMat);

scene.add(particles);

/* =========================
   LIGHTING
========================= */

const light = new THREE.PointLight(0xffffff, 2);
light.position.set(5,5,5);
scene.add(light);

scene.add(new THREE.AmbientLight(0x222222));

/* =========================
   MOUSE INTERACTION
========================= */

const mouse = { x: 0, y: 0 };

window.addEventListener("mousemove", (e) => {
  mouse.x = e.clientX / window.innerWidth;
  mouse.y = 1 - e.clientY / window.innerHeight;

  mat.uniforms.mouse.value.x = mouse.x;
  mat.uniforms.mouse.value.y = mouse.y;

  camera.position.x = (mouse.x - 0.5) * 1.2;
  camera.position.y = (mouse.y - 0.5) * 1.2;
});

/* =========================
   SCROLL CAMERA (WORLD PATH)
========================= */

const tl = gsap.timeline({
  scrollTrigger: {
    trigger: "body",
    start: "top top",
    end: "bottom bottom",
    scrub: true
  }
});

tl.to(camera.position, { y: -4 }, 0);
tl.to(camera.position, { y: -8 }, 0.3);
tl.to(camera.position, { y: -12 }, 0.6);

/* =========================
   PARTICLE REACTION
========================= */

function updateParticles() {
  const positions = particleGeo.attributes.position.array;

  for (let i = 0; i < positions.length; i += 3) {
    let dx = positions[i] - (mouse.x - 0.5) * 10;
    let dy = positions[i+1] - (mouse.y - 0.5) * 10;

    let dist = Math.sqrt(dx*dx + dy*dy);

    if (dist < 2) {
      positions[i] += dx * 0.01;
      positions[i+1] += dy * 0.01;
    }
  }

  particleGeo.attributes.position.needsUpdate = true;
}

/* =========================
   ANIMATION LOOP
========================= */

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const time = clock.getElapsedTime();

  mat.uniforms.time.value = time;

  mesh.rotation.y += 0.002;
  particles.rotation.y += 0.0005;

  updateParticles();

  renderer.render(scene, camera);
}

animate();

/* =========================
   RESIZE
========================= */

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
});

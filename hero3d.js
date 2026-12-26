// 3D hero, scroll reveals and card tilt for Spice Kitchen.
// Three.js is loaded from the import map in index.html. If WebGL or the CDN fails,
// the page still works: the hero simply shows its text on the gradient background.

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Scroll reveal ----------
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("in-view");
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });

function observeReveals(root = document) {
  root.querySelectorAll(".section h2, .menu-card, .basket, .order-form, .contact-grid > *")
    .forEach((el, i) => {
      if (el.classList.contains("reveal-ready")) return;
      el.classList.add("reveal-ready");
      el.style.transitionDelay = `${(i % 6) * 60}ms`;
      revealObserver.observe(el);
    });
}

// Menu cards are rendered by script.js, so watch for new ones.
new MutationObserver(() => observeReveals()).observe(document.getElementById("menu-grid"), { childList: true });
observeReveals();

// ---------- Card tilt (mouse follows a subtle 3D rotation) ----------
if (!reduceMotion && window.matchMedia("(pointer: fine)").matches) {
  document.addEventListener("mousemove", event => {
    const card = event.target.closest(".menu-card");
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const py = event.clientY - rect.top;
    const x = px / rect.width - 0.5;
    const y = py / rect.height - 0.5;
    card.style.setProperty("--mx", `${px}px`);
    card.style.setProperty("--my", `${py}px`);
    card.style.transform = `perspective(800px) rotateX(${-y * 8}deg) rotateY(${x * 10}deg) translateY(-4px)`;
  });

  // Header gets a solid background once the page has scrolled.
  const header = document.querySelector(".site-header");
  window.addEventListener("scroll", () => {
    header.classList.toggle("scrolled", window.scrollY > 40);
  }, { passive: true });
  document.addEventListener("mouseout", event => {
    const card = event.target.closest(".menu-card");
    if (card) card.style.transform = "";
  });
}

// ---------- Three.js hero scene ----------
async function startHero() {
  const container = document.getElementById("hero-3d");
  if (!container) return;

  let THREE;
  try {
    THREE = await import("three");
  } catch (err) {
    console.warn("3D hero disabled: Three.js failed to load.", err);
    return;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (err) {
    console.warn("3D hero disabled: WebGL is not available.", err);
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  // Lights: warm key light, orange fill, soft ambient.
  scene.add(new THREE.AmbientLight(0xffe2c2, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(4, 5, 6);
  scene.add(key);
  const fill = new THREE.PointLight(0xe67e22, 25, 30);
  fill.position.set(-5, -2, 4);
  scene.add(fill);

  // Main object: a glossy serving plate with a rim, rotated slowly.
  const plateGroup = new THREE.Group();
  const plateMaterial = new THREE.MeshStandardMaterial({
    color: 0xc0392b, roughness: 0.25, metalness: 0.35
  });
  const plate = new THREE.Mesh(new THREE.TorusKnotGeometry(1.5, 0.45, 180, 32, 2, 3), plateMaterial);
  plateGroup.add(plate);

  const goldRim = new THREE.Mesh(
    new THREE.TorusGeometry(2.4, 0.06, 24, 120),
    new THREE.MeshStandardMaterial({ color: 0xd4a017, roughness: 0.2, metalness: 0.8 })
  );
  goldRim.rotation.x = Math.PI / 2;
  plateGroup.add(goldRim);
  plateGroup.position.set(2.2, 0, 0);
  scene.add(plateGroup);

  // Floating spice "pearls" orbiting the scene.
  const spiceColors = [0xd4a017, 0xe67e22, 0xc0392b, 0x2e7d32, 0xf1c40f];
  const pearls = [];
  const pearlGeometry = new THREE.IcosahedronGeometry(0.16, 1);
  for (let i = 0; i < 40; i++) {
    const material = new THREE.MeshStandardMaterial({
      color: spiceColors[i % spiceColors.length], roughness: 0.4, metalness: 0.2
    });
    const pearl = new THREE.Mesh(pearlGeometry, material);
    const angle = Math.random() * Math.PI * 2;
    const radius = 3.2 + Math.random() * 2.2;
    pearl.userData = {
      angle,
      radius,
      speed: 0.1 + Math.random() * 0.25,
      height: (Math.random() - 0.5) * 3.5,
      bob: Math.random() * Math.PI * 2
    };
    scene.add(pearl);
    pearls.push(pearl);
  }

  // Resize to the hero's box.
  function resize() {
    const { clientWidth, clientHeight } = container;
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / Math.max(clientHeight, 1);
    // Keep the plate visible on narrow phones.
    camera.position.z = camera.aspect < 0.8 ? 12 : 9;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);

  // Mouse parallax.
  const pointer = { x: 0, y: 0 };
  window.addEventListener("pointermove", event => {
    pointer.x = (event.clientX / window.innerWidth - 0.5) * 2;
    pointer.y = (event.clientY / window.innerHeight - 0.5) * 2;
  });

  // Pause rendering when the hero is off screen to save battery.
  let visible = true;
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(container);

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    if (!visible) return;

    const t = clock.getElapsedTime();

    plateGroup.rotation.y = t * 0.35 + pointer.x * 0.25;
    plateGroup.rotation.x = Math.sin(t * 0.5) * 0.15 + pointer.y * 0.12;
    plateGroup.position.y = Math.sin(t * 0.9) * 0.25;
    plate.rotation.z = t * 0.2;

    pearls.forEach(p => {
      const d = p.userData;
      const a = d.angle + t * d.speed;
      p.position.set(
        Math.cos(a) * d.radius - 1.5,
        d.height + Math.sin(t * 1.2 + d.bob) * 0.3,
        Math.sin(a) * d.radius * 0.4
      );
    });

    renderer.render(scene, camera);
  }
  animate();
}

if (!reduceMotion) {
  startHero();
} else {
  // Reduced motion: keep the hero text, skip the animated scene.
  document.getElementById("hero-3d")?.remove();
}

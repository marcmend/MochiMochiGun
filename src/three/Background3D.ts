import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { arenaLook } from '../config/arenaLook';

/**
 * Décor 3D d'arrière-plan (Three.js), dans un canvas placé DERRIÈRE le canvas Phaser (transparent).
 * Au démarrage : placeholder low poly de l'arène « Sanctuaire Torii » + Moshi sur son nuage.
 * loadArena() le remplace par les livrables de l'agent artistique (sky.png, bg_far.png,
 * scene.glb, moshi.glb et ses animations) dès qu'ils sont chargés.
 */

/** Réglages de l'arène livrée (arenas/<id>/scene.json). */
interface ArenaConfig {
  camera: { position: [number, number, number]; height: number; width: [number, number] };
  parallax: Record<string, number>;
  moshi: { node: string; scale: number };
}

/** Décor livré, rendu à la place du placeholder une fois chargé. */
interface RealArena {
  scene: THREE.Scene;
  cam: THREE.OrthographicCamera;
  cfg: ArenaConfig;
  sky: THREE.Mesh;
  far: THREE.Mesh;
  mixers: THREE.AnimationMixer[];
  moshiRoot: THREE.Object3D;
  moshi: Record<string, THREE.AnimationAction>;
  current: THREE.AnimationAction | null;
  idleT: number;
}

/** Humeur demandée par le jeu → animation de moshi.glb. */
const MOOD_CLIP: Record<MoshiMood, string> = {
  idle: 'idle', punch: 'punch', sleep: 'sleep', angry: 'angry', laugh: 'laugh', announce: 'announce',
};
export type MoshiMood = 'idle' | 'punch' | 'sleep' | 'angry' | 'laugh' | 'announce';

export class Background3D {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private clock = new THREE.Timer();
  private moshi = new THREE.Group();
  private moshiParts: { head?: THREE.Object3D; paw?: THREE.Object3D; body?: THREE.Object3D; eyes: THREE.Object3D[] } = { eyes: [] };
  private clouds: THREE.Object3D[] = [];
  private petals: THREE.InstancedMesh | null = null;
  private petalData: { x: number; y: number; z: number; s: number; r: number }[] = [];
  private mood: MoshiMood = 'idle';
  private moodT = 0;
  private targetCam = new THREE.Vector3(0, 6, 40);
  private mode: 'menu' | 'battle' = 'menu';
  private gradient = toonGradient();
  private arena: RealArena | null = null;
  private view = { x: 0.5, y: 0.5 };
  /**
   * Traitement « arrière-plan » du combat (src/config/arenaLook.ts) : uniforms partagés par tous les
   * matériaux du décor livré (look) et de Moshi (lookMoshi). x = saturation, y = contraste,
   * z = luminosité, w = voile ; lookStrength glisse de 0 (menus) à 1 (combat).
   */
  private look = { uLook: { value: new THREE.Vector4(1, 1, 1, 0) }, uHazeColor: { value: new THREE.Color() } };
  private lookMoshi = { uLook: { value: new THREE.Vector4(1, 1, 1, 0) }, uHazeColor: { value: new THREE.Color() } };
  private lookStrength = 0;
  private basePixelRatio = Math.min(window.devicePixelRatio, 1.5);

  constructor(container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
    this.renderer.setPixelRatio(this.basePixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    container.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 500);
    this.camera.position.copy(this.targetCam);

    this.scene.background = skyTexture();
    this.scene.fog = new THREE.Fog(0xffb38a, 80, 220);
    this.scene.add(new THREE.HemisphereLight(0xfff1e0, 0x6a4a7a, 1.4));
    const sun = new THREE.DirectionalLight(0xffe0b0, 2.2);
    sun.position.set(-30, 40, 20);
    this.scene.add(sun);

    this.buildShrine();
    this.buildMoshi();
    this.buildPetals();

    window.addEventListener('resize', () => this.resize());
    this.renderer.setAnimationLoop(() => this.tick());
  }

  /** En menu, les écrans affichent déjà Moshi en 2D : le Moshi 3D s'efface. */
  setMode(mode: 'menu' | 'battle') {
    this.mode = mode;
    this.moshi.visible = mode === 'battle';
    if (this.arena) this.arena.moshiRoot.visible = mode === 'battle';
    this.applyResolution();
  }

  /** En combat, le décor est rendu à résolution réduite (flou doux d'arrière-plan, moins de pixels). */
  private applyResolution() {
    const k = this.mode === 'battle' ? arenaLook(this.arenaId).bg.resolution : 1;
    const pr = this.basePixelRatio * k;
    if (Math.abs(this.renderer.getPixelRatio() - pr) > 1e-3) this.renderer.setPixelRatio(pr);
  }

  /** Met à jour les uniforms du traitement d'arrière-plan (interpolé entre menus et combat). */
  private updateLook(dt: number) {
    const target = this.mode === 'battle' ? 1 : 0;
    this.lookStrength += (target - this.lookStrength) * (1 - Math.pow(0.002, dt));
    if (Math.abs(target - this.lookStrength) < 1e-3) this.lookStrength = target;
    const bg = arenaLook(this.arenaId).bg;
    const set = (u: typeof this.look, k: number) => {
      const m = (v: number) => 1 + (v - 1) * k;
      u.uLook.value.set(m(bg.saturation), m(bg.contrast), m(bg.brightness), bg.haze * k);
      u.uHazeColor.value.setHex(bg.hazeColor, THREE.LinearSRGBColorSpace); // valeurs sRGB telles quelles (appliqué après la conversion)
    };
    set(this.look, this.lookStrength);
    set(this.lookMoshi, this.lookStrength * bg.moshi);
  }

  /** Ajoute le traitement d'arrière-plan à la fin du shader du matériau (aucune passe supplémentaire). */
  private patchLook(mat: THREE.Material, u: typeof this.look) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uLook = u.uLook;
      shader.uniforms.uHazeColor = u.uHazeColor;
      shader.fragmentShader = 'uniform vec4 uLook;\nuniform vec3 uHazeColor;\n' + shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `{
          vec3 c = gl_FragColor.rgb;
          c = mix(vec3(dot(c, vec3(0.299, 0.587, 0.114))), c, uLook.x);
          c = (c - 0.5) * uLook.y + 0.5;
          c = mix(c * uLook.z, uHazeColor, uLook.w);
          gl_FragColor.rgb = clamp(c, 0.0, 1.0);
        }
        #include <dithering_fragment>`,
      );
    };
    mat.customProgramCacheKey = () => 'mmg-look';
    mat.needsUpdate = true;
  }

  /**
   * Parallaxe : nx, ny = position de la caméra 2D normalisée (0..1) dans le monde.
   */
  setView(nx: number, ny: number) {
    this.view.x = nx;
    this.view.y = ny;
    this.targetCam.set((nx - 0.5) * 16, 6 + (0.5 - ny) * 6, 40);
  }

  setMood(mood: MoshiMood, duration = 2.5) {
    this.mood = mood;
    this.moodT = duration;
    if (this.arena) this.playMoshi(MOOD_CLIP[mood]);
  }

  /** Arène affichée / en cours de chargement (changer d'arène remplace le décor). */
  private arenaId: string | null = null;
  private arenaLoading: string | null = null;

  /** Charge le décor livré ; en cas d'absence ou d'erreur, le décor précédent reste affiché. */
  async loadArena(id = 'shrine-torii') {
    if (id === this.arenaId && !this.arenaLoading) return;
    if (id === this.arenaLoading) return;
    this.arenaLoading = id;
    const base = `assets/arenas/${id}/`;
    const gltf = new GLTFLoader();
    const tex = new THREE.TextureLoader();
    try {
      const [cfg, world, moshi, sky, far] = await Promise.all([
        fetch(`${base}scene.json`).then((r) => {
          if (!r.ok) throw new Error(`scene.json : ${r.status}`);
          return r.json() as Promise<ArenaConfig>;
        }),
        gltf.loadAsync(`${base}scene.glb`),
        gltf.loadAsync('assets/moshi/3d/moshi.glb'),
        tex.loadAsync(`${base}sky.png`),
        tex.loadAsync(`${base}bg_far.png`),
      ]);
      if (this.arenaLoading !== id) return; // une autre arène a été demandée entre-temps
      this.disposeArena();
      this.buildArena(cfg, world, moshi, sky, far);
      this.arenaId = id;
      this.applyResolution();
    } catch (e) {
      console.info('[bg3d] décor livré indisponible, placeholder conservé :', e);
    } finally {
      if (this.arenaLoading === id) this.arenaLoading = null;
    }
  }

  /** Libère le décor livré courant (géométries, matériaux, textures). */
  private disposeArena() {
    const a = this.arena;
    if (!a) return;
    this.arena = null;
    for (const m of a.mixers) m.stopAllAction();
    a.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
      for (const mat of mats) {
        for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose();
        mat.dispose();
      }
    });
  }

  private buildArena(cfg: ArenaConfig, world: GLTF, moshi: GLTF, skyTex: THREE.Texture, farTex: THREE.Texture) {
    const scene = new THREE.Scene();
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    cam.position.set(...cfg.camera.position);

    // Calques peints : ciel (fixe) et lointain (léger parallaxe), un peu plus grands que l'écran 21:9
    const [, maxW] = cfg.camera.width;
    const layer = (t: THREE.Texture, z: number, k: number) => {
      t.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(maxW * k, cfg.camera.height * k),
        new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }),
      );
      m.position.z = z;
      scene.add(m);
      return m;
    };
    const sky = layer(skyTex, -40, 1.12);
    const far = layer(farTex, -30, 1.12);

    scene.add(world.scene);
    const spot = world.scene.getObjectByName(cfg.moshi.node) ?? world.scene;
    moshi.scene.scale.setScalar(cfg.moshi.scale);
    spot.add(moshi.scene);

    // Animations : brise du décor en boucle, humeurs de Moshi à la demande
    const mixers: THREE.AnimationMixer[] = [];
    const worldMixer = new THREE.AnimationMixer(world.scene);
    world.animations.forEach((clip) => worldMixer.clipAction(clip).play());
    mixers.push(worldMixer);
    const moshiMixer = new THREE.AnimationMixer(moshi.scene);
    mixers.push(moshiMixer);
    const actions: Record<string, THREE.AnimationAction> = {};
    for (const clip of moshi.animations) actions[clip.name] = moshiMixer.clipAction(clip);

    // Traitement d'arrière-plan du combat : tout le décor, et Moshi plus légèrement
    const moshiMats = new Set<THREE.Material>();
    moshi.scene.traverse((o) => {
      const mat = (o as THREE.Mesh).material;
      for (const m of Array.isArray(mat) ? mat : mat ? [mat] : []) moshiMats.add(m);
    });
    const patched = new Set<THREE.Material>();
    scene.traverse((o) => {
      const mat = (o as THREE.Mesh).material;
      for (const m of Array.isArray(mat) ? mat : mat ? [mat] : []) {
        if (patched.has(m)) continue;
        patched.add(m);
        this.patchLook(m, moshiMats.has(m) ? this.lookMoshi : this.look);
      }
    });

    this.arena = { scene, cam, cfg, sky, far, mixers, moshiRoot: moshi.scene, moshi: actions, current: null, idleT: 0 };
    moshi.scene.visible = this.mode === 'battle';
    this.resize();
    this.playMoshi(MOOD_CLIP[this.moodT > 0 ? this.mood : 'idle']);
  }

  private playMoshi(name: string) {
    const a = this.arena;
    const next = a?.moshi[name] ?? a?.moshi.idle;
    if (!a || !next || next === a.current) return;
    next.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.25).play();
    a.current?.fadeOut(0.25);
    a.current = next;
  }

  private resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.arena) {
      // Hauteur fixe (7,2 unités) ; au-delà du 21:9, on garde la largeur maximale.
      const { cam, cfg } = this.arena;
      let halfH = cfg.camera.height / 2;
      let halfW = halfH * (w / h);
      const maxHalfW = cfg.camera.width[1] / 2;
      if (halfW > maxHalfW) {
        halfW = maxHalfW;
        halfH = halfW / (w / h);
      }
      cam.left = -halfW;
      cam.right = halfW;
      cam.top = halfH;
      cam.bottom = -halfH;
      cam.updateProjectionMatrix();
    }
  }

  /** Rendu du décor livré : parallaxe d'après la caméra 2D, animations. */
  private tickArena(t: number, dt: number) {
    const a = this.arena!;
    const { cam } = a;

    // Humeurs : retour à l'attente, et un coup d'œil de temps en temps
    if (this.moodT > 0) {
      this.moodT -= dt;
      if (this.moodT <= 0) {
        this.mood = 'idle';
        this.playMoshi('idle');
      }
    } else if ((a.idleT += dt) > 9) {
      a.idleT = 0;
      this.playMoshi('watch');
      this.moodT = 2.5;
    }

    const vx = this.mode === 'menu' ? 0.5 + Math.sin(t * 0.15) * 0.5 : this.view.x;
    const vy = this.mode === 'menu' ? 0.45 : this.view.y;
    const maxShift = Math.max(0, 10.2 - cam.right) * 0.7;
    const tx = (vx - 0.5) * 2 * maxShift;
    const ty = (0.5 - vy) * 0.5;
    const k = 1 - Math.pow(0.02, dt);
    cam.position.x += (tx - cam.position.x) * k;
    cam.position.y += (ty - cam.position.y) * k;
    // Le ciel suit la caméra, le lointain bouge à peine
    a.sky.position.set(cam.position.x, cam.position.y, a.sky.position.z);
    a.far.position.set(cam.position.x * 0.75, cam.position.y * 0.8, a.far.position.z);

    for (const m of a.mixers) m.update(dt);
    this.updateLook(dt);
    this.renderer.render(a.scene, cam);
  }

  private toon(color: number) {
    return new THREE.MeshToonMaterial({ color, gradientMap: this.gradient });
  }

  private buildShrine() {
    const s = this.scene;
    // Mer
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(600, 300), this.toon(0x3a7bd5));
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, -12, -60);
    s.add(sea);

    // Soleil couchant
    const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(14, 40), new THREE.MeshBasicMaterial({ color: 0xfff0c0, fog: false }));
    sunDisc.position.set(-40, 8, -180);
    s.add(sunDisc);

    // Montagnes (dont un volcan enneigé)
    const mountains: Array<[number, number, number, number, number]> = [
      [-70, -110, 34, 40, 0x6b5b95],
      [-20, -140, 50, 62, 0x5a4a85],
      [50, -120, 38, 46, 0x6b5b95],
      [95, -100, 26, 30, 0x7a6aa5],
    ];
    for (const [x, z, r, h, c] of mountains) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), this.toon(c));
      m.position.set(x, -12 + h / 2, z);
      s.add(m);
    }
    const snow = new THREE.Mesh(new THREE.ConeGeometry(15, 15, 7), this.toon(0xffffff));
    snow.position.set(-20, -12 + 62 - 7.5, -140);
    s.add(snow);

    // Pagode au loin
    const pagoda = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const w = 7 - i * 1.3;
      const body = new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, 2.2, w * 0.6), this.toon(0xf5ebdc));
      body.position.y = i * 3.2 + 1.1;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.8, 1.4, 4), this.toon(0x2b2b3a));
      roof.position.y = i * 3.2 + 2.8;
      roof.rotation.y = Math.PI / 4;
      pagoda.add(body, roof);
    }
    pagoda.position.set(38, -12, -70);
    s.add(pagoda);

    // Cerisiers
    for (const [x, z, sc] of [[-34, -40, 1.2], [30, -36, 1], [-50, -70, 1.4], [62, -60, 1.1]] as const) {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 7, 6), this.toon(0x5b3a26));
      trunk.position.y = 3.5;
      tree.add(trunk);
      for (let i = 0; i < 5; i++) {
        const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6 + Math.random(), 0), this.toon(0xffa8c5));
        blob.position.set((Math.random() - 0.5) * 5, 7 + Math.random() * 2.5, (Math.random() - 0.5) * 3);
        tree.add(blob);
      }
      tree.scale.setScalar(sc);
      tree.position.set(x, -12, z);
      s.add(tree);
    }

    // Nuages
    for (let i = 0; i < 6; i++) {
      const cloud = new THREE.Group();
      for (let j = 0; j < 4; j++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(3 + Math.random() * 2, 10, 8), this.toon(0xfff6ee));
        puff.position.set(j * 4 - 6, Math.random() * 1.5, Math.random() * 2);
        cloud.add(puff);
      }
      cloud.position.set(-120 + i * 45, 20 + Math.random() * 14, -100 - Math.random() * 40);
      this.clouds.push(cloud);
      s.add(cloud);
    }
  }

  /** Moshi, Scottish Fold, sur son nuage — placeholder de moshi.glb. */
  private buildMoshi() {
    const fur = this.toon(0xd9d2c5);
    const cream = this.toon(0xf6efe2);
    const ink = new THREE.MeshBasicMaterial({ color: 0x1b1b2f });
    const pink = this.toon(0xff8fb1);

    const cloud = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(3.4, 12, 10), this.toon(0xffffff));
      p.position.set(Math.cos(i) * 5, Math.sin(i * 2) * 0.6, Math.sin(i) * 2.5);
      cloud.add(p);
    }
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(9, 1.4, 7), this.toon(0xe63a2e));
    cushion.position.y = 2.6;
    cloud.add(cushion);

    const body = new THREE.Mesh(new THREE.SphereGeometry(4, 20, 16), fur);
    body.scale.set(1.15, 0.9, 1);
    body.position.y = 6;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(3, 16, 12), cream);
    belly.position.set(0, 5.6, 1.6);
    const sash = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.35, 8, 24), this.toon(0x2e3a87));
    sash.rotation.x = Math.PI / 2;
    sash.position.y = 5.2;

    const head = new THREE.Group();
    const skull = new THREE.Mesh(new THREE.SphereGeometry(3.6, 24, 18), fur);
    head.add(skull);
    // Oreilles PLIÉES vers l'avant
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 8), fur);
      ear.scale.set(1.3, 0.45, 1);
      ear.position.set(side * 1.9, 3.1, 0.9);
      ear.rotation.x = 0.5;
      head.add(ear);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 10), ink);
      eye.position.set(side * 1.4, 0.4, 3.2);
      eye.scale.z = 0.5;
      head.add(eye);
      this.moshiParts.eyes.push(eye);
      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      shine.position.set(side * 1.4 - 0.25, 0.7, 3.55);
      head.add(shine);
      const blush = new THREE.Mesh(new THREE.CircleGeometry(0.6, 12), new THREE.MeshBasicMaterial({ color: 0xff8fb1, transparent: true, opacity: 0.6 }));
      blush.position.set(side * 2.4, -0.6, 2.9);
      head.add(blush);
    }
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.4, 3), pink);
    nose.rotation.x = Math.PI;
    nose.position.set(0, -0.4, 3.55);
    head.add(nose);
    head.position.y = 11.2;

    const paw = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 10), cream);
    paw.position.set(3.8, 7, 2);

    // Éventail gunbai
    const fan = new THREE.Mesh(new THREE.CircleGeometry(1.6, 20), this.toon(0xf2c14e));
    fan.position.set(-4.4, 8.5, 1.5);
    fan.rotation.z = 0.3;

    this.moshi.add(cloud, body, belly, sash, head, paw, fan);
    this.moshiParts.head = head;
    this.moshiParts.paw = paw;
    this.moshiParts.body = body;
    this.moshi.position.set(0, 14, -75);
    this.moshi.scale.setScalar(1.6);
    this.scene.add(this.moshi);
  }

  private buildPetals() {
    const n = 80;
    const geo = new THREE.PlaneGeometry(0.5, 0.3);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffc2d4, side: THREE.DoubleSide });
    this.petals = new THREE.InstancedMesh(geo, mat, n);
    for (let i = 0; i < n; i++) {
      this.petalData.push({
        x: (Math.random() - 0.5) * 120,
        y: Math.random() * 50 - 10,
        z: -Math.random() * 60 + 10,
        s: 0.5 + Math.random(),
        r: Math.random() * 6,
      });
    }
    this.scene.add(this.petals);
  }

  private tick() {
    this.clock.update();
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.getElapsed();
    if (this.arena) return this.tickArena(t, dt);

    // Caméra : parallaxe en combat, lent travelling en menu
    if (this.mode === 'menu') this.targetCam.set(Math.sin(t * 0.15) * 8, 7, 40);
    this.camera.position.lerp(this.targetCam, 1 - Math.pow(0.02, dt));
    this.camera.lookAt(this.camera.position.x * 0.6, 8, -60);

    for (const c of this.clouds) {
      c.position.x += dt * 1.5;
      if (c.position.x > 150) c.position.x = -150;
    }

    // Pétales
    if (this.petals) {
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const e = new THREE.Euler();
      const p = new THREE.Vector3();
      const sc = new THREE.Vector3(1, 1, 1);
      this.petalData.forEach((d, i) => {
        d.y -= dt * 2 * d.s;
        d.x += dt * 1.5;
        d.r += dt * 2;
        if (d.y < -12) {
          d.y = 40;
          d.x = (Math.random() - 0.5) * 120;
        }
        e.set(d.r, d.r * 0.7, 0);
        q.setFromEuler(e);
        p.set(d.x + Math.sin(t + i) * 2, d.y, d.z);
        m.compose(p, q, sc);
        this.petals!.setMatrixAt(i, m);
      });
      this.petals.instanceMatrix.needsUpdate = true;
    }

    this.animateMoshi(t, dt);
    this.renderer.render(this.scene, this.camera);
  }

  private animateMoshi(t: number, dt: number) {
    const { head, paw, body, eyes } = this.moshiParts;
    if (!head || !paw || !body) return;
    if (this.moodT > 0) {
      this.moodT -= dt;
      if (this.moodT <= 0) this.mood = 'idle';
    }
    // respiration
    body.scale.y = 0.9 + Math.sin(t * 1.5) * 0.02;
    this.moshi.position.y = 14 + Math.sin(t * 0.8) * 0.6;
    head.rotation.set(0, 0, Math.sin(t * 0.7) * 0.06);
    paw.position.set(3.8, 7, 2);
    paw.scale.setScalar(1);
    eyes.forEach((e) => (e.scale.y = 1));

    // clignement
    if (Math.sin(t * 0.9) > 0.995) eyes.forEach((e) => (e.scale.y = 0.1));

    switch (this.mood) {
      case 'punch': {
        const k = Math.max(0, Math.sin((1 - this.moodT / 2.5) * Math.PI * 3));
        paw.position.set(3.8 - k * 2, 7 + k * 6 - (k > 0.9 ? 8 : 0), 2 + k * 4);
        paw.scale.setScalar(1 + k * 1.5);
        break;
      }
      case 'sleep':
        eyes.forEach((e) => (e.scale.y = 0.12));
        head.rotation.z = 0.25 + Math.sin(t) * 0.05;
        break;
      case 'angry':
        head.rotation.z = Math.sin(t * 30) * 0.08;
        break;
      case 'laugh':
        head.rotation.x = Math.sin(t * 14) * 0.15;
        break;
      case 'announce':
        paw.position.set(4.6, 11 + Math.sin(t * 6) * 0.5, 2);
        break;
    }
  }
}

function skyTexture() {
  const c = document.createElement('canvas');
  c.width = 2;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#3b2a6b');
  g.addColorStop(0.45, '#d4628a');
  g.addColorStop(0.75, '#ffb38a');
  g.addColorStop(1, '#ffe2b8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 2, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Dégradé à 3 paliers pour l'effet cel-shading. */
function toonGradient() {
  const data = new Uint8Array([90, 170, 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

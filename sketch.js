let particulas = [];
let explosiones = [];
let centro;

let masaSol = 40;
let radioSol = 40;

const MAX_PARTICULAS = 150;
let spawnRate = 0.1;

let estado = "normal";
let preTimer = 0;
let supernovaTimer = 0;

const MASA_MAX = 150;
const RADIO_MAX = 200;

function setup() {
  let canvas = createCanvas(700, 450);
  canvas.parent("canvas-container");

  centro = createVector(width / 2, height / 2);

  iniciarSistema();
}

function iniciarSistema() {
  particulas = [];
  explosiones = [];

  masaSol = 40;
  radioSol = 40;

  estado = "normal";

  for (let i = 0; i < 50; i++) {
    particulas.push(new Particula(random(width), random(height), "orbita"));
  }
}

function draw() {
  fondo();

  if (estado === "supernova") {
    manejarSupernova();
    return;
  }

  if (estado === "pre") {
    manejarPreSupernova();
  }

  dibujarCentro();

  if (estado === "normal" && random() < spawnRate && particulas.length < MAX_PARTICULAS) {
    spawnDesdeBorde();
  }

  for (let i = particulas.length - 1; i >= 0; i--) {
    let p = particulas[i];

    p.aplicarGravedad(centro);
    p.update();

    let d = dist(p.pos.x, p.pos.y, centro.x, centro.y);

    if (d < radioSol && estado === "normal") {
      masaSol += 0.4;

      let nuevoRadio = sqrt(masaSol) * 6;
      radioSol = max(radioSol, nuevoRadio);
      radioSol = min(radioSol, RADIO_MAX);

      crearExplosion(p.pos.x, p.pos.y);
      particulas.splice(i, 1);
      continue;
    }

    p.show();
  }

  for (let i = explosiones.length - 1; i >= 0; i--) {
    explosiones[i].update();
    explosiones[i].show();

    if (explosiones[i].alpha <= 0) {
      explosiones.splice(i, 1);
    }
  }

  if ((masaSol >= MASA_MAX || radioSol >= RADIO_MAX) && estado === "normal") {
    estado = "pre";
    preTimer = 0;
  }
}

function fondo() {
  let t = map(masaSol, 40, MASA_MAX, 0, 1);
  t = constrain(t, 0, 1);

  let pulso = 0;

  if (estado === "pre") {
    pulso = sin(frameCount * 0.2) * 0.1;
  }

  let colorArriba = lerpColor(
    color(40, 10, 60),
    color(120, 20, 80),
    t + pulso
  );

  let colorAbajo = lerpColor(
    color(5, 1, 10),
    color(30, 5, 20),
    t + pulso
  );

  for (let y = 0; y < height; y++) {
    let inter = map(y, 0, height, 0, 1);
    let c = lerpColor(colorArriba, colorAbajo, inter);
    stroke(c);
    line(0, y, width, y);
  }
}

function dibujarCentro() {
  push();

  let offset = createVector(0, 0);

  if (estado === "pre") {
    offset = p5.Vector.random2D().mult(3);
  }

  drawingContext.shadowBlur = estado === "pre" ? 100 : 60;

  let t = map(masaSol, 40, MASA_MAX, 0, 1);
  t = constrain(t, 0, 1);

  let colorSol;

  if (t < 0.5) {
    colorSol = lerpColor(color(255, 200, 50), color(255, 100, 150), t * 2);
  } else {
    colorSol = lerpColor(color(255, 100, 150), color(255, 255, 255), (t - 0.5) * 2);
  }

  drawingContext.shadowColor = colorSol.toString();

  fill(colorSol);
  noStroke();

  let size = radioSol * 2;

  if (estado === "pre") {
    size += sin(frameCount * 0.3) * 12;
  }

  circle(centro.x + offset.x, centro.y + offset.y, size);

  pop();
}

function manejarPreSupernova() {
  preTimer++;

  if (frameCount % 8 === 0) {
    crearExplosion(centro.x + random(-30, 30), centro.y + random(-30, 30));
  }

  if (preTimer > 80) {
    activarSupernova();
  }
}

function activarSupernova() {
  estado = "supernova";
  supernovaTimer = 0;

  for (let i = 0; i < 300; i++) {
    explosiones.push(new Chispa(centro.x, centro.y, true));
  }

  particulas = [];
}

function manejarSupernova() {
  supernovaTimer++;

  background(255, 255, 255, 120);

  for (let i = explosiones.length - 1; i >= 0; i--) {
    explosiones[i].update();
    explosiones[i].show();

    if (explosiones[i].alpha <= 0) {
      explosiones.splice(i, 1);
    }
  }

  if (supernovaTimer > 110) {
    iniciarSistema();
  }
}

function spawnDesdeBorde() {
  let lado = floor(random(4));
  let x, y;

  if (lado === 0) { x = random(width); y = -20; }
  else if (lado === 1) { x = random(width); y = height + 20; }
  else if (lado === 2) { x = -20; y = random(height); }
  else { x = width + 20; y = random(height); }

  particulas.push(new Particula(x, y, "cae"));
}

function mousePressed() {
  if (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
    particulas.push(new Particula(mouseX, mouseY, "cae"));
  }
}

class Particula {
  constructor(x, y, tipo) {
    this.pos = createVector(x, y);
    this.tipo = tipo;

    let dir = p5.Vector.sub(this.pos, centro);
    let tangente = createVector(-dir.y, dir.x);

    let sentido = random() < 0.5 ? -1 : 1;
    tangente.mult(sentido);
    tangente.normalize();

    if (tipo === "orbita") {
      tangente.mult(random(1, 3));
      this.vel = tangente;
    } else {
      let impulso = p5.Vector.random2D().mult(random(1, 2));
      tangente.mult(random(1.5, 3));
      this.vel = p5.Vector.add(tangente, impulso);
    }

    this.trail = [];
  }

  aplicarGravedad(target) {
    let fuerza = p5.Vector.sub(target, this.pos);
    let distancia = constrain(fuerza.mag(), 20, 250);

    let intensidad = (masaSol * 0.08) / distancia;

    fuerza.normalize();
    fuerza.mult(intensidad);

    this.vel.add(fuerza);
  }

  update() {
    this.pos.add(this.vel);

    if (this.tipo === "cae") {
      this.vel.mult(0.995);
    }

    this.trail.push(this.pos.copy());
    if (this.trail.length > 20) this.trail.shift();
  }

  show() {
    noFill();
    stroke(255, 80);

    beginShape();
    for (let v of this.trail) vertex(v.x, v.y);
    endShape();

    noStroke();
    fill(255);
    circle(this.pos.x, this.pos.y, 3);
  }
}

class Chispa {
  constructor(x, y, fuerte = false) {
    this.pos = createVector(x, y);
    this.vel = p5.Vector.random2D().mult(fuerte ? random(6, 14) : random(2, 4));
    this.alpha = 255;
  }

  update() {
    this.pos.add(this.vel);
    this.alpha -= 6;
  }

  show() {
    noStroke();
    fill(255, this.alpha);
    circle(this.pos.x, this.pos.y, 3);
  }
}

function crearExplosion(x, y) {
  for (let i = 0; i < 8; i++) {
    explosiones.push(new Chispa(x, y));
  }
}

new p5((p) => {
  const ancho = 700;
  const alto = 450;

  let avance = 0;

  const largoModulo = 260;
  const cantidadModulos = 12;

  p.setup = () => {
    let canvas = p.createCanvas(ancho, alto, p.WEBGL);
    canvas.parent("backrooms-container");
    p.noStroke();
  };

  p.draw = () => {
    p.background(20, 17, 9);

    avance += 1.4;

    if (avance >= largoModulo) {
      avance = 0;
    }

    p.camera(
      0, -70, 420,
      0, -75, -500,
      0, 1, 0
    );

    p.perspective(p.PI / 3.2, ancho / alto, 10, 3000);

    p.ambientLight(85, 75, 45);
    p.pointLight(255, 232, 150, 0, -140, 180);

    dibujarPasillo();
  };

  function dibujarPasillo() {
    for (let i = 0; i < cantidadModulos; i++) {
      let z = 260 - i * largoModulo + avance;

      dibujarPiso(z);
      dibujarTecho(z);

      dibujarMuro(-190, -35, z, 24, 210, largoModulo);
      dibujarMuro(190, -35, z, 24, 210, largoModulo);

      dibujarParedCorta(-95, -35, z - 60);
      dibujarParedCorta(95, -35, z - 150);

      dibujarLuz(0, -170, z - 70);
    }
  }

  function dibujarPiso(z) {
    p.push();
    p.translate(0, 85, z);
    p.rotateX(p.HALF_PI);
    p.ambientMaterial(92, 82, 43);
    p.plane(400, largoModulo);
    dibujarGrilla(400, largoModulo);
    p.pop();
  }

  function dibujarTecho(z) {
    p.push();
    p.translate(0, -190, z);
    p.rotateX(p.HALF_PI);
    p.ambientMaterial(66, 58, 31);
    p.plane(400, largoModulo);
    p.pop();
  }

  function dibujarMuro(x, y, z, w, h, d) {
    p.push();
    p.translate(x, y, z);
    p.ambientMaterial(185, 168, 96);
    p.box(w, h, d);
    p.pop();
  }

  function dibujarParedCorta(x, y, z) {
    p.push();
    p.translate(x, y, z);
    p.ambientMaterial(178, 160, 88);
    p.box(120, 210, 22);
    p.pop();
  }

  function dibujarLuz(x, y, z) {
    p.push();
    p.translate(x, y, z);
    p.emissiveMaterial(255, 238, 165);
    p.box(95, 8, 30);
    p.pointLight(255, 225, 140, x, y + 30, z);
    p.pop();
  }

  function dibujarGrilla(w, d) {
    p.push();
    p.translate(0, 0, 1);
    p.stroke(120, 108, 58);
    p.strokeWeight(1);

    for (let x = -w / 2; x <= w / 2; x += 40) {
      p.line(x, -d / 2, x, d / 2);
    }

    for (let z = -d / 2; z <= d / 2; z += 40) {
      p.line(-w / 2, z, w / 2, z);
    }

    p.noStroke();
    p.pop();
  }
});
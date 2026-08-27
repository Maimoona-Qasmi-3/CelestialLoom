export class Vector {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }

  add(v) {
    return new Vector(this.x + v.x, this.y + v.y);
  }

  addEq(v) {
    this.x += v.x;
    this.y += v.y;
    return this;
  }

  sub(v) {
    return new Vector(this.x - v.x, this.y - v.y);
  }

  subEq(v) {
    this.x -= v.x;
    this.y -= v.y;
    return this;
  }

  mult(n) {
    return new Vector(this.x * n, this.y * n);
  }

  multEq(n) {
    this.x *= n;
    this.y *= n;
    return this;
  }

  div(n) {
    if (n === 0) return new Vector(0, 0);
    return new Vector(this.x / n, this.y / n);
  }

  divEq(n) {
    if (n === 0) {
      this.x = 0;
      this.y = 0;
    } else {
      this.x /= n;
      this.y /= n;
    }
    return this;
  }

  magSq() {
    return this.x * this.x + this.y * this.y;
  }

  mag() {
    return Math.sqrt(this.magSq());
  }

  distSq(v) {
    const dx = this.x - v.x;
    const dy = this.y - v.y;
    return dx * dx + dy * dy;
  }

  dist(v) {
    return Math.sqrt(this.distSq(v));
  }

  normalize() {
    const m = this.mag();
    if (m === 0) return new Vector(0, 0);
    return new Vector(this.x / m, this.y / m);
  }

  limit(max) {
    const mSq = this.magSq();
    if (mSq > max * max) {
      this.divEq(Math.sqrt(mSq)).multEq(max);
    }
    return this;
  }

  clone() {
    return new Vector(this.x, this.y);
  }

  set(x, y) {
    this.x = x;
    this.y = y;
    return this;
  }
}

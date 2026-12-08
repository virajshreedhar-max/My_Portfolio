interface Bug {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  alive: boolean;
  squashT: number;
}

interface Gem {
  x: number;
  y: number;
  taken: boolean;
  phase: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

type GameState = "title" | "play" | "dead" | "over" | "win";

const TILE = 48;
const ROWS = 15;
const COLS = 152;
const VIEW_W = 1280;
const VIEW_H = 720;

export class PlatformGame {
  private grid: string[][] = [];
  private state: GameState = "title";
  private px = 120;
  private py = 480;
  private readonly pw = 30;
  private readonly ph = 44;
  private vx = 0;
  private vy = 0;
  private onGround = false;
  private coyote = 0;
  private jumpBuf = 0;
  private invuln = 0;
  private facing = 1;
  private runTime = 0;

  private checkpointX = 120;
  private checkpointY = 480;
  private checkpointHit = false;
  private readonly cpCol = 72;
  private readonly goalCol = 146;

  private lives = 3;
  private score = 0;
  private best = 0;
  private gemsTaken = 0;
  private totalGems = 32;
  private elapsed = 0;
  private deadTimer = 0;
  private newBest = false;
  private camX = 0;

  private bugs: Bug[] = [];
  private gems: Gem[] = [];
  private sparks: Spark[] = [];

  private keys = {
    left: false,
    right: false,
    jump: false,
  };
  private prevJump = false;

  constructor() {
    try {
      const saved = localStorage.getItem("nightDeskDebugRunBest");
      if (saved) this.best = parseInt(saved, 10) || 0;
    } catch {
      // ignore storage failure
    }
    this.buildLevel();
  }

  private buildLevel(): void {
    // Empty grid: '.' = air, '#' = ground, 'B' = brick, '-' = one-way platform
    const g: string[][] = Array.from({ length: ROWS }, () =>
      Array.from({ length: COLS }, () => ".")
    );

    // Two rows of solid ground at bottom (rows 13, 14)
    for (let c = 0; c < COLS; c++) {
      g[13][c] = "#";
      g[14][c] = "#";
    }

    // ~5 pits
    const pits: [number, number][] = [
      [19, 22],
      [41, 44],
      [64, 67],
      [94, 98],
      [121, 125],
    ];
    for (const [a, b] of pits) {
      for (let c = a; c <= b; c++) {
        g[13][c] = ".";
        g[14][c] = ".";
      }
    }

    // ~16 brick runs at varied heights
    const bricks: [number, number, number][] = [
      [10, 8, 12],
      [10, 15, 17],
      [9, 24, 28],
      [10, 32, 36],
      [8, 37, 40],
      [9, 46, 50],
      [7, 52, 56],
      [10, 58, 62],
      [9, 75, 79],
      [7, 81, 85],
      [10, 87, 91],
      [9, 100, 104],
      [7, 106, 110],
      [10, 113, 117],
      [8, 127, 131],
      [10, 133, 136],
    ];
    for (const [r, c1, c2] of bricks) {
      for (let c = c1; c <= c2; c++) {
        g[r][c] = "B";
      }
    }

    // ~5 thin one-way platforms
    const platforms: [number, number, number][] = [
      [11, 19, 22],
      [8, 29, 32],
      [10, 64, 67],
      [9, 94, 98],
      [10, 121, 125],
    ];
    for (const [r, c1, c2] of platforms) {
      for (let c = c1; c <= c2; c++) {
        g[r][c] = "-";
      }
    }

    // 5-step staircase near the end (cols 138..142)
    for (let step = 0; step < 5; step++) {
      const col = 138 + step;
      for (let r = 12; r >= 12 - step; r--) {
        g[r][col] = "B";
      }
    }

    this.grid = g;

    // 32 gems ("commits") placed along the route
    const gemCoords: [number, number][] = [
      [9, 11], [7, 15], [7, 17], [8, 20], [8, 21],
      [6, 26], [6, 30], [7, 34], [5, 38], [5, 39],
      [6, 48], [4, 53], [4, 55], [7, 60], [7, 65],
      [7, 66], [11, 70], [6, 77], [4, 82], [4, 84],
      [7, 89], [6, 95], [6, 97], [6, 102], [4, 107],
      [4, 109], [7, 115], [7, 122], [7, 124], [5, 129],
      [7, 135], [6, 142],
    ];
    this.gems = gemCoords.slice(0, 32).map(([r, c], i) => ({
      x: c * TILE + TILE / 2,
      y: r * TILE + TILE / 2,
      taken: false,
      phase: i * 0.45,
    }));
    this.totalGems = this.gems.length;

    // ~12 bugs patrolling ground segments
    const bugCols = [14, 27, 35, 49, 59, 77, 88, 103, 114, 128, 135, 144];
    this.bugs = bugCols.map((c, idx) => ({
      x: c * TILE + 8,
      y: 13 * TILE - 30,
      w: 32,
      h: 30,
      vx: idx % 2 === 0 ? -70 : 70,
      alive: true,
      squashT: 0,
    }));
  }

  public startNewRun(): void {
    this.buildLevel();
    this.lives = 3;
    this.score = 0;
    this.gemsTaken = 0;
    this.elapsed = 0;
    this.newBest = false;
    this.checkpointHit = false;
    this.checkpointX = 2.5 * TILE;
    this.checkpointY = 13 * TILE - this.ph;
    this.respawnPlayer();
    this.invuln = 0;
    this.state = "play";
  }

  private respawnPlayer(): void {
    this.px = this.checkpointX;
    this.py = this.checkpointY;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.coyote = 0;
    this.jumpBuf = 0;
    this.invuln = 1.2;
  }

  public resetToTitle(): void {
    this.state = "title";
    this.keys.left = false;
    this.keys.right = false;
    this.keys.jump = false;
    this.prevJump = false;
  }

  public getState(): GameState {
    return this.state;
  }

  public press(): void {
    if (this.state === "title" || this.state === "over" || this.state === "win") {
      this.startNewRun();
      return;
    }
    if (this.state === "play") {
      this.jumpBuf = 0.15;
    }
  }

  public setKey(code: string, down: boolean): void {
    if (code === "ArrowLeft" || code === "KeyA") {
      this.keys.left = down;
    } else if (code === "ArrowRight" || code === "KeyD") {
      this.keys.right = down;
    } else if (code === "Space" || code === "ArrowUp" || code === "KeyW") {
      if (down && !this.keys.jump) {
        if (this.state === "title" || this.state === "over" || this.state === "win") {
          this.startNewRun();
        } else if (this.state === "play") {
          this.jumpBuf = 0.15;
        }
      }
      this.keys.jump = down;
    } else if (code === "Enter" && down) {
      this.press();
    }
  }

  private isSolid(r: number, c: number): boolean {
    if (c < 0 || c >= COLS) return true;
    if (r < 0 || r >= ROWS) return false;
    const ch = this.grid[r][c];
    return ch === "#" || ch === "B";
  }

  private isOneWay(r: number, c: number): boolean {
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return false;
    return this.grid[r][c] === "-";
  }

  private spawnSparks(x: number, y: number, color: string, count = 10): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 90 + Math.random() * 180;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        life: 0.45 + Math.random() * 0.25,
        color,
      });
    }
  }

  private loseLife(): void {
    this.lives -= 1;
    this.spawnSparks(this.px + this.pw / 2, this.py + this.ph / 2, "#ff5f57", 14);
    if (this.lives <= 0) {
      this.state = "over";
      this.saveBest();
    } else {
      this.state = "dead";
      this.deadTimer = 0.65;
    }
  }

  private saveBest(): void {
    if (this.score > this.best) {
      this.best = this.score;
      this.newBest = true;
      try {
        localStorage.setItem("nightDeskDebugRunBest", String(this.best));
      } catch {
        // ignore
      }
    }
  }

  public update(rawDt: number): void {
    const dt = Math.min(0.05, Math.max(0, rawDt));
    this.runTime += dt;

    // Update sparks regardless of state
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 600 * dt;
      s.life -= dt;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }

    if (this.state === "dead") {
      this.deadTimer -= dt;
      if (this.deadTimer <= 0) {
        this.respawnPlayer();
        this.state = "play";
      }
      return;
    }

    if (this.state !== "play") {
      this.prevJump = this.keys.jump;
      return;
    }

    this.elapsed += dt;
    if (this.invuln > 0) this.invuln = Math.max(0, this.invuln - dt);
    if (this.coyote > 0) this.coyote = Math.max(0, this.coyote - dt);
    if (this.jumpBuf > 0) this.jumpBuf = Math.max(0, this.jumpBuf - dt);

    // Variable jump height cut when jump key released while rising faster than -300
    if (!this.keys.jump && this.prevJump && this.vy < -300) {
      this.vy = -300;
    }
    this.prevJump = this.keys.jump;

    // Horizontal movement
    const dir = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
    const accel = this.onGround ? 2600 : 1700;
    const decel = this.onGround ? 2400 : 900;
    const maxSpd = 360;

    if (dir !== 0) {
      this.facing = dir;
      this.vx += dir * accel * dt;
      if (this.vx > maxSpd) this.vx = maxSpd;
      if (this.vx < -maxSpd) this.vx = -maxSpd;
    } else {
      if (this.vx > 0) this.vx = Math.max(0, this.vx - decel * dt);
      else if (this.vx < 0) this.vx = Math.min(0, this.vx + decel * dt);
    }

    // Jump execution (coyote + buffer)
    if (this.jumpBuf > 0 && (this.onGround || this.coyote > 0)) {
      this.vy = -900;
      this.onGround = false;
      this.coyote = 0;
      this.jumpBuf = 0;
    }

    // Gravity
    this.vy = Math.min(1100, this.vy + 2300 * dt);

    // X collision
    this.px += this.vx * dt;
    if (this.px < 0) {
      this.px = 0;
      this.vx = 0;
    }
    const rTop = Math.floor(this.py / TILE);
    const rBot = Math.floor((this.py + this.ph - 0.01) / TILE);
    if (this.vx > 0) {
      const cRight = Math.floor((this.px + this.pw) / TILE);
      for (let r = rTop; r <= rBot; r++) {
        if (this.isSolid(r, cRight)) {
          this.px = cRight * TILE - this.pw - 0.01;
          this.vx = 0;
          break;
        }
      }
    } else if (this.vx < 0) {
      const cLeft = Math.floor(this.px / TILE);
      for (let r = rTop; r <= rBot; r++) {
        if (this.isSolid(r, cLeft)) {
          this.px = (cLeft + 1) * TILE + 0.01;
          this.vx = 0;
          break;
        }
      }
    }

    // Y collision
    const prevBottom = this.py + this.ph;
    const wasOnGround = this.onGround;
    this.py += this.vy * dt;
    this.onGround = false;

    const cL = Math.floor((this.px + 2) / TILE);
    const cR = Math.floor((this.px + this.pw - 2) / TILE);

    if (this.vy >= 0) {
      const rFoot = Math.floor((this.py + this.ph) / TILE);
      for (let c = cL; c <= cR; c++) {
        const solid = this.isSolid(rFoot, c);
        const oneWay =
          this.isOneWay(rFoot, c) && prevBottom <= rFoot * TILE + 8;
        if (solid || oneWay) {
          this.py = rFoot * TILE - this.ph;
          this.vy = 0;
          this.onGround = true;
          break;
        }
      }
    } else {
      const rHead = Math.floor(this.py / TILE);
      for (let c = cL; c <= cR; c++) {
        if (this.isSolid(rHead, c)) {
          this.py = (rHead + 1) * TILE;
          this.vy = 0;
          break;
        }
      }
    }

    if (wasOnGround && !this.onGround && this.vy >= 0) {
      this.coyote = 0.1;
    }
    if (this.onGround) {
      this.coyote = 0.1;
    }

    // Pit fall check
    if (this.py > VIEW_H + 60) {
      this.loseLife();
      return;
    }

    // Checkpoint around column 72
    const cpX = this.cpCol * TILE;
    if (!this.checkpointHit && this.px + this.pw >= cpX) {
      this.checkpointHit = true;
      this.checkpointX = cpX;
      this.checkpointY = 13 * TILE - this.ph;
      this.spawnSparks(cpX + 16, 12 * TILE, "#7fe0c3", 12);
    }

    // Gems collection
    const pcx = this.px + this.pw / 2;
    const pcy = this.py + this.ph / 2;
    for (const gem of this.gems) {
      if (gem.taken) continue;
      if (Math.hypot(pcx - gem.x, pcy - gem.y) < 28) {
        gem.taken = true;
        this.gemsTaken += 1;
        this.score += 100;
        this.spawnSparks(gem.x, gem.y, "#7fe0c3", 8);
      }
    }

    // Update bugs & check collisions
    for (const bug of this.bugs) {
      if (!bug.alive) {
        if (bug.squashT > 0) bug.squashT = Math.max(0, bug.squashT - dt);
        continue;
      }
      bug.x += bug.vx * dt;
      const aheadX = bug.vx > 0 ? bug.x + bug.w + 2 : bug.x - 2;
      const aheadCol = Math.floor(aheadX / TILE);
      const bugRow = Math.floor((bug.y + bug.h - 4) / TILE);
      const groundRow = Math.floor((bug.y + bug.h + 4) / TILE);
      if (this.isSolid(bugRow, aheadCol) || !this.isSolid(groundRow, aheadCol)) {
        bug.vx = -bug.vx;
      }

      // Player vs bug AABB
      const overlap =
        this.px < bug.x + bug.w - 4 &&
        this.px + this.pw > bug.x + 4 &&
        this.py < bug.y + bug.h &&
        this.py + this.ph > bug.y;

      if (overlap) {
        const stomping = this.vy > 40 && prevBottom <= bug.y + 18;
        if (stomping) {
          bug.alive = false;
          bug.squashT = 0.35;
          this.vy = -560;
          this.score += 150;
          this.spawnSparks(bug.x + bug.w / 2, bug.y + 10, "#f2a65a", 12);
        } else if (this.invuln <= 0) {
          this.loseLife();
          return;
        }
      }
    }

    // Goal rocket check around col 146
    const goalX = this.goalCol * TILE;
    if (this.px + this.pw >= goalX && this.px <= goalX + 56 && this.py + this.ph >= 9 * TILE) {
      const timeBonus = Math.max(0, Math.floor(300 - this.elapsed)) * 5;
      this.score += this.lives * 500 + timeBonus;
      this.saveBest();
      this.spawnSparks(goalX + 24, 11 * TILE, "#f2a65a", 22);
      this.state = "win";
    }

    // Camera follows player (~35% from left), clamped to level
    const targetCam = this.px - VIEW_W * 0.35;
    const maxCam = COLS * TILE - VIEW_W;
    this.camX = Math.max(0, Math.min(maxCam, targetCam));
  }

  public draw(ctx: CanvasRenderingContext2D): void {
    // Editor dark background
    ctx.fillStyle = "#0b1020";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Subtle parallax code grid lines
    ctx.strokeStyle = "rgba(122, 168, 255, 0.06)";
    ctx.lineWidth = 1;
    const gridOff = -(this.camX * 0.35) % 64;
    for (let x = gridOff; x < VIEW_W; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, VIEW_H);
      ctx.stroke();
    }
    for (let y = 48; y < VIEW_H; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VIEW_W, y);
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(-Math.round(this.camX), 0);

    const startCol = Math.max(0, Math.floor(this.camX / TILE) - 1);
    const endCol = Math.min(COLS - 1, Math.ceil((this.camX + VIEW_W) / TILE) + 1);

    // Draw level tiles
    for (let r = 0; r < ROWS; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const ch = this.grid[r][c];
        if (ch === ".") continue;
        const x = c * TILE;
        const y = r * TILE;
        if (ch === "#") {
          ctx.fillStyle = "#141e38";
          ctx.fillRect(x, y, TILE, TILE);
          if (r === 13) {
            ctx.fillStyle = "#2b4278";
            ctx.fillRect(x, y, TILE, 5);
          }
          ctx.strokeStyle = "rgba(130, 170, 255, 0.14)";
          ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
        } else if (ch === "B") {
          ctx.fillStyle = "#1e2b4d";
          ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
          ctx.strokeStyle = "#82aaff";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 2.5, y + 2.5, TILE - 5, TILE - 5);
          ctx.fillStyle = "rgba(199, 146, 234, 0.55)";
          ctx.font = '500 14px "JetBrains Mono", monospace';
          ctx.fillText("{ }", x + 11, y + 29);
        } else if (ch === "-") {
          ctx.fillStyle = "#f2a65a";
          ctx.fillRect(x + 2, y, TILE - 4, 8);
          ctx.fillStyle = "rgba(242, 166, 90, 0.22)";
          ctx.fillRect(x + 2, y + 8, TILE - 4, 4);
        }
      }
    }

    // Draw checkpoint flag around col 72
    const cpX = this.cpCol * TILE + 18;
    const cpY = 13 * TILE;
    ctx.strokeStyle = "#8f9ab2";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cpX, cpY);
    ctx.lineTo(cpX, cpY - 78);
    ctx.stroke();
    ctx.fillStyle = this.checkpointHit ? "#7fe0c3" : "#f2a65a";
    ctx.beginPath();
    ctx.moveTo(cpX, cpY - 78);
    ctx.lineTo(cpX + 36, cpY - 64);
    ctx.lineTo(cpX, cpY - 50);
    ctx.closePath();
    ctx.fill();

    // Draw finish deploy rocket around col 146
    const gx = this.goalCol * TILE + 24;
    const gy = 13 * TILE;
    // Rocket body
    ctx.fillStyle = "#e9edf5";
    ctx.beginPath();
    ctx.moveTo(gx, gy - 122);
    ctx.quadraticCurveTo(gx + 24, gy - 84, gx + 20, gy - 22);
    ctx.lineTo(gx - 20, gy - 22);
    ctx.quadraticCurveTo(gx - 24, gy - 84, gx, gy - 122);
    ctx.fill();
    // Nose cone & fins
    ctx.fillStyle = "#f2a65a";
    ctx.beginPath();
    ctx.moveTo(gx, gy - 126);
    ctx.lineTo(gx + 13, gy - 96);
    ctx.lineTo(gx - 13, gy - 96);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(gx - 28, gy - 36, 10, 24);
    ctx.fillRect(gx + 18, gy - 36, 10, 24);
    // Porthole
    ctx.fillStyle = "#7aa8ff";
    ctx.beginPath();
    ctx.arc(gx, gy - 66, 9, 0, Math.PI * 2);
    ctx.fill();
    // Flame
    const flicker = 10 + Math.sin(this.runTime * 22) * 5;
    ctx.fillStyle = "#ff5f57";
    ctx.beginPath();
    ctx.moveTo(gx - 11, gy - 22);
    ctx.lineTo(gx + 11, gy - 22);
    ctx.lineTo(gx, gy - 22 + flicker + 10);
    ctx.closePath();
    ctx.fill();

    // Draw gems ("commits")
    for (const gem of this.gems) {
      if (gem.taken) continue;
      if (gem.x < this.camX - 40 || gem.x > this.camX + VIEW_W + 40) continue;
      const bob = Math.sin(this.runTime * 4 + gem.phase) * 4;
      ctx.save();
      ctx.translate(gem.x, gem.y + bob);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = "#7fe0c3";
      ctx.fillRect(-9, -9, 18, 18);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-4, -4, 6, 6);
      ctx.restore();
    }

    // Draw bugs
    for (const bug of this.bugs) {
      if (!bug.alive && bug.squashT <= 0) continue;
      if (bug.x < this.camX - 60 || bug.x > this.camX + VIEW_W + 60) continue;
      ctx.save();
      const h = bug.alive ? bug.h : 10;
      const y = bug.alive ? bug.y : bug.y + bug.h - 10;
      ctx.fillStyle = "#ff5f57";
      ctx.beginPath();
      ctx.roundRect(bug.x, y, bug.w, h, 8);
      ctx.fill();
      if (bug.alive) {
        // Eyes
        ctx.fillStyle = "#0b1020";
        const eyeOff = bug.vx > 0 ? 18 : 6;
        ctx.fillRect(bug.x + eyeOff, y + 8, 4, 6);
        ctx.fillRect(bug.x + eyeOff + 7, y + 8, 4, 6);
        // Little legs
        const step = Math.sin(this.runTime * 16) * 3;
        ctx.strokeStyle = "#febc2e";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bug.x + 6, y + h);
        ctx.lineTo(bug.x + 4, y + h + 4 + step);
        ctx.moveTo(bug.x + bug.w - 6, y + h);
        ctx.lineTo(bug.x + bug.w - 4, y + h + 4 - step);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draw player
    const blinkSkip = this.invuln > 0 && Math.floor(this.invuln * 16) % 2 === 0;
    if (!blinkSkip && this.state !== "dead") {
      ctx.save();
      ctx.fillStyle = "#7aa8ff";
      ctx.beginPath();
      ctx.roundRect(this.px, this.py, this.pw, this.ph, 7);
      ctx.fill();
      // Visor
      ctx.fillStyle = "#0b1020";
      const vx = this.facing >= 0 ? this.px + 10 : this.px + 3;
      ctx.fillRect(vx, this.py + 9, 17, 11);
      ctx.fillStyle = "#7fe0c3";
      ctx.fillRect(this.facing >= 0 ? vx + 9 : vx + 3, this.py + 12, 5, 5);
      // Scarf / accent
      ctx.fillStyle = "#f2a65a";
      ctx.fillRect(this.px + 2, this.py + 26, this.pw - 4, 5);
      ctx.restore();
    }

    // Draw sparks
    for (const s of this.sparks) {
      ctx.globalAlpha = Math.max(0, Math.min(1, s.life * 2));
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - 3, s.y - 3, 6, 6);
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // HUD top bar
    ctx.fillStyle = "rgba(12, 18, 34, 0.86)";
    ctx.fillRect(0, 0, VIEW_W, 56);
    ctx.strokeStyle = "rgba(160, 180, 230, 0.16)";
    ctx.beginPath();
    ctx.moveTo(0, 56);
    ctx.lineTo(VIEW_W, 56);
    ctx.stroke();

    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.textBaseline = "middle";

    // Hearts
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < this.lives ? "#ff5f57" : "rgba(255,95,87,0.22)";
      ctx.fillText("♥", 26 + i * 30, 29);
    }

    // Gems counter
    ctx.fillStyle = "#7fe0c3";
    ctx.fillText(`◆ ${this.gemsTaken}/${this.totalGems}`, 142, 29);

    // 5-digit score
    ctx.fillStyle = "#e9edf5";
    ctx.fillText(String(this.score).padStart(5, "0"), 310, 29);

    // Esc hint on right
    ctx.textAlign = "right";
    ctx.fillStyle = "#8f9ab2";
    ctx.font = '500 18px "JetBrains Mono", monospace';
    ctx.fillText("Esc to exit", VIEW_W - 26, 29);
    ctx.textAlign = "left";

    // Overlay screens for title / over / win
    if (this.state === "title" || this.state === "over" || this.state === "win") {
      ctx.fillStyle = "rgba(4, 6, 13, 0.78)";
      ctx.fillRect(0, 56, VIEW_W, VIEW_H - 56);

      ctx.textAlign = "center";
      if (this.state === "title") {
        ctx.fillStyle = "#f2a65a";
        ctx.font = '700 66px "Bricolage Grotesque", sans-serif';
        ctx.fillText("DEBUG RUN", VIEW_W / 2, VIEW_H / 2 - 46);

        ctx.fillStyle = "#e9edf5";
        ctx.font = '500 24px "JetBrains Mono", monospace';
        ctx.fillText(
          "← → to run · Space to jump · click to start",
          VIEW_W / 2,
          VIEW_H / 2 + 24
        );
        if (this.best > 0) {
          ctx.fillStyle = "#7fe0c3";
          ctx.font = '500 20px "JetBrains Mono", monospace';
          ctx.fillText(
            `Best score: ${String(this.best).padStart(5, "0")}`,
            VIEW_W / 2,
            VIEW_H / 2 + 72
          );
        }
      } else if (this.state === "over") {
        ctx.fillStyle = "#ff5f57";
        ctx.font = '700 62px "Bricolage Grotesque", sans-serif';
        ctx.fillText("Build failed", VIEW_W / 2, VIEW_H / 2 - 54);

        ctx.fillStyle = "#e9edf5";
        ctx.font = '500 26px "JetBrains Mono", monospace';
        ctx.fillText(
          `Score ${String(this.score).padStart(5, "0")}  ·  Best ${String(this.best).padStart(5, "0")}`,
          VIEW_W / 2,
          VIEW_H / 2 + 10
        );

        ctx.fillStyle = "#8f9ab2";
        ctx.font = '500 20px "JetBrains Mono", monospace';
        ctx.fillText("Click or press Space to retry", VIEW_W / 2, VIEW_H / 2 + 64);
      } else if (this.state === "win") {
        ctx.fillStyle = "#7fe0c3";
        ctx.font = '700 62px "Bricolage Grotesque", sans-serif';
        ctx.fillText("Deployed! 🚀", VIEW_W / 2, VIEW_H / 2 - 58);

        ctx.fillStyle = "#e9edf5";
        ctx.font = '500 26px "JetBrains Mono", monospace';
        ctx.fillText(
          `Score ${String(this.score).padStart(5, "0")}  ·  Best ${String(this.best).padStart(5, "0")}`,
          VIEW_W / 2,
          VIEW_H / 2 + 6
        );

        if (this.newBest) {
          ctx.fillStyle = "#f2a65a";
          ctx.font = '600 22px "JetBrains Mono", monospace';
          ctx.fillText("★ new best ★", VIEW_W / 2, VIEW_H / 2 + 48);
        }

        ctx.fillStyle = "#8f9ab2";
        ctx.font = '500 20px "JetBrains Mono", monospace';
        ctx.fillText("Click or press Space to play again", VIEW_W / 2, VIEW_H / 2 + 92);
      }
      ctx.textAlign = "left";
    }
  }
}

import Phaser from 'phaser';
import './styles.css';

const RELATIONSHIP_START = new Date(2025, 7, 2, 0, 0, 0);
const MUSIC_SRC = '/music/our-song.mp3';
const RESTAURANT_MAP_URL =
  'https://yandex.ru/maps/?text=Askaneli%20%D0%98%D1%82%D0%B0%D0%BB%D1%8C%D1%8F%D0%BD%D1%81%D0%BA%D0%B0%D1%8F%20%D1%83%D0%BB.%2C%202%2C%20%D0%A1%D0%B0%D0%BD%D0%BA%D1%82-%D0%9F%D0%B5%D1%82%D0%B5%D1%80%D0%B1%D1%83%D1%80%D0%B3';
const GIFT_HINT =
  'Подсказка: ищи там где утром, днем и вечером трапезничают вкуснейшей грязючностью';

const MEMORIES = [
  { src: '/photos/photo1.jpg', caption: 'тут ми на пикничке в петергофи' },
  { src: '/photos/photo2.jpg', caption: 'тоже петергофчик' },
  { src: '/photos/photo3.jpg', caption: 'пикник афиши по памяти' },
  { src: '/photos/photo4.jpg', caption: 'жмыхнуло после балтики 0' },
  { src: '/photos/photo5.jpg', caption: 'в эрмитаже красивые' },
  { src: '/photos/photo6.jpg', caption: 'еще эрмитажные экспонаты' },
  { src: '/photos/photo7.jpg', caption: 'сибчик' },
  { src: '/photos/photo8.jpg', caption: 'с новай годой!!' },
  { src: '/photos/photo9.jpg', caption: 'загадочни туалет меморис' },
  { src: '/photos/photo10.jpg', caption: 'скинкериимся' },
  { src: '/photos/photo11.jpg', caption: 'сиськееее' },
  { src: '/photos/photo12.jpg', caption: 'снежный питер' },
  { src: '/photos/photo13.jpg', caption: 'факворлд в океанариуме' },
  { src: '/photos/photo14.jpg', caption: 'поганяли шары и давольние' },
  { src: '/photos/photo15.jpg', caption: 'рокет ублюдок зато мы ахуенные' },
  { src: '/photos/photo16.jpg', caption: 'букащки' },
  { src: '/photos/photo17.jpg', caption: 'какащки' },
  { src: '/photos/photo18.jpg', caption: 'милащки' },
  { src: '/photos/photo19.jpg', caption: 'пов: ты кассовый аппарат' },
  { src: '/photos/photo20.jpg', caption: 'самые красивейшие' },

];

const controlState = {
  left: false,
  right: false,
  jump: false,
};

let activeScreen = 'loading';
let gameInstance = null;
let gameFinished = false;
let galleryIndex = 0;
let galleryDrag = null;
let music = null;
let musicReady = false;

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

function boot() {
  $('[data-gift-hint]').textContent = GIFT_HINT;
  $('[data-map-link]').href = RESTAURANT_MAP_URL;

  setupNavigation();
  setupTimer();
  setupControls();
  setupGallery();
  setupMusic();
  startLoading();
}

function setupNavigation() {
  $$('[data-go]').forEach((button) => {
    button.addEventListener('click', () => showScreen(button.dataset.go));
  });
}

function showScreen(name) {
  activeScreen = name;

  $$('[data-screen]').forEach((screen) => {
    screen.classList.toggle('screen--active', screen.dataset.screen === name);
  });

  document.body.dataset.screen = name;
  window.scrollTo(0, 0);

  if (name === 'game') {
    startGame();
  }

  if (name === 'gallery') {
    renderGallery();
    tryPlayMusic();
  }
}

function startLoading() {
  const fill = $('[data-loading-fill]');
  const percent = $('[data-loading-percent]');
  const duration = 3200;
  const start = performance.now();

  function tick(now) {
    const rawProgress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - rawProgress, 3);
    const value = Math.round(eased * 100);

    fill.style.width = `${value}%`;
    if (percent) {
      percent.textContent = `${value}%`;
    }

    if (rawProgress < 1) {
      requestAnimationFrame(tick);
      return;
    }

    setTimeout(() => showScreen('timer'), 420);
  }

  requestAnimationFrame(tick);
}

function setupTimer() {
  updateTimer();
  window.setInterval(updateTimer, 1000);
}

function updateTimer() {
  const elapsed = getElapsedParts(RELATIONSHIP_START, new Date());

  Object.entries(elapsed).forEach(([key, value]) => {
    const node = $(`[data-time="${key}"]`);
    if (node) {
      node.textContent = String(value).padStart(2, '0');
    }
  });
}

function getElapsedParts(startDate, endDate) {
  if (endDate <= startDate) {
    return { years: 0, months: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  let cursor = new Date(startDate);
  let years = 0;
  let months = 0;

  while (addYears(cursor, 1) <= endDate) {
    cursor = addYears(cursor, 1);
    years += 1;
  }

  while (addMonths(cursor, 1) <= endDate) {
    cursor = addMonths(cursor, 1);
    months += 1;
  }

  const remaining = endDate.getTime() - cursor.getTime();
  const days = Math.floor(remaining / 86_400_000);
  const hours = Math.floor((remaining % 86_400_000) / 3_600_000);
  const minutes = Math.floor((remaining % 3_600_000) / 60_000);
  const seconds = Math.floor((remaining % 60_000) / 1000);

  return { years, months, days, hours, minutes, seconds };
}

function addYears(date, amount) {
  const copy = new Date(date);
  copy.setFullYear(copy.getFullYear() + amount);
  return copy;
}

function addMonths(date, amount) {
  const copy = new Date(date);
  copy.setMonth(copy.getMonth() + amount);
  return copy;
}

function setupControls() {
  $$('[data-control]').forEach((button) => {
    const key = button.dataset.control;
    const activate = (event) => {
      event.preventDefault();
      controlState[key] = true;
      button.classList.add('is-active');
    };
    const release = (event) => {
      event.preventDefault();
      controlState[key] = false;
      button.classList.remove('is-active');
    };

    button.addEventListener('pointerdown', activate);
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('pointerleave', release);
  });

  window.addEventListener('blur', () => {
    Object.keys(controlState).forEach((key) => {
      controlState[key] = false;
    });
    $$('.control-button').forEach((button) => button.classList.remove('is-active'));
  });

  window.addEventListener('anniversary-game-finished', () => {
    gameFinished = true;
    $('[data-game-finish]').classList.remove('is-hidden');
  });
}

function startGame() {
  if (gameInstance || activeScreen !== 'game') {
    return;
  }

  gameFinished = false;
  $('[data-game-finish]').classList.add('is-hidden');
  $('#gameCanvas').innerHTML = '';

  gameInstance = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'gameCanvas',
    width: 430,
    height: 620,
    backgroundColor: '#bde7f4',
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { y: 1350 },
        debug: false,
      },
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [AnniversaryPlatformer],
  });
}

class AnniversaryPlatformer extends Phaser.Scene {
  constructor() {
    super('AnniversaryPlatformer');
    this.levelWidth = 3150;
    this.levelHeight = 620;
    this.collectedHearts = 0;
    this.squishedSmiles = 0;
    this.finished = false;
    this.jumpHeld = false;
  }

  create() {
    this.createTextures();
    this.createBackground();
    this.createLevel();
    this.createPlayer();
    this.createHearts();
    this.createEnemies();
    this.createFinish();
    this.setupCollisions();
    this.setupCamera();
    this.updateHud();
  }

  update() {
    if (this.finished) {
      return;
    }

    const left = controlState.left || this.cursorKeys.left.isDown || this.keys.a.isDown;
    const right = controlState.right || this.cursorKeys.right.isDown || this.keys.d.isDown;
    const jump = controlState.jump || this.cursorKeys.up.isDown || this.cursorKeys.space.isDown || this.keys.w.isDown;

    if (left) {
      this.player.setVelocityX(-250);
      this.player.setFlipX(true);
    } else if (right) {
      this.player.setVelocityX(250);
      this.player.setFlipX(false);
    } else {
      this.player.setVelocityX(0);
    }

    if (jump && !this.jumpHeld && this.player.body.blocked.down) {
      this.player.setVelocityY(-590);
      this.jumpHeld = true;
    }

    if (!jump) {
      this.jumpHeld = false;
    }

    if (this.player.y > this.levelHeight + 120) {
      this.resetPlayer();
    }

    this.enemies.children.iterate((enemy) => {
      if (!enemy || !enemy.active) {
        return;
      }

      if (enemy.x < enemy.startX - enemy.patrol) {
        enemy.setVelocityX(enemy.speed);
      }
      if (enemy.x > enemy.startX + enemy.patrol) {
        enemy.setVelocityX(-enemy.speed);
      }
    });
  }

  createTextures() {
    this.createCanvasTexture('smile', 48, 48, (ctx) => {
      ctx.fillStyle = '#ffd66b';
      ctx.beginPath();
      ctx.arc(24, 24, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c78320';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Глазки-звездочки или веселые глазки
      ctx.fillStyle = '#211a2c';
      ctx.beginPath();
      ctx.arc(17, 20, 2.8, 0, Math.PI * 2);
      ctx.arc(31, 20, 2.8, 0, Math.PI * 2);
      ctx.fill();
      // Широкая улыбка (радость)
      ctx.strokeStyle = '#211a2c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(24, 26, 8, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    });

    this.createCanvasTexture('hero', 54, 66, (ctx) => {
      ctx.fillStyle = '#f28ca4';
      roundRect(ctx, 14, 22, 26, 32, 10);
      ctx.fill();

      ctx.fillStyle = '#ffcf9f';
      roundRect(ctx, 12, 7, 31, 28, 12);
      ctx.fill();

      ctx.fillStyle = '#e63946'; // Насыщенный красный цвет
      roundRect(ctx, 9, 5, 36, 15, 8);
      ctx.fill();
      // Добавим прядки / хвостики по бокам, чтобы было похоже на прическу девочки
      ctx.beginPath();
      ctx.arc(11, 16, 6, 0, Math.PI * 2); // левый хвостик
      ctx.arc(43, 16, 6, 0, Math.PI * 2); // правый хвостик
      ctx.fillStyle = '#e63946';
      ctx.fill();

      // 4. Глазки (точки)
      ctx.fillStyle = '#211a2c';
      ctx.beginPath();
      ctx.arc(21, 20, 2.4, 0, Math.PI * 2);
      ctx.arc(33, 20, 2.4, 0, Math.PI * 2);
      ctx.fill();

      // 5. Улыбка
      ctx.strokeStyle = '#211a2c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(27, 24, 6, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();


    });

    this.createCanvasTexture('heart', 44, 40, (ctx) => {
      ctx.fillStyle = '#ef4f7a';
      ctx.beginPath();
      ctx.moveTo(22, 36);
      ctx.bezierCurveTo(18, 30, 3, 22, 7, 10);
      ctx.bezierCurveTo(10, 1, 20, 4, 22, 11);
      ctx.bezierCurveTo(24, 4, 34, 1, 37, 10);
      ctx.bezierCurveTo(41, 22, 26, 30, 22, 36);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
    });

    this.createCanvasTexture('sad', 48, 48, (ctx) => {
      ctx.fillStyle = '#ffd66b';
      ctx.beginPath();
      ctx.arc(24, 24, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c78320';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#211a2c';
      ctx.beginPath();
      ctx.arc(17, 20, 2.8, 0, Math.PI * 2);
      ctx.arc(31, 20, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#211a2c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(24, 34, 8, 1.1 * Math.PI, 1.9 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = '#70bde4';
      ctx.beginPath();
      ctx.ellipse(36, 28, 3, 7, -0.25, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  createCanvasTexture(key, width, height, draw) {
    if (this.textures.exists(key)) {
      return;
    }

    const texture = this.textures.createCanvas(key, width, height);
    draw(texture.getContext());
    texture.refresh();
  }

  createBackground() {
    this.add.rectangle(0, 0, this.levelWidth, this.levelHeight, 0xbde7f4).setOrigin(0);

    const graphics = this.add.graphics();
    graphics.fillStyle(0xffffff, 0.68);
    for (let x = 120; x < this.levelWidth; x += 540) {
      graphics.fillCircle(x, 95, 26);
      graphics.fillCircle(x + 28, 90, 34);
      graphics.fillCircle(x + 66, 98, 25);
      graphics.fillRoundedRect(x - 12, 95, 104, 22, 11);
    }

    graphics.fillStyle(0x8fcf7b, 1);
    for (let x = -140; x < this.levelWidth; x += 360) {
      graphics.fillTriangle(x, 590, x + 190, 300, x + 380, 590);
    }

    graphics.fillStyle(0x2f6f5e, 0.95);
    for (let x = -90; x < this.levelWidth; x += 420) {
      graphics.fillTriangle(x, 590, x + 185, 380, x + 370, 590);
    }
  }

  createLevel() {
    this.physics.world.setBounds(0, 0, this.levelWidth, this.levelHeight);
    this.platforms = this.physics.add.staticGroup();

    [
      [290, 594, 580, 64],
      [980, 594, 660, 64],
      [1700, 594, 620, 64],
      [2470, 594, 760, 64],
      [3030, 594, 420, 64],
      [500, 460, 170, 24],
      [770, 390, 160, 24],
      [1085, 470, 190, 24],
      [1385, 410, 170, 24],
      [1670, 340, 160, 24],
      [1980, 455, 210, 24],
      [2250, 370, 160, 24],
      [2550, 470, 190, 24],
      [2820, 390, 180, 24],
    ].forEach(([x, y, width, height]) => this.addPlatform(x, y, width, height));
  }

  addPlatform(x, y, width, height) {
    const block = this.add.rectangle(x, y, width, height, 0x6d1d3f);
    block.setStrokeStyle(3, 0xffcf9f, 0.8);
    this.physics.add.existing(block, true);
    this.platforms.add(block);
    block.body.updateFromGameObject();
    return block;
  }

  createPlayer() {
    this.player = this.physics.add.sprite(84, 500, 'hero');
    this.player.setCollideWorldBounds(false);
    this.player.setDragX(1400);
    this.player.setMaxVelocity(320, 720);
    this.player.body.setSize(30, 48).setOffset(12, 16);

    this.cursorKeys = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      a: Phaser.Input.Keyboard.KeyCodes.A,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      w: Phaser.Input.Keyboard.KeyCodes.W,
    });
  }

  createHearts() {
    this.hearts = this.physics.add.staticGroup();

    [
      [285, 520],
      [500, 410],
      [770, 340],
      [1085, 420],
      [1385, 360],
      [1670, 290],
      [1980, 405],
      [2250, 320],
      [2550, 420],
      [2820, 340],
      [3025, 520],
    ].forEach(([x, y]) => {
      const heart = this.hearts.create(x, y, 'heart');
      heart.body.setSize(36, 34).setOffset(4, 3);
      heart.baseY = y;
    });

    $('[data-heart-total]').textContent = String(this.hearts.countActive(true));
  }

  createEnemies() {
    this.enemies = this.physics.add.group();

    [
      [690, 532, 72, 70],
      [1245, 532, -78, 82],
      [1880, 532, 70, 84],
      [2370, 532, -84, 92],
      [2730, 532, 76, 86],
    ].forEach(([x, y, speed, patrol]) => {
      const enemy = this.enemies.create(x, y, 'sad');
      enemy.setBounceX(1);
      enemy.setVelocityX(speed);
      enemy.body.setSize(38, 38).setOffset(5, 8);
      enemy.startX = x;
      enemy.speed = Math.abs(speed);
      enemy.patrol = patrol;
    });
  }

  createFinish() {
    const graphics = this.add.graphics();
    graphics.fillStyle(0x211a2c, 1);
    graphics.fillRoundedRect(3050, 348, 10, 210, 5);
    graphics.fillStyle(0xef6f8e, 1);
    graphics.fillTriangle(3060, 350, 3060, 420, 3132, 385);
    graphics.fillStyle(0xffffff, 1);
    graphics.fillCircle(3092, 385, 11);
    graphics.fillStyle(0xef6f8e, 1);
    graphics.fillCircle(3088, 383, 6);
    graphics.fillCircle(3096, 383, 6);
    graphics.fillTriangle(3083, 387, 3101, 387, 3092, 397);

    this.finishZone = this.add.zone(3065, 505, 88, 145);
    this.physics.add.existing(this.finishZone, true);
  }

  setupCollisions() {
    this.physics.add.collider(this.player, this.platforms);
    this.physics.add.collider(this.enemies, this.platforms);
    this.physics.add.overlap(this.player, this.hearts, (_player, heart) => this.collectHeart(heart));
    this.physics.add.overlap(this.player, this.enemies, (player, enemy) => this.touchEnemy(player, enemy));
    this.physics.add.overlap(this.player, this.finishZone, () => this.finishLevel());
  }

  setupCamera() {
    this.cameras.main.setBounds(0, 0, this.levelWidth, this.levelHeight);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.setDeadzone(92, 80);
  }

  collectHeart(heart) {
    heart.disableBody(true, true);
    this.collectedHearts += 1;
    this.tweens.add({
      targets: this.player,
      scaleX: 1.08,
      scaleY: 1.08,
      yoyo: true,
      duration: 110,
    });
    this.updateHud();
  }

touchEnemy(player, enemy) {
    if (!enemy.active || enemy.isConverted) {
      return;
    }

    // Вычисляем нижнюю точку игрока (его ступни)
    const playerBottom = player.y + (player.body.height / 2);
    // Верхняя часть врага
    const enemyTop = enemy.y - (enemy.body.height / 2);

    // Если ступни игрока выше или на уровне верхушки врага, Игрок падает вниз
    const isFalling = player.body.velocity.y >= 0;
    const isLandingOnTop = playerBottom <= enemyTop + 18 && isFalling;

    if (isLandingOnTop) {
      enemy.isConverted = true;
      enemy.setVelocity(0, 0);
      enemy.body.enable = false;

      // Превращаем в улыбку
      enemy.setTexture('smile');

      // Подбрасываем игрока вверх
      player.setVelocityY(-480);
      this.squishedSmiles += 1;
      this.cameras.main.shake(80, 0.0025);
      this.updateHud();

      // Анимация исчезновения улыбки
      this.tweens.add({
        targets: enemy,
        y: enemy.y - 30,
        alpha: 0,
        scale: 1.2,
        duration: 400,
        onComplete: () => enemy.destroy(),
      });

      return;
    }

    // Если врезался сбоку — откидываем
    this.resetPlayer();
  }

  resetPlayer() {
    this.cameras.main.flash(180, 109, 29, 63);
    this.player.setPosition(Math.max(84, this.player.x - 220), 470);
    this.player.setVelocity(0, 0);
  }

finishLevel() {
    if (this.finished) {
      return;
    }

    // Проверяем, остались ли еще несобранные сердечки
    const remainingHearts = this.hearts.countActive(true);

    if (remainingHearts > 0) {
      // Если сердечки еще есть, показываем предупреждение или просто не пускаем
      // Можно вывести подсказку в консоль или на экран, например:
      // alert('Собери все сердечки!'); 
      
      // Отталкиваем игрока назад от финиша, чтобы не прошел
      this.player.setVelocityX(-300);
      this.player.setVelocityY(-200);
      
      // Небольшая тряска камеры для акцента
      this.cameras.main.shake(100, 0.003);
      return; 
    }

    // Если все сердечки собраны — завершаем уровень как обычно
    this.finished = true;
    this.physics.pause();
    this.player.setVelocity(0, 0);
    this.cameras.main.pan(this.finishZone.x, this.finishZone.y, 480, 'Sine.easeInOut');
    window.dispatchEvent(new CustomEvent('anniversary-game-finished'));
  }

  updateHud() {
    $('[data-heart-count]').textContent = String(this.collectedHearts);
    $('[data-smile-count]').textContent = String(this.squishedSmiles);
  }
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function setupGallery() {
  $('[data-gallery-prev]').addEventListener('click', () => moveGallery(-1));
  $('[data-gallery-next]').addEventListener('click', () => moveGallery(1));

  const deck = $('[data-polaroid-deck]');
  deck.addEventListener('pointerdown', (event) => {
    galleryDrag = {
      id: event.pointerId,
      startX: event.clientX,
      currentX: event.clientX,
    };
    deck.setPointerCapture(event.pointerId);
    deck.classList.add('is-dragging');
  });

  deck.addEventListener('pointermove', (event) => {
    if (!galleryDrag || galleryDrag.id !== event.pointerId) {
      return;
    }
    galleryDrag.currentX = event.clientX;
    updateDragVisual(galleryDrag.currentX - galleryDrag.startX);
  });

  deck.addEventListener('pointerup', finishGalleryDrag);
  deck.addEventListener('pointercancel', finishGalleryDrag);
  renderGallery();
}

function finishGalleryDrag(event) {
  const deck = $('[data-polaroid-deck]');
  if (!galleryDrag || galleryDrag.id !== event.pointerId) {
    return;
  }

  const distance = galleryDrag.currentX - galleryDrag.startX;
  galleryDrag = null;
  deck.classList.remove('is-dragging');
  updateDragVisual(0);

  if (Math.abs(distance) > 58) {
    moveGallery(distance < 0 ? 1 : -1);
  }
}

function updateDragVisual(distance) {
  const activeCard = $('.polaroid-card[data-position="0"]');
  if (!activeCard) {
    return;
  }

  activeCard.style.setProperty('--drag-x', `${distance}px`);
  activeCard.style.setProperty('--drag-rotate', `${distance * 0.035}deg`);
}

function moveGallery(direction) {
  galleryIndex = Math.min(Math.max(galleryIndex + direction, 0), MEMORIES.length - 1);
  renderGallery();
}

function renderGallery() {
  const deck = $('[data-polaroid-deck]');
  const complete = $('[data-gallery-complete]');

  deck.innerHTML = '';

  MEMORIES.forEach((memory, index) => {
    const position = index - galleryIndex;
    if (Math.abs(position) > 2) {
      return;
    }

    const card = document.createElement('article');
    card.className = 'polaroid-card';
    card.dataset.position = String(position);
    card.style.zIndex = String(10 - Math.abs(position));
    card.innerHTML = `
      <div class="photo-frame">
        <img src="${memory.src}" alt="${memory.caption}" draggable="false" />
        <div class="photo-fallback">
          <span>${String(index + 1).padStart(2, '0')}</span>
        </div>
      </div>
      <p>${memory.caption}</p>
    `;

    const image = $('img', card);
    const fallback = $('.photo-fallback', card);
    image.addEventListener('load', () => {
      fallback.classList.add('is-hidden');
    });
    image.addEventListener('error', () => {
      image.classList.add('is-hidden');
      fallback.classList.remove('is-hidden');
    });

    deck.appendChild(card);
  });

  // Кнопку "Найти подарок" показываем только на последней фотографии
  complete.classList.toggle('is-hidden', galleryIndex !== MEMORIES.length - 1);
}

function setupMusic() {
  music = new Audio(MUSIC_SRC);
  music.loop = true;
  music.volume = 0.58;
  music.addEventListener('canplaythrough', () => {
    musicReady = true;
  });
  music.addEventListener('error', () => {
    $('[data-music-toggle]').classList.add('is-unavailable');
  });

  $('[data-music-toggle]').addEventListener('click', () => {
    if (!music || !musicReady) {
      music.load();
    }

    if (music.paused) {
      tryPlayMusic(true);
    } else {
      music.pause();
      updateMusicButton(false);
    }
  });
}

function tryPlayMusic(fromGesture = false) {
  if (!music) {
    return;
  }

  const playPromise = music.play();
  if (!playPromise) {
    updateMusicButton(true);
    return;
  }

  playPromise
    .then(() => updateMusicButton(true))
    .catch(() => {
      if (fromGesture) {
        $('[data-music-toggle]').classList.add('is-unavailable');
      }
      updateMusicButton(false);
    });
}

function updateMusicButton(isPlaying) {
  const button = $('[data-music-toggle]');
  button.classList.toggle('is-active', isPlaying);
  button.setAttribute('aria-label', isPlaying ? 'Выключить музыку' : 'Включить музыку');
}

document.addEventListener('DOMContentLoaded', boot);

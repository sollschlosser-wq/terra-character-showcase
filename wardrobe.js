// The source artwork shows complete looks, rather than interchangeable garment layers.
const looks = [
  { id: '01', title: '白裙造型', description: '事故前最后一个休假午后：白色短裙上盛开一朵花，那时她还不必遮挡左臂。', details: ['花朵刺绣', '白色短裙', '休假日常'], alt: '钟澈穿着绣花白色短裙和银色高跟鞋的全身造型' },
  { id: '02', title: 'Miu Miu 千金', description: '条纹短上衣、百褶裙与手袋——下班脱掉巡检外套后，她也有轻快的约会与歌单。', details: ['条纹短上衣', '百褶裙', '下班赴约'], alt: '钟澈穿着条纹短上衣、浅色百褶裙和运动鞋的全身造型' },
  { id: '03', title: '黑裙冷艳', description: '斜肩褶皱与垂坠长裙，把锋芒收进安静的轮廓；如今斜肩位置正对着左肩新生组织。', details: ['斜肩', '丝绒感', '长裙'], alt: '钟澈穿着黑色斜肩长裙的全身造型' },
  { id: '04', title: '酷飒皮衣', description: '长皮衣掠过靴边，一抹玫红，是她在夜班换乘前最常穿的防风外套。', details: ['黑色长皮衣', '长靴', '夜班通勤'], alt: '钟澈穿着黑色长皮衣、长靴并提玫红色手袋的全身造型' },
  { id: '05', title: '温柔淑女', description: '雾蓝色顺着线条落下，珠光与细链，记录着还没有被工单与隔离接管的周末。', details: ['雾蓝连体裤', '珍珠项链', '旧日周末'], alt: '钟澈穿着雾蓝色连体裤和珍珠项链的全身造型' },
  { id: '06', title: '温婉仙气', description: '宽袖与长长的衣摆，步履之间一阵轻风——后来每次换穿，都能遮住腕间的微弱红纹。', details: ['白色宽袖', '不对称衣摆', '轻盈遮蔽'], alt: '钟澈穿着白色宽袖不对称套装和白色踝靴的全身造型' }
];

const portrait = document.querySelector('#look-portrait');
const fittingArea = document.querySelector('.fitting-area');
const options = [...document.querySelectorAll('[data-look]')];
const status = document.querySelector('#image-status');
const dialog = document.querySelector('#image-dialog');
const dialogImage = document.querySelector('#dialog-image');
const dialogStatus = document.querySelector('#dialog-status');
let current = 2;
let pendingIndex = current;
let selectionRequest = 0;
let dialogRequest = 0;
const asset = (look, type) => `assets/wardrobe/look-${look.id}-${type}.webp`;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Image unavailable'));
    image.src = src;
  });
}

async function selectLook(index) {
  const next = (index + looks.length) % looks.length;
  if (next === current && fittingArea.getAttribute('aria-busy') !== 'true') return;
  pendingIndex = next;
  const request = ++selectionRequest;
  fittingArea.setAttribute('aria-busy', 'true');
  status.textContent = '正在为她换装…';
  try {
    const image = await loadImage(asset(looks[next], 'full'));
    if (request !== selectionRequest) return;
    current = next;
    const look = looks[current];
    portrait.src = image.src;
    portrait.alt = look.alt;
    document.querySelector('#open-portrait').setAttribute('aria-label', `放大${look.title}全身造型`);
    document.querySelector('#look-index').replaceChildren(document.createTextNode(`LOOK ${look.id} `), Object.assign(document.createElement('span'), { textContent: ' / 06' }));
    document.querySelector('#current-number').textContent = look.id;
    document.querySelector('#look-title').textContent = look.title;
    document.querySelector('#look-description').textContent = look.description;
    document.querySelector('#look-details').replaceChildren(...look.details.map(text => Object.assign(document.createElement('li'), { textContent: text })));
    options.forEach((option, i) => option.setAttribute('aria-pressed', String(i === current)));
    status.textContent = '';
  } catch {
    if (request === selectionRequest) {
      pendingIndex = current;
      status.textContent = '这套造型暂未加载，请再次选择重试。';
    }
  } finally {
    if (request === selectionRequest) fittingArea.setAttribute('aria-busy', 'false');
  }
}

options.forEach(option => option.addEventListener('click', () => selectLook(Number(option.dataset.look))));
document.querySelector('#previous-look').addEventListener('click', () => selectLook(pendingIndex - 1));
document.querySelector('#next-look').addEventListener('click', () => selectLook(pendingIndex + 1));
document.addEventListener('keydown', event => {
  if (dialog.open || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.target.closest('input, textarea, select, [contenteditable=true]') || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  // Move the focus with the selection when navigating the look buttons.
  const focusedOption = event.target.closest('[data-look]');
  const base = focusedOption ? Number(focusedOption.dataset.look) : pendingIndex;
  const next = (base + (event.key === 'ArrowRight' ? 1 : -1) + looks.length) % looks.length;
  if (focusedOption) options[next].focus();
  selectLook(next);
});

async function openImage(type) {
  const look = looks[current];
  const request = ++dialogRequest;
  dialog.dataset.mode = type;
  document.querySelector('#dialog-title').textContent = `${look.title} · ${type === 'views' ? '正背视图与面部设定' : '全身造型'}`;
  dialogImage.hidden = true;
  dialogImage.alt = '';
  dialogImage.removeAttribute('src');
  dialogStatus.textContent = '正在展开…';
  dialog.showModal();
  try {
    const image = await loadImage(asset(look, type));
    if (request !== dialogRequest || !dialog.open) return;
    dialogImage.src = image.src;
    dialogImage.alt = type === 'views' ? `${look.title}正背视图与面部特写` : look.alt;
    dialogImage.hidden = false;
    dialogStatus.textContent = '';
  } catch {
    if (request === dialogRequest) dialogStatus.textContent = '图片暂未加载，请关闭后重试。';
  }
}
document.querySelector('#open-views').addEventListener('click', () => openImage('views'));
document.querySelector('#open-portrait').addEventListener('click', () => openImage('full'));
document.querySelector('#close-dialog').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
});
dialog.addEventListener('close', () => { ++dialogRequest; });

document.querySelectorAll('button[data-light]').forEach(button => button.addEventListener('click', () => {
  document.body.dataset.light = button.dataset.light;
  document.querySelectorAll('button[data-light]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
}));

portrait.addEventListener('error', () => { status.textContent = '造型图片未加载，请选择另一套或刷新重试。'; });

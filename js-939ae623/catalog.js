/* 素材目录：名称、分类、默认摆放。新增衣服、动作、场景都在这里加一行 */
/* 衣服按类别挂好。键对应 glb/characters/girl_键.glb */
export const RACKS = [
  ['水手服和制服', { sailor: '灰绿水手服', lilac: '淡紫水手服', navy: '深色水手服', moss: '墨绿水手服', vest: '黑马甲红领结', whitebow: '荷叶衬衫黑短裙', whiteshirt: '白短袖衬衫', pinkblouse: '粉衬衫黑半裙', gown: '学士服配白裙' }],
  ['洛丽塔和女仆装', { strawberry: '草莓洛丽塔', grape: '葡萄印花洛丽塔', pinklolita: '粉色洛丽塔', jirai: '甜酷地雷系', maid: '蓝白女仆装', gingham: '生日格纹装' }],
  ['连衣裙', { qipao: '碎花旗袍', aqua: '青绿新中式', alice: '爱丽丝蓝裙', fairyblue: '浅蓝公主裙', rosy: '粉色荷叶裙', bluebow: '浅蓝蝴蝶结蕾丝领', wine: '红裙白打底', pinafore: '黑裙白蝴蝶结领', polka: '黑白波点裙', satindress: '白缎面吊带裙', lacecami: '白色蕾丝吊带裙', reddot: '白罩衫红点裙' }],
  ['外套和毛衣', { coat: '灰大衣', oatcoat: '米白大衣', duffle: '浅粉牛角扣外套', furcoat: '浅灰毛绒外套', lemon: '黄开衫棕内搭', creamknit: '米白针织衫', pointelle: '白色粗针织衫', fleece: '粉色绒毛卫衣' }],
  ['衬衫和背心', { denim: '牛仔短衫卡其裤', mint: '浅绿系带衬衫', mustard: '黄色无袖针织', pinkrib: '浅粉罗纹背心', whitemock: '白色无袖高领', iris: '白色绣花无袖高领', lilactank: '粉色卡通背心', greytank: '灰蓝挂颈背心', skytank: '蓝背心白开衫' }]
];
export const OUTFITS = Object.assign({}, ...RACKS.map(r => r[1]));
/* 跟这套一起戴的头饰：换上衣服时自动戴好，可以摘 */
export const MATCH = {
  maid: { head: { k: 'm_maid', c: '#33458c' } }, jirai: { head: { k: 'm_ruffle', c: '#4a3b46' } }, alice: { head: { k: 'm_satin', c: '#a9cbd6' } }, fairyblue: { head: { k: 'm_upbow', c: '#7fa6dc' } }, rosy: { head: { k: 'm_bear', c: '#f2aca6' } },
  gingham: { head: { k: 'm_paper', c: '#f6cf4c' } }, strawberry: { clip: { k: 'c_polka', c: '#d9485f', v: 'L' } }, grape: { clip: { k: 'c_rosette', c: '#7a4a86', v: 'R' } }, skytank: { head: { k: 'm_straw', c: '#eedcb4' } }, greytank: { head: { k: 'm_straw', c: '#eedcb4' } }
};
/* 自己带发夹的几套 */
export const CLIPPED = new Set(['sailor', 'coat', 'qipao', 'navy', 'vest', 'creamknit', 'oatcoat', 'pinklolita']);
/* 领口已经满了，再戴会叠在一起的脖子配饰 */
export const NECK = { coat: ['scarf', 'n_pearl', 'n_bell'], duffle: ['scarf', 'n_pearl', 'n_bell'], furcoat: ['n_pearl'] };
export const GIRL_ACTS = {
  idle: '安静站着', idle_smile: '叉腰微笑', wave: '挥手', walk: '散步', wonder: '抬头惊喜', read_letter: '读信', sit: '坐下', hug_cat: '抱一只猫', hug_two_cats: '抱两只猫',
  dance_heart: '比心', dance_cheeks: '托脸花朵', dance_sky: '指天', dance_kiss: '飞吻', dance_paws: '猫爪', dance_hands_up: '举高双手', dance_fan: '团扇', turn: '转圈', jump: '跳起来'
};
/* 暂停时换动作，停在最好看的那一刻 */
export const MOMENT = { wave: .3, walk: .15, wonder: .5, read_letter: .4, hug_cat: .6, dance_heart: .5, dance_cheeks: .45, dance_sky: .4, dance_kiss: .45, dance_paws: .4, dance_hands_up: .4, dance_fan: .4, turn: .3, jump: .45, 'stand:leap': .45, 'sit:look_up': .5, 'sit:happy': .4, 'sit:bop': .3, 'stand:walk': .2, 'sit:look_around': .35 };
/* 这些动作两只手都占着，手里的东西先收起来 */
export const HANDS_BUSY = new Set(['read_letter', 'hug_cat', 'hug_two_cats', 'dance_heart', 'dance_cheeks', 'dance_paws', 'dance_fan']);
export const CATS = { A: { zh: '布偶猫 A', file: 'A_pink', bow: '粉蝴蝶结' }, B: { zh: '布偶猫 B', file: 'B_blue', bow: '蓝蝴蝶结' } };
export const CAT_ACTS = { 'sit:idle': '乖乖坐着', 'sit:bop': '打节拍', 'sit:happy': '眯眼笑', 'sit:look_around': '东张西望', 'sit:look_up': '抬头看', 'stand:idle': '站着', 'stand:walk': '小步走', 'stand:leap': '跳一下' };
export const FACES = { auto: '跟随动作', open: '睁大眼', happy: '眯眼笑', closed: '闭眼' };

/* 场景：sky 是原本的天空；girl/cats 是合适的站位；surf 是能接影子的平面 [高, x0, x1, z0, z1] */
export const SETS = {
  dawn:   { zh: '2027 的黎明', sky: 'dawn', girl: [0, 0, .1], cats: [[.62, .01, .45, -.3], [-.62, .05, .5, .3]], cam: [.3, 1.35, 4.8], at: [0, .95, 0] },
  years:  { zh: '2026 与 2027', sky: 'day', girl: [1.1, 0, .1], cats: [[1.86, 0, .37, -.18], [.40, 0, .41, .18]], cam: [.9, 1.4, 5.2], at: [.9, .95, 0] },
  post:   { zh: '云朵邮局', sky: 'pink', girl: [0, .10, 1.15], cats: [[.62, .955, .42, -.15], [-1, .955, .42, .25]], cam: [.2, 1.6, 6.4], at: [0, 1.25, 0], y: .1 },
  desk:   { zh: '云上书桌', sky: 'pink', girl: [-1.15, 0, .6], cats: [[.1, .74, .25, .1], [-.35, .74, .25, .35]], cam: [-.2, 1.5, 4.8], at: [-.1, .95, .1] },
  room:   { zh: '窗边的房间', sky: 'gold', girl: [0, 0, 0], act: 'sit', seat: 'none', cats: [[.56, .535, -.10, -.4], [-.58, .535, -.12, .4]], cam: [0, 1.25, 3.9], at: [0, 1, 0] },
  stairs: { zh: '云的阶梯', sky: 'day', girl: [.84, .47, 0], cats: [[1.26, .62, .1, -.2], [.42, .28, .1, .3]], cam: [1.5, 1.8, 6], at: [1, 1.2, 0], y: .47 },
  isle:   { zh: '天空云岛', file: 'open', extra: 'cloud_island_day', sky: 'day', girl: [0, 0, 0], cats: [[.66, 0, .3, -.3], [-.66, 0, .3, .3]], cam: [.4, 1.5, 6.4], at: [0, .75, 0] },
  stage:  { zh: '星星小舞台', make: 'stage', sky: 'night', girl: [0, .24, 0], cats: [[.75, .24, .35, -.3], [-.75, .24, .35, .3]], cam: [0, 1.45, 5.6], at: [0, 1.15, 0], y: .24 },
  studio: { zh: '纯色影棚', make: 'studio', sky: null, girl: [0, 0, 0], cats: [[.62, 0, .3, -.3], [-.62, 0, .3, .3]], cam: [0, 1.2, 4.6], at: [0, .92, 0], free: 1 }
};
export const STUDIO = { pink: ['#ffe3e8', '#fbc7d3'], cream: ['#fff8ee', '#f3dfcb'], blue: ['#e4f0fd', '#b9d4f3'], lilac: ['#efe6fb', '#cbb9ea'], mint: ['#e7f6ee', '#bfe0d0'], gold: ['#fff1d6', '#efcf98'], rose: ['#e88ca2', '#b9536f'], navy: ['#34407e', '#161c46'] };

/* 影片里的道具：s 是放进来时的大小，y 是离地高度 */
export const PROPS = {
  mailbox: { zh: '粉色邮筒', s: 1, clip: 'open' }, number_2027: { zh: '气球数字 2027', s: .72 }, number_2026: { zh: '气球数字 2026', s: .62 },
  cloud_island_day: { zh: '云岛·白', s: 1, y: 0 }, cloud_island_pink: { zh: '云岛·粉', s: 1 }, cloud_island_gold: { zh: '云岛·金', s: 1 }, cloud_island_dawn: { zh: '云岛·晨', s: 1 },
  cloud_puff: { zh: '小云朵', s: 1, y: .2 }, stair_step: { zh: '云台阶', s: 1, y: .15 },
  envelope_to_2027: { zh: '寄给 2027 的信', s: 2.2, y: .9, clip: 'open' }, envelope_from_2027: { zh: '2027 的来信', s: 2.2, y: .9, clip: 'open' }, letter_sheet: { zh: '信纸', s: 2, y: .9 }, card_2027: { zh: '新年贺卡', s: 2.4, y: .3, clip: 'open' },
  album: { zh: '相册', s: 1.4, y: .05 }, flower: { zh: '大花朵', s: .22, y: .3 }, paper_plane: { zh: '纸飞机', s: .4, y: 1.5 }, quill: { zh: '羽毛笔', s: 2, y: .02 }, stamper: { zh: '印章', s: 2, y: .01 }, postmark: { zh: '花形邮戳', s: 3, y: 1.4 }, star: { zh: '发光星星', s: 3, y: 1.6 }
};

export const RATIOS = { '16:9': 16 / 9, '4:3': 4 / 3, '1:1': 1, '3:4': 3 / 4, '9:16': 9 / 16 };

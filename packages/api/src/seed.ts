import bcrypt from 'bcryptjs';
import { db, initDB } from './db';

initDB();

db.exec('PRAGMA foreign_keys = OFF');

const tables = [
  'photos',
  'galleries',
  'payments',
  'orders',
  'bookings',
  'time_slots',
  'addons',
  'packages',
  'photographers',
  'users',
  'reviews',
  'coupons',
];

for (const table of tables) {
  db.exec(`DELETE FROM ${table}`);
  db.exec(`DELETE FROM sqlite_sequence WHERE name = '${table}'`);
}

db.exec('PRAGMA foreign_keys = ON');

const hashPassword = (pwd: string) => bcrypt.hashSync(pwd, 10);

const insertUser = db.prepare('INSERT INTO users (email, name, phone, password_hash, role, avatar_url) VALUES (?, ?, ?, ?, ?, ?)');
const insertPhotographer = db.prepare('INSERT INTO photographers (user_id, specialty, bio, portfolio_urls, rating, active) VALUES (?, ?, ?, ?, ?, ?)');
const insertPackage = db.prepare('INSERT INTO packages (name, category, description, base_price, duration_hours, included_photos, cover_image, sample_images, deposit_rate, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
const insertAddon = db.prepare('INSERT INTO addons (package_id, name, description, price) VALUES (?, ?, ?, ?)');
const insertSlot = db.prepare('INSERT INTO time_slots (photographer_id, date, start_time, end_time, status, booking_id) VALUES (?, ?, ?, ?, ?, ?)');
const insertBooking = db.prepare('INSERT INTO bookings (customer_id, photographer_id, package_id, slot_id, addon_ids, status, total_amount, notes, questionnaire, contract_signed, contract_signed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
const insertOrder = db.prepare('INSERT INTO orders (booking_id, customer_id, total_amount, deposit_amount, balance_amount, status) VALUES (?, ?, ?, ?, ?, ?)');
const insertPayment = db.prepare('INSERT INTO payments (order_id, type, amount, method, transaction_id, success) VALUES (?, ?, ?, ?, ?, ?)');
const insertGallery = db.prepare('INSERT INTO galleries (booking_id, name, password, watermark_enabled, raw_download_enabled, share_url) VALUES (?, ?, ?, ?, ?, ?)');
const insertPhoto = db.prepare('INSERT INTO photos (gallery_id, url, thumbnail_url, file_name, raw_url, selected, retouch_status, retouch_notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
const insertReview = db.prepare('INSERT INTO reviews (booking_id, customer_id, rating, content, images, replied) VALUES (?, ?, ?, ?, ?, ?)');
const insertCoupon = db.prepare('INSERT INTO coupons (customer_id, code, discount_type, discount_value, min_purchase, valid_from, valid_until, used) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');

const defaultPwd = '123456';
const pwdHash = hashPassword(defaultPwd);

const adminInfo = insertUser.run(
  'admin@studio.com',
  '系统管理员',
  '13800000000',
  pwdHash,
  'admin',
  'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop'
);
const adminUserId = adminInfo.lastInsertRowid as number;
console.log(`✓ 创建管理员: admin@studio.com / ${defaultPwd}`);

const photographersData = [
  {
    email: 'photo.lin@studio.com',
    name: '林艺术',
    phone: '13800000001',
    specialty: '人像摄影',
    bio: '专注人像摄影8年，擅长自然光与情绪捕捉，作品多次入选国际人像摄影展。追求真实与美的完美结合，让每一张照片都成为永恒的记忆。',
    portfolioUrls: JSON.stringify([
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800',
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800',
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=800',
    ]),
    rating: 4.9,
  },
  {
    email: 'photo.chen@studio.com',
    name: '陈婚礼',
    phone: '13800000002',
    specialty: '婚礼摄影',
    bio: '资深婚礼摄影师，10年经验记录500+场婚礼。擅长捕捉感动瞬间，用镜头讲述你们的爱情故事。全国十强婚礼摄影师称号获得者。',
    portfolioUrls: JSON.stringify([
      'https://images.unsplash.com/photo-1519741497674-611481863552?w=800',
      'https://images.unsplash.com/photo-1606800052052-a08af7148866?w=800',
      'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=800',
    ]),
    rating: 5.0,
  },
  {
    email: 'photo.wang@studio.com',
    name: '王商业',
    phone: '13800000003',
    specialty: '商业摄影',
    bio: '商业广告摄影专家，服务过多家世界500强企业。精通产品、企业形象、时尚大片拍摄。追求极致光影与品牌调性的完美融合。',
    portfolioUrls: JSON.stringify([
      'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=800',
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800',
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800',
    ]),
    rating: 4.8,
  },
];

const photographerUserIds: number[] = [];
const photographerIds: number[] = [];
for (const p of photographersData) {
  const userResult = insertUser.run(
    p.email,
    p.name,
    p.phone,
    pwdHash,
    'photographer',
    `https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop&sig=${p.name}`
  );
  const userId = userResult.lastInsertRowid as number;
  photographerUserIds.push(userId);
  const photoResult = insertPhotographer.run(userId, p.specialty, p.bio, p.portfolioUrls, p.rating, 1);
  photographerIds.push(photoResult.lastInsertRowid as number);
  console.log(`✓ 创建摄影师: ${p.name} (${p.email} / ${defaultPwd})`);
}

const customersData = [
  {
    email: 'alice@example.com',
    name: '爱丽丝张',
    phone: '13911112222',
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&h=200&fit=crop',
  },
  {
    email: 'bob@example.com',
    name: '鲍伯李',
    phone: '13922223333',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop',
  },
  {
    email: 'carol@example.com',
    name: '卡洛王',
    phone: '13933334444',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop',
  },
];

const customerUserIds: number[] = [];
for (const c of customersData) {
  const result = insertUser.run(c.email, c.name, c.phone, pwdHash, 'customer', c.avatar);
  customerUserIds.push(result.lastInsertRowid as number);
  console.log(`✓ 创建客户: ${c.name} (${c.email} / ${defaultPwd})`);
}

const packagesData = [
  {
    name: '经典人像写真',
    category: '人像',
    description: '专业棚拍/外景人像写真，包含妆造服务，多套服装更换。适合个人写真、艺术照、形象照等。资深摄影师一对一服务，精修照片品质保证。',
    basePrice: 1299,
    durationHours: 3,
    includedPhotos: 30,
    coverImage: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=1200',
    sampleImages: JSON.stringify([
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800',
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800',
      'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=800',
    ]),
    depositRate: 0.3,
    addons: [
      { name: '精修照片加购', description: '额外精修10张照片', price: 299 },
      { name: '造型升级', description: '高级化妆师+2套额外服装', price: 499 },
      { name: '实体相册', description: '8寸精美皮质相册一本', price: 599 },
    ],
  },
  {
    name: '浪漫婚礼全天跟拍',
    category: '婚礼',
    description: '婚礼全程跟拍服务，从迎亲到晚宴，捕捉每一个感人瞬间。双摄影师配置，4K视频花絮赠送。精修交付50张，底片全送。',
    basePrice: 6888,
    durationHours: 12,
    includedPhotos: 80,
    coverImage: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=1200',
    sampleImages: JSON.stringify([
      'https://images.unsplash.com/photo-1606800052052-a08af7148866?w=800',
      'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=800',
      'https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=800',
    ]),
    depositRate: 0.5,
    addons: [
      { name: '无人机航拍', description: '婚礼现场航拍大片', price: 1200 },
      { name: '即影即有', description: '现场打印照片200张', price: 800 },
      { name: '婚礼微电影', description: '3分钟精剪婚礼微电影', price: 2800 },
    ],
  },
  {
    name: '品牌商业精拍',
    category: '商业',
    description: '专业产品/品牌形象拍摄，适合电商、广告、企业宣传。包含场景搭建、专业灯光、后期精修。可定制拍摄方案。',
    basePrice: 3500,
    durationHours: 4,
    includedPhotos: 40,
    coverImage: 'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=1200',
    sampleImages: JSON.stringify([
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800',
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800',
      'https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=800',
    ]),
    depositRate: 0.4,
    addons: [
      { name: '模特租赁', description: '专业模特4小时', price: 1500 },
      { name: '场景定制', description: '定制拍摄场景搭建', price: 2000 },
    ],
  },
  {
    name: '温馨全家福套餐',
    category: '家庭',
    description: '家庭合影拍摄，记录温暖时光。适合3-8人家庭，包含基础妆造。多个场景可选，赠送精美电子相框一份。',
    basePrice: 1688,
    durationHours: 2,
    includedPhotos: 25,
    coverImage: 'https://images.unsplash.com/photo-1609220136736-443140cffec6?w=1200',
    sampleImages: JSON.stringify([
      'https://images.unsplash.com/photo-1608889175123-8ee362201f81?w=800',
      'https://images.unsplash.com/photo-1511895426328-dc8714191300?w=800',
      'https://images.unsplash.com/photo-1543250189-3d2b2b74fd3d?w=800',
    ]),
    depositRate: 0.3,
    addons: [
      { name: '宝宝单独拍摄', description: '宝宝专属造型与拍摄', price: 399 },
      { name: '服装加购', description: '每人额外一套服装造型', price: 299 },
      { name: '照片墙组合', description: '精选12张组合相框墙', price: 699 },
    ],
  },
  {
    name: '活动纪实跟拍',
    category: '活动',
    description: '各类活动现场跟拍，年会、发布会、生日派对、毕业典礼等。多机位可选，快速精修交付。',
    basePrice: 2500,
    durationHours: 6,
    includedPhotos: 60,
    coverImage: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200',
    sampleImages: JSON.stringify([
      'https://images.unsplash.com/photo-1511578314322-379afb476865?w=800',
      'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=800',
      'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=800',
    ]),
    depositRate: 0.3,
    addons: [
      { name: '摄像服务', description: '视频录像+3分钟精剪', price: 1800 },
      { name: '即时上传', description: '活动期间照片即时云端上传', price: 600 },
      { name: '双摄影师', description: '增加一名摄影师覆盖更多角度', price: 1200 },
    ],
  },
];

const packageIds: number[] = [];
const packageAddonIds: number[][] = [];
for (const pkg of packagesData) {
  const result = insertPackage.run(
    pkg.name,
    pkg.category,
    pkg.description,
    pkg.basePrice,
    pkg.durationHours,
    pkg.includedPhotos,
    pkg.coverImage,
    pkg.sampleImages,
    pkg.depositRate,
    1
  );
  const pkgId = result.lastInsertRowid as number;
  packageIds.push(pkgId);
  const addonIds: number[] = [];
  for (const addon of pkg.addons) {
    const ar = insertAddon.run(pkgId, addon.name, addon.description, addon.price);
    addonIds.push(ar.lastInsertRowid as number);
  }
  packageAddonIds.push(addonIds);
  console.log(`✓ 创建套餐: ${pkg.name} (${pkg.category}) - ${pkg.addons.length}个加购项`);
}

function formatDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

const today = new Date();
const slotIdsByPhotographer = new Map<number, number[]>();
const allSlotIds: number[] = [];
for (const pid of photographerIds) {
  slotIdsByPhotographer.set(pid, []);
}
for (let dayOffset = 0; dayOffset < 30; dayOffset++) {
  const currentDate = new Date(today);
  currentDate.setDate(today.getDate() + dayOffset);
  const dateStr = formatDate(currentDate);
  for (const pid of photographerIds) {
    const morningResult = insertSlot.run(pid, dateStr, '09:00', '12:00', 'available', null);
    const afternoonResult = insertSlot.run(pid, dateStr, '14:00', '17:00', 'available', null);
    const mid = morningResult.lastInsertRowid as number;
    const aid = afternoonResult.lastInsertRowid as number;
    slotIdsByPhotographer.get(pid)!.push(mid, aid);
    allSlotIds.push(mid, aid);
  }
}
console.log(`✓ 创建档期: 30天 x ${photographerIds.length}位摄影师 x 2个时段 = ${30 * photographerIds.length * 2}个slot`);

const bookingsData = [
  {
    customerIdx: 0,
    photographerIdx: 0,
    packageIdx: 0,
    addonIdxs: [0, 2],
    status: 'completed',
    dayOffset: 10,
    isMorning: true,
    notes: '客户希望偏日系清新风格，多拍侧脸',
    totalExtra: 898,
  },
  {
    customerIdx: 1,
    photographerIdx: 1,
    packageIdx: 1,
    addonIdxs: [0, 2],
    status: 'confirmed',
    dayOffset: 15,
    isMorning: true,
    notes: '婚礼在香格里拉酒店，迎亲从早上7点开始',
    totalExtra: 4000,
  },
  {
    customerIdx: 2,
    photographerIdx: 2,
    packageIdx: 2,
    addonIdxs: [],
    status: 'in_progress',
    dayOffset: 0,
    isMorning: true,
    notes: '电子产品10件，需要白底图和场景图',
    totalExtra: 0,
  },
  {
    customerIdx: 0,
    photographerIdx: 0,
    packageIdx: 3,
    addonIdxs: [1],
    status: 'pending',
    dayOffset: 5,
    isMorning: false,
    notes: '一家五口，宝宝2岁，需要耐心',
    totalExtra: 299,
  },
  {
    customerIdx: 1,
    photographerIdx: 2,
    packageIdx: 4,
    addonIdxs: [0, 1],
    status: 'cancelled',
    dayOffset: 3,
    isMorning: false,
    notes: '客户因事取消',
    totalExtra: 2400,
  },
];

const bookingIds: number[] = [];
const orderIds: number[] = [];
const completedBookingIds: number[] = [];

for (let i = 0; i < bookingsData.length; i++) {
  const b = bookingsData[i];
  const pid = photographerIds[b.photographerIdx];
  const pkgId = packageIds[b.packageIdx];
  const pkg = packagesData[b.packageIdx];
  const slots = slotIdsByPhotographer.get(pid)!;
  const slotIdx = b.dayOffset * 2 + (b.isMorning ? 0 : 1);
  const slotId = slots[slotIdx];
  const addonIds = b.addonIdxs.map((idx) => packageAddonIds[b.packageIdx][idx]);
  const addonTotal = b.totalExtra ?? 0;
  const totalAmount = pkg.basePrice + addonTotal;
  const depositAmount = totalAmount * pkg.depositRate;
  const balanceAmount = totalAmount - depositAmount;

  const bookingDate = new Date(today);
  bookingDate.setDate(today.getDate() + b.dayOffset);

  const questionnaire = JSON.stringify({
    occasion: pkg.category + '拍摄',
    preferredStyle: ['自然', '清新', '复古', '时尚', '简约'][b.packageIdx % 5],
    locations: ['影棚', '外滩', '公园', '客户指定地点'][b.packageIdx % 4],
    specialRequirements: b.notes || '',
    participants: b.packageIdx + 2,
  });

  const contractSigned = ['completed', 'confirmed', 'in_progress'].includes(b.status) ? 1 : 0;
  const contractSignedAt = contractSigned
    ? new Date(today.getTime() - 86400000 * (b.dayOffset + 1)).toISOString()
    : null;

  const bookingResult = insertBooking.run(
    customerUserIds[b.customerIdx],
    pid,
    pkgId,
    slotId,
    JSON.stringify(addonIds),
    b.status,
    totalAmount,
    b.notes,
    questionnaire,
    contractSigned,
    contractSignedAt
  );
  const bookingId = bookingResult.lastInsertRowid as number;
  bookingIds.push(bookingId);

  db.prepare('UPDATE time_slots SET status = ?, booking_id = ? WHERE id = ?').run(
    b.status === 'cancelled' ? 'available' : 'booked',
    b.status === 'cancelled' ? null : bookingId,
    slotId
  );

  let orderStatus: string;
  if (b.status === 'completed') {
    orderStatus = 'paid';
  } else if (b.status === 'in_progress') {
    orderStatus = 'awaiting_balance';
  } else if (b.status === 'confirmed') {
    orderStatus = 'deposit_paid';
  } else if (b.status === 'cancelled') {
    orderStatus = 'refunded';
  } else {
    orderStatus = 'awaiting_deposit';
  }

  const orderResult = insertOrder.run(bookingId, customerUserIds[b.customerIdx], totalAmount, depositAmount, balanceAmount, orderStatus);
  const orderId = orderResult.lastInsertRowid as number;
  orderIds.push(orderId);

  if (orderStatus === 'deposit_paid' || orderStatus === 'awaiting_balance' || orderStatus === 'paid') {
    insertPayment.run(orderId, 'deposit', depositAmount, 'sandbox', `TXN_DEP_${Date.now()}_${i}_A`, 1);
  }
  if (orderStatus === 'paid') {
    insertPayment.run(orderId, 'balance', balanceAmount, 'sandbox', `TXN_BAL_${Date.now()}_${i}_B`, 1);
  }
  if (orderStatus === 'refunded') {
    insertPayment.run(orderId, 'deposit', depositAmount, 'sandbox', `TXN_DEP_${Date.now()}_${i}_C`, 1);
  }

  if (b.status === 'completed') {
    completedBookingIds.push(bookingId);
  }
  console.log(`✓ 创建订单${i + 1}: [${b.status}] ${pkg.name} - ¥${totalAmount}`);
}

function randomPhotoUrl(seed: number) {
  const photoIds = [
    'photo-1506794778202-cad84cf45f1d',
    'photo-1531746020798-e6953c6e8e04',
    'photo-1438761681033-6461ffad8d80',
    'photo-1488426862026-3ee34a7d66df',
    'photo-1524504388940-b1c1722653e1',
    'photo-1517841905240-472988babdf9',
    'photo-1539571696357-5a69c17a67c6',
    'photo-1492562080023-ab3db95bfbce',
    'photo-1523275335684-37898b6baf30',
    'photo-1505740420928-5e560c06d30e',
    'photo-1507003211169-0a1dd7228f2d',
    'photo-1544005313-94ddf0286df2',
    'photo-1534528741775-53994a69daeb',
    'photo-1500648767791-00dcc994a43e',
    'photo-1519741497674-611481863552',
  ];
  const pid = photoIds[seed % photoIds.length];
  return `https://images.unsplash.com/${pid}?w=1600&sig=${seed}`;
}

const galleryData = [
  { bookingIdx: 0, name: '爱丽丝·个人写真作品集', password: '2024alice' },
  { bookingIdx: 1, name: '李王婚礼精选', password: 'wedding2024' },
];

const galleryIds: number[] = [];
for (let gi = 0; gi < galleryData.length; gi++) {
  const g = galleryData[gi];
  const galleryResult = insertGallery.run(
    bookingIds[g.bookingIdx],
    g.name,
    g.password,
    1,
    gi === 0 ? 1 : 0,
    `https://gallery.studio.com/g/${bookingIds[g.bookingIdx]}${gi}`
  );
  const galleryId = galleryResult.lastInsertRowid as number;
  galleryIds.push(galleryId);
  for (let pi = 0; pi < 30; pi++) {
    const photoSeed = gi * 30 + pi;
    const url = randomPhotoUrl(photoSeed);
    const thumbUrl = url.replace('w=1600', 'w=400');
    const selected = pi % 3 === 0 ? 1 : 0;
    let retouchStatus: string;
    if (gi === 0) {
      retouchStatus = selected ? 'done' : 'pending';
    } else {
      retouchStatus = selected ? (pi % 6 === 0 ? 'done' : 'retouching') : 'pending';
    }
    insertPhoto.run(
      galleryId,
      url,
      thumbUrl,
      `IMG_${(1000 + photoSeed).toString()}.jpg`,
      gi === 0 ? url.replace('w=1600', 'w=4000&raw=1') : null,
      selected,
      retouchStatus,
      selected && pi % 5 === 0 ? '注意磨皮细节，保留皮肤纹理' : null
    );
  }
  console.log(`✓ 创建相册${gi + 1}: ${g.name} - 30张照片`);
}

const reviewsData = [
  {
    bookingIdx: 0,
    customerIdx: 0,
    rating: 5,
    content: '超级棒的拍摄体验！林老师特别专业，很会引导动作和情绪，拍出来的照片每一张都很喜欢。化妆师也很细心，整个团队服务一流。强烈推荐！下次拍全家福一定还来。',
    images: JSON.stringify([randomPhotoUrl(900), randomPhotoUrl(901)]),
    replied: '感谢您的认可！期待下次为您和家人服务~',
  },
  {
    bookingIdx: 2,
    customerIdx: 2,
    rating: 4,
    content: '商业拍摄整体效果不错，产品质感表现得很好，后期精修也比较细致。稍微美中不足的是拍摄当天稍微有些超时，不过总体还是满意的，后续有需要还会合作。',
    images: JSON.stringify([randomPhotoUrl(902)]),
    replied: null,
  },
];

for (let ri = 0; ri < reviewsData.length; ri++) {
  const r = reviewsData[ri];
  insertReview.run(bookingIds[r.bookingIdx], customerUserIds[r.customerIdx], r.rating, r.content, r.images, r.replied);
  console.log(`✓ 创建评价${ri + 1}: ${r.rating}星`);
}

const couponData = [
  {
    customerIdx: 0,
    code: 'NEWUSER100',
    discountType: 'fixed',
    discountValue: 100,
    minPurchase: 500,
    validFrom: new Date(today.getTime() - 86400000 * 5).toISOString().slice(0, 10),
    validUntil: new Date(today.getTime() + 86400000 * 30).toISOString().slice(0, 10),
    used: 0,
  },
  {
    customerIdx: null as number | null,
    code: 'SUMMER20',
    discountType: 'percentage',
    discountValue: 20,
    minPurchase: 1000,
    validFrom: new Date(today.getTime() - 86400000 * 10).toISOString().slice(0, 10),
    validUntil: new Date(today.getTime() + 86400000 * 60).toISOString().slice(0, 10),
    used: 1,
  },
  {
    customerIdx: 2,
    code: 'VIP500',
    discountType: 'fixed',
    discountValue: 500,
    minPurchase: 3000,
    validFrom: formatDate(today),
    validUntil: new Date(today.getTime() + 86400000 * 90).toISOString().slice(0, 10),
    used: 0,
  },
];

for (let ci = 0; ci < couponData.length; ci++) {
  const c = couponData[ci];
  insertCoupon.run(
    c.customerIdx !== null ? customerUserIds[c.customerIdx] : null,
    c.code,
    c.discountType,
    c.discountValue,
    c.minPurchase,
    c.validFrom,
    c.validUntil,
    c.used
  );
  const desc = c.discountType === 'fixed' ? `立减¥${c.discountValue}` : `${c.discountValue}%折扣`;
  console.log(`✓ 创建优惠券${ci + 1}: ${c.code} - ${desc}`);
}

console.log('');
console.log('========================================');
console.log('  🎉 种子数据填充完成！');
console.log('========================================');
console.log('');
console.log('📊 数据概览:');
console.log(`  用户: ${1 + 3 + 3} (1管理员 / 3摄影师 / 3客户)`);
console.log(`  套餐: ${packagesData.length} (含${packageAddonIds.reduce((s, a) => s + a.length, 0)}个加购项)`);
console.log(`  档期: ${30 * photographerIds.length * 2} 个slot`);
console.log(`  预约: ${bookingsData.length} 个订单`);
console.log(`  支付: ${(db.prepare('SELECT COUNT(*) as c FROM payments').get() as any).c} 条记录`);
console.log(`  相册: ${galleryData.length} (${galleryData.length * 30}张照片)`);
console.log(`  评价: ${reviewsData.length} 条`);
console.log(`  优惠券: ${couponData.length} 张`);
console.log('');
console.log('🔑 演示账号 (所有账号密码均为 123456):');
console.log(`  管理员: admin@studio.com`);
photographersData.forEach((p) => console.log(`  摄影师: ${p.name} - ${p.email}`));
customersData.forEach((c) => console.log(`  客户: ${c.name} - ${c.email}`));
console.log('');

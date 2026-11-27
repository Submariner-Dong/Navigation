// 图片地址配置 - 统一管理版
const BASE_URL = 'https://miniapp-navigation-1382838528.cos.ap-shanghai.myqcloud.com';

// 轮播图片配置
const carouselImages = {
  CAROUSEL_1: 'carousel-1.png',
  CAROUSEL_2: 'carousel-2.jpg',
  CAROUSEL_3: 'carousel-3.png'
};

// 头像图片配置
const avatarImages = {
  AI_AVATAR: 'ai-avatar.png',
  USER_AVATAR: 'user-avatar.png'
};

// 首页功能入口图片配置（已移除导航相关）
const indexButtonImages = {
  INDEX_BUTTON_1: 'index-button-1.png',   // 科普知识
  INDEX_BUTTON_3: 'index-button-4.png'    // AI 智能问诊
};

// 院内导航图片（与原小程序共用 COS 资源）
const navigationImages = {
  GATE: 'gate.jpg',
  PASSAGE: 'passage.jpg',
  '1-STAIRS': '1-stairs.jpg',
  '1-ELEVATOR': '1-elevator.jpg',
  '2-ELEVATOR': '2-elevator.jpg',
  '2-RADIOLOGY-1': '2-radiology-1.jpg',
  '2-PEDIATRIC-1': '2-pediatric-1.jpg',
  '1-ORTHODONTICS-1': '1-orthodontics-1.jpg',
  '1-PERIODONTOLOGY-1': '1-periodontology-1.jpg',
  '1-Conservative Dentistry and Endodontics-1': '1-Conservative%20Dentistry%20and%20Endodontics-1.jpg',
  'LABORATORY-1': 'laboratory-1.jpg',
  '1-PROSTHODONTICS-1': '1-Prosthodontics-1.jpg',
  '1-ORALANDMAXILLOFACIALSURGERY-1': '1-Oralandmaxillofacialsurgery-1.jpg'
};

// Logo 配置
const logoImages = {
  APP_LOGO: 'logo.png'
};

// 科普视频配置
const scienceVideos = {
  VIDEO_6_CRACKED_TOOTH: 'videos/CrackedToothSyn.mp4',
  VIDEO_7_CARE_FOR_TEETH: 'videos/C2.mp4',
  VIDEO_8_ORAL_TOWN: 'videos/C3.mp4',
  VIDEO_9_BABY_TOOTH: 'videos/C4.mp4',
  VIDEO_10_CAVITY_FIGHT: 'videos/C5.mp4',
  VIDEO_11_NIGHT_GRINDING: 'videos/C6.mp4',
  VIDEO_12_WISDOM_TOOTH: 'videos/C7.mp4',
  VIDEO_13_OCCLUSION: 'videos/C8.mp4',
  VIDEO_14_CARPET: 'videos/C9.mp4'
};

// 动态生成完整 URL
const imageConfig = {};

Object.keys(carouselImages).forEach((key) => {
  imageConfig[key] = `${BASE_URL}/${carouselImages[key]}`;
});

Object.keys(avatarImages).forEach((key) => {
  imageConfig[key] = `${BASE_URL}/${avatarImages[key]}`;
});

Object.keys(indexButtonImages).forEach((key) => {
  imageConfig[key] = `${BASE_URL}/${indexButtonImages[key]}`;
});

Object.keys(navigationImages).forEach((key) => {
  imageConfig[key] = `${BASE_URL}/${navigationImages[key]}`;
});

Object.keys(logoImages).forEach((key) => {
  imageConfig[key] = `${BASE_URL}/${logoImages[key]}`;
});

Object.keys(scienceVideos).forEach((key) => {
  imageConfig[key] = `${BASE_URL}/${scienceVideos[key]}`;
});

export default imageConfig;

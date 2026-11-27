// 科普知识数据 — 文章与视频清单
import imageConfig from './imageConfig';

const BASE_URL = 'https://miniapp-navigation-1382838528.cos.ap-shanghai.myqcloud.com';

export const articles = [
  { id: 1, title: '"鼻"须知道 ——打败口呼吸小怪兽的魔法指南', type: 'article', category: '儿童口腔' },
  { id: 2, title: '"口干"勿躁：糖尿病患者科学护口指南', type: 'article', category: '口腔黏膜' },
  { id: 3, title: '糖尿病人牙周健康科普手册', type: 'article', category: '牙周健康' },
  { id: 4, title: '稳糖护黏，笑容常在 ——糖尿病患者口腔黏膜病指南', type: 'article', category: '口腔黏膜' },
  { id: 6, title: '小隐裂，大隐患：隐裂牙自传', type: 'video', category: '牙体牙髓', videoUrl: imageConfig.VIDEO_6_CRACKED_TOOTH },
  { id: 7, title: '趣味护牙，健康成长', type: 'video', category: '儿童口腔', videoUrl: imageConfig.VIDEO_7_CARE_FOR_TEETH },
  { id: 8, title: '探秘粉红王国——口腔小镇', type: 'video', category: '儿童口腔', videoUrl: imageConfig.VIDEO_8_ORAL_TOWN },
  { id: 9, title: '乳牙撞坏无所谓？绿茵场上要当心！', type: 'video', category: '儿童口腔', videoUrl: imageConfig.VIDEO_9_BABY_TOOTH },
  { id: 10, title: '"蛀牙"也爱吃甜食？牙齿保卫战大揭秘！', type: 'video', category: '预防保健', videoUrl: imageConfig.VIDEO_10_CAVITY_FIGHT },
  { id: 11, title: '夜半三更"咔咔"声？解码夜间牙齿的"神秘运动会"', type: 'video', category: '预防保健', videoUrl: imageConfig.VIDEO_11_NIGHT_GRINDING },
  { id: 12, title: '智齿，和智慧有关吗？', type: 'video', category: '颌面外科', videoUrl: imageConfig.VIDEO_12_WISDOM_TOOTH },
  { id: 13, title: '地包天，天包地，错𬌗畸形要警惕', type: 'video', category: '正畸科普', videoUrl: imageConfig.VIDEO_13_OCCLUSION },
  { id: 14, title: '嘴里疼的不止牙', type: 'video', category: '口腔黏膜', videoUrl: imageConfig.VIDEO_14_CARPET }
];

// 文章配图（按 id 生成）
export function getArticleImage(id) {
  const imageNumber = parseInt(id, 10) + 1;
  return `${BASE_URL}/image-${imageNumber}.jpg`;
}

// 科普页顶部展示图组
export const bannerGroups = [
  `${BASE_URL}/image1-1.jpg`,
  `${BASE_URL}/image2-1.jpg`,
  `${BASE_URL}/image3-1.jpg`,
  `${BASE_URL}/image4-1.jpg`
];

export function findArticle(id) {
  return articles.find((a) => String(a.id) === String(id)) || null;
}

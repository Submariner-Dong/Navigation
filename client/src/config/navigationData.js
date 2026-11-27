import imageConfig from './imageConfig';

/**
 * 院内导航数据（从原小程序 config/navigationConfig.js 迁移）
 *
 * 每一步：
 *   { image, text }                      普通步骤
 *   { options: [{ type, image, text }] } 需要用户选择楼梯/电梯
 */
const navigationData = [
  {
    id: 'orthodontics',
    name: '正畸科',
    floor: '1F',
    summary: '牙齿矫正、牙列不齐、地包天/天包地',
    tips: '初诊通常需要拍片和取模，建议提前预约。',
    steps: [
      { image: imageConfig.GATE, text: '进入同济大学附属口腔医院' },
      { image: imageConfig['1-ORTHODONTICS-1'], text: '沿指示牌前往正畸科，到达后在前台签到' }
    ]
  },
  {
    id: 'radiology',
    name: '放射科',
    floor: '2F',
    summary: '拍片、CBCT、影像检查',
    tips: '检查前请取下金属饰品，怀孕或可能怀孕请提前告知医生。',
    steps: [
      { image: imageConfig.GATE, text: '进入同济大学附属口腔医院' },
      { image: imageConfig.PASSAGE, text: '穿过一层过道，按指示前往放射科' },
      { image: imageConfig['2-RADIOLOGY-1'], text: '到达放射科，先在登记台登记后等候叫号' }
    ]
  },
  {
    id: 'pediatric',
    name: '儿童口腔科',
    floor: '4F',
    summary: '儿童龋齿、换牙、咬合问题（18 岁以下优先）',
    tips: '建议由家长陪同，带上孩子的既往病历和影像资料。',
    steps: [
      { image: imageConfig.GATE, text: '进入同济大学附属口腔医院' },
      { image: imageConfig.PASSAGE, text: '穿过过道' },
      { image: imageConfig['2-ELEVATOR'], text: '乘电梯或走楼梯前往 4 楼' },
      { image: imageConfig['2-PEDIATRIC-1'], text: '到达儿童口腔科，在前台签到' }
    ]
  },
  {
    id: 'periodontology',
    name: '牙周科',
    floor: '4F',
    summary: '牙龈出血、牙龈红肿、牙齿松动、牙周炎',
    tips: '牙周治疗通常需要多次复诊，初诊会做牙周检查。',
    steps: [
      { image: imageConfig.GATE, text: '进入同济大学附属口腔医院' },
      {
        options: [
          { type: 'stairs', image: imageConfig['1-STAIRS'], text: '沿楼梯上楼至 4 楼' },
          { type: 'elevator', image: imageConfig['1-ELEVATOR'], text: '乘电梯前往 4 楼' }
        ]
      },
      { image: imageConfig['1-PERIODONTOLOGY-1'], text: '到达牙周科，在前台签到' }
    ]
  },
  {
    id: 'endodontics',
    name: '牙体牙髓病科',
    floor: '2F',
    summary: '蛀牙、牙痛、冷热刺激痛、根管治疗',
    tips: '急性牙痛建议尽早就诊；如需根管治疗，通常需要多次复诊。',
    steps: [
      { image: imageConfig.GATE, text: '进入同济大学附属口腔医院' },
      {
        options: [
          { type: 'stairs', image: imageConfig['1-STAIRS'], text: '沿楼梯上楼至 2 楼' },
          { type: 'elevator', image: imageConfig['1-ELEVATOR'], text: '乘电梯前往 2 楼' }
        ]
      },
      { image: imageConfig['1-Conservative Dentistry and Endodontics-1'], text: '到达牙体牙髓病科，在前台签到' }
    ]
  },
  {
    id: 'maxillofacial',
    name: '口腔颌面外科',
    floor: '3F',
    summary: '拔牙、智齿、颌面部肿胀、外伤、小手术',
    tips: '拔牙或手术前请如实告知医生用药史和全身疾病；部分手术需要空腹。',
    steps: [
      { image: imageConfig.GATE, text: '进入同济大学附属口腔医院' },
      {
        options: [
          { type: 'stairs', image: imageConfig['1-STAIRS'], text: '沿楼梯上楼至 3 楼' },
          { type: 'elevator', image: imageConfig['1-ELEVATOR'], text: '乘电梯前往 3 楼' }
        ]
      },
      { image: imageConfig['1-ORALANDMAXILLOFACIALSURGERY-1'], text: '到达口腔颌面外科，在前台签到' }
    ]
  },
  {
    id: 'laboratory',
    name: '检验科',
    floor: '1F',
    summary: '抽血、化验、术前检查',
    tips: '部分检验项目需要空腹，具体以医生开单时的说明为准。',
    steps: [
      { image: imageConfig.GATE, text: '进入同济大学附属口腔医院' },
      { image: imageConfig.PASSAGE, text: '前往一层走廊中部' },
      { image: imageConfig['LABORATORY-1'], text: '到达检验科，按叫号顺序采血/化验' }
    ]
  },
  {
    id: 'prosthodontics',
    name: '口腔修复科',
    floor: '4F',
    summary: '烤瓷冠、嵌体、活动假牙、缺牙修复',
    tips: '修复前通常需要先处理龋齿、牙周问题；取模/戴牙按医生预约时间进行。',
    steps: [
      { image: imageConfig.GATE, text: '进入同济大学附属口腔医院' },
      { image: imageConfig.PASSAGE, text: '穿过过道' },
      { image: imageConfig['2-ELEVATOR'], text: '乘电梯或走楼梯前往 4 楼' },
      { image: imageConfig['1-PROSTHODONTICS-1'], text: '到达口腔修复科，在前台签到' }
    ]
  },
  {
    id: 'implant',
    name: '口腔种植科',
    floor: '4F',
    summary: '种植牙、缺牙修复、骨增量',
    tips: '种植科初诊通常需要拍片/CBCT 评估骨量；到 4 楼后按指示牌前往，不确定可到一楼导诊台询问。',
    steps: [
      { image: imageConfig.GATE, text: '进入同济大学附属口腔医院' },
      { image: imageConfig.PASSAGE, text: '穿过一层过道' },
      { image: imageConfig['2-ELEVATOR'], text: '乘电梯或走楼梯前往 4 楼' },
      { text: '到达 4 楼后按指示牌前往口腔种植科；如不确定，请到一楼导诊台询问。' }
    ]
  },
  {
    id: 'oral-medicine',
    name: '口腔黏膜科',
    floor: '咨询台',
    summary: '口腔溃疡、白斑、黏膜不适',
    tips: '黏膜科位置以现场指示为准，建议先到一楼导诊台确认。',
    steps: [
      { image: imageConfig.GATE, text: '进入同济大学附属口腔医院' },
      { text: '口腔黏膜科位置以现场指示为准，请到一楼导诊台询问具体楼层和路线。' }
    ]
  }
];

export default navigationData;

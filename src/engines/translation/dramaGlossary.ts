/**
 * Curated offline Chinese drama, short-drama (短剧), and movie poster glossary.
 * Produces natural Cambodian viewer Khmer phrasing without needing any paid API.
 */
export const DRAMA_PHRASE_GLOSSARY: Record<string, string> = {
  // Core drama genres & tropes
  '霸道总裁': 'អគ្គនាយកផ្តាច់ការ',
  '总裁': 'អគ្គនាយក',
  '甜宠': 'ស្នេហ៍ផ្អែមល្ហែម',
  '高甜': 'ផ្អែមល្ហែមខ្លាំង',
  '先婚后爱': 'រៀបការមុន ស្រឡាញ់ក្រោយ',
  '闪婚': 'រៀបការភ្លាមៗ',
  '契约婚姻': 'អាពាហ៍ពិពាហ៍កិច្ចសន្យា',
  '契约': 'កិច្ចសន្យា',
  '替嫁': 'រៀបការជំនួស',
  '隐婚': 'រៀបការលាក់បាំង',
  '逃婚': 'រត់គេចពីមង្គលការ',
  '退婚': 'ផ្តាច់ពាក្យ',
  '离婚': 'លែងលះ',
  '复婚': 'រៀបការវិញ',
  '追妻火葬场': 'តាមលួងប្រពន្ធវិញ',
  '重生': 'កើតជាថ្មី',
  '穿越': 'ឆ្លងភព',
  '穿书': 'ឆ្លងចូលក្នុងរឿង',
  '复仇': 'សងសឹក',
  '逆袭': 'វាយបកឡើងវិញ',
  '打脸': 'វាយមុខវិញ',
  '虐恋': 'ស្នេហាឈឺចាប់',
  '古装': 'រឿងបុរាណ',
  '仙侠': 'ទេវកថា',
  '武侠': 'គុននិយម',
  '悬疑': 'អាថ៌កំបាំង',
  '都市': 'សម័យទំនើប',
  '青春': 'វ័យក្មេង',
  '校园': 'ស្នេហាក្នុងសាលា',
  '职场': 'កន្លែងធ្វើការ',
  '奇幻': 'អច្ឆរិយៈ',
  '玄幻': 'វេទមន្ត',
  '宫斗': 'ដណ្តើមអំណាចក្នុងវាំង',
  '宅斗': 'ជម្លោះគ្រួសារ',
  '年代': 'សម័យមុន',
  '民国': 'សម័យសាធារណរដ្ឋ',

  // Modern viral short-drama (短剧) keywords
  '减肥系男神': 'ប្រុសស្អាតប្រព័ន្ធសម្រកទម្ងន់',
  '减肥系统': 'ប្រព័ន្ធសម្រកទម្ងន់',
  '减肥': 'សម្រកទម្ងន់',
  '减一斤': 'ស្រកមួយគីឡូ',
  '瘦身': 'សម្រករាង',
  '赚一个亿': 'រកបានមួយរយលាន',
  '一个亿': 'មួយរយលាន',
  '十个亿': 'មួយពាន់លាន',
  '百亿': 'រាប់ពាន់លាន',
  '千亿': 'មហាសេដ្ឋីពាន់លាន',
  '暴富': 'ក្លាយជាអ្នកមានភ្លាមៗ',
  '神豪': 'មហាសេដ្ឋីទេព',
  '系统': 'ប្រព័ន្ធអច្ឆរិយៈ',
  '系': 'ប្រព័ន្ធ',
  '马甲': 'អត្តសញ្ញាណសម្ងាត់',
  '团宠': 'អ្នកគ្រប់គ្នាស្រឡាញ់',
  '心尖宠': 'សំណព្វចិត្ត',
  '掌心宠': 'ថ្នាក់ថ្នមក្នុងដៃ',
  '白月光': 'ស្នេហ៍ដំបូងក្នុងចិត្ត',
  '替身': 'អ្នកជំនួស',
  '小娇妻': 'ភរិយាតូចគួរឱ្យស្រឡាញ់',
  '大叔': 'លោកពូសង្ហា',
  '校花': 'ស្រីស្អាតប្រចាំសាលា',
  '校草': 'ប្រុសស្អាតប្រចាំសាលា',
  '学霸': 'សិស្សពូកែ',
  '女配': 'តួរងស្រី',
  '反派': 'តួចិត្តអាក្រក់',
  '奶爸': 'ប៉ាកំពូលស្នេហ៍',
  '战尊': 'កំពូលទេពសង្គ្រាម',
  '医圣': 'កំពូលគ្រូពេទ្យទេព',
  '仙帝': 'អធិរាជទេវតា',
  '至尊': 'កំពូលអធិរាជ',
  '无敌': 'គ្មានគូប្រៀប',
  '下山': 'ចុះពីភ្នំ',
  '出狱': 'ចេញពីគុក',
  '鉴宝': 'មើលវត្ថុបុរាណ',
  '赌石': 'ភ្នាល់ថ្មត្បូង',
  '外卖员': 'អ្នកដឹកជញ្ជូនអាហារ',
  '送外卖': 'ដឹកជញ្ជូនអាហារ',
  '外卖': 'អ្នកដឹកជញ្ជូនអាហារ',
  '快递员': 'អ្នកដឹកជញ្ជូនអីវ៉ាន់',
  '使命必达': 'បេសកកម្មត្រូវតែសម្រេច',
  '使命': 'បេសកកម្ម',
  '必达': 'ត្រូវតែសម្រេច',
  '清洁工': 'អ្នកសម្អាត',
  '环卫工': 'កម្មករសម្អាត',
  '保安': 'សន្តិសុខ',
  '保镖': 'អង្គរក្ស',
  '秘书': 'លេខា',
  '助理': 'ជំនួយការ',
  '实习生': 'អ្នកហាត់ការ',

  // Popular character titles
  '战神': 'ទេពសង្គ្រាម',
  '龙王': 'ស្តេចនាគ',
  '神医': 'គ្រូពេទ្យទេព',
  '首富': 'មហាសេដ្ឋីលេខ១',
  '豪门': 'គ្រួសារមហាសេដ្ឋី',
  '千金': 'កូនស្រីមហាសេដ្ឋី',
  '真千金': 'កូនស្រីពិត',
  '假千金': 'កូនស្រីក្លែងក្លាយ',
  '少爷': 'អ្នកប្រុសតូច',
  '大小姐': 'អ្នកនាងធំ',
  '夫人': 'លោកស្រី',
  '萌宝': 'កូនតូចគួរឱ្យស្រឡាញ់',
  '天才萌宝': 'កូនតូចទេពកោសល្យ',
  '双胞胎': 'កូនភ្លោះ',
  '王爷': 'ព្រះអង្គម្ចាស់',
  '太子': 'រាជទាយាទ',
  '皇帝': 'ព្រះមហាក្សត្រ',
  '女帝': 'មហាក្សត្រី',
  '皇后': 'ព្រះមហេសី',
  '公主': 'ព្រះនាង',
  '王妃': 'ព្រះជាយា',
  '将军': 'មេទ័ព',
  '女侠': 'នារីអ្នកគុន',
  '师父': 'លោកគ្រូ',
  '师兄': 'សិស្សច្បង',
  '师妹': 'សិស្សប្អូនស្រី',
  '闺蜜': 'មិត្តភក្តិជិតស្និទ្ធ',
  '前夫': 'អតីតស្វាមី',
  '前妻': 'អតីតភរិយា',
  '老公': 'ប្តី',
  '老婆': 'ប្រពន្ធ',
  '新娘': 'កូនក្រមុំ',
  '新郎': 'កូនកំលោះ',

  // Thumbnail badges, episodes & CTA labels
  '大结局': 'ភាគបញ្ចប់',
  '完整版': 'ពេញមួយរឿង',
  '全集': 'គ្រប់ភាគ',
  '一口气看完': 'មើលមួយដង្ហើមចប់',
  '精彩片段': 'ឈុតពិសេស',
  '高能片段': 'ឈុតកក្រើក',
  '精彩抢先看': 'មើលឈុតពិសេសមុនគេ',
  '预告': 'ឈុតខ្លី',
  '正片': 'ភាគពេញ',
  '花絮': 'ក្រោយឆាក',
  '短剧': 'រឿងខ្លី',
  '微短剧': 'រឿងខ្លីពិសេស',
  '热播': 'កំពុងពេញនិយម',
  '热播剧': 'រឿងកំពុងល្បី',
  '爆款': 'ល្បីផ្ទុះ',
  '独家': 'ផ្តាច់មុខ',
  '独播': 'ចាក់ផ្សាយផ្តាច់មុខ',
  '首播': 'ចាក់ផ្សាយដំបូង',
  '新剧': 'រឿងថ្មី',
  '最新': 'ថ្មីបំផុត',
  '推荐': 'ណែនាំឱ្យមើល',
  '必看': 'ត្រូវតែមើល',
  '高清': 'ច្បាស់ HD',
  '超清': 'ច្បាស់ខ្លាំង',
  '免费': 'ឥតគិតថ្លៃ',
  '免费观看': 'ទស្សនាឥតគិតថ្លៃ',
  '中字': 'សម្រាយរឿង',
  '字幕': 'អក្សររត់',
  '配音': 'បញ្ចូលសំឡេង',
  '剧场': 'រោងភាពយន្ត',
  '电影': 'ភាពយន្ត',
  '电视剧': 'រឿងភាគ',
  '上集': 'ភាគមុន',
  '下集': 'ភាគបន្ទាប់',
  '第一季': 'រដូវកាលទី ១',
  '第二季': 'រដូវកាលទី ២',
  '第三季': 'រដូវកាលទី ៣',

  // Common verbs / adjectives in titles
  '爱上': 'លង់ស្រឡាញ់',
  '深爱': 'ស្រឡាញ់ជ្រាលជ្រៅ',
  '宠爱': 'ថ្នាក់ថ្នមស្រឡាញ់',
  '独宠': 'ស្រឡាញ់តែម្នាក់',
  '守护': 'ការពារ',
  '拯救': 'ជួយសង្គ្រោះ',
  '归来': 'វិលត្រឡប់មកវិញ',
  '崛起': 'ងើបឡើងវិញ',
  '觉醒': 'ភ្ញាក់ដឹងខ្លួន',
  '隐藏': 'លាក់បាំង',
  '身份': 'អត្តសញ្ញាណ',
  '曝光': 'បែកធ្លាយ',
  '秘密': 'អាថ៌កំបាំង',
  '真相': 'ការពិត',
  '误会': 'ការយល់ច្រឡំ',
  '背叛': 'ក្បត់',
  '后悔': 'ស្តាយក្រោយ',
  '跪求': 'លុតជង្គង់អង្វរ',
  '求婚': 'សុំរៀបការ',
  '婚礼': 'ពិធីមង្គលការ',
  '世界': 'ពិភពលោក',
  '天下': 'ទូទាំងនគរ',
  '江湖': 'ពិភពគុន',
  '爱情': 'ស្នេហា',
  '命运': 'ជោគវាសនា',
  '奇迹': 'អព្ភូតហេតុ',
  '英雄': 'វីរបុរស',
  '女王': 'ម្ចាស់ក្សត្រី',
  '女神': 'ទេពធីតា',
  '男神': 'ប្រុសស្អាតទេវបុត្រ',
  '美女': 'ស្រីស្អាត',
  '帅哥': 'ប្រុសសង្ហា',
  '妹妹': 'ប្អូនស្រី',
  '姐姐': 'បងស្រី',
  '哥哥': 'បងប្រុស',
  '弟弟': 'ប្អូនប្រុស',
  '爸爸': 'ប៉ា',
  '妈妈': 'ម៉ាក់',
  '女儿': 'កូនស្រី',
  '儿子': 'កូនប្រុស',
  '幸福': 'សុភមង្គល',
  '一生': 'មួយជីវិត',
  '永远': 'ជារៀងរហូត',
  '千年': 'មួយពាន់ឆ្នាំ',
  '今生': 'ជាតិនេះ',
  '前世': 'ជាតិមុន',
  '赚': 'រកបាន',
  '亿': 'រយលាន',
  '万': 'ម៉ឺន',
};

const CHINESE_NUMERALS: Record<string, string> = {
  '零': '0',
  '一': '1',
  '二': '2',
  '两': '2',
  '三': '3',
  '四': '4',
  '五': '5',
  '六': '6',
  '七': '7',
  '八': '8',
  '九': '9',
  '十': '10',
};

function parseSimpleChineseNumber(raw: string): string {
  if (/^\d+$/.test(raw)) return raw;
  if (raw === '十') return '10';
  if (raw.length === 2 && raw[0] === '十') {
    return `1${CHINESE_NUMERALS[raw[1]] ?? ''}`;
  }
  if (raw.length === 2 && raw[1] === '十') {
    return `${CHINESE_NUMERALS[raw[0]] ?? ''}0`;
  }
  if (raw.length === 3 && raw[1] === '十') {
    return `${CHINESE_NUMERALS[raw[0]] ?? ''}${CHINESE_NUMERALS[raw[2]] ?? ''}`;
  }
  return raw
    .split('')
    .map((ch) => CHINESE_NUMERALS[ch] ?? ch)
    .join('');
}

/**
 * Translates common episode/count patterns found on Chinese drama thumbnails.
 */
export function translateEpisodePatterns(input: string): { text: string; matched: boolean } {
  let matched = false;
  let text = input.trim();

  // 更新至第12集 / 更新至 12 集
  text = text.replace(/更新至\s*第?\s*([0-9一二两三四五六七八九十]+)\s*[集话期]/g, (_, n) => {
    matched = true;
    return `ចេញដល់ភាគទី ${parseSimpleChineseNumber(n)}`;
  });

  // 第12集 / 第 12 集 / 第十二集
  text = text.replace(/第\s*([0-9一二两三四五六七八九十]+)\s*[集话期]/g, (_, n) => {
    matched = true;
    return `ភាគទី ${parseSimpleChineseNumber(n)}`;
  });

  // 全24集 / 24集全
  text = text.replace(/全\s*([0-9]+)\s*集/g, (_, n) => {
    matched = true;
    return `ពេញ ${n} ភាគ`;
  });
  text = text.replace(/([0-9]+)\s*集\s*全/g, (_, n) => {
    matched = true;
    return `ពេញ ${n} ភាគ`;
  });

  // EP01 / EP 12
  text = text.replace(/\bEP\.?\s*(\d+)\b/gi, (_, n) => {
    matched = true;
    return `ភាគទី ${n}`;
  });

  return { text, matched };
}

/**
 * Strips any remaining CJK Chinese characters so finished Khmer posters NEVER display
 * leftover raw Chinese characters.
 */
export function stripLeftoverChinese(text: string): string {
  return text
    .replace(/[\u3400-\u9FFF\uF900-\uFAFF\u3000-\u303F]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

const SORTED_GLOSSARY_KEYS = Object.keys(DRAMA_PHRASE_GLOSSARY).sort(
  (a, b) => b.length - a.length
);

/**
 * Offline deterministic phrase translation using our curated drama glossary.
 */
export function translateWithOfflineGlossary(chineseInput: string): {
  khmer: string;
  exactMatch: boolean;
  coverageRatio: number;
} {
  const cleaned = chineseInput.trim();
  if (!cleaned) {
    return { khmer: '', exactMatch: true, coverageRatio: 1 };
  }

  if (DRAMA_PHRASE_GLOSSARY[cleaned]) {
    return {
      khmer: DRAMA_PHRASE_GLOSSARY[cleaned],
      exactMatch: true,
      coverageRatio: 1,
    };
  }

  const epPass = translateEpisodePatterns(cleaned);
  let working = epPass.text;

  if (epPass.matched && !/[\u3400-\u9FFF\uF900-\uFAFF]/.test(working)) {
    return { khmer: working.trim(), exactMatch: true, coverageRatio: 1 };
  }

  const totalChineseChars = (working.match(/[\u3400-\u9FFF\uF900-\uFAFF]/g) || []).length;
  let replacedChars = 0;

  for (const key of SORTED_GLOSSARY_KEYS) {
    if (working.includes(key)) {
      const occurrences = working.split(key).length - 1;
      replacedChars += occurrences * key.length;
      working = working.split(key).join(` ${DRAMA_PHRASE_GLOSSARY[key]} `);
    }
  }

  const normalized = working.replace(/\s+/g, ' ').trim();
  const remainingChinese = (normalized.match(/[\u3400-\u9FFF\uF900-\uFAFF]/g) || []).length;
  const coverageRatio =
    totalChineseChars === 0
      ? 1
      : Math.min(1, Math.max(0, (totalChineseChars - remainingChinese) / totalChineseChars));

  return {
    khmer: normalized,
    exactMatch: remainingChinese === 0 && (replacedChars > 0 || epPass.matched),
    coverageRatio,
  };
}

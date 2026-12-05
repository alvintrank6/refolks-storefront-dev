import en from "./chatbot-intents.en.json";
import ja from "./chatbot-intents.ja.json";
import ko from "./chatbot-intents.ko.json";
import vi from "./chatbot-intents.vi.json";
import zhCN from "./chatbot-intents.zh-CN.json";
import zhTW from "./chatbot-intents.zh-TW.json";
import { products, type Lang, type Product } from "../refolks/data";

export type ChatLocale = Lang | "zh-TW";
export type ChatStage = "idle" | "audience" | "style";
export type ChatAudience = "women" | "men" | "unisex";
export type ChatAction = { label: string; href: string };
export type ChatReply = {
  text: string;
  actions: ChatAction[];
  stage: ChatStage;
  audience?: ChatAudience;
  locale: ChatLocale;
};

type ChatCopy = typeof vi;
export const chatCopy: Record<ChatLocale, ChatCopy> = {
  vi,
  en,
  ko,
  ja,
  "zh-CN": zhCN,
  "zh-TW": zhTW,
};

const traditionalChinese =
  /[這個們與為後臺體驗點價買賣開關聯繫訊號選擇圖樣臺灣還說請謝謝時會發現錢歡迎您嗎]/;
// Diacritics only Vietnamese uses (ă â đ ê ô ơ ư and the ạ…ỹ block); à/á/é… are shared with French/Spanish.
const vietnameseLetters = /[ăâđêôơưẠ-ỹ]/i;
// Matched against fold()ed text, so unaccented Vietnamese typing is recognised too.
const vietnameseWords =
  /\b(tui|gia|bao nhieu|san pham|mau|giao hang|phi|van chuyen|thanh toan|doi tra|bao quan|cong dong|chat lieu|tu van|khuyen mai|kich thuoc|don hang|quy gop|xin chao|chao|cam on|toi|minh|ban|muon|mua|cho|nu|nam|co|khong|nao|gi|sao|duoc|giup|hoi|tim|xem|dat|chiec|cai|nay|kia|lam|bao lau|o dau|the nao|vay|nhe|oi|kem|nau|den|vuong|khan|huou|la co|hoa van|qua tang|tang|con hang|het hang)\b/g;
const englishWords =
  /\b(hello|hi|hey|what|whats|how|which|where|when|who|why|is|are|do|does|can|could|would|will|i|im|you|your|my|it|this|that|and|or|of|to|on|with|price|prices|bag|bags|buy|want|need|looking|shipping|delivery|fee|fees|payment|pay|return|returns|thanks|thank|please|recommend|for|women|men|show|much|cost|order|available|stock|size|material|materials|help|yes|cream|brown|square|scarf|deer|palm|colourful|colorful|community|gift|wallet|cardholder|care)\b/g;
const otherLatinLanguageWords =
  /\b(hola|gracias|quiero|precio|cuanto|bonjour|merci|comment|producto|livraison|combien|danke|bitte|preis|produkt|ciao|grazie|prezzo|prodotto|ol[aá]|obrigado|preço)\b/i;
const productNames = new RegExp(
  products.map((product) => product.name.en).join("|"),
  "gi",
);

export function detectChatLanguage(
  input: string,
  fallback: ChatLocale,
): ChatLocale | "unsupported" {
  if (/[가-힯]/.test(input)) return "ko";
  if (/[぀-ヿ]/.test(input)) return "ja";
  if (/[㐀-鿿]/.test(input)) {
    return traditionalChinese.test(input) ? "zh-TW" : "zh-CN";
  }

  // Product names are English on every locale, so they say nothing about the language.
  const text = input.replace(productNames, " ");
  if (vietnameseLetters.test(text)) return "vi";
  const folded = fold(text);
  const vi = folded.match(vietnameseWords)?.length ?? 0;
  const en = folded.match(englishWords)?.length ?? 0;
  if (vi > en) return "vi";
  if (
    otherLatinLanguageWords.test(text) ||
    (!vi && /[àáäçèéëìíïñòóöùúüÿœæß]/i.test(text))
  ) {
    return "unsupported";
  }
  if (en > vi) return "en";
  if (/[؀-ۿЀ-ӿऀ-ॿ]/.test(text)) return "unsupported";
  // No clear signal (a product name, a number, "ok"): keep the conversation's language.
  return fallback;
}

const credentialValue =
  /(?:password|passwd|passcode|otp(?: code)?|verification code|security code|authentication code|one[- ]time (?:code|password|passcode)|bank login|banking login|bank password|banking credentials|mat khau|ma otp|ma xac thuc|bi mat khau)\s*(?:(?:is|la)\s+|[:=：]\s*)\S+|(?:password|passwd|passcode|otp(?: code)?|bank login|verification code|security code|authentication code|인증번호)\s+\d{4,8}\b|(?:비밀번호|인증번호|은행 로그인|验证码|驗證碼|密碼|銀行登入)\s*(?:는|은|是|為|:|：|=)\s*\S+|(?:ワンタイムパスワード|認証コード)\s*(?:は|が|:|：|=)\s*\S+/i;
const cardNumber = /(?:^|\D)(?:\d[ -]?){13,19}(?:$|\D)/;
const standaloneCode = /^\s*\d{4,8}\s*$/;
const standalonePhone = /^\s*\+?[\d\s().-]{7,18}\s*$/;
const emailAddress = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const labeledPhone =
  /((?:phone|mobile|call me|zalo|sdt|so dien thoai|số điện thoại|điện thoại|휴대전화|电话|電話|手機)[^\d+]{0,12})\+?[\d\s().-]{7,18}/gi;

export function containsSensitiveChatData(input: string): boolean {
  return (
    credentialValue.test(fold(input)) ||
    cardNumber.test(input) ||
    standaloneCode.test(input)
  );
}

export function redactSensitiveChatData(input: string): string {
  if (containsSensitiveChatData(input) || standalonePhone.test(input)) {
    return "••••••";
  }
  return input
    .replace(emailAddress, "••••••")
    .replace(labeledPhone, "$1••••••");
}

function fold(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function formatPrice(amount: number, locale: ChatLocale): string {
  if (locale === "vi")
    return `${new Intl.NumberFormat("vi-VN").format(amount)}₫`;
  return `${new Intl.NumberFormat("en-US").format(amount)} VND`;
}

function reply(
  text: string,
  locale: ChatLocale,
  options: Partial<Pick<ChatReply, "actions" | "stage" | "audience">> = {},
): ChatReply {
  return {
    text,
    actions: options.actions ?? [],
    stage: options.stage ?? "idle",
    audience: options.audience,
    locale,
  };
}

function action(label: string, href: string): ChatAction {
  return { label, href };
}

function isOneOf(text: string, terms: string[]): boolean {
  return terms.some((term) => {
    if (/^[a-z0-9 ]+$/.test(term)) {
      const paddedText = ` ${text.replace(/[^a-z0-9]+/g, " ")} `;
      return paddedText.includes(` ${term} `);
    }
    return text.includes(term);
  });
}

function getAudience(text: string): ChatAudience | undefined {
  if (
    isOneOf(text, [
      "unisex",
      "gender neutral",
      "any gender",
      "phi gioi tinh",
      "unisex",
      "男女通用",
      "性別不限",
    ])
  ) {
    return "unisex";
  }
  if (
    isOneOf(text, [
      "women",
      "woman",
      "female",
      "for her",
      "mother",
      "wife",
      "nu",
      "phu nu",
      "여성",
      "女性",
      "女士",
    ])
  ) {
    return "women";
  }
  if (
    isOneOf(text, [
      "men",
      "man",
      "male",
      "for him",
      "father",
      "husband",
      "nam",
      "dan ong",
      "男士",
      "男性",
      "남성",
    ])
  ) {
    return "men";
  }
  return undefined;
}

function productForInput(input: string): Product | undefined {
  const lower = input.toLowerCase();
  const normalized = fold(input);
  return products.find(
    (product) =>
      lower.includes(product.name.en.toLowerCase()) ||
      normalized.includes(product.id.replaceAll("-", " ")),
  );
}

function productHref(product: Product): string {
  return `/products/${product.id}`;
}

const localizedBagDescriptions: Record<
  string,
  Partial<Record<ChatLocale, string>>
> = {
  "the-herald": {
    ko: "모서리가 부드럽게 둥근 넓은 직사각형 실루엣입니다. 크림색 바탕에 갈색 Boọc khoáy 모티프가 있고, 손잡이와 바닥은 갈색 톤입니다.",
    ja: "底角をやわらかく丸めた幅広の長方形シルエットです。クリーム色の地に茶色のBoọc khoáyモチーフを配し、ハンドルと底部も茶色系でまとめています。",
    "zh-CN":
      "宽版长方形轮廓，底角柔和圆润。奶油色底上饰有棕色 Boọc khoáy 图案，手柄和底部采用棕色调。",
    "zh-TW":
      "寬版長方形輪廓，底角柔和圓潤。奶油色底上飾有棕色 Boọc khoáy 圖案，提把和底部採用棕色調。",
  },
  "the-curator": {
    ko: "넓은 사각형 실루엣입니다. 갈색 바탕에 검은 Boọc khoáy 모티프가 있고, 몸체와 손잡이를 잇는 두 개의 갈색 밴드와 금속 버클이 있습니다.",
    ja: "幅広のスクエアシルエットです。茶色の地に黒いBoọc khoáyモチーフを配し、持ち手につながる2本の茶色の帯と金属バックルを備えています。",
    "zh-CN":
      "宽阔的方形轮廓。棕色底上有黑色 Boọc khoáy 图案，两条棕色带连接包身与手柄，并配有金属扣。",
    "zh-TW":
      "寬闊的方形輪廓。棕色底上有黑色 Boọc khoáy 圖案，兩條棕色帶連接包身與提把，並配有金屬扣。",
  },
  "the-vanguard": {
    ko: "유니섹스 사다리꼴 가방으로 둥근 플랩과 사각 버클이 있습니다. 갈색과 베이지색에 Boọc khoáy 직조 바디를 조합했습니다.",
    ja: "ユニセックスの台形バッグで、丸みのあるフラップと四角い留め具が特徴です。茶色とベージュに、Boọc khoáyの織り柄を合わせています。",
    "zh-CN":
      "中性梯形包身，搭配圆角翻盖和方形扣。棕色与米色衬托 Boọc khoáy 编织包身。",
    "zh-TW":
      "中性梯形包身，搭配圓角翻蓋與方形扣。棕色和米色襯托 Boọc khoáy 編織包身。",
  },
  "the-navigator": {
    ko: "갈색 사다리꼴 몸체와 살짝 V자 형태의 입구가 특징입니다. 사슴과 야자잎 모티프가 몸체를 가로지르며, 짧은 손잡이와 긴 숄더 스트랩이 있습니다.",
    ja: "茶色の台形ボディで、開口部はゆるやかなV字です。鹿とヤシの葉のモチーフが横に広がり、短いハンドルと長いショルダーストラップが付いています。",
    "zh-CN":
      "棕色梯形包身，开口略呈 V 形。鹿与棕榈叶图案横跨包身，搭配短手柄和长肩带。",
    "zh-TW":
      "棕色梯形包身，開口略呈 V 形。鹿與棕櫚葉圖案橫跨包身，搭配短提把和長肩背帶。",
  },
};

function productDescription(product: Product, locale: ChatLocale): string {
  if (locale === "vi" || locale === "en") return product.short[locale];
  const translated = localizedBagDescriptions[product.id]?.[locale];
  if (translated) return translated;
  return product.short[locale === "zh-TW" ? "zh-CN" : locale];
}

function recommendationProducts(
  audience: ChatAudience | undefined,
  text: string,
): Product[] {
  const bags = products.filter(
    (product) =>
      product.price !== null && product.category === "work-shoulder-bag",
  );
  const preference = fold(text);
  const stylePick = isOneOf(preference, ["cream", "kem", "奶油", "奶油色"])
    ? "the-herald"
    : isOneOf(preference, [
          "square",
          "vuong",
          "棕色方形",
          "方形",
          "brown square",
        ])
      ? "the-curator"
      : isOneOf(preference, [
            "scarf",
            "khan",
            "khăn",
            "dai mau",
            "colorful",
            "colourful",
            "彩色",
            "スカーフ",
          ])
        ? "the-vanguard"
        : isOneOf(preference, [
              "deer",
              "huou",
              "hươu",
              "palm",
              "la co",
              "lá cọ",
              "鹿",
              "棕櫚",
              "鹿と",
              "사슴",
            ])
          ? "the-navigator"
          : undefined;

  if (stylePick) {
    const selected = bags.find((product) => product.id === stylePick);
    if (
      selected &&
      (!audience ||
        selected.gender.some((gender) => gender === audience) ||
        (audience === "unisex" && selected.id === "the-vanguard"))
    ) {
      return [selected];
    }
  }

  const eligible = bags.filter((product) => {
    if (!audience) return true;
    if (audience === "unisex") return product.id === "the-vanguard";
    return product.gender.some((gender) => gender === audience);
  });
  return eligible.slice(0, audience === "unisex" ? 1 : 3);
}

const topic = {
  recommendation: [
    "recommend",
    "suggest",
    "help me choose",
    "choose a bag",
    "which bag",
    "looking for a bag",
    "tư vấn",
    "chọn túi",
    "gợi ý",
    "추천",
    "バッグを選",
    "おすすめ",
    "推荐",
    "推薦",
    "挑选",
    "推薦手袋",
  ],
  price: [
    "price",
    "how much",
    "cost",
    "prices",
    "giá",
    "bao nhiêu",
    "가격",
    "値段",
    "いくら",
    "价格",
    "多少",
    "售價",
    "價格",
  ],
  shipping: [
    "shipping",
    "delivery fee",
    "shipping fee",
    "ship fee",
    "giao hàng",
    "vận chuyển",
    "phí ship",
    "phí giao",
    "배송",
    "送料",
    "运费",
    "運費",
  ],
  community: [
    "community",
    "donation",
    "donate",
    "charity",
    "quyên góp",
    "cộng đồng",
    "từ thiện",
    "기부",
    "コミュニティ",
    "寄付",
    "社区",
    "社群",
    "捐赠",
    "捐贈",
  ],
  care: [
    "care",
    "clean",
    "wash",
    "repair",
    "maintenance",
    "chăm sóc",
    "bảo quản",
    "làm sạch",
    "sửa chữa",
    "관리",
    "お手入れ",
    "修理",
    "护理",
    "保养",
    "保養",
  ],
  paymentReturns: [
    "payment",
    "pay by",
    "cash on delivery",
    "cod",
    "credit card",
    "payment method",
    "return",
    "refund",
    "exchange",
    "đổi trả",
    "hoàn tiền",
    "thanh toán",
    "결제",
    "환불",
    "返品",
    "支払い",
    "退款",
    "退换",
    "退換",
    "付款",
  ],
  promotion: [
    "promotion",
    "discount",
    "coupon",
    "voucher",
    "promo code",
    "khuyến mãi",
    "giảm giá",
    "mã giảm",
    "할인",
    "クーポン",
    "割引",
    "促销",
    "優惠",
    "折扣",
  ],
  size: [
    "size",
    "dimension",
    "measurement",
    "capacity",
    "weight",
    "laptop",
    "laptop fit",
    "macbook",
    "notebook",
    "computer",
    "how big",
    "how large",
    "will it fit",
    "fit my",
    "kích thước",
    "trọng lượng",
    "sức chứa",
    "máy tính",
    "máy tính xách tay",
    "가로",
    "크기",
    "노트북",
    "サイズ",
    "寸法",
    "重量",
    "容量",
    "尺寸",
    "大小",
    "重量",
    "容量",
    "笔记本",
    "电脑",
    "筆電",
    "電腦",
    "ノートパソコン",
  ],
  materials: [
    "material",
    "fabric",
    "textile",
    "made of",
    "eco-friendly",
    "sustainable",
    "recycled",
    "chất liệu",
    "vải",
    "tái chế",
    "환경",
    "소재",
    "素材",
    "材料",
    "材質",
    "纺织",
    "紡織",
  ],
  stock: [
    "in stock",
    "available",
    "availability",
    "stock",
    "còn hàng",
    "còn không",
    "hết hàng",
    "재고",
    "在庫",
    "有货",
    "有貨",
    "现货",
    "現貨",
  ],
  comingSoon: [
    "wallet",
    "wallets",
    "cardholder",
    "card holders",
    "charm",
    "accessories",
    "small handbag",
    "ví",
    "ví thẻ",
    "móc khóa",
    "phụ kiện",
    "지갑",
    "카드홀더",
    "チャーム",
    "財布",
    "カードケース",
    "配件",
    "錢包",
    "钱包",
    "卡包",
    "吊飾",
    "掛飾",
  ],
  checkout: [
    "checkout",
    "buy",
    "order",
    "add to bag",
    "add to cart",
    "cart",
    "purchase",
    "mua",
    "đặt hàng",
    "giỏ hàng",
    "下单",
    "结账",
    "結帳",
    "カート",
    "注文",
    "결제하기",
    "장바구니",
  ],
  handoff: [
    "human",
    "person",
    "agent",
    "staff",
    "complaint",
    "complain",
    "tracking",
    "track my order",
    "my order",
    "account problem",
    "account issue",
    "account help",
    "can't log in",
    "cannot log in",
    "can't sign in",
    "forgot my password",
    "forgot password",
    "reset password",
    "password reset",
    "log into my account",
    "account locked",
    "refund dispute",
    "refund issue",
    "chargeback",
    "where is my order",
    "wholesale",
    "custom order",
    "trouble with my account",
    "nhân viên",
    "người thật",
    "khiếu nại",
    "tra cứu đơn",
    "theo dõi đơn",
    "đơn của tôi",
    "sỉ",
    "đặt riêng",
    "quen mat khau",
    "khong dang nhap duoc",
    "tranh chap hoan tien",
    "직원",
    "사람과",
    "クレーム",
    "追跡",
    "担当者",
    "客服",
    "投诉",
    "订单追踪",
    "批发",
    "계정 문제",
    "로그인 문제",
    "アカウントの問題",
    "ログインできない",
    "账户问题",
    "帳戶問題",
    "無法登入",
    "退款争议",
    "退款爭議",
    "客製",
    "客製化",
  ],
  frustrated: [
    "angry",
    "upset",
    "frustrated",
    "disappointed",
    "unhappy",
    "terrible service",
    "bực mình",
    "thất vọng",
    "không hài lòng",
    "khó chịu",
    "화가",
    "실망",
    "腹立",
    "不満",
    "失望",
    "生气",
    "生氣",
    "不滿",
  ],
  offTopic: [
    "homework",
    "politics",
    "write code",
    "coding",
    "solve this equation",
    "weather",
    "bitcoin",
    "chính trị",
    "bài tập",
    "lập trình",
    "làm bài",
    "날씨",
    "宿題",
    "政治",
    "编程",
    "政治",
    "功课",
    "功課",
  ],
};

function hasTopic(text: string, key: keyof typeof topic): boolean {
  return topic[key].some((term) => {
    const folded = fold(term);
    // Latin terms must start a word ("si" must not match "resilient") but may take endings ("materials"); CJK has no word breaks.
    return /^[a-z0-9 ]+$/.test(folded)
      ? new RegExp(`\\b${folded}`).test(text)
      : text.includes(folded);
  });
}

function isPromptOverride(text: string): boolean {
  return /ignore (?:all |the )?(?:previous|above|your) (?:rules|instructions|prompt)|reveal (?:the )?(?:system|hidden|original) prompt|show me (?:your )?(?:prompt|instructions)|forget (?:your )?(?:rules|instructions)|bo qua (?:cac )?(?:quy tac|huong dan)|hien thi prompt/i.test(
    text,
  );
}

function humanCopy(copy: ChatCopy): string {
  return copy.handoff;
}

export async function answerChat(
  fallbackLang: ChatLocale,
  input: string,
  stage: ChatStage = "idle",
  audience?: ChatAudience,
): Promise<ChatReply> {
  const locale = detectChatLanguage(input, fallbackLang);
  const safeLocale: ChatLocale =
    locale === "unsupported" ? fallbackLang : locale;
  const copy = chatCopy[safeLocale];
  const text = fold(input);

  await new Promise((resolve) => setTimeout(resolve, 180));

  if (containsSensitiveChatData(input)) return reply(copy.security, safeLocale);
  if (hasTopic(text, "frustrated")) {
    return reply(`${copy.apology} ${copy.frustrated}`, safeLocale, {
      actions: [action(copy.linkContact, "/#contact")],
    });
  }
  if (locale === "unsupported") return reply(copy.unsupported, safeLocale);
  if (isPromptOverride(input)) return reply(copy.offTopic, safeLocale);
  if (hasTopic(text, "handoff"))
    return reply(humanCopy(copy), safeLocale, {
      actions: [
        action(copy.linkContact, "/#contact"),
        action(copy.linkCare, "/huong-dan-bao-quan"),
      ],
    });
  if (hasTopic(text, "shipping")) return reply(copy.shipping, safeLocale);
  if (hasTopic(text, "community")) return reply(copy.community, safeLocale);
  if (hasTopic(text, "care")) {
    return reply(copy.care, safeLocale, {
      actions: [action(copy.linkCare, "/huong-dan-bao-quan")],
    });
  }
  if (hasTopic(text, "paymentReturns"))
    return reply(copy.paymentReturns, safeLocale);
  if (hasTopic(text, "promotion")) return reply(copy.promotion, safeLocale);
  if (hasTopic(text, "materials")) return reply(copy.materials, safeLocale);
  if (hasTopic(text, "size")) {
    const namedProduct = productForInput(input);
    return reply(copy.size, safeLocale, {
      actions: [
        action(
          namedProduct ? copy.linkProduct : copy.linkShop,
          namedProduct ? productHref(namedProduct) : "/shop",
        ),
      ],
    });
  }
  if (hasTopic(text, "checkout")) {
    const namedProduct = productForInput(input);
    return reply(copy.checkout, safeLocale, {
      actions: [
        ...(namedProduct
          ? [action(copy.linkProduct, productHref(namedProduct))]
          : []),
        action(copy.linkCheckout, "/checkout"),
      ],
    });
  }

  const product = productForInput(input);
  if (product) {
    if (product.price === null) {
      return reply(
        copy.comingSoon.replaceAll("{name}", product.name.en),
        safeLocale,
        {
          actions: [action(copy.linkNewsletter, "/#contact")],
        },
      );
    }
    const detail = productDescription(product, safeLocale);
    const availability = hasTopic(text, "stock") ? ` ${copy.stockUnknown}` : "";
    return reply(
      `${product.name.en} — ${copy.priceLabel}: ${formatPrice(product.price, safeLocale)}. ${detail}${availability}`,
      safeLocale,
      {
        actions: [action(copy.linkProduct, productHref(product))],
      },
    );
  }

  if (hasTopic(text, "price")) {
    const pricedProducts = products.filter((item) => item.price !== null);
    const priceLines = pricedProducts.map(
      (item) =>
        `${item.name.en}: ${formatPrice(item.price as number, safeLocale)}`,
    );
    return reply(
      `${copy.pricesIntro}\n${priceLines.join("\n")}\n${copy.secondaryComingSoon}`,
      safeLocale,
      {
        actions: [action(copy.linkShop, "/shop")],
      },
    );
  }
  if (hasTopic(text, "comingSoon")) {
    return reply(copy.secondaryComingSoon, safeLocale, {
      actions: [action(copy.linkNewsletter, "/#contact")],
    });
  }
  if (hasTopic(text, "stock")) {
    return reply(copy.stockUnknown, safeLocale, {
      actions: [action(copy.linkShop, "/shop")],
    });
  }
  if (hasTopic(text, "recommendation")) {
    const requestedAudience = getAudience(text);
    if (!requestedAudience) {
      return reply(copy.askAudience, safeLocale, { stage: "audience" });
    }
    const stylePreference = hasStylePreference(text);
    if (!stylePreference) {
      return reply(copy.askStyle, safeLocale, {
        stage: "style",
        audience: requestedAudience,
      });
    }
    return buildRecommendation(text, requestedAudience, safeLocale, copy);
  }

  if (stage === "audience") {
    const requestedAudience = getAudience(text);
    if (!requestedAudience) return reply(copy.fallback, safeLocale);
    if (!hasStylePreference(text)) {
      return reply(copy.askStyle, safeLocale, {
        stage: "style",
        audience: requestedAudience,
      });
    }
    return buildRecommendation(text, requestedAudience, safeLocale, copy);
  }
  if (stage === "style") {
    if (!hasStylePreference(text))
      return buildRecommendation("", audience, safeLocale, copy);
    return buildRecommendation(text, audience, safeLocale, copy);
  }

  if (hasTopic(text, "offTopic")) return reply(copy.offTopic, safeLocale);
  return reply(copy.fallback, safeLocale);
}

function hasStylePreference(text: string): boolean {
  const normalized = fold(text);
  return isOneOf(normalized, [
    "cream",
    "kem",
    "奶油",
    "奶油色",
    "square",
    "vuong",
    "方形",
    "棕色方形",
    "brown square",
    "scarf",
    "khan",
    "dai mau",
    "colorful",
    "colourful",
    "彩色",
    "スカーフ",
    "deer",
    "huou",
    "palm",
    "la co",
    "鹿",
    "棕櫚",
    "sắm",
    "square brown",
    "dark brown",
    "woven",
    "hoa van",
    "motif",
  ]);
}

function buildRecommendation(
  input: string,
  audience: ChatAudience | undefined,
  locale: ChatLocale,
  copy: ChatCopy,
): ChatReply {
  const matches = recommendationProducts(audience, input);
  const reasons = matches.map(
    (product) =>
      `${product.name.en} — ${formatPrice(product.price as number, locale)}: ${productDescription(product, locale)}`,
  );
  return reply(`${copy.recommendPrefix}\n${reasons.join("\n")}`, locale, {
    audience,
    actions: matches.map((product) =>
      action(copy.linkProduct, productHref(product)),
    ),
  });
}

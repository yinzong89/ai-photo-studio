"use client";

import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import Link from "next/link";

type LightingPreset = {
  id: string;
  name: string;
  system: string;
  position: string;
  goals: string[];
  lines: string[];
};

type MasterStyle = {
  id: string;
  name: string;
  field: string;
  signature: string;
  prompt: string[];
};

type CameraBody = {
  id: string;
  name: string;
  prompt: string;
};

type LensPreset = {
  id: string;
  name: string;
  prompt: string;
};

type ShotPreset = {
  id: string;
  name: string;
  prompt: string;
};

type ControlPreset = {
  id: string;
  name: string;
  prompt: string;
};

type GenerationModelOption = {
  id: string;
  label: string;
  note?: string;
};

type DomainKnowledge = {
  id: string;
  name: string;
  version: string;
  status: string;
  productFocus: string[];
  sceneRules: string[];
  materialRules: string[];
  negativeRules: string[];
  imported?: {
    slug: string;
    sourceFile: string;
    sampleCount: number;
    sceneCount: number;
    lightingCount: number;
    compositionCount: number;
    topInsights: string[];
    scenes: string[];
    lighting: string[];
    composition: string[];
    materials: string[];
    averageScore: number | null;
  };
  visualFactory?: VisualFactoryCategory;
};

type DomainManifestItem = {
  slug: string;
  name: string;
  sourceFile: string;
  output: string;
  sampleCount: number;
  sceneCount: number;
  lightingCount: number;
  compositionCount: number;
};

type ImportedDomainFile = {
  slug: string;
  name: string;
  sourceFile: string;
  summary?: {
    sampleCount?: number;
    sceneCount?: number;
    lightingCount?: number;
    compositionCount?: number;
    topInsights?: string[];
    scenes?: string[];
    lighting?: string[];
    composition?: string[];
    materials?: string[];
    averageScore?: number | null;
  };
};

type VisualFactoryCategory = {
  category: string;
  sampleCount: number;
  updatedAt: string;
  lighting: Array<{ value: string; count: number }>;
  composition: Array<{ value: string; count: number }>;
  tone: Array<{ value: string; count: number }>;
  materialHints: Array<{ value: string; count: number }>;
  promptFragments: Array<{ value: string; count: number }>;
  examples: Array<{
    id: string;
    title: string;
    imagePath: string;
    lighting: string;
    composition: string;
    tone: string;
  }>;
};

type VisualFactorySummary = {
  version: string;
  totalItems: number;
  categories: VisualFactoryCategory[];
  updatedAt: string;
};

type WorkHistoryItem = {
  id: string;
  imageUrl: string;
  prompt: string;
  createdAt: string;
  sourceFile: string;
  domainName: string;
  sceneName: string;
  ratio: string;
  lightingName: string;
  masterName: string;
  cameraName: string;
  lensName: string;
  shotName: string;
};

type ProductLibraryAsset = {
  id: string;
  name: string;
  originalName: string;
  imageUrl: string;
  fileName: string;
  size: number;
  type: string;
  createdAt: string;
};

type SceneLibraryAsset = {
  id: string;
  name: string;
  originalName: string;
  imageUrl: string;
  fileName: string;
  size: number;
  type: string;
  createdAt: string;
};

type PreviewModal = {
  imageUrl: string;
  title: string;
  prompt: string;
} | null;

type AutoInference = {
  domainId: string;
  domainName: string;
  scene: string;
  ratio: string;
  lightingId: string;
  lightingName: string;
  masterId: string;
  masterName: string;
  goals: string[];
  confidence: string;
  reason: string;
  source: "filename" | "visual-factory" | "current" | "default";
};

type CreativeBrief = {
  productCategory: string;
  audience: string;
  usageScene: string;
  environment: string;
  sellingPoints: string;
  sceneConcept: string;
  promptHints: string;
};

const HISTORY_STORAGE_KEY = "ai-shoot-work-history-v1";
const STUDIO_SETTINGS_STORAGE_KEY = "ai-shoot-studio-settings-v1";
const FAVORITE_GALLERY_STORAGE_KEY = "ai-shoot-favorite-gallery-v1";
const PRODUCT_LIBRARY_SELECTION_KEY = "ai-shoot-product-library-selection-v1";
const SCENE_ASSET_SELECTION_KEY = "ai-shoot-scene-asset-selection-v1";
const PRODUCT_CACHE_DB = "ai-shoot-product-cache-v1";
const PRODUCT_CACHE_STORE = "current-product";
const PRODUCT_CACHE_KEY = "latest";
const MAX_PRODUCT_REFERENCES = 5;
const REQUIREMENT_PRESETS = ["保留真实比例", "材质触感清晰", "自然接触阴影", "柔和光影", "第一人称视角", "日常真实随拍", "生活方式场景", "自然光"];
const APP_VERSION = "v2026.06.26-restored";

const DEFAULT_CREATIVE_BRIEF: CreativeBrief = {
  productCategory: "待分析",
  audience: "中小消费品商家与生活方式品牌目标用户",
  usageScene: "适合品牌广告、电商详情页和小红书内容发布",
  environment: "干净、有层次、产品主体明确的商业摄影环境",
  sellingPoints: "保留产品真实造型、材质、颜色、标签与比例",
  sceneConcept: "让产品自然落在空间中，有真实接触阴影和可信商业质感",
  promptHints: "产品为画面主体，场景服务于产品，不抢主体",
};

type CachedProductImage = {
  name: string;
  type: string;
  lastModified: number;
  blob: Blob;
};

type CachedProductSession = {
  files: CachedProductImage[];
  savedAt: number;
};

const DOMAIN_KNOWLEDGE: DomainKnowledge[] = [
  {
    id: "tea-ware",
    name: "茶器",
    version: "V1 待持续扩展",
    status: "优先建设",
    productFocus: ["器型比例", "釉面质感", "手作痕迹", "口沿厚薄", "东方留白"],
    sceneRules: ["避免廉价茶馆感", "空间要克制", "道具少而准", "留白必须服务器物"],
    materialRules: ["保留陶瓷肌理", "弱反射", "温润灰阶", "自然接触阴影"],
    negativeRules: ["不要塑料感", "不要过度 HDR", "不要茶具变形", "不要杂乱道具"],
  },
  {
    id: "coffee-cup",
    name: "咖啡杯",
    version: "V0 准备建设",
    status: "下一领域",
    productFocus: ["杯型轮廓", "陶瓷/玻璃材质", "杯口高光", "把手结构", "社交生活方式"],
    sceneRules: ["可以更生活化", "桌面要干净", "氛围可轻松", "主体必须明确"],
    materialRules: ["控制杯口高光", "保留釉面或玻璃通透感", "增强真实触感"],
    negativeRules: ["不要电商廉价白底", "不要杯型错误", "不要把手融合", "不要咖啡馆杂乱背景"],
  },
];

const LIGHTING_GOALS = [
  { id: "material", name: "材质表现", desc: "增强材质真实度" },
  { id: "space", name: "空间塑造", desc: "增强层次、纵深和留白" },
  { id: "mood", name: "情绪氛围", desc: "增强故事感和沉浸感" },
  { id: "visual-focus", name: "视线引导", desc: "聚焦于主体，营造氛围" },
  { id: "brand", name: "品牌价值", desc: "提升高级感和价格感" },
  { id: "oriental", name: "东方美学", desc: "提升温润、克制和留白" },
];

const LIGHTING_PRESETS: LightingPreset[] = [
  {
    id: "transparent-soft",
    name: "通透柔光",
    system: "自然生活类",
    position: "真实、自然、生活方式、种草感",
    goals: ["material", "mood"],
    lines: ["柔和漫射光", "低反差", "高通透感", "自然高光过渡", "轻柔接触阴影", "真实材质还原"],
  },
  {
    id: "premium-ad",
    name: "高级广告光",
    system: "商业广告类",
    position: "成交、展示、品牌表达",
    goals: ["material", "brand"],
    lines: ["精准主光控制", "中高反差", "立体明暗层次", "高级高光结构", "真实阴影过渡"],
  },
  {
    id: "song-soft",
    name: "宋式柔光",
    system: "东方美学类",
    position: "克制、留白、安静气质",
    goals: ["oriental", "space", "brand"],
    lines: ["克制柔光", "低饱和明暗关系", "细腻灰阶", "留白感", "安静气质"],
  },
  {
    id: "jade-soft",
    name: "通透层次柔光",
    system: "东方美学类",
    position: "柔和高光、细腻灰阶、通透层次",
    goals: ["oriental", "material", "brand"],
    lines: ["柔和高光过渡", "细腻灰阶层次", "通透空间层次", "自然明暗衔接"],
  },
  {
    id: "wabi-soft",
    name: "侘寂柔光",
    system: "东方美学类",
    position: "安静、岁月感、自然阴影",
    goals: ["oriental", "mood"],
    lines: ["克制反差", "自然阴影", "岁月感", "安静气质"],
  },
  {
    id: "cinema-soft",
    name: "电影柔光",
    system: "电影情绪类",
    position: "故事感、情绪感、高级氛围",
    goals: ["mood", "space"],
    lines: ["低反差", "自然高光", "柔和阴影", "真实镜头感"],
  },
  {
    id: "ceramic-light",
    name: "陶器表现系",
    system: "材质表现类",
    position: "陶器肌理、自然触感",
    goals: ["material", "oriental"],
    lines: ["柔和侧光", "弱反射", "肌理增强", "自然触感"],
  },
  {
    id: "blank-space-light",
    name: "留白空间光",
    system: "空间塑造类",
    position: "空间呼吸感、克制层次",
    goals: ["space", "oriental", "brand"],
    lines: ["大面积过渡", "克制反差", "空间呼吸感"],
  },
  {
    id: "premium-texture",
    name: "高级质感光",
    system: "品牌价值类",
    position: "提升价值感和价格感",
    goals: ["brand", "material"],
    lines: ["精准高光控制", "立体阴影", "克制反差", "高级商业质感"],
  },
];

const MASTER_STYLES: MasterStyle[] = [
  {
    id: "ueda-yoshihiko",
    name: "上田义彦",
    field: "东方静物与品牌质感",
    signature: "安静、克制、自然光、器物与空间的呼吸感",
    prompt: ["克制构图", "自然留白", "安静品牌气质", "真实材质", "画面不过度设计"],
  },
  {
    id: "hamada-hideaki",
    name: "滨田英明",
    field: "自然生活方式摄影",
    signature: "轻盈、日常、自然情绪、柔和色彩",
    prompt: ["轻松生活方式", "柔和自然色彩", "真实日常瞬间", "温柔空气感"],
  },
  {
    id: "kawauchi-rinko",
    name: "川内伦子",
    field: "柔和诗意日常感",
    signature: "诗意、微光、细腻、轻盈的日常观察",
    prompt: ["柔和诗意", "细腻高光", "轻微朦胧感", "安静情绪"],
  },
  {
    id: "wilson-lee",
    name: "Wilson lee",
    field: "光影胶片与清透美学",
    signature: "清透光感、胶片色彩、自然肤色与生活方式质感",
    prompt: ["清透光影", "胶片色彩层次", "自然肤色与材质", "轻盈生活方式", "画面干净通透"],
  },
  {
    id: "chen-man",
    name: "陈漫",
    field: "时尚商业广告视觉",
    signature: "强视觉、时尚张力、商业完成度",
    prompt: ["商业视觉冲击", "高完成度", "精致画面控制", "时尚广告感"],
  },
  {
    id: "lee-ping-bing",
    name: "李屏宾",
    field: "电影感自然光影",
    signature: "电影叙事、自然光、空间氛围和层次",
    prompt: ["电影感空间", "自然光影层次", "含蓄叙事", "真实镜头感"],
  },
  {
    id: "cao-yu",
    name: "曹郁",
    field: "高级电影摄影光影",
    signature: "高级影调、空间纵深、控制力强",
    prompt: ["高级电影影调", "空间纵深", "光影控制精确", "质感沉稳"],
  },
  {
    id: "shulin",
    name: "树林",
    field: "东方静物与器物美学",
    signature: "东方器物、静物秩序、温润留白",
    prompt: ["东方静物秩序", "器物美学", "温润留白", "安静陈列感"],
  },
];

const CAMERA_BODIES: CameraBody[] = [
  { id: "sony-a7r5", name: "Sony A7R V", prompt: "高解析商业摄影，细节清晰，适合电商与产品广告。" },
  { id: "canon-r5", name: "Canon EOS R5", prompt: "色彩稳定，商业广告质感强，适合生活方式和品牌图。" },
  { id: "fuji-gfx", name: "Fujifilm GFX100", prompt: "中画幅质感，宽容度高，层次细腻，适合高端静物。" },
  { id: "hasselblad-x2d", name: "Hasselblad X2D", prompt: "高端色彩科学，温润层次，适合器物、茶器和收藏级展示。" },
  { id: "arri-alexa", name: "ARRI Alexa 65", prompt: "电影级动态范围，高光过渡自然，适合品牌大片与情绪画面。" },
];

const FOCAL_LENGTH_PRESETS: LensPreset[] = [
  { id: "24mm", name: "24mm 广角", prompt: "强化空间关系和环境信息，适合场景感较强的商业生活方式画面。" },
  { id: "35mm", name: "35mm 环境焦段", prompt: "兼顾主体和环境，适合自然生活方式与桌面空间关系。" },
  { id: "50mm", name: "50mm 标准焦段", prompt: "接近人眼观察，主体和环境比例自然。" },
  { id: "85mm", name: "85mm 中长焦", prompt: "压缩空间，突出主体，适合高级产品摄影。" },
  { id: "100mm-macro", name: "100mm 微距", prompt: "突出材质、纹理、杯口、釉面和细节质感。" },
];

const DEPTH_PRESETS: ControlPreset[] = [
  { id: "shallow-depth", name: "浅景深", prompt: "背景轻柔虚化，主体更突出，空间层次明显。" },
  { id: "deep-depth", name: "深景深", prompt: "前后景保持清晰，适合信息完整的商业展示。" },
  { id: "soft-focus", name: "柔焦", prompt: "画面边缘和高光略柔，增强日常感和温柔氛围。" },
  { id: "sharp-focus", name: "锐利对焦", prompt: "主体边缘、纹理和关键卖点清晰可信。" },
  { id: "bokeh", name: "散景/光斑", prompt: "背景出现自然散景或光斑，增加氛围但不干扰主体。" },
];

const SHOT_PRESETS: ShotPreset[] = [
  { id: "close-up", name: "特写", prompt: "突出材质细节、口沿、釉面、纹理和高光结构。" },
  { id: "near", name: "近景", prompt: "产品占画面大部分，主体强，适合主图和封面。" },
  { id: "medium-close", name: "中近景", prompt: "产品为明确主体，同时保留少量空间氛围。" },
  { id: "medium", name: "中景", prompt: "产品与场景关系清晰，适合品牌生活方式图。" },
  { id: "long-shot", name: "远景", prompt: "保留更多环境和空间关系，适合品牌氛围图。" },
];

const COMPOSITION_PRESETS: ControlPreset[] = [
  { id: "golden-ratio", name: "黄金分割", prompt: "主体落在黄金比例位置，画面自然高级。" },
  { id: "rule-of-thirds", name: "三分法", prompt: "主体沿三分线布局，适合小红书与商业封面。" },
  { id: "center", name: "中心", prompt: "主体居中明确，适合主图和产品识别。" },
  { id: "symmetry", name: "对称", prompt: "画面左右或上下平衡，增强秩序感和品牌感。" },
  { id: "leading-lines", name: "引导线", prompt: "利用桌面、边缘或光影线条引导视线到产品。" },
  { id: "frame", name: "框架式", prompt: "用前景、空间边界或道具形成自然框架，突出主体。" },
  { id: "negative-space", name: "留白", prompt: "保留干净呼吸空间，强化东方审美和高级感。" },
  { id: "diagonal", name: "对角线", prompt: "用斜线构图增强动态关系和画面张力。" },
];

const VIEW_ANGLE_PRESETS: ControlPreset[] = [
  { id: "first-person", name: "第一人称视角", prompt: "画面像使用者正在触碰或使用产品，增强真实代入感。" },
  { id: "over-shoulder", name: "过肩视角", prompt: "从人物肩后或身侧观看产品，保留使用情境。" },
  { id: "overhead", name: "俯瞰视角", prompt: "从上方观察产品和桌面关系，画面清晰有秩序。" },
  { id: "low-angle", name: "仰拍视角", prompt: "低机位突出主体体量和品牌气势。" },
  { id: "eye-level", name: "平视视角", prompt: "自然平视观察，真实、稳定、适合产品商业摄影。" },
];

const SCENE_PRESETS = [
  {
    name: "新中式茶空间",
    use: "东方生活方式首图",
    outcome: "克制、留白、器物价值感",
    bestFor: "茶器 / 香氛 / 器物",
  },
  {
    name: "极简品牌背景",
    use: "电商主图升级",
    outcome: "干净、高级、主体明确",
    bestFor: "包装 / 护肤品 / 咖啡杯",
  },
  {
    name: "东方木桌静物",
    use: "材质细节展示",
    outcome: "温润、手作感、真实触感",
    bestFor: "陶器 / 木作 / 茶器",
  },
  {
    name: "咖啡馆桌面",
    use: "小红书生活方式",
    outcome: "日常、松弛、种草感",
    bestFor: "咖啡杯 / 食品 / 香氛",
  },
  {
    name: "高级广告海报",
    use: "活动推广与投流",
    outcome: "成交感、品牌感、强展示",
    bestFor: "新品 / 礼盒 / 主推款",
  },
  {
    name: "宋式雅集",
    use: "东方审美系列图",
    outcome: "雅致、安静、收藏价值",
    bestFor: "茶器 / 文创 / 高端器物",
  },
  {
    name: "电商详情页",
    use: "详情页承接转化",
    outcome: "信息清晰、质感稳定",
    bestFor: "全品类日常上新",
  },
  {
    name: "小红书种草图",
    use: "内容发布与封面",
    outcome: "真实、好看、点击友好",
    bestFor: "生活方式消费品",
  },
];

const RATIO_PRESETS = [
  { value: "2:3", name: "海报竖图", use: "产品海报 / 种草封面", frame: "ratio-2-3" },
  { value: "3:5", name: "长竖构图", use: "详情页 / 氛围长图", frame: "ratio-3-5" },
  { value: "3:4", name: "常用竖图", use: "小红书图文 / 商品页", frame: "ratio-3-4" },
  { value: "5:7", name: "画册比例", use: "品牌画册 / 收藏级展示", frame: "ratio-5-7" },
  { value: "4:5", name: "社交封面", use: "小红书封面 / 信息流", frame: "ratio-4-5" },
  { value: "9:16", name: "全屏竖图", use: "短视频封面 / 故事", frame: "ratio-9-16" },
];

type RatioOrientation = "portrait" | "landscape";

const SCENES = SCENE_PRESETS.map((item) => item.name);
const RATIOS = RATIO_PRESETS.map((item) => item.value);

export default function AiShootStudioPage() {
  const [previewUrl, setPreviewUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [domainId, setDomainId] = useState("tea-ware");
  const [scene, setScene] = useState(SCENES[0]);
  const [ratioBase, setRatioBase] = useState("3:4");
  const [ratioOrientation, setRatioOrientation] = useState<RatioOrientation>("portrait");
  const [masterId, setMasterId] = useState("ueda-yoshihiko");
  const [cameraId, setCameraId] = useState("hasselblad-x2d");
  const [lensId, setLensId] = useState("85mm");
  const [depthId, setDepthId] = useState("shallow-depth");
  const [shotId, setShotId] = useState("medium-close");
  const [compositionId, setCompositionId] = useState("rule-of-thirds");
  const [viewAngleId, setViewAngleId] = useState("first-person");
  const [selectedGoals, setSelectedGoals] = useState<string[]>(["material", "brand", "oriental"]);
  const [selectedLightingId, setSelectedLightingId] = useState("song-soft");
  const [cameraRealism, setCameraRealism] = useState(72);
  const [generationModels, setGenerationModels] = useState<GenerationModelOption[]>([]);
  const [selectedGenerationModel, setSelectedGenerationModel] = useState("");
  const [customRequirement, setCustomRequirement] = useState("保留产品真实造型、材质、颜色、标签与比例，让产品自然融入场景。");
  const [status, setStatus] = useState("等待上传产品图");
  const [domainOptions, setDomainOptions] = useState<DomainKnowledge[]>(DOMAIN_KNOWLEDGE);
  const [isGenerating, setIsGenerating] = useState(false);
  const [workHistory, setWorkHistory] = useState<WorkHistoryItem[]>([]);
  const [favoriteWorks, setFavoriteWorks] = useState<WorkHistoryItem[]>([]);
  const [activeWorkId, setActiveWorkId] = useState("");
  const [previewModal, setPreviewModal] = useState<PreviewModal>(null);
  const [expandedPromptId, setExpandedPromptId] = useState("");
  const [hasLoadedHistory, setHasLoadedHistory] = useState(false);
  const [productFile, setProductFile] = useState<File | null>(null);
  const [productFiles, setProductFiles] = useState<File[]>([]);
  const [productPreviews, setProductPreviews] = useState<string[]>([]);
  const [activeProductPreviewIndex, setActiveProductPreviewIndex] = useState(0);
  const [draggingAngleIndex, setDraggingAngleIndex] = useState<number | null>(null);
  const [productLibraryAssets, setProductLibraryAssets] = useState<ProductLibraryAsset[]>([]);
  const [selectedProductAssetIds, setSelectedProductAssetIds] = useState<string[]>([]);
  const [isLoadingProductLibrary, setIsLoadingProductLibrary] = useState(false);
  const [isProductLibraryOpen, setIsProductLibraryOpen] = useState(false);
  const [autoInference, setAutoInference] = useState<AutoInference | null>(null);
  const [sceneReferenceFile, setSceneReferenceFile] = useState<File | null>(null);
  const [sceneReferencePreview, setSceneReferencePreview] = useState("");
  const [sceneReferenceAnalysis, setSceneReferenceAnalysis] = useState("");
  const [isAnalyzingScene, setIsAnalyzingScene] = useState(false);
  const [creativeBrief, setCreativeBrief] = useState<CreativeBrief>(DEFAULT_CREATIVE_BRIEF);
  const [isWritingBrief, setIsWritingBrief] = useState(false);

  function applyProductFiles(files: File[], message?: string) {
    productPreviews.forEach((url) => URL.revokeObjectURL(url));
    const previews = files.map((item) => URL.createObjectURL(item));
    setProductFile(files[0] ?? null);
    setProductFiles(files);
    setFileName(files.length > 1 ? `${files.length} 张角度图` : files[0]?.name ?? "");
    setPreviewUrl(previews[0] ?? "");
    setActiveProductPreviewIndex(0);
    setProductPreviews(previews);
    setStatus(message ?? (files.length ? `已保留 ${files.length} 张角度参考图，拖拽可调整 01 主身份` : "等待上传产品图"));
  }

  async function fetchProductLibraryAssets() {
    const res = await fetch("/api/product-assets", { cache: "no-store" });
    const data = await res.json();
    const assets = Array.isArray(data?.assets) ? (data.assets as ProductLibraryAsset[]) : [];
    return assets
      .filter((asset) => asset?.id && asset?.imageUrl)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async function refreshProductLibraryAssets() {
    setIsLoadingProductLibrary(true);
    try {
      setProductLibraryAssets(await fetchProductLibraryAssets());
    } catch {
      setProductLibraryAssets([]);
    } finally {
      setIsLoadingProductLibrary(false);
    }
  }

  async function assetToProductFile(asset: ProductLibraryAsset) {
    const res = await fetch(asset.imageUrl);
    if (!res.ok) throw new Error("产品库图片读取失败");
    const blob = await res.blob();
    const type = asset.type || blob.type || "image/png";
    const extension = type.includes("jpeg") ? "jpg" : type.includes("webp") ? "webp" : type.includes("png") ? "png" : "jpg";
    const fileName = asset.originalName || asset.name || `product-library-${asset.id}.${extension}`;
    return new File([blob], fileName, { type, lastModified: new Date(asset.createdAt).getTime() || Date.now() });
  }

  async function applyProductLibrarySelection(nextIds: string[], sourceAssets = productLibraryAssets) {
    const nextAssets = nextIds
      .map((id) => sourceAssets.find((asset) => asset.id === id))
      .filter((asset): asset is ProductLibraryAsset => Boolean(asset));

    try {
      const files = await Promise.all(nextAssets.map(assetToProductFile));
      const inference = files.length ? applyAutoInference(files) : null;
      applyProductFiles(
        files,
        files.length
          ? `已从产品库选择 ${files.length} 张产品图${inference ? `，推荐 ${inference.lightingName}` : ""}`
          : "等待上传产品图",
      );
      if (files.length) {
        await writeCachedProductSession(files);
      } else {
        await clearCachedProductSession();
      }
    } catch {
      setStatus("产品库图片读取失败，请重新选择或直接上传产品图");
    }
  }

  async function toggleProductLibraryAsset(asset: ProductLibraryAsset) {
    const exists = selectedProductAssetIds.includes(asset.id);
    const nextIds = exists
      ? selectedProductAssetIds.filter((id) => id !== asset.id)
      : [...selectedProductAssetIds, asset.id].slice(0, MAX_PRODUCT_REFERENCES);
    setSelectedProductAssetIds(nextIds);
    await applyProductLibrarySelection(nextIds);
  }

  useEffect(() => {
    void refreshProductLibraryAssets();
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadGenerationModels() {
      try {
        const res = await fetch("/api/generation-models", { cache: "no-store" });
        const data = await res.json();
        const models = Array.isArray(data?.models) ? (data.models as GenerationModelOption[]) : [];
        if (cancelled || !models.length) return;
        setGenerationModels(models);
        setSelectedGenerationModel((current) => current || models[0].id);
      } catch {
        if (!cancelled) {
          const fallback = { id: "doubao-seedream-4-0-250828", label: "Seedream 4.0" };
          setGenerationModels([fallback]);
          setSelectedGenerationModel((current) => current || fallback.id);
        }
      }
    }

    void loadGenerationModels();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function consumeLibrarySelections() {
      const params = new URLSearchParams(window.location.search);
      const productIdsFromUrl = params.get("productAssetIds")
        ?.split(",")
        .map((id) => id.trim())
        .filter(Boolean)
        .slice(0, MAX_PRODUCT_REFERENCES) ?? [];
      const sceneIdFromUrl = params.get("sceneAssetId")?.trim() ?? "";
      const shouldCleanUrl = productIdsFromUrl.length > 0 || Boolean(sceneIdFromUrl);
      if (shouldCleanUrl) {
        window.history.replaceState(null, "", window.location.pathname);
      }

      try {
        const productRaw = window.localStorage.getItem(PRODUCT_LIBRARY_SELECTION_KEY);
        if (productRaw || productIdsFromUrl.length) {
          window.localStorage.removeItem(PRODUCT_LIBRARY_SELECTION_KEY);
          const payload = productRaw ? (JSON.parse(productRaw) as { ids?: string[] }) : null;
          const ids = productIdsFromUrl.length
            ? productIdsFromUrl
            : Array.isArray(payload?.ids)
              ? payload.ids.filter(Boolean).slice(0, MAX_PRODUCT_REFERENCES)
              : [];
          if (ids.length) {
            setStatus("正在从产品库载入所选产品图...");
            const assets = await fetchProductLibraryAssets();
            if (cancelled) return;
            setProductLibraryAssets(assets);
            setSelectedProductAssetIds(ids);
            setIsProductLibraryOpen(false);
            await applyProductLibrarySelection(ids, assets);
          }
        }
      } catch {
        setStatus("产品库选择读取失败，请重新进入产品库选择");
      }

      try {
        const sceneRaw = window.localStorage.getItem(SCENE_ASSET_SELECTION_KEY);
        if (sceneRaw || sceneIdFromUrl) {
          window.localStorage.removeItem(SCENE_ASSET_SELECTION_KEY);
          const payload = sceneRaw ? (JSON.parse(sceneRaw) as { id?: string }) : null;
          const sceneId = sceneIdFromUrl || payload?.id || "";
          if (sceneId) {
            setStatus("正在从场景素材库载入场景参考图...");
            const res = await fetch("/api/scene-assets", { cache: "no-store" });
            const data = await res.json();
            const assets = Array.isArray(data?.assets) ? (data.assets as SceneLibraryAsset[]) : [];
            const asset = assets.find((item) => item.id === sceneId);
            if (!asset || cancelled) return;
            const file = await assetToSceneFile(asset);
            if (!cancelled) await applySceneReferenceFile(file, `已从场景素材库选择：${asset.name}，正在提取场景核心描述`);
          }
        }
      } catch {
        setStatus("场景素材读取失败，请重新进入场景素材库选择");
      }

    }

    void consumeLibrarySelections();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as WorkHistoryItem[]) : [];
      const valid = Array.isArray(parsed) ? parsed.filter((item) => item?.id && item?.imageUrl && item?.prompt) : [];
      setWorkHistory(valid);
      setActiveWorkId(valid[0]?.id ?? "");
    } catch {
      setWorkHistory([]);
    } finally {
      setHasLoadedHistory(true);
    }
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STUDIO_SETTINGS_STORAGE_KEY);
      if (!raw) return;

      const saved = JSON.parse(raw) as Partial<{
        domainId: string;
        scene: string;
        ratio: string;
        ratioBase: string;
        ratioOrientation: RatioOrientation;
        masterId: string;
        cameraId: string;
        lensId: string;
        depthId: string;
        shotId: string;
        compositionId: string;
        viewAngleId: string;
        selectedGoals: string[];
        selectedLightingId: string;
        cameraRealism: number;
        customRequirement: string;
        sceneReferenceAnalysis: string;
        creativeBrief: CreativeBrief;
        selectedGenerationModel: string;
      }>;

      if (saved.domainId) setDomainId(saved.domainId);
      if (saved.scene && SCENES.includes(saved.scene)) setScene(saved.scene);
      if (saved.ratioBase && RATIOS.includes(saved.ratioBase)) {
        setRatioBase(saved.ratioBase);
      } else if (saved.ratio && RATIOS.includes(saved.ratio)) {
        setRatioBase(saved.ratio);
      }
      if (saved.ratioOrientation === "portrait" || saved.ratioOrientation === "landscape") setRatioOrientation(saved.ratioOrientation);
      if (saved.masterId) setMasterId(saved.masterId);
      if (saved.cameraId) setCameraId(saved.cameraId);
      if (saved.lensId) setLensId(saved.lensId);
      if (saved.depthId) setDepthId(saved.depthId);
      if (saved.shotId) setShotId(saved.shotId);
      if (saved.compositionId) setCompositionId(saved.compositionId);
      if (saved.viewAngleId) setViewAngleId(saved.viewAngleId);
      if (Array.isArray(saved.selectedGoals)) setSelectedGoals(saved.selectedGoals);
      if (saved.selectedLightingId) setSelectedLightingId(saved.selectedLightingId);
      if (typeof saved.cameraRealism === "number") setCameraRealism(saved.cameraRealism);
      if (typeof saved.customRequirement === "string") setCustomRequirement(saved.customRequirement);
      if (typeof saved.sceneReferenceAnalysis === "string") setSceneReferenceAnalysis(saved.sceneReferenceAnalysis);
      if (saved.creativeBrief) setCreativeBrief((current) => ({ ...current, ...saved.creativeBrief }));
      if (saved.selectedGenerationModel) setSelectedGenerationModel(saved.selectedGenerationModel);
    } catch {
      // Keep defaults when saved studio settings are unavailable.
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function restoreProductSession() {
      try {
        if (window.localStorage.getItem(PRODUCT_LIBRARY_SELECTION_KEY)) return;
        const cached = await readCachedProductSession();
        if (cancelled || !cached?.files?.length) return;
        const files = cached.files.map(
          (item) => new File([item.blob], item.name, { type: item.type || item.blob.type || "image/png", lastModified: item.lastModified || cached.savedAt }),
        );
        applyProductFiles(files, `已恢复 ${files.length} 张角度参考图，拖拽可调整 01 主身份`);
      } catch {
        // Product image cache is only a convenience. Ignore restore failures.
      }
    }

    void restoreProductSession();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hasLoadedHistory) return;
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(workHistory.slice(0, 60)));
  }, [hasLoadedHistory, workHistory]);

  useEffect(() => {
    const settings = {
      domainId,
      scene,
      ratio: orientRatio(ratioBase, ratioOrientation),
      ratioBase,
      ratioOrientation,
      masterId,
      cameraId,
      lensId,
      depthId,
      shotId,
      compositionId,
      viewAngleId,
      selectedGoals,
      selectedLightingId,
      cameraRealism,
      customRequirement,
      sceneReferenceAnalysis,
      creativeBrief,
      selectedGenerationModel,
    };

    window.localStorage.setItem(STUDIO_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  }, [cameraId, cameraRealism, compositionId, creativeBrief, customRequirement, depthId, domainId, lensId, masterId, ratioBase, ratioOrientation, scene, sceneReferenceAnalysis, selectedGenerationModel, selectedGoals, selectedLightingId, shotId, viewAngleId]);

  useEffect(() => {
    let cancelled = false;

    async function loadImportedDomains() {
      try {
        const manifestRes = await fetch("/knowledge/domains/manifest.json", { cache: "no-store" });
        const visualRes = await fetch("/knowledge/visual-factory-summary.json", { cache: "no-store" });

        let nextDomains = DOMAIN_KNOWLEDGE;
        let importedValid: DomainKnowledge[] = [];

        if (manifestRes.ok) {
          const manifest = (await manifestRes.json()) as DomainManifestItem[];
          const importedDomains = await Promise.all(
            manifest.map(async (item) => {
              const res = await fetch(item.output, { cache: "no-store" });
              if (!res.ok) return null;
              const file = (await res.json()) as ImportedDomainFile;
              return toDomainKnowledge(item, file);
            }),
          );
          importedValid = importedDomains.filter((item): item is DomainKnowledge => Boolean(item));
          nextDomains = mergeDomains(nextDomains, importedValid);
        }

        if (visualRes.ok) {
          const visualSummary = (await visualRes.json()) as VisualFactorySummary;
          nextDomains = mergeVisualFactorySummary(nextDomains, visualSummary);
        }

        if (!cancelled) {
          setDomainOptions(nextDomains);
          setDomainId((current) => {
            if (nextDomains.some((item) => item.id === current)) return current;

            try {
              const raw = window.localStorage.getItem(STUDIO_SETTINGS_STORAGE_KEY);
              const saved = raw ? (JSON.parse(raw) as { domainId?: string }) : null;
              if (saved?.domainId && nextDomains.some((item) => item.id === saved.domainId)) return saved.domainId;
            } catch {
              // Ignore invalid saved settings.
            }

            return importedValid[0]?.id ?? nextDomains[0]?.id ?? current;
          });
        }
      } catch {
        // Keep built-in domain defaults when imported knowledge is unavailable.
      }
    }

    void loadImportedDomains();

    return () => {
      cancelled = true;
    };
  }, []);

  const domain = useMemo(() => domainOptions.find((item) => item.id === domainId) ?? domainOptions[0], [domainId, domainOptions]);
  const master = useMemo(() => MASTER_STYLES.find((item) => item.id === masterId) ?? MASTER_STYLES[0], [masterId]);
  const camera = useMemo(() => CAMERA_BODIES.find((item) => item.id === cameraId) ?? CAMERA_BODIES[0], [cameraId]);
  const lens = useMemo(() => FOCAL_LENGTH_PRESETS.find((item) => item.id === lensId) ?? FOCAL_LENGTH_PRESETS[0], [lensId]);
  const depth = useMemo(() => DEPTH_PRESETS.find((item) => item.id === depthId) ?? DEPTH_PRESETS[0], [depthId]);
  const shot = useMemo(() => SHOT_PRESETS.find((item) => item.id === shotId) ?? SHOT_PRESETS[0], [shotId]);
  const composition = useMemo(() => COMPOSITION_PRESETS.find((item) => item.id === compositionId) ?? COMPOSITION_PRESETS[0], [compositionId]);
  const viewAngle = useMemo(() => VIEW_ANGLE_PRESETS.find((item) => item.id === viewAngleId) ?? VIEW_ANGLE_PRESETS[0], [viewAngleId]);
  const selectedScene = useMemo(() => SCENE_PRESETS.find((item) => item.name === scene) ?? SCENE_PRESETS[0], [scene]);
  const ratio = useMemo(() => orientRatio(ratioBase, ratioOrientation), [ratioBase, ratioOrientation]);
  const selectedRatio = useMemo(() => RATIO_PRESETS.find((item) => item.value === ratioBase) ?? RATIO_PRESETS[2], [ratioBase]);

  const recommendedLighting = useMemo(() => {
    return (
      LIGHTING_PRESETS.find((preset) => selectedGoals.every((goal) => preset.goals.includes(goal))) ??
      LIGHTING_PRESETS.find((preset) => selectedGoals.some((goal) => preset.goals.includes(goal))) ??
      LIGHTING_PRESETS[0]
    );
  }, [selectedGoals]);

  const finalLighting = useMemo(
    () => LIGHTING_PRESETS.find((preset) => preset.id === selectedLightingId) ?? recommendedLighting,
    [recommendedLighting, selectedLightingId],
  );

  const finalPrompt = useMemo(() => {
    return buildFinalPrompt({
      domain,
      scene,
      ratio,
      requirement: customRequirement,
      lighting: finalLighting,
      master,
      camera,
      lens,
      depth,
      shot,
      composition,
      viewAngle,
      cameraRealism,
      sceneReferenceAnalysis,
    });
  }, [camera, cameraRealism, composition, customRequirement, depth, domain, finalLighting, lens, master, ratio, scene, sceneReferenceAnalysis, shot, viewAngle]);

  const activeWork = useMemo(
    () => workHistory.find((item) => item.id === activeWorkId) ?? workHistory[0] ?? null,
    [activeWorkId, workHistory],
  );
  const activeImage = activeWork?.imageUrl ?? "";
  const isActiveWorkFavorited = Boolean(activeWork && favoriteWorks.some((item) => item.id === activeWork.id));
  const uploadFilesCount = productFiles.length || (productFile ? 1 : 0);
  const hasProductUpload = uploadFilesCount > 0;
  const canGenerate = uploadFilesCount > 0 && !isGenerating;
  const workflowState = isGenerating ? "生成中" : hasProductUpload && activeWork ? "已出图" : hasProductUpload ? "可生成" : "待上传";

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []).filter((file) => file.type.startsWith("image/")).slice(0, MAX_PRODUCT_REFERENCES);
    if (!files.length) return;
    event.target.value = "";
    setSelectedProductAssetIds([]);

    const inference = applyAutoInference(files);
    applyProductFiles(
      files,
      files.length > 1
        ? `已结合当前选择：${domain.name} / ${scene}，并参考图片推荐 ${inference.lightingName}，01 主身份，其余角度共同约束`
        : `已结合当前选择：${domain.name} / ${scene}，并参考图片推荐 ${inference.lightingName}`,
    );
    await writeCachedProductSession(files);
  }

  function applyAutoInference(files: File[], message?: string) {
    const inference = inferProductDirection(files, domainOptions, domainId);
    setAutoInference(inference);
    setSelectedLightingId(inference.lightingId);
    setMasterId(inference.masterId);
    setSelectedGoals(inference.goals);
    if (message) setStatus(`${message}：${domain.name} / ${scene} / ${inference.lightingName}`);
    return inference;
  }

  async function writeCreativeBrief() {
    const uploadFiles = productFiles.length ? productFiles : productFile ? [productFile] : [];

    if (!uploadFiles.length) {
      setStatus("请先上传 1-5 张产品白底图，再点击帮我写");
      return;
    }

    setIsWritingBrief(true);
    setStatus("正在分析产品品类、目标人群、使用场景和卖点...");

    try {
      const formData = new FormData();
      uploadFiles.slice(0, MAX_PRODUCT_REFERENCES).forEach((file) => formData.append("productImages", file));
      formData.append("domainName", domain.name);
      formData.append("domainFocus", domain.productFocus.join(" / "));
      formData.append("scene", scene);

      const res = await fetch("/api/analyze-product", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data?.error || "产品分析失败");
      }

      const nextBrief = normalizeCreativeBrief(data.brief, domain, scene);
      setCreativeBrief(nextBrief);
      setCustomRequirement(formatBriefRequirement(nextBrief));
      setStatus("已帮你写好创作场景、人群环境和卖点，可以检查后继续调整光影与大师风格");
    } catch {
      const nextBrief = createFallbackCreativeBrief(domain, scene);
      setCreativeBrief(nextBrief);
      setCustomRequirement(formatBriefRequirement(nextBrief));
      setStatus("已基于当前知识库生成创作策略；视觉接口不可用时也可以继续调整后生成");
    } finally {
      setIsWritingBrief(false);
    }
  }

  function appendRequirementPreset(preset: string) {
    setCustomRequirement((current) => {
      const trimmed = current.trim();
      if (trimmed.includes(preset)) return current;
      return trimmed ? `${trimmed}\n${preset}` : preset;
    });
  }

  async function removeProductImage(index: number) {
    const nextFiles = productFiles.filter((_, itemIndex) => itemIndex !== index);
    setSelectedProductAssetIds((current) => (current.length === productFiles.length ? current.filter((_, itemIndex) => itemIndex !== index) : []));

    applyProductFiles(nextFiles, nextFiles.length ? `已保留 ${nextFiles.length} 张角度参考图` : "等待上传产品图");
    if (nextFiles.length) {
      await writeCachedProductSession(nextFiles);
    } else {
      await clearCachedProductSession();
    }
  }

  async function moveProductImage(fromIndex: number, toIndex: number) {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= productFiles.length || toIndex >= productFiles.length) return;

    const nextFiles = [...productFiles];
    const [movedFile] = nextFiles.splice(fromIndex, 1);
    nextFiles.splice(toIndex, 0, movedFile);
    setSelectedProductAssetIds((current) => {
      if (current.length !== productFiles.length) return current;
      const nextIds = [...current];
      const [movedId] = nextIds.splice(fromIndex, 1);
      nextIds.splice(toIndex, 0, movedId);
      return nextIds;
    });
    applyProductFiles(nextFiles, `已调整参考顺序：01 权重最高，其余角度共同约束产品稳定性`);
    await writeCachedProductSession(nextFiles);
  }

  async function applySceneReferenceFile(file: File, pendingStatus = "正在提取场景参考图的核心场景描述，不带入参考图主体") {
    if (sceneReferencePreview) URL.revokeObjectURL(sceneReferencePreview);
    setSceneReferenceFile(file);
    setSceneReferencePreview(URL.createObjectURL(file));
    setSceneReferenceAnalysis("");
    setIsAnalyzingScene(true);
    setStatus(pendingStatus);

    try {
      const formData = new FormData();
      formData.append("referenceImage", file);
      formData.append("scene", scene);
      formData.append("category", domain.name);

      const res = await fetch("/api/analyze-scene", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data?.error || "场景参考图分析失败");
      }

      const analysis = String(data.analysis || "").trim();
      setSceneReferenceAnalysis(analysis);
      setStatus("场景核心描述已生成：只作为环境参考，不复制其中主体");
    } catch (error) {
      setSceneReferenceAnalysis("");
      setStatus(error instanceof Error ? error.message : "场景参考图分析失败，可以删除后继续使用算法推荐场景");
    } finally {
      setIsAnalyzingScene(false);
    }
  }

  async function assetToSceneFile(asset: SceneLibraryAsset) {
    const res = await fetch(asset.imageUrl);
    if (!res.ok) throw new Error("场景素材读取失败");
    const blob = await res.blob();
    const type = asset.type || blob.type || "image/jpeg";
    const extension = type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg";
    const fileName = asset.originalName || asset.name || "scene-asset-" + asset.id + "." + extension;
    return new File([blob], fileName, { type, lastModified: new Date(asset.createdAt).getTime() || Date.now() });
  }

  async function handleSceneReferenceChange(event: ChangeEvent<HTMLInputElement>) {
    const file = Array.from(event.target.files ?? []).find((item) => item.type.startsWith("image/"));
    event.target.value = "";
    if (!file) return;

    await applySceneReferenceFile(file);
  }

  function removeSceneReference() {
    if (sceneReferencePreview) URL.revokeObjectURL(sceneReferencePreview);
    setSceneReferenceFile(null);
    setSceneReferencePreview("");
    setSceneReferenceAnalysis("");
    setIsAnalyzingScene(false);
    setStatus("已移除场景参考图，将使用合成要求和算法推荐场景");
  }

  function toggleGoal(goalId: string) {
    setSelectedGoals((current) => {
      if (current.includes(goalId)) {
        return current.length === 1 ? current : current.filter((id) => id !== goalId);
      }

      return [...current, goalId];
    });
  }

  function applyAiRecommendation() {
    setSelectedLightingId(recommendedLighting.id);
    setStatus(`已采用推荐光影：${recommendedLighting.name}`);
  }

  async function copyPrompt(prompt: string, workId: string) {
    try {
      await navigator.clipboard.writeText(prompt);
      setExpandedPromptId(workId);
      setStatus("提示词已复制，可以直接复用");
    } catch {
      setStatus("复制失败，请手动选中提示词复制");
    }
  }

  function toggleFavoriteWork(work: WorkHistoryItem) {
    setFavoriteWorks((current) => {
      if (current.some((item) => item.id === work.id)) {
        return current.filter((item) => item.id !== work.id);
      }

      return [work, ...current].slice(0, 120);
    });
  }

  function getFriendlyGenerationError(error: unknown) {
    const message = error instanceof Error ? error.message : "";

    if (/capacity|busy|rate|429|quota|overload/i.test(message)) {
      return "当前生图模型繁忙或容量已满，请稍后重试；如果经常出现，可以在 .env.local 配置 ARK_IMAGE_FALLBACK_MODELS 备用模型。";
    }

    return message || "生成失败，请检查接口配置";
  }

  function openPreview(work: WorkHistoryItem) {
    setActiveWorkId(work.id);
    setPreviewModal({
      imageUrl: work.imageUrl,
      title: `${work.domainName} · ${work.lightingName}`,
      prompt: work.prompt,
    });
  }

  async function generateImage() {
    const uploadFiles = productFiles.length ? productFiles : productFile ? [productFile] : [];

    if (!uploadFiles.length) {
      setStatus("请先上传产品图");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setIsGenerating(true);
    setStatus("正在调用 AI 生成商业摄影图");

    try {
      const formData = new FormData();
      formData.append("prompt", finalPrompt);
      formData.append("aspectRatio", ratio);
      formData.append("imageCount", "1");
      if (selectedGenerationModel) formData.append("model", selectedGenerationModel);
      uploadFiles.forEach((file) => formData.append("productImages", file));
      formData.append("productImage", uploadFiles[0]);

      const res = await fetch("/api/ark-generate", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data?.error || "AI 生成失败");
      }

      const images = data.images?.length ? data.images : [data.image].filter(Boolean);
      if (!images.length) {
        throw new Error("AI 接口已返回，但没有拿到图片地址，请检查接口返回格式");
      }
      let imageUrls = images;

      try {
        const saveRes = await fetch("/api/save-work", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            images,
            category: domain.id,
            scene,
            prompt: finalPrompt,
            aspectRatio: ratio,
            photoStyle: master.name,
          }),
        });
        const saved = await saveRes.json();
        if (saveRes.ok && saved.success && Array.isArray(saved.works) && saved.works.length) {
          imageUrls = saved.works.map((work: { imageUrl: string }) => work.imageUrl).filter(Boolean);
        }
      } catch {
        imageUrls = images;
      }

      const stamp = Date.now();
      const newWorks = imageUrls.map((imageUrl: string, index: number) => ({
        id: `${stamp}-${index}`,
        imageUrl,
        prompt: finalPrompt,
        createdAt: new Date(stamp + index).toISOString(),
        sourceFile: fileName || uploadFiles[0].name,
        domainName: domain.name,
        sceneName: scene,
        ratio,
        lightingName: finalLighting.name,
        masterName: master.name,
        cameraName: camera.name,
        lensName: lens.name,
        shotName: shot.name,
      }));

      setWorkHistory((current) => [...newWorks, ...current].slice(0, 60));
      setActiveWorkId(newWorks[0]?.id ?? "");
      setExpandedPromptId(newWorks[0]?.id ?? "");
      setProductFiles(uploadFiles);
      setProductFile(uploadFiles[0] ?? null);
      await writeCachedProductSession(uploadFiles);
      setStatus(`生成完成，已保留 ${uploadFiles.length} 张角度参考图，可继续调整参数再生成`);
    } catch (error) {
      setStatus(getFriendlyGenerationError(error));
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <main className="studio-shell">
      <header className="studio-topbar">
        <div className="studio-brand">
          <div className="studio-mark">AS</div>
          <div>
            <p className="eyebrow">AI-SHOOT STUDIO</p>
            <h1>商业摄影工作台</h1>
            <span className="studio-version">{APP_VERSION}</span>
          </div>
        </div>
        <nav className="studio-nav" aria-label="AI-SHOOT Studio 模块导航">
          <a href="#workbench">工作台</a>
          <Link href="/scene-assets">场景素材</Link>
          <Link href="/product-library">产品库</Link>
          <Link href="/work-history">历史记录</Link>
          <Link href="/favorite-gallery">收藏图库</Link>
        </nav>
      </header>

      <section id="workbench" className="studio-command-center">
        <div>
          <p className="eyebrow">AI-SHOOT WORKBENCH</p>
          <h2>白底图转商业摄影图</h2>
          <p>上传产品角度图，锁定知识库、场景、光影和风格后直接出图。</p>
        </div>
        <div className="command-metrics" aria-label="当前出图状态">
          <span>
            <strong>{uploadFilesCount}</strong>
            参考角度
          </span>
          <span>
            <strong>{domain.name}</strong>
            细分知识库
          </span>
          <span>
            <strong>{selectedRatio.value}</strong>
            {selectedRatio.name}
          </span>
          <span className={isGenerating ? "is-live" : ""}>
            <strong>{workflowState}</strong>
            当前状态
          </span>
        </div>
      </section>

      <section className="workflow-track" aria-label="AI-SHOOT workflow">
        {["上传产品", "知识库", "场景画幅", "光影风格", "生成", "下载复用"].map((step, index) => {
          const currentIndex = isGenerating ? 4 : hasProductUpload && activeWork ? 5 : hasProductUpload ? 2 : 0;
          const isDone = index < currentIndex;
          const isCurrent = index === currentIndex;
          return (
            <div className={`${isDone ? "is-done" : ""} ${isCurrent ? "is-current" : ""}`} key={step}>
              <i aria-hidden="true" />
              <span>{step}</span>
            </div>
          );
        })}
      </section>

      <section className="studio-grid">
        <div className="studio-column input-column">
          <section className="studio-panel setup-panel">
            <div className="panel-title">
              <div>
                <p className="eyebrow">SETUP</p>
                <h2>先选择细分知识库与出图用途</h2>
              </div>
              <span className="status-pill">{domain.name} / {selectedScene.name}</span>
            </div>

            <div className="setup-grid compact-setup-grid">
              <details className="setup-collapse-panel">
                <summary>
                  <div>
                    <span>细分知识库</span>
                    <strong>{domain.name}</strong>
                  </div>
                  <em>点击展开</em>
                </summary>
                <div className="domain-tabs setup-domain-tabs">
                  {domainOptions.map((item) => (
                    <button key={item.id} type="button" className={item.id === domainId ? "is-selected" : ""} onClick={() => setDomainId(item.id)}>
                      <strong>{item.name}</strong>
                      
                    </button>
                  ))}
                </div>
              </details>

              <details className="setup-collapse-panel">
                <summary>
                  <div>
                    <span>出图用途场景</span>
                    <strong>{selectedScene.name}</strong>
                  </div>
                  <em>点击展开</em>
                </summary>
                <div className="scene-card-grid setup-scene-grid">
                  {SCENE_PRESETS.map((item) => (
                    <button
                      type="button"
                      key={item.name}
                      className={item.name === scene ? "scene-card is-selected" : "scene-card"}
                      onClick={() => setScene(item.name)}
                    >
                      <strong>{item.name}</strong>
                    </button>
                  ))}
                </div>
              </details>
            </div>
          </section>

          <section className="studio-panel main-panel product-step-panel upload-workbench-panel">
            <div className="upload-workbench-grid">
              <div className="upload-module product-upload-module">
                <div className="panel-title upload-module-title">
                  <div>
                    <p className="eyebrow">PRODUCT</p>
                    <h2>上传产品图</h2>
                  </div>
                  <div className="upload-action-group">
                    <label className="upload-action-btn">
                      <input type="file" accept="image/*" multiple onChange={handleFileChange} />
                      本地上传
                    </label>
                    <Link href="/product-library?select=1" className="upload-action-btn secondary">产品库选择</Link>
                  </div>
                </div>
            <div className="product-preview-zone" aria-label="当前产品预览区">
              {productPreviews.length > 0 ? (
                <>
                  <button type="button" className="product-preview-hero" onClick={() => setPreviewUrl(productPreviews[activeProductPreviewIndex] ?? productPreviews[0])}>
                    <img src={productPreviews[activeProductPreviewIndex] ?? productPreviews[0]} alt="当前产品预览大图" />
                  </button>
                  <div className="product-angle-strip" aria-label="产品多角度参考图，可拖拽调整权重顺序">
                    {productPreviews.map((preview, index) => (
                      <div
                        className={`product-angle-item ${draggingAngleIndex === index ? "is-dragging" : ""} ${activeProductPreviewIndex === index ? "is-active" : ""}`}
                        key={preview}
                        draggable
                        onDragStart={(event) => {
                          event.dataTransfer.effectAllowed = "move";
                          event.dataTransfer.setData("text/plain", String(index));
                          setDraggingAngleIndex(index);
                        }}
                        onDragOver={(event) => {
                          event.preventDefault();
                          event.dataTransfer.dropEffect = "move";
                        }}
                        onDrop={async (event) => {
                          event.preventDefault();
                          const fromIndex = Number(event.dataTransfer.getData("text/plain"));
                          setDraggingAngleIndex(null);
                          await moveProductImage(fromIndex, index);
                        }}
                        onDragEnd={() => setDraggingAngleIndex(null)}
                      >
                        <button
                          type="button"
                          className="angle-thumb-button"
                          onClick={() => {
                            setActiveProductPreviewIndex(index);
                            setPreviewUrl(preview);
                          }}
                        >
                          <img src={preview} alt={`产品角度 ${index + 1}`} />
                          <span>{String(index + 1).padStart(2, "0")}</span>
                        </button>
                        <button type="button" className="angle-remove" onClick={() => removeProductImage(index)} aria-label={`删除角度 ${index + 1}`}>
                          删除
                        </button>
                        <strong>{index === 0 ? "主身份" : "角度参考"}</strong>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <label className="product-preview-empty">
                  <input type="file" accept="image/*" multiple onChange={handleFileChange} />
                  <strong>等待产品图</strong>
                  <span>可本地上传，或从产品库选择白底图</span>
                </label>
              )}
            </div>
  
            {isProductLibraryOpen && (
              <div id="product-library" className="product-library-popover" aria-label="产品库选择">
                <div className="asset-module-head">
                  <strong>产品库选择</strong>
                  <span>{isLoadingProductLibrary ? "读取中" : `${productLibraryAssets.length} 张可选`}</span>
                </div>
                {productLibraryAssets.length > 0 ? (
                  <div className="recent-product-grid">
                    {productLibraryAssets.slice(0, 12).map((asset) => {
                      const isSelected = selectedProductAssetIds.includes(asset.id);
                      return (
                        <button
                          type="button"
                          key={asset.id}
                          className={isSelected ? "recent-product-card is-selected" : "recent-product-card"}
                          onClick={() => toggleProductLibraryAsset(asset)}
                        >
                          <img src={asset.imageUrl} alt={asset.name} />
                          <span>{asset.name}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p>产品库还没有白底图。可先进入产品库批量添加，或使用本地上传。</p>
                )}
              </div>
            )}
  
              </div>
              <div className="upload-module scene-upload-module">
                <div className="panel-title upload-module-title scene-module-title">
                  <div>
                    <p className="eyebrow">SCENE</p>
                    <h2>上传场景图</h2>
                  </div>
                  <div className="upload-action-group">
                    <label className="upload-action-btn">
                      <input type="file" accept="image/*" onChange={handleSceneReferenceChange} />
                      本地上传
                    </label>
                    <Link href="/scene-assets?select=1" className="upload-action-btn secondary">场景素材库</Link>
                  </div>
                </div>

                <div className="scene-upload-workspace">
                  <p className="scene-fallback-note">未上传时，系统会继续使用合成要求和算法推荐场景。</p>

                  <label className={sceneReferencePreview ? "scene-reference-uploader has-image" : "scene-reference-uploader"}>
                    <input type="file" accept="image/*" onChange={handleSceneReferenceChange} />
                    {sceneReferencePreview ? <img src={sceneReferencePreview} alt="场景参考图预览" /> : <span>上传场景参考</span>}
                  </label>

                  <label className="scene-reference-prompt compact-scene-prompt">
                    <span>场景核心描述</span>
                    <textarea
                      value={isAnalyzingScene ? "正在提取场景核心描述..." : sceneReferenceAnalysis}
                      onChange={(event) => setSceneReferenceAnalysis(event.target.value)}
                      disabled={isAnalyzingScene}
                      placeholder="AI 会根据场景参考图生成核心描述"
                    />
                  </label>

                  {sceneReferenceFile && (
                    <button type="button" className="scene-remove-btn" onClick={removeSceneReference}>
                      移除参考
                    </button>
                  )}
                </div>
              </div>
          <div className="ratio-center inline-ratio compact-ratio-row">
            <div className="subsection-head compact-ratio-head">
              <div>
                <p className="eyebrow">FORMAT</p>
                <h3>画幅比例</h3>
              </div>
              <span>{ratioOrientation === "portrait" ? "竖版" : "横版"} · {ratio}</span>
            </div>
            <div className="ratio-inline-controls">
              <div className="ratio-card-grid compact-ratio-grid">
                {RATIO_PRESETS.map((item) => (
                  <button
                    type="button"
                    key={item.value}
                    className={item.value === ratioBase ? "ratio-card is-selected" : "ratio-card"}
                    onClick={() => setRatioBase(item.value)}
                  >
                    <i className={`ratio-frame ${item.frame}`} aria-hidden="true" />
                    <strong>{item.value}</strong>
                    <span>{item.name}</span>
                  </button>
                ))}
              </div>
              <div className="ratio-orientation-switch" aria-label="画幅方向">
                {[{ value: "portrait", label: "竖版" }, { value: "landscape", label: "横版" }].map((item) => (
                  <button
                    type="button"
                    key={item.value}
                    className={ratioOrientation === item.value ? "is-selected" : ""}
                    onClick={() => setRatioOrientation(item.value as RatioOrientation)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
            </div>
          </section>

          <section className="studio-panel requirement-panel">
          <div className="panel-title">
            <div>
              <p className="eyebrow">COMPOSITION</p>
              <h2>合成要求</h2>
            </div>
            <div className="composition-actions">
              <span className="status-pill">内容可编辑</span>
              <button type="button" className="write-brief-btn" onClick={writeCreativeBrief} disabled={!hasProductUpload || isWritingBrief}>
                {isWritingBrief ? "分析中" : "帮我写"}
              </button>
            </div>
          </div>
          <label className="full-field composition-field">
            <span>具体要求 <em>可直接修改，最终 Prompt 会以这里为准</em></span>
            <textarea value={customRequirement} onChange={(event) => setCustomRequirement(event.target.value)} />
          </label>

          <div className="preset-chip-row" aria-label="合成要求常用词">
            {REQUIREMENT_PRESETS.map((preset) => (
              <button type="button" key={preset} onClick={() => appendRequirementPreset(preset)}>
                {preset}
              </button>
            ))}
          </div>
          </section>

        </div>

        <div className="studio-column strategy-column">
          <section className="studio-panel lighting-panel">
          <div className="panel-title">
            <div>
              <p className="eyebrow">LIGHTING CENTER</p>
              <h2>光影中心</h2>
            </div>
            <span className="priority-pill">最高优先级</span>
          </div>

          <div className="strategy-summary">
            <span>系统已选最终光影</span>
            <strong>{finalLighting.name}</strong>
            <p>{finalLighting.lines.join(" / ")}</p>
          </div>

          <div className="lighting-goal-section">
            <div className="subsection-head">
              <div>
                <p className="eyebrow">LIGHTING GOALS</p>
                <h3>光影目标</h3>
              </div>
              <span>{selectedGoals.length} 项</span>
            </div>
            <div className="goal-grid">
              {LIGHTING_GOALS.map((goal) => (
                <button
                  type="button"
                  key={goal.id}
                  className={`goal-card ${selectedGoals.includes(goal.id) ? "is-selected" : ""}`}
                  onClick={() => toggleGoal(goal.id)}
                >
                  <strong>{goal.name}</strong>
                  <span>{goal.desc}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="recommend-row">
            <div>
              <span>AI 推荐光影</span>
              <strong>{recommendedLighting.name}</strong>
            </div>
            <button type="button" onClick={applyAiRecommendation}>
              采用推荐
            </button>
          </div>

          <details className="advanced-panel lighting-preset-panel">
            <summary>
              <span>光影预设</span>
              <strong>{finalLighting.name}</strong>
            </summary>
            <div className="lighting-list">
              {LIGHTING_PRESETS.map((preset) => (
                <button
                  type="button"
                  key={preset.id}
                  className={`lighting-card ${preset.id === selectedLightingId ? "is-selected" : ""}`}
                  onClick={() => setSelectedLightingId(preset.id)}
                >
                  <span>{preset.system}</span>
                  <strong>{preset.name}</strong>
                  <small>{preset.position}</small>
                </button>
              ))}
            </div>
          </details>
          </section>

          <section className="studio-panel prompt-panel">
          <div className="panel-title">
            <div>
              <p className="eyebrow">MASTER STYLE</p>
              <h2>摄影大师风格中心</h2>
            </div>
            <span className="status-pill">{master.name}</span>
          </div>


          <details className="advanced-panel" open>
            <summary>
              <span>大师风格</span>
              <strong>{master.name}</strong>
            </summary>
            <div className="master-grid">
              {MASTER_STYLES.map((item) => (
                <button key={item.id} type="button" className={item.id === masterId ? "is-selected" : ""} onClick={() => setMasterId(item.id)}>
                  <strong>{item.name}</strong>
                  <span>{item.field}</span>
                </button>
              ))}
            </div>
          </details>

          <details className="device-realism-panel" open>
            <summary className="device-realism-head">
              <span>设备与真实感</span>
              <strong>{camera.name} / {lens.name} / {shot.name}</strong>
            </summary>
            <div className="device-grid">
              <label>
                <span>相机</span>
                <select value={cameraId} onChange={(event) => setCameraId(event.target.value)}>
                  {CAMERA_BODIES.map((item) => (
                    <option value={item.id} key={item.id}>{item.name}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>焦段</span>
                <select value={lensId} onChange={(event) => setLensId(event.target.value)}>
                  {FOCAL_LENGTH_PRESETS.map((item) => (
                    <option value={item.id} key={item.id}>{item.name}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>景深</span>
                <select value={depthId} onChange={(event) => setDepthId(event.target.value)}>
                  {DEPTH_PRESETS.map((item) => (
                    <option value={item.id} key={item.id}>{item.name}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>景别</span>
                <select value={shotId} onChange={(event) => setShotId(event.target.value)}>
                  {SHOT_PRESETS.map((item) => (
                    <option value={item.id} key={item.id}>{item.name}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>构图</span>
                <select value={compositionId} onChange={(event) => setCompositionId(event.target.value)}>
                  {COMPOSITION_PRESETS.map((item) => (
                    <option value={item.id} key={item.id}>{item.name}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>视角</span>
                <select value={viewAngleId} onChange={(event) => setViewAngleId(event.target.value)}>
                  {VIEW_ANGLE_PRESETS.map((item) => (
                    <option value={item.id} key={item.id}>{item.name}</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="realism-slider">
              <div>
                <span>广告感</span>
                <strong>{cameraRealism}% 原相机感</strong>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={cameraRealism}
                onChange={(event) => setCameraRealism(Number(event.target.value))}
              />
            </label>
          </details>
          </section>

          <section id="generate-commercial" className="studio-panel decision-panel">
          <div className="panel-title">
            <div>
              <p className="eyebrow">DECISION ENGINE</p>
              <h2>最终 Prompt 决策</h2>
            </div>
          </div>


          <pre className="prompt-preview">{finalPrompt}</pre>

          <div className="studio-actions">
            <div className="generation-action-row">
              <label className="model-select-control">
                <span>生成模型</span>
                <select value={selectedGenerationModel} onChange={(event) => setSelectedGenerationModel(event.target.value)}>
                  {generationModels.map((model) => (
                    <option value={model.id} key={model.id}>{model.label}</option>
                  ))}
                </select>
              </label>
              <button type="button" className="primary-btn" onClick={generateImage} disabled={!canGenerate}>
                {isGenerating ? "生成中" : uploadFilesCount ? "一键生成商业摄影图" : "请先上传产品图"}
              </button>
            </div>
            <p className={uploadFilesCount ? "action-status" : "action-status is-warning"}>{status}</p>
          </div>
          </section>
        </div>

        <div className="studio-column output-column">
          <section id="manage-center" className="studio-panel result-panel">
            <div className="panel-title result-title-row">
              <div>
                <p className="eyebrow">RESULT</p>
                <h2>生成结果</h2>
              </div>
              <a className="download-link history-entry-link" href="#work-history">历史记录</a>
            </div>

            <div className="studio-result result-photo-frame">
              {activeWork ? (
                <button type="button" className="result-preview-button" onClick={() => openPreview(activeWork)}>
                  <img src={activeWork.imageUrl} alt="AI 生成结果" />
                </button>
              ) : isGenerating ? (
                <span className="result-empty-state">正在生成，请保持页面打开</span>
              ) : (
                <span className="result-empty-state">{uploadFilesCount ? "点击生成后，结果会显示在这里" : "请先上传产品白底图，再生成商业摄影图"}</span>
              )}
            </div>

            {activeWork && (
              <div className="active-work-card result-action-card">
                <div>
                  <strong>{activeWork.domainName} · {activeWork.lightingName}</strong>
                  <p>{activeWork.sceneName} / {activeWork.ratio} / {activeWork.masterName}</p>
                </div>
                <div className="work-card-actions result-action-grid">
                  <button type="button" onClick={() => setExpandedPromptId(expandedPromptId === activeWork.id ? "" : activeWork.id)}>
                    {expandedPromptId === activeWork.id ? "收起提示词" : "查看提示词"}
                  </button>
                  <button type="button" onClick={generateImage} disabled={!canGenerate}>再生成一组</button>
                  <button type="button" onClick={() => toggleFavoriteWork(activeWork)}>
                    {isActiveWorkFavorited ? "取消收藏" : "收藏图片"}
                  </button>
                  <a href={activeWork.imageUrl} download>下载图片</a>
                </div>
                {expandedPromptId === activeWork.id && <pre className="history-prompt">{activeWork.prompt}</pre>}
              </div>
            )}
            <div id="work-history" className="work-history">
              <div className="history-head">
                <div>
                  <h3>作品历史记录</h3>
                  <p>点击缩略图放大，保留最近 60 张作品</p>
                </div>
                <span>{workHistory.length} 张</span>
              </div>

              {workHistory.length > 0 ? (
                <div className="history-list">
                  {workHistory.map((work, index) => (
                    <article className={work.id === activeWork?.id ? "history-card is-active" : "history-card"} key={work.id}>
                      <button type="button" className="history-thumb" onClick={() => openPreview(work)}>
                        <img src={work.imageUrl} alt={`作品历史 ${index + 1}`} />
                      </button>
                      <div className="history-meta">
                        <strong>{work.domainName}</strong>
                        <span>{formatWorkTime(work.createdAt)}</span>
                        <p>{work.lightingName} / {work.shotName}</p>
                      </div>
                      <div className="history-actions">
                        <button type="button" onClick={() => setActiveWorkId(work.id)}>设为当前</button>
                        <button type="button" onClick={() => setExpandedPromptId(expandedPromptId === work.id ? "" : work.id)}>提示词</button>
                        <button type="button" onClick={() => copyPrompt(work.prompt, work.id)}>复制</button>
                        <button type="button" onClick={() => toggleFavoriteWork(work)}>
                          {favoriteWorks.some((item) => item.id === work.id) ? "已收藏" : "收藏"}
                        </button>
                        <a href={work.imageUrl} download>下载</a>
                      </div>
                      {expandedPromptId === work.id && <pre className="history-prompt">{work.prompt}</pre>}
                    </article>
                  ))}
                </div>
              ) : (
                <div className="empty-gallery-state">
                  <strong>还没有生成历史</strong>
                  <p>生成商业摄影图后，作品会自动进入这里，可查看提示词、下载和收藏。</p>
                </div>
              )}
            </div>
          </section>
        </div>
      </section>

      {previewModal && (
        <div className="image-modal" role="dialog" aria-modal="true" onClick={() => setPreviewModal(null)}>
          <div className="image-modal-inner" onClick={(event) => event.stopPropagation()}>
            <div className="image-modal-bar">
              <strong>{previewModal.title}</strong>
              <div>
                <a href={previewModal.imageUrl} download>下载</a>
                <button type="button" onClick={() => setPreviewModal(null)}>关闭</button>
              </div>
            </div>
            <img src={previewModal.imageUrl} alt={previewModal.title} />
            <pre>{previewModal.prompt}</pre>
          </div>
        </div>
      )}

      <section id="favorite-gallery" className="studio-panel factory-panel favorite-gallery-panel">
        <div className="panel-title">
          <div>
            <p className="eyebrow">FAVORITE GALLERY</p>
            <h2>收藏图库</h2>
          </div>
          <span className="priority-pill">{favoriteWorks.length} 张收藏</span>
        </div>

        {favoriteWorks.length > 0 ? (
          <div className="favorite-grid">
            {favoriteWorks.map((work) => (
              <article key={work.id} className="favorite-card">
                <button type="button" onClick={() => openPreview(work)}>
                  <img src={work.imageUrl} alt={work.domainName} />
                </button>
                <div>
                  <strong>{work.domainName}</strong>
                  <p>{work.sceneName} / {work.lightingName}</p>
                </div>
                <button type="button" onClick={() => toggleFavoriteWork(work)}>取消收藏</button>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-gallery-state">
            <strong>还没有收藏图片</strong>
            <p>在生成结果或历史记录里点击“收藏”，优质图片会进入这里。</p>
          </div>
        )}
      </section>
    </main>
  );
}

function orientRatio(base: string, orientation: RatioOrientation) {
  const [a, b] = base.split(":");
  if (!a || !b) return base;
  return orientation === "landscape" ? `${b}:${a}` : `${a}:${b}`;
}

function formatWorkTime(value: string) {
  try {
    return new Intl.DateTimeFormat("zh-CN", {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return "刚刚";
  }
}

function buildFinalPrompt({
  domain,
  scene,
  ratio,
  requirement,
  lighting,
  master,
  camera,
  lens,
  depth,
  shot,
  composition,
  viewAngle,
  cameraRealism,
  sceneReferenceAnalysis,
}: {
  domain: DomainKnowledge;
  scene: string;
  ratio: string;
  requirement: string;
  lighting: LightingPreset;
  master: MasterStyle;
  camera: CameraBody;
  lens: LensPreset;
  depth: ControlPreset;
  shot: ShotPreset;
  composition: ControlPreset;
  viewAngle: ControlPreset;
  cameraRealism: number;
  sceneReferenceAnalysis?: string;
}) {
  const sceneReferenceBlock = sceneReferenceAnalysis
    ? `【场景核心描述】
以下内容只作为环境参考，只允许参考空间、材质、光线、色调和构图感。
禁止复制、描述或保留参考图中的人物、产品主体、品牌、文字、Logo 和具体道具。
${sceneReferenceAnalysis}`
    : `【场景生成依据】
未提供场景参考图。请基于合成要求、算法推荐场景和最终光影策略生成场景。`;

  return `
你是一名专业商业摄影师、广告视觉导演和细分行业产品摄影专家。

请基于上传的产品图，为该产品生成一张完整、真实、可商用的商业摄影场景图。

【场景中心】
${scene}

${sceneReferenceBlock}

【合成要求】
${requirement}

【摄影大师风格中心】
${master.name}：${master.field}
${master.signature}
${master.prompt.join("\n")}

【设备单元】
相机：${camera.name}
${camera.prompt}

焦段：${lens.name}
${lens.prompt}

景深：${depth.name}
${depth.prompt}

景别：${shot.name}
${shot.prompt}

构图：${composition.name}
${composition.prompt}

视角：${viewAngle.name}
${viewAngle.prompt}

【最终光影策略】
${lighting.name}
${lighting.lines.join("\n")}

【原相机真实感系统】
原相机感强度：${cameraRealism}%
降低 AI 味，保留真实镜头瑕疵、自然高光过渡、真实阴影细节、轻微胶片颗粒和可信色彩科学。
避免过度 HDR、过度锐化、塑料质感、假反光、过度磨皮和 CGI 感。

【画幅比例】
${ratio}

【最终要求】
保留产品真实造型、材质、颜色、标签、Logo、结构和比例。
产品必须是画面主体，真实落在空间中，有自然接触阴影。
光影只以“最终光影策略”为准，不混入其他光影方案。
大师风格只作为摄影语言参考，不复制具体作品。
画面适合品牌广告、电商详情页、小红书种草和商业宣传使用。
  `.trim();
}

function inferProductDirection(files: File[], domains: DomainKnowledge[], currentDomainId: string): AutoInference {
  const names = files.map((file) => file.name.toLowerCase()).join(" ");
  const availableIds = new Set(domains.map((item) => item.id));
  const hasCoffeeSignal = /coffee|cafe|mug|latte|americano|espresso|咖啡|马克杯|拿铁|美式|浓缩/.test(names);
  const hasTeaSignal = /tea|teaware|teapot|gaiwan|茶|茶器|茶具|茶杯|盖碗|壶|盏/.test(names);

  let domainId = currentDomainId;
  let source: AutoInference["source"] = "current";
  let confidence = "中";

  if (hasCoffeeSignal && availableIds.has("coffee-cup")) {
    domainId = "coffee-cup";
    source = "filename";
    confidence = "高";
  } else if (hasTeaSignal && availableIds.has("tea-ware")) {
    domainId = "tea-ware";
    source = "filename";
    confidence = "高";
  } else if (!availableIds.has(domainId)) {
    domainId = domains[0]?.id ?? "tea-ware";
    source = "default";
    confidence = "低";
  }

  const domain = domains.find((item) => item.id === domainId) ?? domains[0] ?? DOMAIN_KNOWLEDGE[0];

  if (domain.visualFactory && source !== "filename") {
    source = "visual-factory";
    confidence = domain.visualFactory.sampleCount >= 30 ? "中" : "低";
  }

  const isCoffee = domain.id === "coffee-cup" || /咖啡|coffee|mug|cup/.test(domain.name.toLowerCase());
  const scene = isCoffee ? "咖啡馆桌面" : "新中式茶空间";
  const lightingId = isCoffee ? "transparent-soft" : "song-soft";
  const masterId = isCoffee ? "hamada-hideaki" : "ueda-yoshihiko";
  const goals = isCoffee ? ["material", "mood", "brand"] : ["material", "brand", "oriental"];
  const lighting = LIGHTING_PRESETS.find((item) => item.id === lightingId) ?? LIGHTING_PRESETS[0];
  const master = MASTER_STYLES.find((item) => item.id === masterId) ?? MASTER_STYLES[0];
  const sourceText = source === "filename" ? "文件名关键词" : source === "visual-factory" ? "视觉知识库" : source === "default" ? "默认策略" : "当前上下文";

  return {
    domainId: domain.id,
    domainName: domain.name,
    scene: SCENES.includes(scene) ? scene : SCENES[0],
    ratio: "3:4",
    lightingId: lighting.id,
    lightingName: lighting.name,
    masterId: master.id,
    masterName: master.name,
    goals,
    confidence,
    reason: `依据${sourceText}匹配到 ${domain.name}，自动选择 ${SCENES.includes(scene) ? scene : SCENES[0]}、${lighting.name} 和 ${master.name}。`,
    source,
  };
}

function normalizeCreativeBrief(value: Partial<CreativeBrief> | undefined, domain: DomainKnowledge, scene: string): CreativeBrief {
  const fallback = createFallbackCreativeBrief(domain, scene);
  return {
    productCategory: cleanBriefValue(value?.productCategory, fallback.productCategory),
    audience: cleanBriefValue(value?.audience, fallback.audience),
    usageScene: cleanBriefValue(value?.usageScene, fallback.usageScene),
    environment: cleanBriefValue(value?.environment, fallback.environment),
    sellingPoints: cleanBriefValue(value?.sellingPoints, fallback.sellingPoints),
    sceneConcept: cleanBriefValue(value?.sceneConcept, fallback.sceneConcept),
    promptHints: cleanBriefValue(value?.promptHints, fallback.promptHints),
  };
}

function cleanBriefValue(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function createFallbackCreativeBrief(domain: DomainKnowledge, scene: string): CreativeBrief {
  return {
    productCategory: domain.name,
    audience: domain.id === "coffee-cup" ? "年轻生活方式消费者、小红书内容用户、日常咖啡饮品爱好者" : "东方生活方式品牌用户、茶器收藏与日常茶事人群",
    usageScene: scene,
    environment: domain.sceneRules.slice(0, 4).join(" / ") || "干净克制、主体明确、有真实空间层次",
    sellingPoints: domain.productFocus.slice(0, 6).join(" / "),
    sceneConcept: `围绕${domain.name}建立真实商业摄影场景，场景服务产品卖点，主体明确，材质可信。`,
    promptHints: [...domain.materialRules.slice(0, 4), "真实接触阴影", "品牌广告质感"].join(" / "),
  };
}

function formatBriefRequirement(brief: CreativeBrief) {
  return [
    `产品品类：${brief.productCategory}`,
    `目标人群：${brief.audience}`,
    `使用场景：${brief.usageScene}`,
    `场景环境：${brief.environment}`,
    `产品卖点：${brief.sellingPoints}`,
    `创作场景：${brief.sceneConcept}`,
    `提示词方向：${brief.promptHints}`,
  ].join("\n");
}

function toDomainKnowledge(manifest: DomainManifestItem, file: ImportedDomainFile): DomainKnowledge {
  const summary = file.summary ?? {};
  const name = decodeMojibake(file.name || manifest.name || manifest.slug);

  return {
    id: manifest.slug,
    name,
    version: `表格同步 / ${manifest.sampleCount} 样本`,
    status: "已导入",
    productFocus: cleanList([...(summary.materials ?? []).slice(0, 8), "器型比例", "材质真实", "商业转化"]),
    sceneRules: cleanList([...(summary.scenes ?? []).slice(0, 8)]),
    materialRules: cleanList([...(summary.materials ?? []).slice(0, 8)]),
    negativeRules: ["不要产品变形", "不要材质失真", "不要廉价电商感", "不要杂乱道具", "不要错误文字或 Logo"],
    imported: {
      slug: manifest.slug,
      sourceFile: manifest.sourceFile,
      sampleCount: summary.sampleCount ?? manifest.sampleCount,
      sceneCount: manifest.sceneCount,
      lightingCount: manifest.lightingCount,
      compositionCount: manifest.compositionCount,
      topInsights: cleanList(summary.topInsights ?? []),
      scenes: cleanList(summary.scenes ?? []),
      lighting: cleanList(summary.lighting ?? []),
      composition: cleanList(summary.composition ?? []),
      materials: cleanList(summary.materials ?? []),
      averageScore: summary.averageScore ?? null,
    },
  };
}

function mergeDomains(defaults: DomainKnowledge[], imported: DomainKnowledge[]) {
  const byId = new Map<string, DomainKnowledge>();
  defaults.forEach((item) => byId.set(item.id, item));
  imported.forEach((item) => byId.set(item.id, item));
  return [...byId.values()];
}

function mergeVisualFactorySummary(domains: DomainKnowledge[], summary: VisualFactorySummary) {
  if (!summary?.categories?.length) return domains;

  return domains.map((domain) => {
    const visualFactory = summary.categories.find((category) => matchVisualCategory(domain, category.category));
    if (!visualFactory) return domain;

    return {
      ...domain,
      version: domain.imported ? domain.version : `V1 视觉库 ${visualFactory.sampleCount} 张`,
      status: domain.imported ? domain.status : "视觉库已采集",
      visualFactory,
      materialRules: mergeTextLists(
        domain.materialRules,
        visualFactory.materialHints.map((item) => item.value),
      ),
      sceneRules: mergeTextLists(
        domain.sceneRules,
        visualFactory.promptFragments.map((item) => item.value),
      ),
    };
  });
}

function matchVisualCategory(domain: DomainKnowledge, category: string) {
  const text = `${domain.id} ${domain.name} ${category}`.toLowerCase();
  const decoded = decodeMojibake(text).toLowerCase();

  if (domain.id === "coffee-cup") {
    return /coffee|cup|mug|咖啡|杯/.test(decoded);
  }

  if (domain.id === "tea-ware") {
    return /tea|teaware|茶|盖碗|茶器/.test(decoded);
  }

  return decoded.includes(domain.id.toLowerCase()) || decoded.includes(domain.name.toLowerCase());
}

function mergeTextLists(base: string[], extra: string[]) {
  return cleanList([...base, ...extra]).slice(0, 12);
}

function cleanList(values: string[]) {
  return values
    .map((value) => decodeMojibake(String(value || "").trim()))
    .filter(Boolean)
    .filter((value, index, list) => list.indexOf(value) === index);
}

function decodeMojibake(value: string) {
  if (!/[??????èéê?ìí??D?òó????ùú?üYT?àáa?????èéê?ìí??e?òó????ùú?üyt?鑼跺櫒]/.test(value)) {
    return value;
  }

  try {
    const bytes = Uint8Array.from([...value].map((char) => char.charCodeAt(0) & 0xff));
    const decoded = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
    return decoded.includes("?") ? value : decoded;
  } catch {
    return value;
  }
}

function openProductCacheDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(PRODUCT_CACHE_DB, 1);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PRODUCT_CACHE_STORE)) {
        db.createObjectStore(PRODUCT_CACHE_STORE);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readCachedProductSession(): Promise<CachedProductSession | null> {
  if (typeof indexedDB === "undefined") return null;
  const db = await openProductCacheDb();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(PRODUCT_CACHE_STORE, "readonly");
    const request = transaction.objectStore(PRODUCT_CACHE_STORE).get(PRODUCT_CACHE_KEY);

    request.onsuccess = () => resolve((request.result as CachedProductSession | undefined) ?? null);
    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => db.close();
    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

async function writeCachedProductSession(files: File[]) {
  if (typeof indexedDB === "undefined") return;
  const db = await openProductCacheDb();
  const payload: CachedProductSession = {
    savedAt: Date.now(),
    files: files.map((file) => ({
      name: file.name,
      type: file.type,
      lastModified: file.lastModified,
      blob: file,
    })),
  };

  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(PRODUCT_CACHE_STORE, "readwrite");
    const request = transaction.objectStore(PRODUCT_CACHE_STORE).put(payload, PRODUCT_CACHE_KEY);

    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => {
      db.close();
      resolve();
    };
    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

async function clearCachedProductSession() {
  if (typeof indexedDB === "undefined") return;
  const db = await openProductCacheDb();

  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(PRODUCT_CACHE_STORE, "readwrite");
    const request = transaction.objectStore(PRODUCT_CACHE_STORE).delete(PRODUCT_CACHE_KEY);

    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => {
      db.close();
      resolve();
    };
    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  });
}


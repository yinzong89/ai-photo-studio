"use client";

import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { useRouter } from "next/navigation";

type Metric = {
  label: string;
  value: number;
  note: string;
};

type PhotoMetrics = {
  exposure: Metric;
  contrast: Metric;
  warmth: Metric;
  clarity: Metric;
  score: number;
};

type StylePreset = {
  id: string;
  name: string;
  tag: string;
  category: PhotoCategory;
  isMaster?: boolean;
  reason: string;
  swatch: string;
  settings: {
    brightness: number;
    contrast: number;
    saturation: number;
    warmth: number;
    fade: number;
    vignette: number;
  };
};

type PhotoCategory = "portrait" | "daily" | "travel" | "food" | "kids";

type SocialSizeId = "original" | "xhs43" | "xhs45" | "square" | "story" | "wide";

type PhotoItem = {
  id: string;
  name: string;
  file: File;
  sourceImage: string;
  metrics: PhotoMetrics;
};

type WorkItem = {
  id: string;
  original: string;
  result: string;
  photoName: string;
  metrics: PhotoMetrics;
  source: "ai" | "local";
  error?: string;
};

type PhotoLabWork = {
  items: WorkItem[];
  style: StylePreset;
  category?: { id: PhotoCategory; name: string; desc: string };
  socialSize: (typeof SOCIAL_SIZES)[number];
  strength: number;
  createdAt: string;
};

const PHOTO_CATEGORIES: Array<{ id: PhotoCategory; name: string; desc: string }> = [
  { id: "portrait", name: "人像美照", desc: "头像、自拍、穿搭、约拍" },
  { id: "daily", name: "日常生活", desc: "咖啡馆、街拍、家居、聚会" },
  { id: "travel", name: "风景旅行", desc: "城市、海边、山野、夜景" },
  { id: "food", name: "美食记录", desc: "探店、餐桌、甜品、饮品" },
  { id: "kids", name: "孩童家庭", desc: "亲子、成长、自然瞬间" },
];

const SOCIAL_SIZES: Array<{ id: SocialSizeId; name: string; desc: string; ratio: string }> = [
  { id: "xhs43", name: "小红书 3:4", desc: "图文笔记通用", ratio: "3:4" },
  { id: "xhs45", name: "小红书 4:5", desc: "封面和信息流", ratio: "4:5" },
  { id: "square", name: "朋友圈 1:1", desc: "头像和九宫格", ratio: "1:1" },
  { id: "story", name: "竖屏 9:16", desc: "短视频封面", ratio: "9:16" },
  { id: "wide", name: "横版 16:9", desc: "旅行和封面", ratio: "16:9" },
  { id: "original", name: "保留原比例", desc: "仅做修图", ratio: "原图" },
];

const STYLE_PRESETS: StylePreset[] = [
  {
    id: "clean-social",
    name: "清透社交脸",
    tag: "人像首选",
    category: "portrait",
    reason: "提亮面部和肤色，保留真实五官，适合朋友圈、小红书和头像。",
    swatch: "linear-gradient(90deg, #efffff, #80e1d1, #7aa7ff)",
    settings: { brightness: 18, contrast: 8, saturation: 10, warmth: 4, fade: 0, vignette: 6 },
  },
  {
    id: "soft-portrait",
    name: "温柔奶油人像",
    tag: "显气色",
    category: "portrait",
    reason: "降低锐利感，肤色更柔和，适合自拍、约拍和日常半身照。",
    swatch: "linear-gradient(90deg, #fff7ed, #ffd6c0, #b7d7cf)",
    settings: { brightness: 14, contrast: -6, saturation: 8, warmth: 12, fade: 8, vignette: 4 },
  },
  {
    id: "outfit-editorial",
    name: "穿搭杂志感",
    tag: "高级感",
    category: "portrait",
    reason: "提升轮廓和衣物质感，画面更利落，适合穿搭、街拍和质感头像。",
    swatch: "linear-gradient(90deg, #1f2937, #9ca3af, #f8fafc)",
    settings: { brightness: 8, contrast: 18, saturation: -4, warmth: 3, fade: 0, vignette: 12 },
  },
  {
    id: "film-cafe",
    name: "胶片咖啡馆",
    tag: "氛围感",
    category: "daily",
    reason: "压一点高光，增加暖色和柔和层次，适合咖啡馆、旅行和生活方式照片。",
    swatch: "linear-gradient(90deg, #302922, #b88245, #f2c7a4)",
    settings: { brightness: 8, contrast: -4, saturation: 8, warmth: 18, fade: 8, vignette: 14 },
  },
  {
    id: "home-diary",
    name: "生活日记",
    tag: "真实自然",
    category: "daily",
    reason: "让室内、家居和聚会照片更干净，保留生活感，不会过度修饰。",
    swatch: "linear-gradient(90deg, #f7f3ea, #d5c6ac, #7e8f7a)",
    settings: { brightness: 10, contrast: 2, saturation: 6, warmth: 8, fade: 5, vignette: 6 },
  },
  {
    id: "street-snap",
    name: "城市街拍",
    tag: "利落",
    category: "daily",
    reason: "增强街道、穿搭和环境层次，适合通勤、逛街、城市随拍。",
    swatch: "linear-gradient(90deg, #111827, #64748b, #f59e0b)",
    settings: { brightness: 4, contrast: 16, saturation: 4, warmth: -2, fade: 0, vignette: 16 },
  },
  {
    id: "city-night",
    name: "城市夜感",
    tag: "夜景",
    category: "travel",
    reason: "增强暗部层次和灯光质感，适合夜景、酒吧、街拍和室内灯光。",
    swatch: "linear-gradient(90deg, #101827, #2855d9, #ef6a52)",
    settings: { brightness: -4, contrast: 18, saturation: 12, warmth: -8, fade: 0, vignette: 22 },
  },
  {
    id: "travel-bright",
    name: "旅行晴日",
    tag: "明亮",
    category: "travel",
    reason: "提升天空、海边和城市旅行照片的通透感，让风景更干净耐看。",
    swatch: "linear-gradient(90deg, #dbeafe, #38bdf8, #fef3c7)",
    settings: { brightness: 16, contrast: 8, saturation: 14, warmth: 2, fade: 0, vignette: 2 },
  },
  {
    id: "nature-mist",
    name: "自然雾感",
    tag: "松弛",
    category: "travel",
    reason: "适合山野、公园、海边和阴天照片，画面更柔和、有呼吸感。",
    swatch: "linear-gradient(90deg, #e5e7eb, #9cae9a, #50634f)",
    settings: { brightness: 8, contrast: -10, saturation: 6, warmth: -2, fade: 12, vignette: 8 },
  },
  {
    id: "food-clean",
    name: "美食清亮",
    tag: "探店",
    category: "food",
    reason: "增强食物色泽和桌面干净度，适合餐厅、甜品、饮品分享。",
    swatch: "linear-gradient(90deg, #fff7ed, #fb923c, #84cc16)",
    settings: { brightness: 14, contrast: 10, saturation: 18, warmth: 8, fade: 0, vignette: 4 },
  },
  {
    id: "table-warm",
    name: "餐桌暖调",
    tag: "治愈",
    category: "food",
    reason: "让晚餐、咖啡和烘焙照片更温暖，适合生活记录和探店笔记。",
    swatch: "linear-gradient(90deg, #3f2a1d, #d97706, #fde68a)",
    settings: { brightness: 8, contrast: 6, saturation: 12, warmth: 18, fade: 4, vignette: 10 },
  },
  {
    id: "kids-sunshine",
    name: "孩童阳光感",
    tag: "亲子",
    category: "kids",
    reason: "保留孩子自然肤色和活力，适合户外、亲子、成长记录。",
    swatch: "linear-gradient(90deg, #fef9c3, #fdba74, #93c5fd)",
    settings: { brightness: 16, contrast: 4, saturation: 10, warmth: 10, fade: 2, vignette: 2 },
  },
  {
    id: "kids-soft-home",
    name: "家庭柔光",
    tag: "温暖",
    category: "kids",
    reason: "降低室内杂乱和强对比，让家庭照片更柔和、更适合长期保存。",
    swatch: "linear-gradient(90deg, #fff1f2, #fecdd3, #bae6fd)",
    settings: { brightness: 12, contrast: -4, saturation: 6, warmth: 8, fade: 7, vignette: 4 },
  },
  {
    id: "ueda-tone",
    name: "上田调",
    tag: "大师影调",
    category: "portrait",
    isMaster: true,
    reason: "克制、安静、自然光感，适合高级头像、东方生活方式、人像与器物同框照片。",
    swatch: "linear-gradient(90deg, #111311, #7e8377, #f4efe2)",
    settings: { brightness: 4, contrast: -2, saturation: -8, warmth: 4, fade: 10, vignette: 12 },
  },
  {
    id: "hamada-tone",
    name: "滨田英明调",
    tag: "大师影调",
    category: "daily",
    isMaster: true,
    reason: "明亮、轻盈、自然日常感，适合亲友、旅行、咖啡馆、生活碎片。",
    swatch: "linear-gradient(90deg, #f8fafc, #b6d8e8, #f6d6a8)",
    settings: { brightness: 18, contrast: -8, saturation: 4, warmth: 6, fade: 12, vignette: 0 },
  },
  {
    id: "kawauchi-tone",
    name: "川内伦子调",
    tag: "大师影调",
    category: "daily",
    isMaster: true,
    reason: "柔光、诗意、轻微过曝，适合花、孩童、窗边、旅行中的细节记录。",
    swatch: "linear-gradient(90deg, #fff7fb, #dbeafe, #fafaf9)",
    settings: { brightness: 22, contrast: -14, saturation: -2, warmth: -2, fade: 16, vignette: 0 },
  },
  {
    id: "chenman-tone",
    name: "陈漫时尚调",
    tag: "大师影调",
    category: "portrait",
    isMaster: true,
    reason: "更强商业完成度和面部立体感，适合自拍精修、妆容、穿搭封面。",
    swatch: "linear-gradient(90deg, #0f172a, #db2777, #f8fafc)",
    settings: { brightness: 8, contrast: 22, saturation: 10, warmth: 2, fade: 0, vignette: 14 },
  },
  {
    id: "lee-tone",
    name: "李屏宾电影调",
    tag: "大师影调",
    category: "travel",
    isMaster: true,
    reason: "自然光、电影感、含蓄叙事，适合旅行、街道、室内窗光和情绪人像。",
    swatch: "linear-gradient(90deg, #172019, #5f6f52, #c9a66b)",
    settings: { brightness: 2, contrast: 10, saturation: -6, warmth: 10, fade: 6, vignette: 18 },
  },
  {
    id: "caoyu-tone",
    name: "曹郁暗调",
    tag: "大师影调",
    category: "portrait",
    isMaster: true,
    reason: "厚重、暗部层次、空间纵深，适合夜景人像、室内灯光、情绪大片。",
    swatch: "linear-gradient(90deg, #080a0c, #3f4a4a, #b8875b)",
    settings: { brightness: -8, contrast: 24, saturation: -4, warmth: 8, fade: 0, vignette: 26 },
  },
  {
    id: "moriyama-bw",
    name: "森山街拍黑白",
    tag: "大师影调",
    category: "daily",
    isMaster: true,
    reason: "高反差黑白、颗粒街拍感，适合城市、影子、街头和个性头像。",
    swatch: "linear-gradient(90deg, #050505, #777, #f5f5f5)",
    settings: { brightness: -2, contrast: 34, saturation: -100, warmth: 0, fade: 0, vignette: 20 },
  },
  {
    id: "premium-portrait",
    name: "高级人像",
    tag: "质感",
    category: "portrait",
    reason: "让画面更干净克制，提升对比和边缘质感，适合穿搭和质感头像。",
    swatch: "linear-gradient(90deg, #111111, #737373, #f5f5f4)",
    settings: { brightness: 10, contrast: 14, saturation: -2, warmth: 8, fade: 2, vignette: 10 },
  },
];

const WORK_STORAGE_KEY = "photo-lab-latest-work";

export default function Home() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [activePhotoId, setActivePhotoId] = useState("");
  const [photoCategory, setPhotoCategory] = useState<PhotoCategory>("portrait");
  const [selectedStyleId, setSelectedStyleId] = useState(STYLE_PRESETS[0].id);
  const [editStrength, setEditStrength] = useState(72);
  const [socialSizeId, setSocialSizeId] = useState<SocialSizeId>("xhs43");
  const [status, setStatus] = useState("等待上传照片");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");

  const selectedStyle = useMemo(
    () => STYLE_PRESETS.find((style) => style.id === selectedStyleId) ?? STYLE_PRESETS[0],
    [selectedStyleId],
  );

  const visibleStyles = useMemo(() => {
    const primary = STYLE_PRESETS.filter((style) => style.category === photoCategory);
    const portraitExtras = photoCategory === "portrait" ? [] : STYLE_PRESETS.filter((style) => style.category === "portrait").slice(0, 2);
    const masterLooks = STYLE_PRESETS.filter((style) => style.isMaster && style.category !== photoCategory);
    return [...primary, ...portraitExtras, ...masterLooks];
  }, [photoCategory]);

  const activePhoto = useMemo(
    () => photos.find((photo) => photo.id === activePhotoId) ?? photos[0] ?? null,
    [activePhotoId, photos],
  );
  const metrics = activePhoto?.metrics ?? null;
  const sourceImage = activePhoto?.sourceImage ?? "";
  const selectedSocialSize = SOCIAL_SIZES.find((item) => item.id === socialSizeId) ?? SOCIAL_SIZES[0];

  async function handleFiles(fileList: FileList | File[]) {
    const imageFiles = Array.from(fileList).filter((file) => file.type.startsWith("image/")).slice(0, 12);
    if (!imageFiles.length) {
      setError("请上传 JPG、PNG 或 WebP 图片。");
      return;
    }

    setError("");
    setStatus(`正在读取 ${imageFiles.length} 张照片`);

    const nextPhotos: PhotoItem[] = [];
    for (const file of imageFiles) {
      const rawDataUrl = await readFileAsDataUrl(file);
      const image = await loadImage(rawDataUrl);
      const prepared = await resizeToDataUrl(image, 1800);
      const preparedImage = await loadImage(prepared);
      nextPhotos.push({
        id: `${Date.now()}-${file.name}-${nextPhotos.length}`,
        name: file.name,
        file,
        sourceImage: prepared,
        metrics: analyzeImage(preparedImage),
      });
    }

    setPhotos(nextPhotos);
    setActivePhotoId(nextPhotos[0]?.id ?? "");
    setSelectedStyleId(recommendStyle(nextPhotos[0].metrics, photoCategory));
    setStatus(`已完成 ${nextPhotos.length} 张照片体检和风格推荐`);
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const files = event.target.files;
    if (files?.length) void handleFiles(files);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const files = event.dataTransfer.files;
    if (files?.length) void handleFiles(files);
  }

  async function generateResult() {
    if (!photos.length) {
      setError("请先上传照片。");
      return;
    }

    setIsProcessing(true);
    setStatus(`正在批量出片 0/${photos.length}`);
    setError("");

    try {
      const results: WorkItem[] = [];

      for (let index = 0; index < photos.length; index += 1) {
        const photo = photos[index];
        setStatus(`正在批量出片 ${index + 1}/${photos.length}`);
        results.push(await retouchPhoto(photo));
      }

      const work: PhotoLabWork = {
        items: results,
        style: selectedStyle,
        category: PHOTO_CATEGORIES.find((item) => item.id === photoCategory),
        socialSize: selectedSocialSize,
        strength: editStrength,
        createdAt: new Date().toISOString(),
      };

      sessionStorage.setItem(WORK_STORAGE_KEY, JSON.stringify(work));
      router.push("/photo-lab/result");
    } catch (err) {
      console.error(err);
      setError("出片失败，请换一张照片再试。");
      setStatus("处理失败");
      setIsProcessing(false);
    }
  }

  async function retouchPhoto(photo: PhotoItem): Promise<WorkItem> {
    try {
      const formData = new FormData();
      formData.append("image", photo.file);
      formData.append("styleName", selectedStyle.name);
      formData.append("styleReason", selectedStyle.reason);
      formData.append("categoryName", PHOTO_CATEGORIES.find((item) => item.id === photoCategory)?.name ?? "人像美照");
      formData.append("strength", String(editStrength));
      formData.append("socialSize", socialSizeId);

      const res = await fetch("/api/photo-retouch", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok || !data.success || !data.image) {
        throw new Error(data?.error || "AI 修图失败");
      }

      return {
        id: photo.id,
        original: photo.sourceImage,
        result: data.image,
        photoName: photo.name,
        metrics: photo.metrics,
        source: "ai",
      };
    } catch (error) {
      const image = await loadImage(photo.sourceImage);
      const resultImage = await renderEditedImage(image, selectedStyle.settings, editStrength / 100);
      return {
        id: photo.id,
        original: photo.sourceImage,
        result: resultImage,
        photoName: photo.name,
        metrics: photo.metrics,
        source: "local",
        error: error instanceof Error ? error.message : "AI 修图接口失败，已使用本地滤镜兜底",
      };
    }
  }

  const flowSteps = ["上传照片", "选择用途", "AI照片体检", "风格推荐", "一键出片", "前后对比"];

  return (
    <main className="lab-shell">
      <section className="lab-hero">
        <div className="hero-top">
          <div className="brand-lockup">
            <div className="brand-mark">P</div>
            <div>
              <p className="eyebrow">PHOTO LAB</p>
              <h1>照片研究所</h1>
            </div>
          </div>
          <div className="time-pill">上传到下载不超过 60 秒</div>
        </div>

        <p className="hero-text">为普通用户的日常社交美照定制：以人像为核心，同时覆盖生活、旅行风景、美食探店和孩童家庭记录。上传后自动体检、推荐风格、快速出片。</p>

        <div className="flow-rail" aria-label="产品流程">
          {flowSteps.map((step, index) => (
            <span key={step} className={`flow-step ${index <= (sourceImage ? 2 : 0) ? "is-active" : ""}`}>
              {step}
            </span>
          ))}
        </div>
      </section>

      <section className="lab-grid">
        <section className="upload-card">
          <div
            className={`drop-zone ${isDragging ? "is-dragging" : ""}`}
            onClick={() => inputRef.current?.click()}
            onDragEnter={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            role="button"
            tabIndex={0}
          >
            <input ref={inputRef} type="file" accept="image/*" multiple onChange={handleInputChange} />
            <div className="upload-plus">+</div>
            <strong>上传或拖入照片</strong>
            <span>支持批量，最多 12 张 JPG、PNG、WebP</span>
          </div>

          <div className={`photo-preview ${sourceImage ? "" : "is-empty"}`}>
            {sourceImage ? <img src={sourceImage} alt="上传照片预览" /> : <span>照片预览</span>}
          </div>

          {photos.length > 0 && (
            <div className="batch-strip">
              {photos.map((photo) => (
                <button
                  type="button"
                  key={photo.id}
                  className={photo.id === activePhoto?.id ? "is-selected" : ""}
                  onClick={() => setActivePhotoId(photo.id)}
                >
                  <img src={photo.sourceImage} alt={photo.name} />
                  <span>{photo.name}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="control-card">
          <div className="section-head">
            <div>
              <p className="eyebrow">PHOTO TYPE</p>
              <h2>这张照片主要想优化什么？</h2>
            </div>
            <strong className="score-pill">{PHOTO_CATEGORIES.find((item) => item.id === photoCategory)?.name}</strong>
          </div>

          <div className="category-grid">
            {PHOTO_CATEGORIES.map((category) => (
              <button
                type="button"
                key={category.id}
                className={category.id === photoCategory ? "category-card is-selected" : "category-card"}
                onClick={() => {
                  setPhotoCategory(category.id);
                  if (metrics) setSelectedStyleId(recommendStyle(metrics, category.id));
                }}
              >
                <strong>{category.name}</strong>
                <span>{category.desc}</span>
              </button>
            ))}
          </div>

          <div className="section-head">
            <div>
              <p className="eyebrow">SOCIAL SIZE</p>
              <h2>选择社媒尺寸</h2>
            </div>
            <strong className="score-pill">{selectedSocialSize.ratio}</strong>
          </div>

          <div className="size-grid">
            {SOCIAL_SIZES.map((size) => (
              <button
                type="button"
                key={size.id}
                className={size.id === socialSizeId ? "size-card is-selected" : "size-card"}
                onClick={() => setSocialSizeId(size.id)}
              >
                <strong>{size.name}</strong>
                <span>{size.desc}</span>
                <small>{size.ratio}</small>
              </button>
            ))}
          </div>

          <div className="section-head">
            <div>
              <p className="eyebrow">DIAGNOSIS</p>
              <h2>AI照片体检</h2>
            </div>
            <strong className="score-pill">{metrics ? `${metrics.score} 分` : "待检测"}</strong>
          </div>

          <div className="metric-grid">
            <MetricCard title="曝光" metric={metrics?.exposure} />
            <MetricCard title="对比" metric={metrics?.contrast} />
            <MetricCard title="色温" metric={metrics?.warmth} />
            <MetricCard title="清晰感" metric={metrics?.clarity} />
          </div>

          <div className="style-head">
            <div>
              <p className="eyebrow">STYLE</p>
              <h2>小红书热门风格与大师影调</h2>
            </div>
            <button
              type="button"
              className="secondary-btn"
              onClick={() => metrics && setSelectedStyleId(recommendStyle(metrics, photoCategory))}
              disabled={!metrics}
            >
              重新推荐
            </button>
          </div>

          <div className="style-grid">
            {visibleStyles.map((style) => (
              <button
                type="button"
                key={style.id}
                className={`style-card ${style.id === selectedStyleId ? "is-selected" : ""} ${style.isMaster ? "is-master" : ""}`}
                onClick={() => setSelectedStyleId(style.id)}
              >
                <span className="style-swatch" style={{ background: style.swatch }} />
                <span className="style-tag">{style.tag}</span>
                <strong>{style.name}</strong>
                <span>{style.reason}</span>
              </button>
            ))}
          </div>

          <label className="strength-slider">
            <div>
              <span>后期强度</span>
              <strong>{editStrength}%</strong>
            </div>
            <input
              type="range"
              min="35"
              max="100"
              value={editStrength}
              onChange={(event) => setEditStrength(Number(event.target.value))}
            />
          </label>

          <div className="action-bar">
            <button type="button" className="primary-btn" onClick={generateResult} disabled={!photos.length || isProcessing}>
              {isProcessing ? "正在出片" : photos.length > 1 ? `批量出片 ${photos.length} 张` : "一键出片"}
            </button>
            <p>{error || status}</p>
          </div>
        </section>
      </section>
    </main>
  );
}

function MetricCard({ title, metric }: { title: string; metric?: Metric }) {
  return (
    <div className="metric-card">
      <span>{title}</span>
      <strong>{metric?.label ?? "待检测"}</strong>
      <small>{metric?.note ?? "上传后自动分析"}</small>
    </div>
  );
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

function resizeToDataUrl(image: HTMLImageElement, maxSide: number) {
  const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not supported.");
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.92);
}

function analyzeImage(image: HTMLImageElement): PhotoMetrics {
  const canvas = document.createElement("canvas");
  const width = 260;
  const height = Math.max(1, Math.round((image.naturalHeight / image.naturalWidth) * width));
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas is not supported.");
  ctx.drawImage(image, 0, 0, width, height);

  const pixels = ctx.getImageData(0, 0, width, height).data;
  const luminances: number[] = [];
  let luminanceSum = 0;
  let warmthSum = 0;

  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    luminanceSum += luminance;
    warmthSum += r - b;
    luminances.push(luminance);
  }

  const average = luminanceSum / luminances.length;
  const variance = luminances.reduce((sum, value) => sum + (value - average) ** 2, 0) / luminances.length;
  const contrast = Math.sqrt(variance);
  const warmth = warmthSum / luminances.length;
  const clarity = Math.min(100, Math.round(contrast * 1.35));
  const score = Math.round(
    100 -
      Math.min(26, Math.abs(average - 136) / 3) -
      Math.min(18, Math.abs(contrast - 52) / 2) -
      Math.min(14, Math.abs(warmth - 4) / 2.5),
  );

  return {
    exposure: {
      value: average,
      label: average < 88 ? "偏暗" : average > 185 ? "偏亮" : "正常",
      note: average < 88 ? "建议提亮主体" : average > 185 ? "建议压住高光" : "明暗比较健康",
    },
    contrast: {
      value: contrast,
      label: contrast < 38 ? "偏平" : contrast > 74 ? "较强" : "自然",
      note: contrast < 38 ? "需要增加层次" : contrast > 74 ? "注意暗部细节" : "层次比较舒服",
    },
    warmth: {
      value: warmth,
      label: warmth < -8 ? "偏冷" : warmth > 18 ? "偏暖" : "自然",
      note: warmth < -8 ? "适合加一点暖色" : warmth > 18 ? "适合降低橙黄" : "色温比较稳定",
    },
    clarity: {
      value: clarity,
      label: clarity < 42 ? "柔和" : clarity > 78 ? "锐利" : "清晰",
      note: clarity < 42 ? "适合轻微增强" : clarity > 78 ? "避免过度锐化" : "细节表现自然",
    },
    score: Math.max(58, Math.min(96, score)),
  };
}

function recommendStyle(metrics: PhotoMetrics, category: PhotoCategory) {
  if (category === "portrait") {
    if (metrics.warmth.value > 18 && metrics.contrast.value > 58) return "chenman-tone";
    if (metrics.exposure.value < 86) return "caoyu-tone";
    if (metrics.contrast.value < 46 && metrics.warmth.value < 12) return "ueda-tone";
    if (metrics.contrast.value < 42) return "soft-portrait";
    if (metrics.exposure.value < 95) return "clean-social";
    return "premium-portrait";
  }

  if (category === "daily") {
    if (metrics.exposure.value > 170 && metrics.contrast.value < 48) return "kawauchi-tone";
    if (metrics.contrast.value < 44) return "hamada-tone";
    if (metrics.contrast.value > 78) return "moriyama-bw";
    if (metrics.warmth.value > 18) return "home-diary";
    if (metrics.contrast.value > 70) return "street-snap";
    return "film-cafe";
  }

  if (category === "travel") {
    if (metrics.exposure.value < 92 && metrics.contrast.value > 56) return "lee-tone";
    if (metrics.exposure.value < 92 || metrics.contrast.value > 70) return "city-night";
    if (metrics.contrast.value < 42) return "nature-mist";
    return "travel-bright";
  }

  if (category === "food") {
    if (metrics.contrast.value < 44) return "hamada-tone";
    if (metrics.warmth.value > 18) return "table-warm";
    return "food-clean";
  }

  if (metrics.exposure.value > 165) return "kawauchi-tone";
  if (metrics.contrast.value < 46) return "hamada-tone";
  if (metrics.contrast.value > 70) return "kids-soft-home";
  return "kids-sunshine";
}

function renderEditedImage(
  image: HTMLImageElement,
  settings: StylePreset["settings"],
  strength: number,
) {
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas is not supported.");
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  applyLook(ctx, canvas.width, canvas.height, settings, strength);
  return canvas.toDataURL("image/jpeg", 0.94);
}

function applyLook(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  settings: StylePreset["settings"],
  strength: number,
) {
  const frame = ctx.getImageData(0, 0, width, height);
  const data = frame.data;
  const brightness = settings.brightness * strength;
  const contrast = 1 + (settings.contrast * strength) / 100;
  const saturation = 1 + (settings.saturation * strength) / 100;
  const warmth = settings.warmth * strength;
  const fade = settings.fade * strength;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i] + brightness + warmth;
    let g = data[i + 1] + brightness + warmth * 0.18;
    let b = data[i + 2] + brightness - warmth;

    r = (r - 128) * contrast + 128;
    g = (g - 128) * contrast + 128;
    b = (b - 128) * contrast + 128;

    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    data[i] = clamp(gray + (r - gray) * saturation + fade);
    data[i + 1] = clamp(gray + (g - gray) * saturation + fade);
    data[i + 2] = clamp(gray + (b - gray) * saturation + fade);
  }

  ctx.putImageData(frame, 0, 0);
  drawVignette(ctx, width, height, settings.vignette * strength);
}

function drawVignette(ctx: CanvasRenderingContext2D, width: number, height: number, amount: number) {
  if (amount <= 0) return;
  const gradient = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.18,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.68,
  );
  gradient.addColorStop(0, "rgba(0,0,0,0)");
  gradient.addColorStop(1, `rgba(0,0,0,${Math.min(0.42, amount / 100)})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

function clamp(value: number) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

"use client";

import { useEffect, useMemo, useState } from "react";

type Nav = "compose" | "scenes" | "products" | "history" | "favorites" | "workspace";
type SceneAsset = { id:string; name:string; dataUrl:string; hasReverse:boolean; analysis:string; prompt:string; createdAt:number };
type ProductAsset = { id:string; name:string; dataUrl:string; createdAt:number };
type ResultAsset = { id:string; image:string; sceneName:string; productName:string; prompt:string; createdAt:number };
type PhotographerStyle = { id:string; group:string; name:string; sub:string; prompt:string };

const SCENE_KEY = "ai_shoot_v65_scene_assets";
const PRODUCT_KEY = "ai_shoot_v65_product_assets";
const HISTORY_KEY = "ai_shoot_v65_history_assets";
const FAVORITE_KEY = "ai_shoot_v65_favorite_assets";

const sizePresets = [
  { id:"xhs", name:"小红书封面", ratio:"3:4", arkSize:"960x1280", desc:"1080×1440" },
  { id:"square", name:"电商主图", ratio:"1:1", arkSize:"1024x1024", desc:"1200×1200" },
  { id:"poster", name:"广告海报", ratio:"4:5", arkSize:"1024x1280", desc:"1080×1350" },
  { id:"vertical", name:"抖音竖版", ratio:"9:16", arkSize:"720x1280", desc:"1080×1920" },
  { id:"banner", name:"横版Banner", ratio:"16:9", arkSize:"1280x720", desc:"1920×1080" },
  { id:"wechat", name:"公众号封面", ratio:"2.35:1", arkSize:"1280x720", desc:"900×383" },
];

const photographerStyles: PhotographerStyle[] = [
  { id:"daido_moriyama", group:"日系清新", name:"森山大道", sub:"高反差街头、粗粝颗粒、瞬间感", prompt:"Daido Moriyama inspired visual language, high contrast, raw street texture, strong grain, spontaneous framing, dramatic black and white sensitivity adapted into commercial product photography" },
  { id:"hiroshi_sugimoto", group:"日系清新", name:"杉本博司", sub:"极简静默、时间感、冷静留白", prompt:"Hiroshi Sugimoto inspired minimal stillness, long-time atmosphere, quiet negative space, restrained tonal control, meditative commercial still life photography" },
  { id:"nobuyoshi_araki", group:"日系清新", name:"荒木经惟", sub:"强烈情绪、日常私密、张力构图", prompt:"Nobuyoshi Araki inspired intimate daily mood, emotional tension, direct flash feeling, bold composition, personal documentary atmosphere adapted for product scene" },
  { id:"kishin_shinoyama", group:"日系清新", name:"筱山纪信", sub:"商业肖像感、明快构图、杂志气质", prompt:"Kishin Shinoyama inspired commercial editorial photography, clear subject focus, polished magazine composition, confident lighting, refined Japanese advertising style" },
  { id:"yoshihiko_ueda", group:"日系清新", name:"上田义彦", sub:"自然光、安静诗意、克制高级", prompt:"Yoshihiko Ueda inspired photography, quiet natural light, poetic stillness, refined Japanese commercial aesthetic, soft shadows, calm premium atmosphere" },
  { id:"hideaki_hamada", group:"日系清新", name:"滨田英明", sub:"柔和日光、生活方式、温暖干净", prompt:"Hideaki Hamada inspired photography, bright natural daylight, gentle lifestyle mood, clean warm everyday atmosphere, soft color palette, airy composition" },
  { id:"rinko_kawauchi", group:"日系清新", name:"川内伦子", sub:"细腻微光、梦感柔焦、诗性细节", prompt:"Rinko Kawauchi inspired photography, delicate light, poetic softness, dreamy atmosphere, subtle color, quiet emotional details, gentle commercial still life" },
  { id:"ryoji_akiyama", group:"日系清新", name:"秋山亮二", sub:"温柔纪实、日常家庭感、自然表情", prompt:"Ryoji Akiyama inspired gentle documentary photography, warm daily realism, natural humanistic atmosphere, soft light, sincere lifestyle commercial scene" },
  { id:"masao_yamamoto", group:"日系清新", name:"山本昌南", sub:"小尺幅诗意、低饱和、静物禅意", prompt:"Masao Yamamoto inspired poetic small-scale photography, muted tone, quiet minimal object, tactile texture, meditative still life atmosphere" },

  { id:"henri_cartier_bresson", group:"纪实人文", name:"亨利·卡蒂埃-布列松", sub:"决定性瞬间、几何构图、人文秩序", prompt:"Henri Cartier-Bresson inspired documentary photography, decisive moment, strong geometry, natural composition, humanistic realism adapted for product scene" },
  { id:"robert_capa", group:"纪实人文", name:"罗伯特·卡帕", sub:"现场感、粗粝真实、强叙事", prompt:"Robert Capa inspired documentary realism, raw atmosphere, close perspective, strong narrative feeling, authentic commercial photography scene" },
  { id:"marc_riboud", group:"纪实人文", name:"马克·吕布", sub:"优雅纪实、东方观察、温和秩序", prompt:"Marc Riboud inspired elegant documentary photography, gentle humanistic observation, balanced composition, quiet cultural atmosphere" },
  { id:"bruce_davidson", group:"纪实人文", name:"布鲁斯·戴维森", sub:"社会纪实、环境关系、真实质地", prompt:"Bruce Davidson inspired social documentary photography, environmental storytelling, realistic texture, sincere atmosphere, natural light" },
  { id:"eugene_smith", group:"纪实人文", name:"尤金·史密斯", sub:"深沉影调、故事组照、情绪光线", prompt:"W. Eugene Smith inspired documentary photography, deep tonal range, emotional chiaroscuro, narrative lighting, intense humanistic atmosphere" },
  { id:"vivian_maier", group:"纪实人文", name:"薇薇安·迈尔", sub:"街头观察、自然反射、日常诗意", prompt:"Vivian Maier inspired street documentary photography, candid observation, subtle reflection, everyday poetry, natural urban light" },

  { id:"mark_lee_ping_bing", group:"电影光影", name:"李屏宾", sub:"东方柔光、流动空气、诗性电影感", prompt:"Mark Lee Ping-bing inspired cinematography, soft oriental light, flowing atmosphere, poetic visual rhythm, warm natural shadow, cinematic product photography" },
  { id:"cao_yu", group:"电影光影", name:"曹郁", sub:"东方影像、厚重色彩、情绪空间", prompt:"Cao Yu inspired cinematography, rich Chinese visual atmosphere, emotional spatial lighting, layered shadows, refined cinematic commercial image" },
  { id:"janusz_kaminski", group:"电影光影", name:"雅努什·卡明斯基", sub:"逆光、雾感、高光爆发、戏剧性", prompt:"Janusz Kaminski inspired cinematography, dramatic backlight, atmospheric haze, glowing highlights, strong emotional cinematic lighting" },
  { id:"vittorio_storaro", group:"电影光影", name:"维托里奥·斯托拉罗", sub:"色彩象征、强烈明暗、古典戏剧", prompt:"Vittorio Storaro inspired cinematography, symbolic color palette, strong chiaroscuro, classical dramatic lighting, artful commercial atmosphere" },
  { id:"robert_richardson", group:"电影光影", name:"罗伯特·理查德森", sub:"顶光、高反差、强烈舞台感", prompt:"Robert Richardson inspired cinematography, dramatic top light, strong highlights, rich contrast, cinematic stage-like atmosphere" },

  { id:"zhang_jiacheng", group:"时尚艺术", name:"张家诚", sub:"高级商业、人物时装、精致光影", prompt:"Zhang Jiacheng inspired fashion commercial photography, refined lighting, premium editorial styling, clean high-end visual direction" },
  { id:"zhong_ling", group:"时尚艺术", name:"钟灵", sub:"东方时尚、克制审美、造型感", prompt:"Zhong Ling inspired fashion art photography, oriental modern styling, restrained elegance, sculptural composition, premium commercial mood" },
  { id:"chen_man", group:"时尚艺术", name:"陈漫", sub:"强视觉、东方未来感、精修商业大片", prompt:"Chen Man inspired fashion photography, bold visual style, polished commercial aesthetic, contemporary Chinese fashion atmosphere, high-end retouching" },
  { id:"shu_lin", group:"时尚艺术", name:"树林", sub:"艺术化静物、材质对比、装置感", prompt:"fashion art still life photography, sculptural object arrangement, material contrast, gallery-like composition, premium visual art direction" },
  { id:"mo_mo", group:"时尚艺术", name:"莫默", sub:"先锋氛围、实验色彩、年轻视觉", prompt:"avant-garde fashion art photography, experimental color mood, youthful visual tension, bold styling, contemporary commercial atmosphere" },
  { id:"dawa_yangjin", group:"时尚艺术", name:"达佤央金", sub:"民族风格、自然能量、文化质感", prompt:"cultural fashion art photography, natural energy, ethnic texture, outdoor atmosphere, powerful but refined commercial visual language" },
];

function loadStore<T>(key:string, fallback:T[]):T[] {
  if (typeof window === "undefined") return fallback;
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
}
function saveStore<T>(key:string, value:T[]) { if (typeof window !== "undefined") localStorage.setItem(key, JSON.stringify(value)); }
function fileToDataUrl(file:File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("图片读取失败"));
    reader.readAsDataURL(file);
  });
}
function dataUrlToFile(dataUrl:string, fileName:string) {
  const arr = dataUrl.split(",");
  const mime = arr[0].match(/:(.*?);/)?.[1] || "image/png";
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) u8arr[n] = bstr.charCodeAt(n);
  return new File([u8arr], fileName, { type:mime });
}
function getAspectClass(ratio:string) {
  if (ratio === "1:1") return "aspect-square";
  if (ratio === "4:5") return "aspect-[4/5]";
  if (ratio === "9:16") return "aspect-[9/16]";
  if (ratio === "16:9") return "aspect-video";
  if (ratio === "2.35:1") return "aspect-[2.35/1]";
  return "aspect-[3/4]";
}
function buildSceneReverse(fileName:string, style?:PhotographerStyle) {
  const lower = fileName.toLowerCase();
  const styleLine = style ? `同时结合「${style.name}」的摄影语言：${style.sub}。` : "";
  if (lower.includes("coffee") || lower.includes("cafe") || lower.includes("咖啡")) return {
    analysis:`这是一张咖啡空间参考图。应重点提取木质桌面、吧台结构、暖色自然光、小店空间感、浅景深背景与生活方式氛围。适合咖啡、甜点、杯具、包装食品等产品。${styleLine}`,
    prompt:`specialty coffee shop commercial photography scene, wooden counter, warm daylight, soft background blur, quiet small shop atmosphere, realistic tabletop, lifestyle advertising mood, ${style?.prompt || ""}`,
  };
  if (lower.includes("tea") || lower.includes("茶")) return {
    analysis:`这是一张茶空间参考图。应重点提取东方器物、木质茶桌、柔和侧光、安静留白、低饱和色调和茶席秩序。适合茶叶、礼盒、器物和东方文创产品。${styleLine}`,
    prompt:`modern Chinese tea room commercial photography scene, wooden tea table, soft side light, quiet oriental atmosphere, refined tea space, low saturation color, elegant negative space, ${style?.prompt || ""}`,
  };
  if (lower.includes("hui") || lower.includes("徽州") || lower.includes("老宅")) return {
    analysis:`这是一张徽州空间参考图。应重点提取白墙、黛瓦、老木桌、窗边自然光、县城慢生活与传统空间气质。适合徽州食品、茶饮、木作、文创礼品。${styleLine}`,
    prompt:`traditional Huizhou old house commercial photography scene, white wall, black tile atmosphere, aged wooden table, natural morning light, slow lifestyle, oriental quiet mood, ${style?.prompt || ""}`,
  };
  if (lower.includes("fashion") || lower.includes("art") || lower.includes("gallery") || lower.includes("艺术")) return {
    analysis:`这是一张偏时尚艺术或展览空间的参考图。应重点提取大胆构图、空间留白、装置感、硬质材质、强视觉中心和高级广告氛围。${styleLine}`,
    prompt:`fashion editorial art gallery commercial photography scene, bold composition, sculptural still life, premium visual styling, clean spatial background, high-end advertising mood, ${style?.prompt || ""}`,
  };
  return {
    analysis:`这是一张用户上传的场景参考图。应重点提取它的光线方向、构图结构、色调、材质、空间层次、景深关系和整体氛围。生成时不要复制原场景中的产品或主体物，只保留空间和摄影语言。${styleLine}`,
    prompt:`realistic commercial photography scene based on the uploaded reference image, matching lighting direction, composition, color mood, material texture, spatial depth and atmosphere, premium advertising photography, ${style?.prompt || ""}`,
  };
}

export default function SceneGeneratorLite() {
  const [nav, setNav] = useState<Nav>("compose");
  const [scenes, setScenes] = useState<SceneAsset[]>([]);
  const [products, setProducts] = useState<ProductAsset[]>([]);
  const [history, setHistory] = useState<ResultAsset[]>([]);
  const [favorites, setFavorites] = useState<ResultAsset[]>([]);
  const [selectedSceneId, setSelectedSceneId] = useState("");
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [sizeId, setSizeId] = useState("xhs");
  const [styleId, setStyleId] = useState("yoshihiko_ueda");
  const [activeStyleGroup, setActiveStyleGroup] = useState("日系清新");
  const [requirement, setRequirement] = useState("把产品自然放到场景里的桌面/平台上，保持产品清晰，比例真实，透视自然，生成真实商业摄影成片。");
  const [result, setResult] = useState<ResultAsset | null>(null);
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(false);
  const [reverseLoading, setReverseLoading] = useState(false);

  useEffect(() => {
    const sceneList = loadStore<SceneAsset>(SCENE_KEY, []);
    const productList = loadStore<ProductAsset>(PRODUCT_KEY, []);
    const historyList = loadStore<ResultAsset>(HISTORY_KEY, []);
    const favoriteList = loadStore<ResultAsset>(FAVORITE_KEY, []);
    setScenes(sceneList); setProducts(productList); setHistory(historyList); setFavorites(favoriteList);
    if (sceneList[0]) setSelectedSceneId(sceneList[0].id);
  }, []);

  const selectedScene = scenes.find((s) => s.id === selectedSceneId) || null;
  const selectedSize = sizePresets.find((s) => s.id === sizeId) || sizePresets[0];
  const selectedStyle = styleId === "none_default" ? { id: "none_default", group: "默认", name: "无风格", sub: "不加入摄影师风格", prompt: "" } : (photographerStyles.find((s) => s.id === styleId) || photographerStyles[0]);
  const selectedProducts = selectedProductIds.map((id) => products.find((p) => p.id === id)).filter(Boolean) as ProductAsset[];
  const selectedProduct = selectedProducts[0] || null;
  const styleGroups = Array.from(new Set(photographerStyles.map((item) => item.group)));
  const activePhotographers = photographerStyles.filter((item) => item.group === activeStyleGroup);

  const finalPrompt = useMemo(() => {
    if (!selectedScene) return "";

    const sceneReversePrompt = selectedScene.hasReverse
      ? selectedScene.prompt
      : "Use the uploaded scene image as reference for space, light, material, composition and atmosphere.";

    const styleName = selectedStyle?.name || "无风格";
    const styleSub = selectedStyle?.sub || "";
    const stylePrompt = selectedStyle?.prompt || "";

    return [
      "【SCENE REVERSE PROMPT / 场景反推】",
      sceneReversePrompt,

      "【COMPOSITION REQUIREMENT / 合成要求】",
      requirement,

      "【PHOTOGRAPHER STYLE / 摄影风格】",
      `${styleName}：${styleSub}`,
      stylePrompt,

      "【FINAL GENERATION RULES / 最终绘图规则】",
      "True image generation and repainting, not collage, not overlay, not sticker composition.",
      "Use the first image as the only product subject, and use the second image only as scene reference.",
      "Remove original subject or product from the reference scene; do not describe or reproduce the original subject features, material, color, label, brand or shape.",
      "Redraw product lighting, contact shadow, perspective, reflection and depth of field to match the scene.",
      "Commercial-grade photography, realistic surface contact, natural visual fusion, remove AI-looking artifacts.",
    ]
      .filter(Boolean)
      .join("\n");
  }, [selectedScene, selectedStyle, requirement]);

  function notify(text:string) { setToast(text); window.setTimeout(() => setToast(""), 1600); }
  async function copyText(text:string) {
    if (!text) return notify("没有可复制内容");
    try { await navigator.clipboard.writeText(text); notify("已复制"); } catch { notify("复制失败"); }
  }
  async function addSceneFiles(files?:FileList|null) {
    if (!files || files.length === 0) return;
    const incoming:SceneAsset[] = [];
    for (const file of Array.from(files).slice(0, 20)) {
      incoming.push({ id:`s_${Date.now()}_${Math.random().toString(16).slice(2)}`, name:file.name.replace(/\.[^.]+$/, ""), dataUrl:await fileToDataUrl(file), hasReverse:false, analysis:"", prompt:"", createdAt:Date.now() });
    }
    const next = [...incoming, ...scenes].slice(0, 80);
    setScenes(next); saveStore(SCENE_KEY, next);
    if (incoming[0]) setSelectedSceneId(incoming[0].id);
    setNav("compose"); notify("场景素材已上传，点击按钮后可反推描述");
  }
  async function addProductFiles(files?:FileList|null) {
    if (!files || files.length === 0) return;
    const incoming:ProductAsset[] = [];
    for (const file of Array.from(files).slice(0, 10)) {
      incoming.push({ id:`p_${Date.now()}_${Math.random().toString(16).slice(2)}`, name:file.name.replace(/\.[^.]+$/, ""), dataUrl:await fileToDataUrl(file), createdAt:Date.now() });
    }
    const next = [...incoming, ...products].slice(0, 80);
    setProducts(next); saveStore(PRODUCT_KEY, next);
    setSelectedProductIds([...incoming.map((p) => p.id), ...selectedProductIds].slice(0, 1));
    notify("产品已上传");
  }
  function selectScene(id:string) { setSelectedSceneId(id); setNav("compose"); notify("已选择场景"); }
  async function reverseSelectedScene() {
    if (!selectedScene) return;

    setReverseLoading(true);

    try {
      const formData = new FormData();
      formData.append("sceneImage", dataUrlToFile(selectedScene.dataUrl, `${selectedScene.name}.png`));
      formData.append("photographerName", selectedStyle.name);
      formData.append("photographerStyle", selectedStyle.sub + "\n" + selectedStyle.prompt);

      const res = await fetch("/api/analyze-scene", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok || data.success === false) {
        throw new Error(data?.error || "场景分析失败");
      }

      const next = scenes.map((s) =>
        s.id === selectedScene.id
          ? {
              ...s,
              hasReverse: true,
              analysis: data.analysis || "",
              prompt: data.prompt || "",
            }
          : s
      );

      setScenes(next);
      saveStore(SCENE_KEY, next);
      notify("已根据图片内容真实反推");
    } catch (err) {
      notify(err instanceof Error ? err.message : "场景分析失败");
    } finally {
      setReverseLoading(false);
    }
  }

  function removeScene(id:string) {
    const next = scenes.filter((s) => s.id !== id);
    setScenes(next); saveStore(SCENE_KEY, next);
    if (selectedSceneId === id) setSelectedSceneId(next[0]?.id || "");
    notify("已删除场景素材");
  }
  function toggleProduct(id:string) { setSelectedProductIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [id]); }
  function updateSceneAnalysis(value:string) {
    if (!selectedScene) return;
    const next = scenes.map((s) => s.id === selectedScene.id ? { ...s, hasReverse:true, analysis:value } : s);
    setScenes(next); saveStore(SCENE_KEY, next);
  }
  function updateScenePrompt(value:string) {
    if (!selectedScene) return;
    const next = scenes.map((s) => s.id === selectedScene.id ? { ...s, hasReverse:true, prompt:value } : s);
    setScenes(next); saveStore(SCENE_KEY, next);
  }
  async function generateTrueFusion() {
    if (!selectedScene) { notify("请先上传并选择场景素材"); setNav("scenes"); return; }
    if (!selectedProduct) { notify("请先上传或选择产品图"); return; }
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("prompt", finalPrompt);
      formData.append("size", selectedSize.arkSize);
      formData.append("aspectRatio", selectedSize.ratio);
      formData.append("productImage", dataUrlToFile(selectedProduct.dataUrl, `${selectedProduct.name}.png`));
      formData.append("sceneReference", dataUrlToFile(selectedScene.dataUrl, `${selectedScene.name}.png`));
      const res = await fetch("/api/fusion-generate", { method:"POST", body:formData });
      const data = await res.json();
      if (!res.ok || data.success === false) throw new Error(data?.error || "真实融合生成失败");
      const image = data.image || data.images?.[0];
      if (!image) throw new Error("没有返回生成图");
      const item:ResultAsset = { id:`r_${Date.now()}`, image, sceneName:selectedScene.name, productName:selectedProduct.name, prompt:finalPrompt, createdAt:Date.now() };
      const next = [item, ...history].slice(0, 80);
      setHistory(next); saveStore(HISTORY_KEY, next); setResult(item); notify("真实融合生成完成");
    } catch (err) { notify(err instanceof Error ? err.message : "真实融合生成失败"); } finally { setLoading(false); }
  }
  function favoriteResult(item:ResultAsset) {
    if (favorites.some((f) => f.id === item.id)) return notify("已收藏过");
    const next = [item, ...favorites].slice(0, 80);
    setFavorites(next); saveStore(FAVORITE_KEY, next); notify("已收藏到图库");
  }
  function downloadImage(item:ResultAsset) { const a=document.createElement("a"); a.href=item.image; a.download=`ai-shoot-real-fusion-${Date.now()}.png`; a.click(); }

  const steps = [["场景", !!selectedScene], ["产品图", !!selectedProduct], ["摄影师", !!selectedStyle], ["尺寸比例", !!selectedSize]];

  return (
    <main className="min-h-screen bg-[#f7f5ef] text-[#171717]">
      {toast && <div className="fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-full bg-black px-4 py-2 text-sm text-white">{toast}</div>}
      <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[230px_1fr]">
        <aside className="hidden border-r border-black/8 bg-white lg:block">
          <div className="flex items-center gap-3 px-5 py-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-black font-semibold text-[#f6c35b]">W</div>
            <div><div className="font-semibold">WM Studio</div><div className="text-xs text-black/40">摄影师知识库融合</div></div>
          </div>
          <nav className="space-y-1 px-3 text-sm">
            {[["compose","场景合成"],["scenes","场景素材"],["products","产品库"],["history","历史记录"],["favorites","收藏图库"],["workspace","工作台"]].map(([key,label]) => (
              <button key={key} onClick={() => setNav(key as Nav)} className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left ${nav===key ? "bg-[#fff2d8] font-medium text-[#9a6800]" : "text-black/55 hover:bg-black/5"}`}>
                <span>{label}</span>
                {key==="scenes" && <span className="text-xs text-black/30">{scenes.length}</span>}
                {key==="products" && <span className="text-xs text-black/30">{products.length}</span>}
                {key==="history" && <span className="text-xs text-black/30">{history.length}</span>}
              </button>
            ))}
          </nav>
        </aside>

        <section className="min-w-0 p-4 sm:p-6 lg:p-8">
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">真实场景融合</h1>
              <p className="mt-2 text-sm text-black/50">按 1选择场景 → 2场景分析与反推 → 3产品图 → 4合成要求 → 5摄影风格 → 6尺寸比例 → 7最终提示词 的顺序完成。</p>
            </div>
            <button onClick={() => setNav("history")} className="rounded-2xl border border-black/10 bg-white px-5 py-3 text-sm shadow-sm">历史记录</button>
          </div>

          {nav !== "compose" ? (
            <Panel title={navTitle(nav)} onBack={() => setNav("compose")}>
              {nav==="scenes" && <ScenePanel scenes={scenes} selectedId={selectedSceneId} onUpload={addSceneFiles} onSelect={selectScene} onRemove={removeScene} />}
              {nav==="products" && <ProductPanel products={products} selectedIds={selectedProductIds} onUpload={addProductFiles} onToggle={toggleProduct} />}
              {nav==="history" && <RecordGrid items={history} onUse={setResult} onDownload={downloadImage} />}
              {nav==="favorites" && <RecordGrid items={favorites} onUse={setResult} onDownload={downloadImage} />}
              {nav==="workspace" && <Stats scenes={scenes.length} products={products.length} history={history.length} favorites={favorites.length} />}
            </Panel>
          ) : (
            <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
              <div className="space-y-5">
                <Card>
                  <CardTitle title="1. 选择场景" ok={!!selectedScene} action={<button onClick={() => setNav("scenes")} className="rounded-xl border border-black/10 px-4 py-2 text-sm">选择/上传</button>} />
                  {selectedScene ? (
                    <div className="flex gap-4">
                      <img src={selectedScene.dataUrl} alt={selectedScene.name} className="h-24 w-20 shrink-0 rounded-xl object-cover" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-amber-600">SC-UPLOAD</span>
                          {selectedScene.hasReverse ? <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs text-emerald-700">已反推</span> : <span className="rounded-full bg-black/5 px-2 py-1 text-xs text-black/40">未反推</span>}
                        </div>
                        <div className="mt-1 truncate font-semibold">{selectedScene.name}</div>
                        <p className="mt-2 line-clamp-2 text-sm leading-6 text-black/50">{selectedScene.hasReverse ? selectedScene.analysis : "先选择摄影师，再点击“分析并反推场景描述”。"}</p>
                      </div>
                    </div>
                  ) : (
                    <label className="flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-black/15 bg-[#fafafa] p-4 text-center">
                      <div className="font-medium">上传场景素材</div><div className="mt-1 text-xs text-black/40">上传后会暂存到场景素材库</div>
                      <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => addSceneFiles(e.target.files)} />
                    </label>
                  )}
                </Card>

                {selectedScene && (
                  <Card>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${selectedScene.hasReverse ? "bg-emerald-500 text-white" : "bg-black/5 text-black/35"}`}>✓</span>
                        <h2 className="font-semibold">2. 场景分析与反推描述</h2>
                      </div>
                      <button onClick={reverseSelectedScene} className="rounded-xl bg-black px-4 py-2 text-sm text-white">分析并反推场景描述</button>
                    </div>
                    <TextAreaBlock title="场景描述" value={selectedScene.analysis} onChange={updateSceneAnalysis} onCopy={copyText} placeholder="默认不反推。点击按钮后结合摄影师知识库生成，也可以手动填写。" />
                    <div className="mt-4" />
                    <TextAreaBlock dark title="反推提示词" value={selectedScene.prompt} onChange={updateScenePrompt} onCopy={copyText} placeholder="默认不反推。点击按钮后生成英文摄影提示词，也可以手动填写。" />
                  </Card>
                )}

                <Card>
                  <CardTitle title="3. 产品图" ok={!!selectedProduct} action={<button onClick={() => setSelectedProductIds([])} className="rounded-xl border border-black/10 px-4 py-2 text-sm">清空</button>} />
                  <div className="text-sm text-black/45">选择 1 张产品图作为最终产品主体。</div>
                  {selectedProducts.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{selectedProducts.map((item) => <button key={item.id} onClick={() => toggleProduct(item.id)} className="relative h-16 w-16 overflow-hidden rounded-xl border-2 border-amber-400 bg-white"><img src={item.dataUrl} alt={item.name} className="h-full w-full object-contain" /><span className="absolute right-1 top-1 rounded-full bg-black/70 px-1 text-[10px] text-white">×</span></button>)}</div>}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {products.slice(0, 8).map((item) => <button key={item.id} onClick={() => toggleProduct(item.id)} className={`h-16 w-16 overflow-hidden rounded-xl border bg-white ${selectedProductIds.includes(item.id) ? "border-amber-400 ring-2 ring-amber-200" : "border-black/10"}`}><img src={item.dataUrl} alt={item.name} className="h-full w-full object-contain" /></button>)}
                  </div>
                  <label className="mt-4 flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-black/15 bg-[#fafafa] p-4 text-center">
                    <div className="mb-2 rounded-full bg-white px-3 py-2 shadow-sm">↑</div><div className="font-medium">拖拽产品图，或点击选择</div><div className="mt-1 text-xs text-black/40">白底图或透明 PNG 都可以；最终由模型重绘融合</div>
                    <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => addProductFiles(e.target.files)} />
                  </label>
                </Card>

                <Card>
                  <div className="mb-5 flex items-center justify-between border-b border-black/10 pb-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/5 text-sm font-semibold text-black/35">04</span>
                      <h2 className="font-semibold">4. 摄影风格</h2>
                    </div>
                    <span className="text-sm text-black/45">{selectedStyle ? selectedStyle.name : "未选"}</span>
                  </div>

                  <div className="mb-5 flex gap-8 overflow-x-auto border-b border-black/10 pb-4">
                    {styleGroups.map((group) => (
                      <button
                        key={group}
                        onClick={() => setActiveStyleGroup(group)}
                        className={`shrink-0 text-sm tracking-[0.18em] transition ${
                          activeStyleGroup === group ? "text-black" : "text-black/42 hover:text-black"
                        }`}
                      >
                        <span className="font-mono uppercase">
                          {group === "日系清新" && "JAPANESE"}
                          {group === "纪实人文" && "DOCUMENTARY"}
                          {group === "电影光影" && "CINEMATIC"}
                          {group === "时尚艺术" && "FASHION"}
                        </span>
                        <span className="ml-2 tracking-normal">{group}</span>
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <button
                      onClick={() => setStyleId("none_default")}
                      className={`rounded-xl border px-5 py-4 text-left transition ${
                        styleId === "none_default"
                          ? "border-black bg-white"
                          : "border-black/10 bg-white hover:border-black/25"
                      }`}
                    >
                      <div className="text-base">✓ 无风格 <span className="font-mono text-sm text-black/50">(Default)</span></div>
                      <div className="mt-1 text-xs text-black/40">不加入摄影师风格</div>
                    </button>

                    {activePhotographers.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => setStyleId(item.id)}
                        className={`rounded-xl border px-5 py-4 text-left transition ${
                          styleId === item.id
                            ? "border-black bg-black text-white"
                            : "border-black/10 bg-white hover:border-black/25"
                        }`}
                      >
                        <div className="text-base">{item.name}</div>
                        <div className={`mt-1 text-xs leading-5 ${
                          styleId === item.id ? "text-white/55" : "text-black/42"
                        }`}>
                          {item.sub}
                        </div>
                      </button>
                    ))}
                  </div>
                </Card>

                <Card>
                  <CardTitle title="5. 合成要求" ok={requirement.trim().length > 0} />
                  <TextAreaBlock title="" value={requirement} onChange={setRequirement} onCopy={copyText} placeholder="" />
                </Card>

              </div>

              <aside className="space-y-4">
                <Card>
                  <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">实时预览</h2><span className="text-xs text-black/40">{result ? "真实生成结果" : "生成前参考"}</span></div>
                  <div className={`relative overflow-hidden rounded-2xl bg-[#e9e3d5] ${getAspectClass(selectedSize.ratio)}`}>
                    {result ? <img src={result.image} alt="生成结果" className="h-full w-full object-cover" /> : <>
                      {selectedScene ? <img src={selectedScene.dataUrl} alt="场景" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center p-6 text-center text-sm text-black/40">上传场景素材后显示预览</div>}
                      {selectedProduct && <div className="absolute bottom-3 left-3 rounded-full bg-black/70 px-3 py-2 text-xs text-white backdrop-blur">已选产品：{selectedProduct.name}</div>}
                    </>}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2 text-xs">{steps.map(([label, ok]) => <span key={label as string} className={`rounded-full px-2 py-1 ${ok ? "bg-emerald-50 text-emerald-700" : "bg-black/5 text-black/40"}`}>{ok ? "✓" : "○"} {label as string}</span>)}</div>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <button disabled={!result} onClick={() => result && favoriteResult(result)} className="rounded-2xl bg-black px-4 py-3 text-sm font-medium text-white disabled:bg-black/20">收藏到图库</button>
                    <button onClick={generateTrueFusion} disabled={loading} className="rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm font-medium disabled:opacity-50">重新绘图</button>
                    <button disabled={!result} onClick={() => result && downloadImage(result)} className="rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm font-medium disabled:opacity-50">下载成品图</button>
                    <button onClick={() => setNav("history")} className="rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm font-medium">去历史</button>
                  </div>
                </Card>
                <Card>
                  <div className="mb-4 flex items-center justify-between"><div className="flex items-center gap-3"><span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${finalPrompt.length > 0 ? "bg-emerald-500 text-white" : "bg-black/5 text-black/35"}`}>✓</span><h2 className="font-semibold">7. 最终生成提示词</h2></div><button onClick={() => copyText(finalPrompt)} className="rounded-lg border border-black/10 px-3 py-1 text-xs">复制内容</button></div>
                  <div className="mb-3 rounded-2xl bg-[#fafafa] p-3 text-xs leading-5 text-black/50">
                    当前最终提示词 = 场景反推提示词 + 合成要求 + 摄影风格（{selectedStyle.name}）+ 最终绘图规则
                  </div>
                  <pre className="max-h-52 overflow-auto whitespace-pre-wrap rounded-2xl bg-[#111] p-4 text-xs leading-5 text-white/80">{finalPrompt || "请先上传并选择场景素材"}</pre>
                </Card>

                <Card>
                  <CardTitle title="6. 自媒体尺寸比例" ok />
                  <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
                    {sizePresets.map((item) => <button key={item.id} onClick={() => setSizeId(item.id)} className={`rounded-2xl border p-3 text-left text-sm ${sizeId===item.id ? "border-black bg-black text-white" : "border-black/10 bg-white hover:bg-black/5"}`}><div className="font-medium">{item.name}</div><div className="mt-1 text-xs opacity-60">{item.ratio} · {item.desc}</div></button>)}
                  </div>
                </Card>


                <button onClick={generateTrueFusion} disabled={loading} className="h-14 w-full rounded-2xl bg-black text-base font-semibold text-white shadow-xl disabled:bg-black/40">{loading ? "正在真实绘图..." : "真实融合生成"}</button>
              </aside>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function Card({ children }:{ children:React.ReactNode }) { return <div className="rounded-[22px] border border-black/8 bg-white p-5 shadow-sm">{children}</div>; }
function CardTitle({ title, ok, action }:{ title:string; ok?:boolean; action?:React.ReactNode }) {
  return <div className="mb-4 flex items-center justify-between"><div className="flex items-center gap-3"><span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${ok ? "bg-emerald-500 text-white" : "bg-black/5 text-black/35"}`}>✓</span><h2 className="font-semibold">{title}</h2></div>{action}</div>;
}
function TextAreaBlock({ title, value, onChange, onCopy, placeholder, dark }:{ title:string; value:string; onChange:(v:string)=>void; onCopy:(v:string)=>void; placeholder:string; dark?:boolean }) {
  return <div><div className="mb-2 flex items-center justify-between">{title ? <span className="text-sm font-medium">{title}</span> : <span className="text-sm text-black/45">这里会影响真实绘图：产品比例、光影融合、删除原主体等都写在这里。</span>}<button onClick={() => onCopy(value)} className="rounded-lg border border-black/10 px-3 py-1 text-xs">复制内容</button></div><textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`min-h-28 w-full resize-none rounded-2xl border border-black/10 p-4 outline-none ${dark ? "bg-[#111] text-xs leading-5 text-white/80" : "bg-[#fafafa] text-sm leading-7 focus:border-black/30"}`} /></div>;
}
function Panel({ title, children, onBack }:{ title:string; children:React.ReactNode; onBack:()=>void }) { return <div className="rounded-[24px] border border-black/8 bg-white p-5 shadow-sm"><div className="mb-5 flex items-center justify-between"><h2 className="text-xl font-semibold">{title}</h2><button onClick={onBack} className="rounded-xl border border-black/10 px-4 py-2 text-sm">返回合成</button></div>{children}</div>; }
function navTitle(nav:Nav) { return ({ workspace:"工作台", scenes:"场景素材", products:"产品库", compose:"场景合成", history:"历史记录", favorites:"收藏图库" } as Record<Nav,string>)[nav]; }
function ScenePanel({ scenes, selectedId, onUpload, onSelect, onRemove }:{ scenes:SceneAsset[]; selectedId:string; onUpload:(files?:FileList|null)=>void; onSelect:(id:string)=>void; onRemove:(id:string)=>void }) {
  return <div><label className="mb-4 flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-black/15 bg-[#fafafa] p-4 text-center"><div className="font-medium">上传场景素材图</div><div className="mt-1 text-xs text-black/40">上传后暂存到本地场景素材库，默认不反推描述</div><input type="file" multiple accept="image/*" className="hidden" onChange={(e) => onUpload(e.target.files)} /></label>{scenes.length === 0 ? <div className="rounded-2xl bg-[#fafafa] p-10 text-center text-sm text-black/40">暂无场景素材，请先上传</div> : <div className="grid gap-3 md:grid-cols-3">{scenes.map((item) => <div key={item.id} className={`overflow-hidden rounded-2xl border bg-white ${selectedId===item.id ? "border-amber-400 ring-2 ring-amber-100" : "border-black/10"}`}><button onClick={() => onSelect(item.id)} className="block w-full text-left"><img src={item.dataUrl} alt={item.name} className="aspect-[4/3] w-full object-cover" /><div className="p-3"><div className="truncate font-medium">{item.name}</div><div className="mt-1 text-xs text-black/45">{item.hasReverse ? "已反推描述" : "未反推描述"}</div></div></button><div className="border-t border-black/5 p-2"><button onClick={() => onRemove(item.id)} className="w-full rounded-xl bg-[#fafafa] py-2 text-xs text-black/45 hover:text-red-500">删除</button></div></div>)}</div>}</div>;
}
function ProductPanel({ products, selectedIds, onUpload, onToggle }:{ products:ProductAsset[]; selectedIds:string[]; onUpload:(files?:FileList|null)=>void; onToggle:(id:string)=>void }) {
  return <div><label className="mb-4 flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-black/15 bg-[#fafafa] p-4 text-center"><div className="font-medium">上传产品图到产品库</div><div className="mt-1 text-xs text-black/40">白底图或透明 PNG 均可</div><input type="file" multiple accept="image/*" className="hidden" onChange={(e) => onUpload(e.target.files)} /></label>{products.length === 0 ? <div className="rounded-2xl bg-[#fafafa] p-8 text-center text-sm text-black/40">暂无产品，请先上传</div> : <div className="grid grid-cols-3 gap-3 md:grid-cols-6">{products.map((item) => <button key={item.id} onClick={() => onToggle(item.id)} className={`rounded-2xl border bg-white p-2 ${selectedIds.includes(item.id) ? "border-amber-400 ring-2 ring-amber-100" : "border-black/10"}`}><img src={item.dataUrl} alt={item.name} className="aspect-square w-full object-contain" /><div className="mt-2 truncate text-xs">{item.name}</div></button>)}</div>}</div>;
}
function RecordGrid({ items, onUse, onDownload }:{ items:ResultAsset[]; onUse:(item:ResultAsset)=>void; onDownload:(item:ResultAsset)=>void }) {
  if (items.length === 0) return <div className="rounded-2xl bg-[#fafafa] p-10 text-center text-sm text-black/40">暂无记录</div>;
  return <div className="grid gap-3 md:grid-cols-4">{items.map((item) => <div key={item.id} className="overflow-hidden rounded-2xl border border-black/10 bg-white"><img src={item.image} alt={item.sceneName} className="aspect-[3/4] w-full object-cover" /><div className="space-y-2 p-3"><div className="truncate text-sm font-medium">{item.sceneName}</div><div className="grid grid-cols-2 gap-2"><button onClick={() => onUse(item)} className="rounded-xl bg-black px-2 py-2 text-xs text-white">使用</button><button onClick={() => onDownload(item)} className="rounded-xl border border-black/10 px-2 py-2 text-xs">下载</button></div></div></div>)}</div>;
}
function Stats({ scenes, products, history, favorites }:{ scenes:number; products:number; history:number; favorites:number }) {
  return <div className="grid gap-4 md:grid-cols-4"><div className="rounded-2xl bg-[#fafafa] p-6"><div className="text-sm text-black/45">场景素材</div><div className="mt-2 text-3xl font-semibold">{scenes}</div></div><div className="rounded-2xl bg-[#fafafa] p-6"><div className="text-sm text-black/45">产品库</div><div className="mt-2 text-3xl font-semibold">{products}</div></div><div className="rounded-2xl bg-[#fafafa] p-6"><div className="text-sm text-black/45">历史记录</div><div className="mt-2 text-3xl font-semibold">{history}</div></div><div className="rounded-2xl bg-[#fafafa] p-6"><div className="text-sm text-black/45">收藏图库</div><div className="mt-2 text-3xl font-semibold">{favorites}</div></div></div>;
}

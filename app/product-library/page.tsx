"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState, type ChangeEvent } from "react";
import { useSearchParams } from "next/navigation";

type ProductAsset = {
  id: string;
  name: string;
  originalName: string;
  imageUrl: string;
  fileName: string;
  size: number;
  type: string;
  createdAt: string;
};

function formatSize(size: number) {
  if (!Number.isFinite(size)) return "-";
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

const PRODUCT_LIBRARY_SELECTION_KEY = "ai-shoot-product-library-selection-v1";
const MAX_PRODUCT_REFERENCES = 5;

function formatDate(value: string) {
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

function ProductLibraryContent() {
  const searchParams = useSearchParams();
  const isSelectMode = searchParams.get("select") === "1";
  const [assets, setAssets] = useState<ProductAsset[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [status, setStatus] = useState("产品白底图会保存到项目本地库，用作后续多角度参考和商业摄影生成。");
  const [previewAsset, setPreviewAsset] = useState<ProductAsset | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const totalSize = useMemo(() => assets.reduce((sum, item) => sum + item.size, 0), [assets]);

  async function loadAssets() {
    setIsLoading(true);
    try {
      const res = await fetch("/api/product-assets", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "读取产品库失败");
      setAssets(data.assets || []);
    } catch (error: any) {
      setStatus(error?.message || "读取产品库失败");
    } finally {
      setIsLoading(false);
    }
  }

  async function uploadProductAssets(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;

    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));

    setIsUploading(true);
    setStatus(`正在上传 ${files.length} 张产品白底图...`);
    try {
      const res = await fetch("/api/product-assets", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "上传失败");
      setAssets(data.allAssets || []);
      setStatus(`已保存 ${data.assets?.length || files.length} 张产品白底图`);
    } catch (error: any) {
      setStatus(error?.message || "上传失败");
    } finally {
      setIsUploading(false);
    }
  }

  function toggleSelectedAsset(asset: ProductAsset) {
    setSelectedIds((current) => {
      const exists = current.includes(asset.id);
      if (exists) return current.filter((id) => id !== asset.id);
      return [...current, asset.id].slice(0, MAX_PRODUCT_REFERENCES);
    });
  }

  function useSelectedAssets() {
    if (!selectedIds.length) {
      setStatus("请先选择 1-5 张产品图");
      return;
    }
    window.localStorage.setItem(PRODUCT_LIBRARY_SELECTION_KEY, JSON.stringify({ ids: selectedIds, selectedAt: Date.now() }));
    window.location.href = `/?productAssetIds=${encodeURIComponent(selectedIds.join(","))}`;
  }

  function useSingleAsset(asset: ProductAsset) {
    window.localStorage.setItem(PRODUCT_LIBRARY_SELECTION_KEY, JSON.stringify({ ids: [asset.id], selectedAt: Date.now() }));
    window.location.href = `/?productAssetIds=${encodeURIComponent(asset.id)}`;
  }

  async function deleteAsset(asset: ProductAsset) {
    setStatus(`正在删除 ${asset.name}...`);
    try {
      const res = await fetch("/api/product-assets", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: asset.id }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "删除失败");
      setAssets(data.assets || []);
      if (previewAsset?.id === asset.id) setPreviewAsset(null);
      setStatus("已删除产品素材");
    } catch (error: any) {
      setStatus(error?.message || "删除失败");
    }
  }

  useEffect(() => {
    loadAssets();
  }, []);

  return (
    <main className="asset-library-page product-library-page">
      <header className="asset-library-hero">
        <div>
          <p className="eyebrow">PRODUCT LIBRARY</p>
          <h1>产品库</h1>
          <p>专门存放白底产品图和多角度素材。这里的图片用于识别真实造型、材质、颜色、标签、结构和比例。</p>
        </div>
        <div className="asset-library-actions">
          {isSelectMode && <button type="button" className="asset-select-confirm" onClick={useSelectedAssets}>使用所选 {selectedIds.length ? selectedIds.length : ""}</button>}
          <Link href="/" className="secondary-link">返回工作台</Link>
          <label className="asset-upload-button">
            <input type="file" accept="image/*" multiple onChange={uploadProductAssets} disabled={isUploading} />
            {isUploading ? "上传中" : "上传白底图"}
          </label>
        </div>
      </header>

      <section className="asset-library-stats" aria-label="产品库概览">
        <span><strong>{assets.length}</strong>张产品图</span>
        <span><strong>{formatSize(totalSize)}</strong>本地占用</span>
        <span><strong>项目本地</strong>public/studio-assets</span>
      </section>

      <section className="asset-library-board">
        <div className="asset-library-toolbar">
          <div>
            <h2>白底图素材</h2>
            <p>{isSelectMode ? "单张可点「使用此图」直接返回；多张先点「选择」，再点顶部「使用所选」。" : status}</p>
          </div>
          <div className="asset-toolbar-actions">
            {isSelectMode && <span>已选择 {selectedIds.length}/{MAX_PRODUCT_REFERENCES}</span>}
            <button type="button" onClick={loadAssets} disabled={isLoading || isUploading}>刷新</button>
          </div>
        </div>

        {isLoading ? (
          <div className="asset-empty-state">正在读取产品库...</div>
        ) : assets.length > 0 ? (
          <div className="asset-library-grid">
            {assets.map((asset, index) => (
              <article className={selectedIds.includes(asset.id) ? "asset-library-card is-selected" : "asset-library-card"} key={asset.id}>
                <button type="button" className="asset-library-thumb product-thumb" onClick={() => (isSelectMode ? toggleSelectedAsset(asset) : setPreviewAsset(asset))}>
                  <img src={asset.imageUrl} alt={asset.name} />
                  <span>{String(index + 1).padStart(2, "0")}</span>
                </button>
                <div className="asset-library-meta">
                  <strong>{asset.name}</strong>
                  <p>{formatDate(asset.createdAt)} / {formatSize(asset.size)}</p>
                </div>
                <div className="asset-library-card-actions">
                  {isSelectMode && <button type="button" onClick={() => useSingleAsset(asset)}>使用此图</button>}
                  {isSelectMode && <button type="button" onClick={() => toggleSelectedAsset(asset)}>{selectedIds.includes(asset.id) ? "已选" : "选择"}</button>}
                  <button type="button" onClick={() => setPreviewAsset(asset)}>查看</button>
                  <a href={asset.imageUrl} download={asset.originalName}>下载</a>
                  <button type="button" onClick={() => deleteAsset(asset)}>删除</button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="asset-empty-state">
            <strong>还没有产品白底图</strong>
            <p>点击右上角「上传白底图」，把茶器、咖啡杯、香器、包装等产品的多角度白底图放进这里。</p>
          </div>
        )}
      </section>

      {previewAsset && (
        <div className="asset-preview-modal" role="dialog" aria-modal="true" onClick={() => setPreviewAsset(null)}>
          <div className="asset-preview-inner" onClick={(event) => event.stopPropagation()}>
            <div className="asset-preview-bar">
              <div>
                <strong>{previewAsset.name}</strong>
                <p>{previewAsset.originalName}</p>
              </div>
              <button type="button" onClick={() => setPreviewAsset(null)}>关闭</button>
            </div>
            <img src={previewAsset.imageUrl} alt={previewAsset.name} />
          </div>
        </div>
      )}
    </main>
  );
}

export default function ProductLibraryPage() {
  return (
    <Suspense fallback={<main className="asset-library-page product-library-page" />}>
      <ProductLibraryContent />
    </Suspense>
  );
}

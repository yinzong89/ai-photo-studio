"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState, type ChangeEvent } from "react";
import { useSearchParams } from "next/navigation";

type SceneAsset = {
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

const SCENE_ASSET_SELECTION_KEY = "ai-shoot-scene-asset-selection-v1";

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

function SceneAssetsContent() {
  const searchParams = useSearchParams();
  const isSelectMode = searchParams.get("select") === "1";
  const [assets, setAssets] = useState<SceneAsset[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [status, setStatus] = useState("场景素材会保存到项目本地库，可反复查看和复用。");
  const [previewAsset, setPreviewAsset] = useState<SceneAsset | null>(null);

  const totalSize = useMemo(() => assets.reduce((sum, item) => sum + item.size, 0), [assets]);

  async function loadAssets() {
    setIsLoading(true);
    try {
      const res = await fetch("/api/scene-assets", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "读取场景素材失败");
      setAssets(data.assets || []);
    } catch (error: any) {
      setStatus(error?.message || "读取场景素材失败");
    } finally {
      setIsLoading(false);
    }
  }

  async function uploadSceneAssets(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;

    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));

    setIsUploading(true);
    setStatus(`正在上传 ${files.length} 张场景素材...`);
    try {
      const res = await fetch("/api/scene-assets", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "上传失败");
      setAssets(data.allAssets || []);
      setStatus(`已保存 ${data.assets?.length || files.length} 张场景素材`);
    } catch (error: any) {
      setStatus(error?.message || "上传失败");
    } finally {
      setIsUploading(false);
    }
  }

  function useSceneAsset(asset: SceneAsset) {
    window.localStorage.setItem(SCENE_ASSET_SELECTION_KEY, JSON.stringify({ id: asset.id, selectedAt: Date.now() }));
    window.location.href = `/?sceneAssetId=${encodeURIComponent(asset.id)}`;
  }

  async function deleteAsset(asset: SceneAsset) {
    setStatus(`正在删除 ${asset.name}...`);
    try {
      const res = await fetch("/api/scene-assets", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: asset.id }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "删除失败");
      setAssets(data.assets || []);
      if (previewAsset?.id === asset.id) setPreviewAsset(null);
      setStatus("已删除场景素材");
    } catch (error: any) {
      setStatus(error?.message || "删除失败");
    }
  }

  useEffect(() => {
    loadAssets();
  }, []);

  return (
    <main className="asset-library-page">
      <header className="asset-library-hero">
        <div>
          <p className="eyebrow">SCENE ASSET LIBRARY</p>
          <h1>场景素材</h1>
          <p>专门存放场景参考图。这里的图片只作为环境、空间、氛围与构图关系参考，不描述其中主体。</p>
        </div>
        <div className="asset-library-actions">
          {isSelectMode && <span className="asset-select-hint">点击任意素材即可返回工作台</span>}
          <Link href="/" className="secondary-link">返回工作台</Link>
          <label className="asset-upload-button">
            <input type="file" accept="image/*" multiple onChange={uploadSceneAssets} disabled={isUploading} />
            {isUploading ? "上传中" : "上传场景图"}
          </label>
        </div>
      </header>

      <section className="asset-library-stats" aria-label="场景素材库概览">
        <span><strong>{assets.length}</strong>张场景图</span>
        <span><strong>{formatSize(totalSize)}</strong>本地占用</span>
        <span><strong>项目本地</strong>public/studio-assets</span>
      </section>

      <section className="asset-library-board">
        <div className="asset-library-toolbar">
          <div>
            <h2>素材列表</h2>
            <p>{status}</p>
          </div>
          <button type="button" onClick={loadAssets} disabled={isLoading || isUploading}>刷新</button>
        </div>

        {isLoading ? (
          <div className="asset-empty-state">正在读取场景素材...</div>
        ) : assets.length > 0 ? (
          <div className="asset-library-grid">
            {assets.map((asset, index) => (
              <article className="asset-library-card" key={asset.id}>
                <button type="button" className="asset-library-thumb" onClick={() => (isSelectMode ? useSceneAsset(asset) : setPreviewAsset(asset))}>
                  <img src={asset.imageUrl} alt={asset.name} />
                  <span>{String(index + 1).padStart(2, "0")}</span>
                </button>
                <div className="asset-library-meta">
                  <strong>{asset.name}</strong>
                  <p>{formatDate(asset.createdAt)} / {formatSize(asset.size)}</p>
                </div>
                <div className="asset-library-card-actions">
                  {isSelectMode && <button type="button" onClick={() => useSceneAsset(asset)}>选择此图</button>}
                  <button type="button" onClick={() => setPreviewAsset(asset)}>查看</button>
                  <a href={asset.imageUrl} download={asset.originalName}>下载</a>
                  <button type="button" onClick={() => deleteAsset(asset)}>删除</button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="asset-empty-state">
            <strong>还没有场景素材</strong>
            <p>点击右上角「上传场景图」，把咖啡馆桌面、茶空间、家居陈列、品牌空间等参考图放进这里。</p>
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

export default function SceneAssetsPage() {
  return (
    <Suspense fallback={<main className="asset-library-page" />}>
      <SceneAssetsContent />
    </Suspense>
  );
}

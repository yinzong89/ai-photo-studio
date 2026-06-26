"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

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

const FAVORITE_GALLERY_STORAGE_KEY = "ai-shoot-favorite-gallery-v1";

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

function readFavorites() {
  try {
    const raw = window.localStorage.getItem(FAVORITE_GALLERY_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as WorkHistoryItem[]) : [];
    return Array.isArray(parsed) ? parsed.filter((item) => item?.id && item?.imageUrl && item?.prompt) : [];
  } catch {
    return [];
  }
}

export default function FavoriteGalleryPage() {
  const [works, setWorks] = useState<WorkHistoryItem[]>([]);
  const [previewWork, setPreviewWork] = useState<WorkHistoryItem | null>(null);
  const [expandedPromptId, setExpandedPromptId] = useState("");
  const [status, setStatus] = useState("收藏图库来自你在生成结果或历史记录里收藏的优质图片。");

  function refresh() {
    setWorks(readFavorites());
  }

  function removeFavorite(work: WorkHistoryItem) {
    const next = works.filter((item) => item.id !== work.id);
    setWorks(next);
    window.localStorage.setItem(FAVORITE_GALLERY_STORAGE_KEY, JSON.stringify(next));
    if (previewWork?.id === work.id) setPreviewWork(null);
    setStatus("已取消收藏");
  }

  async function copyPrompt(prompt: string) {
    try {
      await navigator.clipboard.writeText(prompt);
      setStatus("提示词已复制");
    } catch {
      setStatus("复制失败，可以展开后手动复制");
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  return (
    <main className="asset-library-page favorite-library-page">
      <header className="asset-library-hero">
        <div>
          <p className="eyebrow">FAVORITE GALLERY</p>
          <h1>收藏图库</h1>
          <p>把满意的商业摄影图沉淀为优质图库，后续可作为审美参考、案例复盘和客户展示。</p>
        </div>
        <div className="asset-library-actions">
          <Link href="/" className="secondary-link">返回工作台</Link>
          <Link href="/work-history" className="secondary-link">历史记录</Link>
          <button type="button" className="asset-upload-button" onClick={refresh}>刷新收藏</button>
        </div>
      </header>

      <section className="asset-library-stats" aria-label="收藏图库概览">
        <span><strong>{works.length}</strong>张收藏图</span>
        <span><strong>优质图片</strong>人工筛选</span>
        <span><strong>本地记录</strong>localStorage</span>
      </section>

      <section className="asset-library-board">
        <div className="asset-library-toolbar">
          <div>
            <h2>收藏作品</h2>
            <p>{status}</p>
          </div>
        </div>

        {works.length > 0 ? (
          <div className="work-library-grid favorite-work-grid">
            {works.map((work, index) => (
              <article className="work-library-card" key={work.id}>
                <button type="button" className="work-library-thumb" onClick={() => setPreviewWork(work)}>
                  <img src={work.imageUrl} alt={`收藏图库 ${index + 1}`} />
                  <span>{String(index + 1).padStart(2, "0")}</span>
                </button>
                <div className="work-library-meta">
                  <strong>{work.domainName} · {work.lightingName}</strong>
                  <p>{formatWorkTime(work.createdAt)} / {work.sceneName} / {work.ratio}</p>
                </div>
                <div className="asset-library-card-actions">
                  <button type="button" onClick={() => setPreviewWork(work)}>查看</button>
                  <button type="button" onClick={() => setExpandedPromptId(expandedPromptId === work.id ? "" : work.id)}>提示词</button>
                  <button type="button" onClick={() => copyPrompt(work.prompt)}>复制</button>
                  <a href={work.imageUrl} download>下载</a>
                  <button type="button" onClick={() => removeFavorite(work)}>取消收藏</button>
                </div>
                {expandedPromptId === work.id && <pre className="library-prompt-block">{work.prompt}</pre>}
              </article>
            ))}
          </div>
        ) : (
          <div className="asset-empty-state">
            <strong>还没有收藏图片</strong>
            <p>在工作台生成结果或历史记录中点击收藏，图片会进入这里。</p>
          </div>
        )}
      </section>

      {previewWork && (
        <div className="asset-preview-modal" role="dialog" aria-modal="true" onClick={() => setPreviewWork(null)}>
          <div className="asset-preview-inner" onClick={(event) => event.stopPropagation()}>
            <div className="asset-preview-bar">
              <div>
                <strong>{previewWork.domainName} · {previewWork.sceneName}</strong>
                <p>{previewWork.lightingName} / {previewWork.masterName}</p>
              </div>
              <button type="button" onClick={() => setPreviewWork(null)}>关闭</button>
            </div>
            <img src={previewWork.imageUrl} alt={previewWork.domainName} />
            <pre className="library-prompt-block">{previewWork.prompt}</pre>
          </div>
        </div>
      )}
    </main>
  );
}
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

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

const HISTORY_STORAGE_KEY = "ai-shoot-work-history-v1";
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

function readWorks(key: string) {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as WorkHistoryItem[]) : [];
    return Array.isArray(parsed) ? parsed.filter((item) => item?.id && item?.imageUrl && item?.prompt) : [];
  } catch {
    return [];
  }
}

export default function WorkHistoryPage() {
  const [works, setWorks] = useState<WorkHistoryItem[]>([]);
  const [favorites, setFavorites] = useState<WorkHistoryItem[]>([]);
  const [previewWork, setPreviewWork] = useState<WorkHistoryItem | null>(null);
  const [expandedPromptId, setExpandedPromptId] = useState("");
  const [status, setStatus] = useState("历史记录来自当前浏览器本地生成记录。");

  const favoriteIds = useMemo(() => new Set(favorites.map((item) => item.id)), [favorites]);

  function refresh() {
    setWorks(readWorks(HISTORY_STORAGE_KEY));
    setFavorites(readWorks(FAVORITE_GALLERY_STORAGE_KEY));
  }

  function toggleFavorite(work: WorkHistoryItem) {
    const exists = favorites.some((item) => item.id === work.id);
    const next = exists ? favorites.filter((item) => item.id !== work.id) : [work, ...favorites].slice(0, 120);
    setFavorites(next);
    window.localStorage.setItem(FAVORITE_GALLERY_STORAGE_KEY, JSON.stringify(next));
    setStatus(exists ? "已取消收藏" : "已加入收藏图库");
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
    <main className="asset-library-page work-history-page">
      <header className="asset-library-hero">
        <div>
          <p className="eyebrow">WORK HISTORY</p>
          <h1>历史记录</h1>
          <p>这里集中查看生成过的商业摄影图，可放大预览、查看提示词、下载和收藏。</p>
        </div>
        <div className="asset-library-actions">
          <Link href="/" className="secondary-link">返回工作台</Link>
          <Link href="/favorite-gallery" className="secondary-link">收藏图库</Link>
          <button type="button" className="asset-upload-button" onClick={refresh}>刷新记录</button>
        </div>
      </header>

      <section className="asset-library-stats" aria-label="历史记录概览">
        <span><strong>{works.length}</strong>张历史图</span>
        <span><strong>{favorites.length}</strong>张收藏图</span>
        <span><strong>本地记录</strong>localStorage</span>
      </section>

      <section className="asset-library-board">
        <div className="asset-library-toolbar">
          <div>
            <h2>生成作品</h2>
            <p>{status}</p>
          </div>
        </div>

        {works.length > 0 ? (
          <div className="work-library-grid">
            {works.map((work, index) => (
              <article className="work-library-card" key={work.id}>
                <button type="button" className="work-library-thumb" onClick={() => setPreviewWork(work)}>
                  <img src={work.imageUrl} alt={`历史记录 ${index + 1}`} />
                  <span>{String(index + 1).padStart(2, "0")}</span>
                </button>
                <div className="work-library-meta">
                  <strong>{work.domainName} · {work.lightingName}</strong>
                  <p>{formatWorkTime(work.createdAt)} / {work.sceneName} / {work.ratio}</p>
                  <p>{work.masterName} / {work.cameraName} / {work.shotName}</p>
                </div>
                <div className="asset-library-card-actions">
                  <button type="button" onClick={() => setPreviewWork(work)}>查看</button>
                  <button type="button" onClick={() => setExpandedPromptId(expandedPromptId === work.id ? "" : work.id)}>提示词</button>
                  <button type="button" onClick={() => copyPrompt(work.prompt)}>复制</button>
                  <button type="button" onClick={() => toggleFavorite(work)}>{favoriteIds.has(work.id) ? "已收藏" : "收藏"}</button>
                  <a href={work.imageUrl} download>下载</a>
                </div>
                {expandedPromptId === work.id && <pre className="library-prompt-block">{work.prompt}</pre>}
              </article>
            ))}
          </div>
        ) : (
          <div className="asset-empty-state">
            <strong>还没有生成历史</strong>
            <p>在工作台完成一次商业摄影生成后，作品会自动进入这里。</p>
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
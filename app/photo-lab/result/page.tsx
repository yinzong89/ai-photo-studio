"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Work = {
  items?: WorkItem[];
  original?: string;
  result?: string;
  style: {
    id: string;
    name: string;
    tag: string;
    reason: string;
    swatch: string;
  };
  category?: {
    id: string;
    name: string;
    desc: string;
  };
  strength?: number;
  socialSize?: {
    id: string;
    name: string;
    desc: string;
    ratio: string;
  };
  metrics?: Record<string, { label: string; note: string } | number>;
  photoName?: string;
  createdAt: string;
};

type WorkItem = {
  id: string;
  original: string;
  result: string;
  photoName: string;
  metrics: Record<string, { label: string; note: string } | number>;
  source?: "ai" | "local";
  error?: string;
};

const WORK_STORAGE_KEY = "photo-lab-latest-work";

export default function ResultPage() {
  const router = useRouter();
  const [work] = useState<Work | null>(() => {
    if (typeof window === "undefined") return null;

    const raw = sessionStorage.getItem(WORK_STORAGE_KEY);
    if (!raw) return null;

    try {
      return JSON.parse(raw) as Work;
    } catch {
      return null;
    }
  });
  const [activeId, setActiveId] = useState("");

  useEffect(() => {
    if (!work) {
      router.replace("/photo-lab");
    }
  }, [router, work]);

  if (!work) {
    return (
      <main className="lab-shell">
        <section className="result-empty">正在读取结果...</section>
      </main>
    );
  }

  const items = work.items?.length
    ? work.items
    : work.original && work.result
      ? [{ id: "legacy", original: work.original, result: work.result, photoName: work.photoName ?? "photo", metrics: work.metrics ?? {} }]
      : [];
  const activeItem = items.find((item) => item.id === activeId) ?? items[0];

  if (!activeItem) {
    return (
      <main className="lab-shell">
        <section className="result-empty">没有可显示的修图结果，请返回重新处理。</section>
      </main>
    );
  }

  const metrics: Array<[string, { label: string; note: string }]> = [
    ["曝光", getMetric(activeItem, "exposure")],
    ["对比", getMetric(activeItem, "contrast")],
    ["色温", getMetric(activeItem, "warmth")],
    ["清晰感", getMetric(activeItem, "clarity")],
  ];

  function downloadImage() {
    if (!activeItem) return;
    const link = document.createElement("a");
    link.href = activeItem.result;
    link.download = `照片研究所-${activeItem.photoName || Date.now()}.jpg`;
    link.click();
  }

  return (
    <main className="lab-shell result-shell">
      <section className="result-header">
        <Link className="back-link" href="/photo-lab">
          返回重做
        </Link>
        <div>
          <p className="eyebrow">RESULT</p>
          <h1>前后对比</h1>
        </div>
        <button type="button" className="primary-btn is-compact" onClick={downloadImage}>
          下载高清图
        </button>
      </section>

      <section className="result-grid">
        <div className="compare-workbench">
          <div className="equal-compare">
            <figure>
              <span>Before 原图</span>
              <img src={activeItem.original} alt="原始照片" />
            </figure>
            <figure>
              <span>After 效果</span>
              <img src={activeItem.result} alt="处理后照片" />
            </figure>
          </div>

          {items.length > 1 && (
            <div className="result-batch-strip">
              {items.map((item, index) => (
                <button
                  type="button"
                  key={item.id}
                  className={item.id === activeItem.id ? "is-selected" : ""}
                  onClick={() => setActiveId(item.id)}
                >
                  <img src={item.result} alt={`批量结果 ${index + 1}`} />
                  <span>{index + 1}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <aside className="result-side">
          <div className="side-block">
            <p className="eyebrow">STYLE</p>
            <div className="style-swatch large" style={{ background: work.style.swatch }} />
            <h2>{work.style.name}</h2>
            <strong className="result-pill">
              {work.category?.name ?? work.style.tag} / {work.socialSize?.name ?? "社媒尺寸"} / 强度 {work.strength ?? 72}%
            </strong>
            <p>{activeItem.source === "local" ? "AI 修图接口暂不可用，本张已使用本地滤镜兜底。" : "已使用真实 AI 修图接口处理。"}</p>
            <p>{work.style.reason}</p>
          </div>

          <div className="side-block">
            <h2>照片体检</h2>
            <div className="result-metrics">
              {metrics.map(([name, metric]) => (
                <div className="metric-card small" key={name}>
                  <span>{name}</span>
                  <strong>{metric.label}</strong>
                  <small>{metric.note}</small>
                </div>
              ))}
            </div>
          </div>

          <div className="side-block">
            <h2>下一步</h2>
            <p>如果这个闭环转化顺畅，下一版可以接入真实 AI 修图接口，并增加批量处理、社媒尺寸和付费下载。</p>
          </div>
        </aside>
      </section>
    </main>
  );
}

function getMetric(work: WorkItem, key: string) {
  const value = work.metrics?.[key];
  if (typeof value === "object" && value && "label" in value && "note" in value) {
    return value;
  }
  return { label: "已优化", note: "已根据推荐风格处理" };
}

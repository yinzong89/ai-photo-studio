"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Work = {
  original: string;
  result: string;
  style: {
    id: string;
    name: string;
    tag: string;
    reason: string;
    swatch: string;
  };
  metrics: Record<string, { label: string; note: string } | number>;
  photoName: string;
  createdAt: string;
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
  const [compare, setCompare] = useState(50);

  useEffect(() => {
    if (!work) {
      router.replace("/");
    }
  }, [router, work]);

  if (!work) {
    return (
      <main className="lab-shell">
        <section className="result-empty">正在读取结果...</section>
      </main>
    );
  }

  const metrics: Array<[string, { label: string; note: string }]> = [
    ["曝光", getMetric(work, "exposure")],
    ["对比", getMetric(work, "contrast")],
    ["色温", getMetric(work, "warmth")],
    ["清晰感", getMetric(work, "clarity")],
  ];

  function downloadImage() {
    if (!work) return;
    const link = document.createElement("a");
    link.href = work.result;
    link.download = `照片研究所-${Date.now()}.jpg`;
    link.click();
  }

  return (
    <main className="lab-shell result-shell">
      <section className="result-header">
        <Link className="back-link" href="/">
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
        <div className="compare-stage" style={{ "--compare": `${compare}%` } as CSSProperties}>
          <img className="compare-image" src={work.result} alt="处理后照片" />
          <div className="before-layer">
            <img className="compare-image before-image" src={work.original} alt="原始照片" />
          </div>
          <input
            className="compare-slider"
            type="range"
            min="0"
            max="100"
            value={compare}
            onChange={(event) => setCompare(Number(event.target.value))}
            aria-label="前后对比滑杆"
          />
          <span className="compare-label is-left">Before</span>
          <span className="compare-label is-right">After</span>
        </div>

        <aside className="result-side">
          <div className="side-block">
            <p className="eyebrow">STYLE</p>
            <div className="style-swatch large" style={{ background: work.style.swatch }} />
            <h2>{work.style.name}</h2>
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

function getMetric(work: Work, key: string) {
  const value = work.metrics[key];
  if (typeof value === "object" && value && "label" in value && "note" in value) {
    return value;
  }
  return { label: "已优化", note: "已根据推荐风格处理" };
}

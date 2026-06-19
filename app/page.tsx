"use client";

import { useEffect, useState } from "react";
import { buildPrompt } from "@/lib/promptEngine";

export default function Home() {
  const [knowledge, setKnowledge] = useState<any>(null);
  const [category, setCategory] = useState("茶器");
  const [style, setStyle] = useState("东方美学");
  const [scene, setScene] = useState("茶空间");
  const [prompt, setPrompt] = useState("");

  useEffect(() => {
    fetch("/knowledge/photographyKnowledge.json")
      .then((res) => res.json())
      .then((data) => setKnowledge(data));
  }, []);

  function generatePrompt() {
    if (!knowledge) {
      setPrompt("知识库还没加载完成");
      return;
    }

    const result = buildPrompt(knowledge, category, style, scene);
    setPrompt(result);
  }

  return (
    <main style={{ padding: 40, maxWidth: 1000 }}>
      <h1>AI-SHOOT 知识库 Prompt 引擎</h1>

      <p>
        知识库状态：
        {knowledge ? `已加载 ${Object.keys(knowledge.sheets).length} 个知识表` : "加载中..."}
      </p>

      <select value={category} onChange={(e) => setCategory(e.target.value)}>
        <option>茶器</option>
        <option>杯饮器具</option>
        <option>咖啡</option>
        <option>食品</option>
        <option>文创</option>
      </select>

      <br /><br />

      <select value={style} onChange={(e) => setStyle(e.target.value)}>
        <option>东方美学</option>
        <option>自然生活</option>
        <option>极简高级</option>
        <option>新中式</option>
        <option>电商主图</option>
      </select>

      <br /><br />

      <select value={scene} onChange={(e) => setScene(e.target.value)}>
        <option>茶空间</option>
        <option>桌面静物</option>
        <option>人物持器</option>
        <option>窗边自然光</option>
        <option>品牌海报</option>
      </select>

      <br /><br />

      <button onClick={generatePrompt}>生成 Prompt</button>

      <pre style={{ marginTop: 30, whiteSpace: "pre-wrap" }}>
        {prompt}
      </pre>
    </main>
  );
}
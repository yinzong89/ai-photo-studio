"use client";

import { useState } from "react";

export default function Home() {
  const [prompt, setPrompt] = useState("");

  function handleGenerate() {
    setPrompt(
      `高端商业摄影，一件产品置于东方美学场景中，柔和自然光，干净背景，浅景深，真实材质质感，克制构图，适合电商主图、小红书封面和品牌海报。画面安静、温润、有高级感。`
    );
  }

  function copyPrompt() {
    navigator.clipboard.writeText(prompt);
    alert("Prompt 已复制");
  }

  return (
    <main className="min-h-screen bg-[#f7f3ea] text-[#1f1b16] px-6 py-12">
      <section className="max-w-6xl mx-auto">
        <p className="text-sm tracking-widest uppercase opacity-60">
          AI-SHOOT.CN
        </p>

        <h1 className="mt-6 text-5xl font-bold leading-tight">
          上传一张产品图，
          <br />
          生成商业摄影方案
        </h1>

        <p className="mt-6 text-lg opacity-70 max-w-2xl">
          为茶器、咖啡、文创、食品、家居品牌生成高质感商业摄影 Prompt。
        </p>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-3xl bg-white p-8 shadow-sm border">
            <label className="block text-sm mb-3">上传产品图</label>
            <input type="file" className="block w-full rounded-xl border p-4 bg-[#fafafa]" />

            <label className="block text-sm mt-6 mb-3">上传参考图</label>
            <input type="file" className="block w-full rounded-xl border p-4 bg-[#fafafa]" />

            <label className="block text-sm mt-6 mb-3">产品品类</label>
            <select className="block w-full rounded-xl border p-4 bg-[#fafafa]">
              <option>茶器</option>
              <option>咖啡</option>
              <option>文创</option>
              <option>食品</option>
              <option>家居</option>
            </select>

            <label className="block text-sm mt-6 mb-3">视觉风格</label>
            <select className="block w-full rounded-xl border p-4 bg-[#fafafa]">
              <option>东方美学</option>
              <option>极简高级</option>
              <option>自然生活</option>
              <option>电商主图</option>
              <option>小红书封面</option>
            </select>

            <button
              onClick={handleGenerate}
              className="mt-8 rounded-full bg-black text-white px-8 py-4"
            >
              生成摄影 Prompt
            </button>
          </div>

          <div className="rounded-3xl bg-[#1f1b16] text-white p-8 shadow-sm">
            <p className="text-sm opacity-60 mb-4">生成结果</p>

            {prompt ? (
              <>
                <div className="rounded-2xl bg-white/10 p-5 leading-8 text-sm">
                  {prompt}
                </div>

                <button
                  onClick={copyPrompt}
                  className="mt-6 rounded-full bg-white text-black px-6 py-3"
                >
                  复制 Prompt
                </button>
              </>
            ) : (
              <p className="opacity-50">
                上传图片并选择风格后，这里会生成商业摄影提示词。
              </p>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
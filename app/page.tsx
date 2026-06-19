export default function Home() {
  return (
    <main className="min-h-screen bg-[#f7f3ea] text-[#1f1b16] px-6 py-12">
      <section className="max-w-5xl mx-auto">
        <p className="text-sm tracking-widest uppercase opacity-60">
          AI-SHOOT.CN
        </p>

        <h1 className="mt-6 text-5xl font-bold leading-tight">
          上传一张产品图，
          <br />
          生成商业摄影大片
        </h1>

        <p className="mt-6 text-lg opacity-70 max-w-2xl">
          为茶器、咖啡、文创、食品、家居品牌生成高质感场景图。
        </p>

        <div className="mt-10 rounded-3xl bg-white p-8 shadow-sm border">
          <label className="block text-sm mb-3">
            上传产品图片
          </label>

          <input
            type="file"
            className="block w-full rounded-xl border p-4 bg-[#fafafa]"
          />

          <button className="mt-6 rounded-full bg-black text-white px-8 py-4">
            开始生成
          </button>
        </div>
      </section>
    </main>
  );
}
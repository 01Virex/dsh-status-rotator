/**
 * 真浏览器跑逐字符配色回归页(dev-only,不随 npm 包发布)。
 *
 * scripts/char-colors-test.html 用真实 lib/client.js + 真 DOM 验证
 * config.gradient.charColors 的渲染与回退:类名、内联 background-*、注入的
 * charflow 关键帧、区间覆盖、打字机锚定整句宽,以及「配置关闭后 removeProperty」。
 *
 * 八个场景(每个场景一个独立页面加载,互不污染):
 *   ① ?case=default     不配置 charColors:老行为不变(无任何逐字符痕迹)
 *   ② ?case=palette     palette 3 色 × 6 字:6 组硬停靠点,颜色 0,1,2,0,1,2 循环
 *   ③ ?case=override    区间覆盖 from:1,to:2:#00ff88:第 2、3 个字变色且位置对应
 *   ④ ?case=shimmer-on  keepShimmer:true:shimmer 类 + 两层 background-size + charflow
 *   ⑤ ?case=shimmer-off keepShimmer:false:无 shimmer 类 + 单层 background-size + 无关键帧
 *   ⑥ ?case=fallback    外部配置先开后关(轮询重载):内联 background-* 全部被移除
 *   ⑦ ?case=invalid     palette 全是非法值:不接管文字(不会 color:transparent 却没背景)
 *   ⑧ ?case=typing      typeSpeedMs>0:打字进行中 background-size 第二层仍是整句宽
 *
 * 用法:
 *   node scripts/run-char-colors-test.cjs [--browser=<path>]
 * (本机 runner 只探测 Linux 路径;Windows 上必须显式传 --browser)
 */
const { runPageTest } = require("./browser-test-runner.cjs");

const scenarios = [
	{ query: "?case=default", label: "逐字符配色:默认关闭(老行为不变)" },
	{ query: "?case=palette", label: "逐字符配色:调色板循环上色" },
	{ query: "?case=override", label: "逐字符配色:区间覆盖" },
	{ query: "?case=shimmer-on", label: "逐字符配色:保留流光" },
	{ query: "?case=shimmer-off", label: "逐字符配色:关闭流光" },
	{ query: "?case=fallback", label: "逐字符配色:配置关闭后回退" },
	{ query: "?case=invalid", label: "逐字符配色:非法配色不接管" },
	{ query: "?case=typing", label: "逐字符配色:打字机锚定整句宽" },
	{ query: "?case=gradient-on", label: "逐字符配色:与整句渐变同开时压掉 flow 动画" },
	{ query: "?case=solid", label: "文字颜色:单色模式上色" },
	{ query: "?case=solid-default", label: "文字颜色:单色默认取 DSH 状态行令牌" },
	{ query: "?case=solid-default-dark", label: "文字颜色:默认色随主题解析成深色档" },
	{ query: "?case=rainbow-wins", label: "文字颜色:炫彩优先于单色" },
];

/**
 * 跑一个场景;驱动层抛异常时重试一次。
 * 共享驱动 scripts/browser-test-runner.cjs 在 Windows 上偶发 EBUSY:浏览器刚建好
 * DevToolsActivePort 还没写完,驱动就 readFileSync 了。这是启动竞态,不是页面断言失败,
 * 重试一次即可(页面自身的失败走 result.pass === false,不会触发重试)。
 */
const runScenario = async (scenario, attempt) => {
	try {
		return await runPageTest({
			file: "char-colors-test.html",
			label: scenario.label,
			query: scenario.query,
			timeoutMs: 60000,
		});
	} catch (error) {
		if (attempt >= 2) throw error;
		console.log("  ! 驱动启动竞态,重试一次: " + ((error && error.message) || error));
		return runScenario(scenario, attempt + 1);
	}
};

(async () => {
	let failed = 0;
	for (const scenario of scenarios) {
		const result = await runScenario(scenario, 1);
		if (result.missingBrowser) process.exit(2);
		if (result.noCdp) process.exit(3);
		if (!result.pass) failed += 1;
	}
	if (failed > 0) console.log(`\n${failed}/${scenarios.length} 个场景失败`);
	process.exit(failed > 0 ? 1 : 0);
})().catch((error) => {
	console.error("runner 异常:", error);
	process.exit(4);
});

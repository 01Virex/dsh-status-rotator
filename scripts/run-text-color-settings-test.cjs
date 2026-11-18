/**
 * 跑「文字颜色」设置组的真浏览器回归页(dev-only,不随 npm 包发布)。
 *
 * scripts/text-color-settings-test.html 用真实 lib/client.js + 假宿主 + 真 DOM 验证
 * 单色 / 炫彩 互斥模式、折叠收纳、保存与恢复默认。
 *
 * 用法:
 *   node scripts/run-text-color-settings-test.cjs [--browser=<path>]
 * (本机 runner 只探测 Linux 路径;Windows 上必须显式传 --browser)
 */
const { runPageTest } = require("./browser-test-runner.cjs");

/**
 * 驱动层抛异常时重试一次:共享驱动在 Windows 上偶发 EBUSY(浏览器刚建好
 * DevToolsActivePort 还没写完,驱动就 readFileSync 了)。页面断言失败不会走这里。
 */
const run = async (attempt) => {
	try {
		return await runPageTest({
			file: "text-color-settings-test.html",
			label: "文字颜色:单色 / 炫彩 互斥 + 保存",
			timeoutMs: 60000,
		});
	} catch (error) {
		if (attempt >= 2) throw error;
		console.log("  ! 驱动启动竞态,重试一次: " + ((error && error.message) || error));
		return run(attempt + 1);
	}
};

run(1).catch((error) => {
	console.error(String((error && error.stack) || error));
	process.exit(1);
});

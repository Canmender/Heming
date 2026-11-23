"use strict";
/** 内置 magpie 托管（d.91）：路径解析、启动就绪、超时回收、状态口径。 */
const test = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { createMagpieHost, resolveBinaryPath, DEFAULT_PORT } = require("./magpie-host");

function fakeChild() {
  const child = new EventEmitter();
  child.pid = 4242;
  child.exitCode = null;
  child.signalCode = null;
  child.stdout = new EventEmitter();
  child.stderr = new EventEmitter();
  child.kill = () => {
    child.exitCode = 0;
    child.emit("exit", 0, null);
  };
  return child;
}

function okHealth(version = "0.1.3246") {
  return async () => ({
    ok: true,
    json: async () => ({ name: "magpie", version }),
  });
}

function clock(start = 1_000) {
  let t = start;
  return {
    now: () => t,
    sleep: async (ms) => {
      t += ms;
    },
  };
}

function hostWith(overrides = {}) {
  const child = overrides.child ?? fakeChild();
  const kills = [];
  // 同一个假时钟：now 与 sleep 必须共享时间轴，否则就绪轮询永远等不到 deadline。
  const fakeClock = clock();
  const host = createMagpieHost({
    binaryPath: "C:/fake/magpie-core.exe",
    spawn: () => child,
    fetchImpl: async () => ({ ok: false, json: async () => ({}) }),
    sleep: fakeClock.sleep,
    now: fakeClock.now,
    exists: () => true,
    killTree: (target) => {
      kills.push(target);
      target.exitCode = 0;
      target.emit("exit", 0, null);
    },
    log: () => {},
    ...overrides,
  });
  return { host, child, kills };
}

test("resolveBinaryPath：打包/开发/环境变量覆盖", () => {
  assert.equal(
    resolveBinaryPath({ isPackaged: true, resourcesPath: "R", appDir: "A", platform: "win32", env: {} }),
    require("node:path").join("R", "magpie", "magpie-core.exe"),
  );
  assert.equal(
    resolveBinaryPath({ isPackaged: false, resourcesPath: "R", appDir: "A", platform: "win32", env: {} }),
    require("node:path").join("A", "resources", "magpie", "magpie-core.exe"),
  );
  assert.equal(
    resolveBinaryPath({ isPackaged: true, resourcesPath: "R", appDir: "A", platform: "linux", env: {} }),
    require("node:path").join("R", "magpie", "magpie-core"),
  );
  assert.equal(
    resolveBinaryPath({
      isPackaged: true,
      resourcesPath: "R",
      appDir: "A",
      platform: "win32",
      env: { HEMING_MAGPIE_BIN: " D:/x/magpie.exe " },
    }),
    "D:/x/magpie.exe",
  );
});

test("没有二进制：启动给出可执行提示，不自称运行中", async () => {
  const { host } = hostWith({ exists: () => false });
  assert.equal(host.status().available, false);
  assert.equal(host.status().running, false);
  await assert.rejects(() => host.start(), /安装包不完整/);
});

test("端口上已有 magpie（用户自己开的）→ 直接采用：不 spawn、stop 不杀它", async () => {
  let spawns = 0;
  const child = fakeChild();
  const { host } = hostWith({
    child,
    spawn: () => {
      spawns += 1;
      return child;
    },
    fetchImpl: async () => ({ ok: true, json: async () => ({ name: "magpie", version: "0.1.3246" }) }),
  });

  const started = await host.start();
  expectAdopted(started);
  assert.equal(spawns, 0);
  assert.equal(host.status().running, true);
  assert.equal(host.status().external, true);

  await host.stop();
  assert.equal(host.status().running, false);
  assert.equal(host.status().external, false);
  assert.equal(spawns, 0); // 自始至终没拉起也没杀掉外部进程
});

function expectAdopted(started) {
  assert.equal(started.version, "0.1.3246");
  assert.equal(started.external, true);
}

test("启动成功：spawn serve、等到 /api/hello 就绪并记录版本；stop 回收整树", async () => {
  const spawned = [];
  const mainEnvBefore = process.env.ELECTRON_RUN_AS_NODE;
  let probes = 0;
  const { host, child } = hostWith({
    spawn: (...args) => {
      spawned.push(args);
      return child;
    },
    // 第一次探活（采用检查）失败 → 走 spawn；之后探活成功 → 就绪
    fetchImpl: async (url) => {
      assert.match(String(url), /\/api\/hello$/);
      probes += 1;
      if (probes === 1) return { ok: false, json: async () => ({}) };
      return { ok: true, json: async () => ({ name: "magpie", version: "0.1.3246" }) };
    },
  });

  const result = await host.start();
  assert.equal(result.port, DEFAULT_PORT);
  assert.equal(result.version, "0.1.3246");
  assert.equal(spawned.length, 1);
  assert.equal(spawned[0][1].join(" "), "serve");
  assert.equal(spawned[0][2].windowsHide, true);
  // REQ-014 方案 A：只给内核子进程切 Node 模式；主进程 env 不能被污染。
  assert.equal(spawned[0][2].env.ELECTRON_RUN_AS_NODE, "1");
  assert.equal(spawned[0][2].env.MAGPIE_GATEWAY, `http://127.0.0.1:${DEFAULT_PORT}`);
  assert.equal(process.env.ELECTRON_RUN_AS_NODE, mainEnvBefore, "主进程 env 不能被污染");
  assert.equal(host.status().running, true);
  assert.equal(host.status().version, "0.1.3246");

  await host.stop();
  assert.equal(host.status().running, false);
  assert.equal(host.status().version, undefined);
});

test("就绪超时：回收进程并带出 stderr 尾巴", async () => {
  const child = fakeChild();
  let probes = 0;
  const { host } = hostWith({
    child,
    // 第一次探活是「采用检查」（失败 → spawn）；第二次起监听器已挂好，喂 stderr 尾巴
    fetchImpl: async () => {
      probes += 1;
      if (probes === 2) {
        child.stderr.emit("data", "listen tcp 127.0.0.1:3425: bind: address already in use\n");
      }
      return { ok: false, json: async () => ({}) };
    },
    readyTimeoutMs: 2_000,
  });
  await assert.rejects(host.start(), /没有在规定时间内就绪/);
  assert.equal(child.exitCode, 0); // 被回收
  assert.match(host.status().stderrTail.join("\n"), /address already in use/);
});

test("子进程启动后立即崩溃：提前判失败，不空等满 30s 就绪窗口", async () => {
  let probes = 0;
  const child = fakeChild();
  const { host } = hostWith({
    child,
    // 采用检查失败 → spawn；spawn 一返回子进程就崩（exit 处理里把 child 置空）
    spawn: () => {
      queueMicrotask(() => child.emit("exit", 1, null));
      return child;
    },
    fetchImpl: async () => {
      probes += 1;
      return { ok: false, json: async () => ({}) };
    },
    readyTimeoutMs: 30_000,
  });
  await assert.rejects(() => host.start(), /没有在规定时间内就绪/);
  // 崩溃后 readyTimeoutMs 还有 30s，若 bug 复现（`&& !starting` 恒假）会在循环里空转 ~60 次；
  // 正确行为是 running() 一变 false 就 break，探活次数远小于此。
  assert.ok(probes < 10, `崩溃后仍空转了 ${probes} 次探活，没有提前判失败`);
  assert.equal(host.status().running, false);
});

test("/api/hello 不是 magpie：不认作就绪（防连到别的本机服务）", async () => {
  const { host } = hostWith({
    fetchImpl: async () => ({ ok: true, json: async () => ({ name: "other-service", version: "1" }) }),
    readyTimeoutMs: 1_000,
  });
  await assert.rejects(() => host.start(), /没有在规定时间内就绪/);
});

test("start 并发只拉起一个进程；running 时重复 start 不再 spawn", async () => {
  let spawns = 0;
  let probes = 0;
  const child = fakeChild();
  const { host } = hostWith({
    child,
    spawn: () => {
      spawns += 1;
      return child;
    },
    // 采用检查失败 → spawn；后续探活成功
    fetchImpl: async () => {
      probes += 1;
      if (probes === 1) return { ok: false, json: async () => ({}) };
      return { ok: true, json: async () => ({ name: "magpie", version: "0.1.3246" }) };
    },
  });
  await Promise.all([host.start(), host.start()]);
  assert.equal(spawns, 1);
  await host.start();
  assert.equal(spawns, 1);
});

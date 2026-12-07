# CLAUDE.md

## 项目经验库

Colin 所有项目的经验沉淀在 https://github.com/Universesboy/experience-hub （本项目在经验库里的名字：`coach-health`）。

开工前（规划或实现任何功能之前）：
1. 如果 `../experience-hub` 不存在，先 `git clone https://github.com/Universesboy/experience-hub ../experience-hub`。
2. 运行 `python ../experience-hub/tools/exp.py brief --stage <plan|build|market|launch|mature> --tags <3–6 个相关标签> --project coach-health`。
3. 把适用的经验写成具体的实现或验收要求，在计划里列出用到的 EXP 编号；不适用的写一句原因。

收工后（PR 合并或一个阶段结束）：
1. `python ../experience-hub/tools/exp.py used <用到的 id> --result helpful|harmful`。
2. `python ../experience-hub/tools/exp.py harvest . --project coach-health --since <上次采集日期>`，按经验库 SYSTEM.md 第 4 节提炼新经验，在 experience-hub 开 PR。

## 提交前必跑

交付 PR 前按顺序跑完，全部通过才算完成，结果写进 PR 的「测试」段：
1. `npm run typecheck`
2. `npm test`（vitest，约 3 秒）

同样的两步也在 CI（`.github/workflows/ci.yml`）里跑。

然后本地审查：运行 `/code-review`；diff 改到 `.github/sensitive-paths.txt` 里的路径时，再跑 `/security-review`。

审查最多 3 轮（审查 → 修复 = 1 轮）。第 2 轮起只审上一轮之后的新改动，不重复已报过的问题；同一类问题一次修完所有出现处。3 轮后仍有 Important 没解决，就停下，在 PR 里写清剩余问题和另一种实现思路，交给 Colin 决定。原因：后面几轮多半在挑早就存在的代码，连续卡住通常说明思路要换。

PR 描述用 `.github/pull_request_template.md`，「审查记录」里那一行 `审查：轮次=…；Important=…（已修 …）；Nit=…` 保持原格式，经验库靠它统计审查效果。


## 合并后跟进（确认上线）

PR 合并不等于上线（经验库 EXP-0051）。你开的 PR 由你跟到上线：
1. 开 PR 后订阅它的动态；CI 失败、冲突自己修；带 needs-colin 的告诉 Colin 在等他做什么。
2. 合并后 30 分钟内确认上线：运行 `python ../experience-hub/tools/ship_watch.py --repo health-intelligence --no-branches`（没有 `../experience-hub` 就先 clone），要看到一次成功的部署 run 包含合并提交。合并到 main（含 colin-ok 自动合并）会自动启动 Deploy，等它跑完；Deploy 失败在「Check the Cloudflare token is set」说明仓库缺 Cloudflare 密钥，只有 Colin 能补（docs/SETUP.md「自动部署」）。要重新部署：Actions → Deploy → Run workflow。
3. 部署后打开 https://health.coachchalk.com（在 Cloudflare Access 后面，只能确认登录页在线） 冒烟；能测的改动实际点一遍。
4. 在线程里回报一行：「已上线：部署 run 链接 + 提交短号」，或「未上线：卡在哪 + Colin 要做的一步（附链接）」。确认上线之前不说「完成」。

兜底：每天早上 experience-hub 的「上线状态看板」issue 汇总所有仓库的未合并、未上线、部署失败和定时任务失败，新问题会 @Colin（`tools/ship_watch.py`）。

## 合并权限（按风险分级）

开 PR 时先定档，写在 PR「风险」段第一行（`风险档：低 / 中 / 高`）。一个 PR 里混了几档按最高的算，拿不准按高一档算。

| 档 | 什么算 | 谁合并 |
|---|---|---|
| 低 | 只改文档或帮助中心文字；只加测试、不改实现；依赖补丁版本升级（x.y.Z 只动最后一位） | 开 PR 的线程自己合并 |
| 中 | 新页面、新接口、界面改动、非敏感重构，以及其他不属于低和高的改动 | 开 PR 的线程自己合并，早晚简报事后列出 |
| 高 | 命中 `.github/sensitive-paths.txt`（PR 带 `needs-colin`）；钱、权限、会删改数据的迁移、部署、公共接口大改、换架构 | Colin 逐个加 `colin-ok`，见下面「敏感改动」 |

- 低风险和中风险自合并的条件，缺一条就不合并，修到满足为止，修不了就在线程里告诉 Colin 卡在哪：「提交前必跑」全部通过；CI 全绿；没有 `needs-colin`；`/code-review` 由没写这段改动的子代理执行，没有未解决的 Important。满足后 squash 合并，按「合并后跟进」跟到上线，低风险在线程里回报一行「已自合并（低风险）：PR 链接 + 上线结果」。
- 不算低风险的文档：`CLAUDE.md`、`AGENTS.md`、`REVIEW.md`、`DESIGN.md` 和 `.claude/` 里给 Agent 定规则的文件。改它们的 PR 不自合并，等 Colin 本人说合并。
- 中风险（2026-12-07 Colin 选「收窄闸门，其余自动合并」）：和低风险一样自合并。另加两条：PR「回滚」段写清怎么撤回；合并后在线程里回报一行「已自合并（中风险）：PR 链接 + 用户会看到什么变化 + 上线结果」。06:50 早间简报和 22:50 晚间复盘按编号列出上次简报以来自合并的 PR，Colin 回「撤 2」就由开 PR 的线程 revert 并跟到上线。
- 高风险：规则不变。PR 的「风险」和「回滚」两段要写具体：最可能出什么问题、怎么撤回、迁移要不要额外步骤。
- 只加不删的迁移不算高风险：本 PR 新增的迁移文件只有 `CREATE TABLE`、`CREATE INDEX`、`ALTER TABLE … ADD COLUMN` 时，`Sensitive paths` 检查自动放行，跟着它变的 `migrations/meta/` 和只加行的 `src/db/schema.ts` 一起放行，不加 `needs-colin`，按 PR 里其他改动定档。只改表结构文件、没有对应迁移的不放行；`schema.ts` 里改或删已有的行（比如改某一列的定义）不放行。改或删已有迁移，或迁移里有 `DROP`、`DELETE`、`UPDATE`、`INSERT`、改名、触发器，仍然是高风险。

## 敏感改动

改到 `.github/sensitive-paths.txt` 里的路径（健康数据入口与令牌、跨应用读取、迁移、部署和 CI）时，`Sensitive paths` 检查会加 `needs-colin` 标签并失败，等 Colin 本人加 `colin-ok`。Colin 加 `colin-ok` 就是同意合并并上线：`Merge on colin-ok` workflow 会在被标记的提交上重跑检查、squash 合并并启动 Deploy（有迁移先记 D1 还原点），见 docs/SETUP.md「自动部署」。Agent 不给 PR 加 `colin-ok`，不合并、也不开 auto-merge 带 `needs-colin` 的 PR；Colin 说「全部合并」时，也要把这类 PR 单独列出来等他点名确认。审查规则见 `REVIEW.md`。

## 界面设计

改界面或让 AI 生成页面前，先读根目录 `DESIGN.md`（Coachchalk 家族设计系统，三个仓库同一份，以 AI-Coach-OS 的为准）。评审发现的问题先记进它的 Feedback Log，规则先改 DESIGN.md 再改代码；改完运行 `python3 scripts/check_design.py DESIGN.md`，必须 0 error。

## 收工交接（handoff）

每次收工都写交接，做完没做完都写。下一次会话读交接和里面点名的文件就能接上，不用翻全部历史。

写在哪：PR 描述里「审查记录」之前加一段「## 交接」；没有 PR 就写在线程最后一条回复里。这次的工作有任务卡（`../experience-hub/ops/backlog.json` 里的 `T-xxxx`）时，同时写进卡，然后在 experience-hub 开 PR：做完用 `python ../experience-hub/tools/backlog.py done <卡号> --handoff <文件>`，没做完用 `handoff`，被卡住用 `block <卡号> --on "colin:…"`。只在消息里说一遍不算交接。

内容，每项一两行，没有就写「无」：
1. 任务卡编号（没有写「无卡」）和项目
2. 做了什么
3. 改了哪些文件
4. 技术决策和原因
5. 跑了什么测试
6. 测试结果（带数字）
7. 已知问题
8. 剩余工作
9. 建议下一步
10. 下一次接手先读的 3 个文件（写路径，按阅读顺序）

没做完的再加四项：完成到哪、卡在哪、试过什么、为什么停。

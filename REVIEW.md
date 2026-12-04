# 审查规则（Coach Health）

给 `/code-review`、`/security-review` 和以后的云端 Code Review 用。项目背景见 CLAUDE.md，这里只写审查怎么判。

## 这里什么算 Important
- 健康数据外泄：没经过 Cloudflare Access 或来源令牌就能读写数据；令牌明文入库或进日志（只存 SHA-256）；原始数据或个人信息进日志、错误信息、仓库（EXP-0011）。
- 跨应用越界：直接读 Coachchalk 的数据库，而不是走 Work Feed（EXP-0004）。
- 缺失画成 0：没记录的指标显示成 0 或估计值，百分比把没到期的算进去（EXP-0007）。
- 时间：业务日期没按 America/Vancouver 算，定时任务假设了固定 UTC 偏移，或测试依赖运行当天（EXP-0012、EXP-0013）。
- 迁移不可逆：删表、删列、改列类型，且没有回滚说明（EXP-0008）。
- 导入不幂等：同一批数据重放会重复入库，或队列重试会写两次。
- AI 解析结果没经确认就写库（EXP-0005）。

## 每次必查
- diff 改到 `.github/sensitive-paths.txt` 里的路径时，逐条说明风险。
- 新增路由有测试，且没有 Access、令牌错误或已撤销三种情况都被拒绝。

## 不要报
- 只是格式、命名风格、类型检查能发现的问题。
- `migrations/meta/`、`package-lock.json`、生成文件。
- Nit 每次最多 5 条。

## 每条发现的格式
写明 `file:line`、会出什么错（触发条件 → 结果）、怎么修。说不出具体触发条件的，不要报成 Important。

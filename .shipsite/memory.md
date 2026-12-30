# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
_(none yet)_

## Open issues
- 2026-12-29 · 站长 Cloudflare 浏览器本月 held，render_draft 全程不可用；设计阶段用 self_check_draft（源级检查）代替渲染自检，草稿以未渲染状态交付。 — why: owner_browser_unavailable:cloud_browser_held，2026-12-29 设计阶段两次尝试均失败；属站长成本选择，非设计缺陷。 (from run_f0839a94-fd6-design)

## Lessons
- 2026-12-29 · 本站 file-transform 能力绑定必须带 targetMimeType（如 image/png）且仅支持图片输出；视频剥离超出该能力族，不要声明视频转换。 — why: 首版契约因缺 targetMimeType 被校验拒绝；能力族本身不处理视频。 (from run_f0839a94-fd6-design)

**Серверный код и исходники нативных приложений — только в приватных репозиториях.** Перед публикацией соблюдайте [правило закрытых исходников](https://github.com/anyminus/app/blob/main/docs/ci-policy.md#закрытые-исходники).

## Standing production authorization — owner decision 2026-12-12

The [shared AnyMinus publication policy](https://github.com/anyminus/app/blob/main/docs/ci-policy.md#публикация-по-умолчанию--решение-владельца-2026-12-12) applies to all project chats and agents. Complete every authorized implementation through required checks, integration, normal production publication and live verification without waiting for a separate deploy instruction. Specific pauses, preview-only work, safety and release gates, formal releases, spending and destructive changes retain their separate requirements. Do not trigger deployment solely for this Markdown policy update.

# Mandatory CI policy — owner decision 2026-12-04

All current and future public AnyMinus repositories use only free standard GitHub-hosted runners. Private repositories use separately authorized self-hosted runners. No paid/larger runners, no public jobs on the private VPS, no backend credentials in this public repository. Keep build, security and deployment gates. Site publication on main after successful verification is authorized; formal app releases require a separate explicit owner command.

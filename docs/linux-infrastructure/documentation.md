---
title: Техническая документация
lang: ru-RU
---

# 5. Техническая документация

Документация — часть инженерного результата. Она позволяет воспроизвести работу и объяснить причину решений. Git хранит её вместе с кодом.

## 5.1 Markdown

README — обзор проекта, architecture.md — схема и компоненты, report.md — академический отчёт, evidence/ — реальные результаты, runbooks/ — инструкции по эксплуатации и восстановлению.

Пример записи проверки:

```markdown
## Verification: SSH service

- Requirement: course criterion ID
- Issue: #19
- Environment: lab-server
- Preconditions: VM booted, SSH access configured
- Command: systemctl is-active ssh
- Expected: active, exit code 0
- Actual: NOT RUN
- Status: NOT RUN
- Evidence: to be collected
```

После проверки обнови Actual, Status и Evidence. Не копируй ожидаемые значения в фактические. Допустимые статусы: PASS, FAIL, BLOCKED, NOT RUN. Для отказов укажи причину и минимальное исправление.

## 5.2 Mermaid

Mermaid описывает диаграммы текстом. GitHub отображает Mermaid-блоки в Markdown. VitePress без отдельной интеграции может показывать их только как код; поэтому здесь приведён исходник, а не обещание отрисовки.

```mermaid
flowchart TD
    PC[Control machine] -->|SSH| Client[Ubuntu Client VM]
    PC -->|SSH| Server[Ubuntu Server VM]
    PC -->|Git push| GitHub[GitHub]
    GitHub --> CI[Hosted CI]
    Client <-->|Lab network| Server
    Server --> Backup[Backup storage]
```

Диаграмма показывает логическую архитектуру, не конкретную адресацию. Proxmox размещает обе VM; маршруты SSH зависят от сетевой конфигурации.

## 5.3 ADR: Architecture Decision Record

ADR — небольшой текстовый документ, отвечающий на вопрос "почему мы выбрали это решение?". Например, `docs/decisions/0001-use-proxmox.md`:

```markdown
# ADR-0001: Use Proxmox VE

Status: Proposed

## Context
The lab requires multiple Linux VMs and isolated networking.

## Decision
Use Proxmox VE with QEMU/KVM.

## Alternatives
VirtualBox, VMware Workstation, Hyper-V.

## Consequences
Centralized administration and VM backups, with additional
network and storage configuration to plan.

## References
Course requirements and Proxmox documentation.
```

Proposed означает предложение, Accepted — принятое решение. Не указывай, что преподаватель одобрил Proxmox, если такого подтверждения нет.

## 5.4 Pandoc: Markdown → PDF

Pandoc конвертирует Markdown в PDF через отдельный PDF engine. На Ubuntu, например:

```bash
sudo apt install pandoc texlive-xetex texlive-lang-cyrillic fonts-dejavu-core
```

Из корня репозитория:

```bash
mkdir -p build
pandoc docs/report.md \
  --resource-path=docs:. \
  --toc \
  --number-sections \
  --pdf-engine=xelatex \
  -V mainfont="DejaVu Serif" \
  -V monofont="DejaVu Sans Mono" \
  -o build/report.pdf
```

Для Windows и macOS разделитель путей --resource-path может отличаться (Windows использует ;). Можно запускать сборку в Linux, чтобы иметь одинаковое окружение. Установленные шрифты должны поддерживать нужные языки. Длинные логи лучше вынести в приложения; Mermaid потребуется отдельно преобразовать в изображение для PDF.

Для проверки текстового поиска на Ubuntu можно установить poppler-utils и выполнить `pdftotext build/report.pdf -`. Кроме того, открой PDF, проверь оглавление, таблицы, код, картинки и читаемость. Генерация PDF не гарантирует соответствие требованиям преподавателя.

## 5.5 Requirements traceability

Матрица требований связывает учебное требование с конкретным Issue, реализацией и доказательством. Пример, не реальный статус курса:

| Requirement | Issue | Implementation | Evidence | Status |
| --- | --- | --- | --- | --- |
| SSH service verification | #19 | SSH configuration | ssh-status.txt (planned) | NOT RUN |

Официальный академический отчёт веди в требуемом преподавателем формате и языке; этот справочник — отдельный учебный материал.

## Источники

- [Markdown on GitHub](https://docs.github.com/en/get-started/writing-on-github)
- [Mermaid documentation](https://mermaid.js.org/)
- [Pandoc manual](https://pandoc.org/MANUAL.html)
- [Architecture Decision Records](https://adr.github.io/)

[Далее: практика и шпаргалка](practice.md)


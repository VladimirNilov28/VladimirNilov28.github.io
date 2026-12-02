---
title: GitHub Actions
lang: ru-RU
---

# 4. GitHub Actions

GitHub Actions — система Continuous Integration, похожая на Jenkins. GitHub предоставляет временный runner, который скачивает коммит и выполняет проверки. Результат виден во вкладке Actions.

## 4.1 Термины

| Термин | Что означает |
| --- | --- |
| Workflow | YAML-файл с правилами автоматизации |
| Event | Событие запуска: push, pull_request и т. п. |
| Job | Набор шагов на runner |
| Runner | Среда исполнения, обычно временная VM |
| Step | Отдельная команда или action |

```text
git push
   ↓
GitHub detects workflow
   ↓
Ubuntu runner: checkout → dependencies → lint → unit tests
   ↓
PASS / FAIL + execution logs
```

## 4.2 Минимальная конфигурация

Файл `.github/workflows/ci.yml`. Этот пример рассчитан на репозиторий, где уже существуют make lint и make test и реальные тесты. Не заменяй существующий workflow вслепую.

```yaml
name: CI
on:
  push:
  pull_request:

permissions:
  contents: read

jobs:
  checks:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4
        with:
          persist-credentials: false

      - name: Install dependencies
        run: |
          sudo apt-get update
          sudo apt-get install -y shellcheck bats make

      - name: Static analysis
        run: make lint

      - name: Unit tests
        run: make test
```

Checkout получает файлы репозитория. Runner устанавливает зависимости и вызывает Makefile — те же команды, что и при локальной разработке. Это пример версии action, не утверждение о последней доступной версии. В реальном проекте выбирай поддерживаемую версию и при необходимости фиксируй полный SHA.

## 4.3 Как смотреть результаты

После коммита и push открой вкладку Actions, выбери workflow run и job. В логах каждого шага есть stdout/stderr и итоговое состояние. Если ShellCheck нашёл ошибку, исправь код и отправь новый коммит.

Через GitHub CLI из репозитория:

```bash
gh run list --limit 5
gh run view RUN_ID
gh run view RUN_ID --log-failed
gh run watch RUN_ID --exit-status
```

RUN_ID — числовой ID из списка. Проверь, что run относится к нужному коммиту. Не принимай прошлый зелёный запуск за проверку текущего изменения.

## 4.4 Граница между CI и инфраструктурой

Hosted runner не находится внутри сети Proxmox. Он может тестировать изолированную Bash-логику с временными директориями, но не может проверить настоящий SSH между твоими двумя VM без специально настроенной сети. Не открывай доступ к лаборатории из Интернета ради CI. Интеграционные проверки запускай вручную с управляющей машины или внутри VM и сохраняй evidence.

Позже можно рассмотреть self-hosted runner в отдельной ограниченной среде, но это отдельная задача безопасности. Не размещай его на гипервизоре и не запускай непроверенный код из внешних Pull Requests на доверенной инфраструктуре.

## 4.5 Упражнение

В учебной ветке добавь безопасный Bash-скрипт и Bats-тест. Временно измени ожидаемое значение в тесте, посмотри на красный результат CI, исправь и повтори запуск. Так ты увидишь весь цикл обратной связи. Не ломай основной репозиторий или обязательную лабораторную ради эксперимента.

## Источники

- [GitHub Actions documentation](https://docs.github.com/en/actions)
- [Workflow syntax](https://docs.github.com/en/actions/writing-workflows/workflow-syntax-for-github-actions)
- [GitHub CLI: gh run](https://cli.github.com/manual/gh_run)

[Далее: документация](documentation.md)


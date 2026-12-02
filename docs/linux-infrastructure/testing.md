---
title: Тестирование Bash и инфраструктуры
lang: ru-RU
---

# 3. Тестирование Bash и инфраструктуры

Знакомые по Java и TypeScript принципы работают и здесь. Разница — тестируется не только возвращаемое значение функции, но и exit status, файловая система, процессы и состояние машины.

## 3.1 Где запускать

Используй гостевую Ubuntu или отдельную Linux-среду для Bash-тестов. Не устанавливай инструменты разработки на сам Proxmox без необходимости. На Windows можно редактировать файлы локально и отправлять их через SCP; Linux/macOS могут запускать многие проверки локально. Тесты, зависящие от Linux/systemd, требуют Linux.

На Ubuntu:

```bash
sudo apt update
sudo apt install shellcheck bats make
bash --version
shellcheck --version
bats --version
make --version
```

## 3.2 Bash syntax и ShellCheck

```bash
bash -n scripts/health/check.sh
shellcheck scripts/health/check.sh
```

bash -n анализирует синтаксис без выполнения. ShellCheck — статический анализатор, похожий на ESLint: он выявляет неправильное quoting, обработку globbing и другие типичные ошибки. Например:

```bash
file=$1
cat $file
```

ShellCheck обычно выдаёт SC2086. Если файл называется my notes.txt, shell может разделить имя на два аргумента. Правильнее:

```bash
file=$1
cat -- "$file"
```

ShellCheck не доказывает корректность бизнес-логики и не запускает сценарий.

## 3.3 Bats: unit-тесты Bash

Bats (Bash Automated Testing System) позволяет запускать скрипты, проверять output и код возврата. Создай небольшой учебный скрипт `scripts/check-directory.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 ]]; then
    echo "Usage: check-directory PATH" >&2
    exit 2
fi

if [[ -d "$1" ]]; then
    echo "Directory exists"
    exit 0
fi

echo "Directory not found"
exit 1
```

Файл `tests/unit/check-directory.bats`:

```bash
#!/usr/bin/env bats

setup() {
    SCRIPT="$BATS_TEST_DIRNAME/../../scripts/check-directory.sh"
}

@test "existing directory returns success" {
    run bash "$SCRIPT" "$BATS_TEST_TMPDIR"
    [ "$status" -eq 0 ]
    [ "$output" = "Directory exists" ]
}

@test "missing directory returns failure" {
    run bash "$SCRIPT" "$BATS_TEST_TMPDIR/missing"
    [ "$status" -eq 1 ]
    [ "$output" = "Directory not found" ]
}

@test "path containing spaces works" {
    mkdir "$BATS_TEST_TMPDIR/my directory"
    run bash "$SCRIPT" "$BATS_TEST_TMPDIR/my directory"
    [ "$status" -eq 0 ]
}

@test "missing argument returns usage error" {
    run bash "$SCRIPT"
    [ "$status" -eq 2 ]
}
```

Запуск из корня репозитория на Linux:

```bash
bats tests/unit/
```

Ожидаемый пример вывода: четыре успешных теста. Это не результат реального запуска. setup выполняется перед каждым тестом; run сохраняет код в $status, текст в $output. Ненулевой код проверяемого скрипта может быть ожидаемым. Временный каталог BATS_TEST_TMPDIR изолирует файловые операции от системных директорий.

Практика: добавь тест файла вместо директории и тест пустого аргумента. Реши, какой код должен вернуть скрипт.

## 3.4 Интеграционные тесты на VM

Unit-тест проверяет небольшую логику в изоляции. Интеграционный тест проверяет взаимодействие реальных компонентов (SSH, сеть, systemd, файловые права, резервное хранилище).

Простая проверка состояния службы, с локального PowerShell:

```powershell
ssh -o BatchMode=yes lab-server "systemctl is-active --quiet ssh"
$rc = $LASTEXITCODE
if ($rc -eq 0) {
    Write-Host "PASS: SSH service active"
} elseif ($rc -eq 255) {
    throw "BLOCKED: SSH transport failed"
} else {
    throw "FAIL: remote check returned $rc"
}
```

Тест связи между гостевыми VM:

```bash
ssh lab-client 'ping -c 3 lab-server'
```

Эта команда запускает ping именно с клиентской VM. Имя lab-server должно разрешаться внутри неё: локальный SSH alias не заменяет DNS или /etc/hosts на VM. Ping подтверждает ICMP, а не SSH/TCP. Для TCP можно использовать `nc -z -w 3 lab-server 22` на клиенте (если установлен netcat-openbsd). Для отрицательного firewall-теста нужна действительно запрещённая точка входа; таймаут сам по себе не доказывает, что сработал UFW.

Тест на повторный запуск (идемпотентность): первый запуск приводил систему в требуемое состояние, второй не создаёт лишних изменений, удалённый или повреждённый элемент восстанавливается. Применяй только на согласованных VM.

## 3.5 Makefile: одна точка входа

Make — утилита, выполняющая команды по именованным целям. В нашем случае аналог npm scripts или Gradle tasks. Пример минимального Makefile (строки команд начинаются с настоящего Tab):

```makefile
.PHONY: lint test check

lint:
	find scripts -type f -name '*.sh' -exec bash -n {} \;
	find scripts -type f -name '*.sh' -exec shellcheck {} +

test:
	bats tests/unit/

check: lint test
```

Вариант выше иллюстрирует структуру, но первая команда find с -exec ... \; не гарантирует ненулевой exit status find при ошибке отдельного bash -n. Для строгого синтаксического контроля лучше использовать проверяющий Bash-скрипт с явным завершением при ошибке, например:

```bash
#!/usr/bin/env bash
set -euo pipefail
shopt -s globstar nullglob
files=(scripts/**/*.sh)
for file in "${files[@]}"; do
    bash -n "$file"
done
```

Тогда цель lint сначала вызывает этот скрипт, а затем ShellCheck. Если в проекте нет скриптов или тестов, явно указывай NOT RUN / SKIPPED, а не выдавай отсутствие проверок за успешный тест.

```bash
make lint
make test
make check
```

Будущие цели: make verify — только согласованные интеграционные проверки; make docs — сборка отчёта. Используй фактические цели проекта, которые покажет make help, если он предусмотрен.

## 3.6 Матрица проверок

| Проверка | Hosted CI | Lab VM |
| --- | --- | --- |
| bash -n / ShellCheck | Да | Да |
| Bats без root и внешних зависимостей | Да | Да |
| Состояние конкретного sshd / UFW | Нет | Да |
| Сеть между двумя VM | Нет | Да |
| Реальное восстановление с backup | Нет | Да |

CI не имеет доступа к твоей частной лабораторной сети по умолчанию. Не выдавай CI приватные ключи доступа к Proxmox.

## Источники

- [ShellCheck](https://www.shellcheck.net/)
- [Bats documentation](https://bats-core.readthedocs.io/)
- [GNU Make manual](https://www.gnu.org/software/make/manual/)
- [systemctl manual](https://www.freedesktop.org/software/systemd/man/latest/systemctl.html)

[Далее: GitHub Actions](ci.md)


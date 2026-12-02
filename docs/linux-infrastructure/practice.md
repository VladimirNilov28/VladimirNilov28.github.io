---
title: Практика и шпаргалка
lang: ru-RU
---

# 6. Практика и шпаргалка

## 6.1 Сквозное упражнение: read-only health check

Цель: написать скрипт локально, запустить его на VM, сохранить результат и отправить проверенные файлы в Git. Упражнение не меняет систему и не заменяет обязательные задания курса.

1. Убедись, что SSH alias настроен и соединение работает.
2. Создай `scripts/health/check.sh` из [главы SSH](ssh.md).
3. Проверь синтаксис и ShellCheck в Linux.
4. Передай файл и выполни на VM.
5. Сохрани evidence, проверь код завершения и очисти чувствительные данные.
6. Добавь описание в отчёт, проверь diff, создай commit, push.
7. Проверь CI, если он настроен.

PowerShell из корня локального репозитория:

```powershell
ssh lab-server 'hostname'
scp scripts/health/check.sh lab-server:~/check.sh
if ($LASTEXITCODE -ne 0) { throw 'Copy failed' }

$path = 'docs/evidence/tp00/health-check.txt'
New-Item -ItemType Directory -Force (Split-Path $path) | Out-Null
"UTC: $([DateTime]::UtcNow.ToString('o'))" | Set-Content $path
'Target: lab-server; command: bash ~/check.sh' | Add-Content $path
ssh lab-server 'bash ~/check.sh' 2>&1 |
    Tee-Object -FilePath $path -Append
$rc = $LASTEXITCODE
"Exit code: $rc" | Add-Content $path
if ($rc -ne 0) { throw "Health check returned $rc" }
```

На macOS/Linux можно вместо SCP использовать stdin:

```bash
ssh lab-server 'bash -s' < scripts/health/check.sh
```

Сохраняй именно результаты своего запуска. Вывод hostname и df может содержать информацию, которую не нужно публиковать. Проверка health check не подтверждает корректность всех systemd-сервисов, firewall или backup.

После обновления docs/report.md:

```bash
git status
git add scripts/health/check.sh docs/evidence/tp00/health-check.txt docs/report.md
git diff --cached
git commit -m "feat(health): add remote health check"
git push
```

Номер реальной задачи укажи в commit message, когда этот материал относится к ней. Не закрывай Issue за выполнение несвязанного упражнения.

## 6.2 Шпаргалка: управляющая машина

| Команда | Назначение |
| --- | --- |
| `ssh lab-server` | Открыть удалённый терминал |
| `ssh lab-server 'hostname'` | Выполнить одну команду на VM |
| `ssh -v lab-server` | Диагностика SSH |
| `scp file.sh lab-server:~/` | Передать файл на VM |
| `scp lab-server:~/file.sh .` | Получить файл с VM |
| `ssh lab-server 'bash -s' < file.sh` | Запустить локальный скрипт удалённо из Bash |
| `git status` | Изменённые и новые файлы |
| `git diff --cached` | Содержимое будущего коммита |
| `git push` | Отправить локальные коммиты |
| `gh issue view 19` | Прочитать Issue |
| `gh run list` | Посмотреть CI |

## 6.3 Шпаргалка: Linux / guest VM

| Команда | Назначение |
| --- | --- |
| `hostname; whoami` | Проверить контекст выполнения |
| `ip -br addr; ip route` | Адреса и маршруты |
| `lsblk; findmnt; df -h; df -i` | Диски, mounts, объём и inode |
| `systemctl is-active ssh` | Проверить состояние SSH |
| `systemctl status ssh --no-pager` | Подробный статус |
| `journalctl -u ssh -b --no-pager` | Журнал сервиса в текущей загрузке |
| `bash -n script.sh` | Проверить синтаксис без запуска |
| `shellcheck script.sh` | Статический анализ |
| `bats tests/unit/` | Запустить unit-тесты |
| `make check` | Локальные проверки, если цель настроена |

## 6.4 Шпаргалка: Proxmox

`qm list`, `qm config VMID`, `qm status VMID` — только после проверки подключения к нужному хосту и наличия разрешений. Не выполняй команды изменения дисков и сетей наугад.

## 6.5 Упражнения для самостоятельной практики

- SSH: выясни, на какой машине выполняется команда, и объясни разницу между локальным и удалённым hostname.
- SCP: перенеси безобидный текстовый файл на VM и обратно, сравни SHA256.
- Evidence: запусти команду, которая возвращает 0, и команду `false`, которая возвращает ненулевой код. Сохрани оба результата, не маскируя ошибку pipeline.
- Bats: создай тест на путь с пробелами и отсутствующий аргумент.
- CI: вызови и исправь контролируемое падение теста в отдельной ветке.
- Documentation: напиши ADR и собери пробный PDF из небольшого Markdown-файла.
- Integration: сравни доступность TCP-порта при проверке с локального компьютера и из клиентской VM; объясни возможную разницу.

## 6.6 Definition of done

Перед закрытием реального Issue:

- [ ] Прочитал исходное требование и acceptance criteria.
- [ ] Проверил контекст: локальная машина, guest VM или Proxmox host.
- [ ] Реализация сохранена в Git либо описана воспроизводимыми командами.
- [ ] Проверены позитивные и, где требуется, негативные сценарии.
- [ ] Evidence содержит реальные данные и статус.
- [ ] Документация актуальна, секреты и личные данные не публикуются.
- [ ] Git diff проверен, commit отправлен, применимые CI-проверки выполнены.
- [ ] Issue закрыт только после выполнения всех критериев.

## 6.7 Работа с AI-агентом

Агент может помогать с шаблонами, переносом файлов, анализом логов, запуском согласованных проверок и оформлением отчёта. Предоставляй ограниченные учётные записи, не передавай root-ключи гипервизора, не отключай проверку host key. Сохраняй возможность ручного восстановления. Результат учебной работы должен быть понятен тебе, а не только агенту.

[Вернуться к оглавлению](index.md)


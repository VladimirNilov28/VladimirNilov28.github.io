---
title: Git, Evidence и отчёт
lang: ru-RU
---

# 2. Git, Evidence и отчёт

Главный вопрос: как перенести результат настройки Linux в Git? VM хранит фактическое состояние системы, репозиторий — его воспроизводимое описание и проверенные артефакты. Сама VM не коммитится.

## 2.1 Локальный рабочий каталог

```powershell
git clone git@github.com:VladimirNilov28/ICA0001-lab.git
cd ICA0001-lab
git status
```

Если репозиторий уже существует, используй его и получи изменения через `git pull --ff-only` при чистом рабочем дереве. SSH-аутентификация GitHub должна быть настроена отдельно. Проверить её можно через `ssh -T git@github.com` (сообщение об успешной аутентификации нормально сопровождается ненулевым кодом, поскольку GitHub не предоставляет shell).

Пример структуры (не обязательно точное состояние проекта):

```text
configs/ssh/
configs/systemd/
scripts/health/
scripts/backup/
tests/unit/
tests/integration/
docs/report.md
docs/evidence/tp04/
docs/decisions/
.github/workflows/
Makefile
```

## 2.2 Source of truth

Лучший рабочий процесс: сначала подготовить конфиг в репозитории, затем развернуть его на VM и проверить. Если настройка впервые делалась непосредственно на VM, можно перенести проверенную и очищенную копию в Git. Указывай точный путь назначения, владельца, режим и команду активации в документации.

Пример: SSH drop-in в `configs/ssh/99-lab.conf`. Для учебного примера только копируем его в staging-каталог пользователя:

```bash
scp configs/ssh/99-lab.conf lab-server:~/99-lab.conf
```

Перед реальной установкой файла проверь требования, порядок применения sshd_config, наличие рабочего сеанса и rollback. После установки проверяются `sudo sshd -t`, эффективные настройки `sudo sshd -T` и отдельное новое соединение. Не закрывай старый сеанс до успешной проверки. Не меняй firewall/SSH ради демонстрации, если этого не требует задача.

## 2.3 Evidence — доказательство

Недостаточно написать "SSH работает". Нужно сохранить измеримый результат: какая VM, команда, время, код завершения, ожидаемое и фактическое поведение.

Самый простой вариант (локальный PowerShell):

```powershell
New-Item -ItemType Directory -Force docs/evidence/tp04 | Out-Null
ssh lab-server "systemctl is-active ssh" 2>&1 |
    Tee-Object -FilePath docs/evidence/tp04/ssh-status.txt
$rc = $LASTEXITCODE
"Exit code: $rc" | Add-Content docs/evidence/tp04/ssh-status.txt
```

Tee-Object выводит данные в терминал и файл. 2>&1 добавляет stderr к stdout. $LASTEXITCODE — код внешней программы; сохраняй его сразу после запуска. Для полноценной записи:

```powershell
$path = 'docs/evidence/tp04/ssh-status.txt'
New-Item -ItemType Directory -Force (Split-Path $path) | Out-Null
"UTC: $([DateTime]::UtcNow.ToString('o'))" | Set-Content $path
'Target: lab-server' | Add-Content $path
'Command: systemctl is-active ssh' | Add-Content $path
ssh -o BatchMode=yes lab-server 'systemctl is-active ssh' 2>&1 |
    Tee-Object -FilePath $path -Append
$rc = $LASTEXITCODE
"Exit code: $rc" | Add-Content $path
if ($rc -ne 0) { throw "Verification failed: $rc" }
```

В Linux/macOS:

```bash
mkdir -p docs/evidence/tp04
set -o pipefail
{
  date -u +%FT%TZ
  printf '%s\n' 'Target: lab-server' 'Command: systemctl is-active ssh'
} > docs/evidence/tp04/ssh-status.txt
ssh -o BatchMode=yes lab-server 'systemctl is-active ssh' 2>&1 |
  tee -a docs/evidence/tp04/ssh-status.txt
rc=$?
printf 'Exit code: %s\n' "$rc" >> docs/evidence/tp04/ssh-status.txt
test "$rc" -eq 0
```

Это Bash-фрагмент: pipefail не даёт успешному tee скрыть сбой SSH. Если нужно различить ошибку SSH и ошибку записи, Bash предоставляет массив PIPESTATUS, который надо сохранить сразу после pipeline. Не делай вывод PASS только по наличию файла.

Пример результата, не реальная проверка:

```text
Target: lab-server
Command: systemctl is-active ssh
active
Exit code: 0
```

Проверка с кодом 255 означает, что удалённую команду нельзя считать выполненной. Пометь проверку BLOCKED/FAIL с причиной, а не "сервис точно остановлен".

## 2.4 Что сохранять

| Артефакт | Пример |
| --- | --- |
| Текстовый вывод | lsblk, ip route, systemctl, контрольные суммы |
| Скриншот | UEFI/VM settings, если это нужно преподавателю |
| Тестовый результат | Команда, код завершения, ожидаемое и фактическое |
| Диагностика | Симптом, гипотеза, проверка, минимальное исправление, повторный тест |

Сохраняй минимум необходимого. В публичный Git не должны попасть приватные ключи, пароли, токены, хеши паролей, персональные данные, внутренние адреса/имена при необходимости их скрывать, полные чувствительные журналы, архивы курса и образы VM. Если доказательство нельзя безопасно опубликовать, храни его локально и ссылайся на очищенную версию. .gitignore не удаляет уже попавшие в историю секреты.

## 2.5 Документация

В `docs/report.md` фиксируй результаты по требованиям преподавателя. Пример структуры на эстонском:

```markdown
### SSH-serveri kontrollimine

- Töö eesmärk: kontrollida SSH-teenuse olekut.
- Kontrollkäsk: systemctl is-active ssh
- Oodatav tulemus: active, exit code 0.
- Tegelik tulemus: NOT RUN
- Tõendusmaterjal: evidence/tp04/ssh-status.txt
- Järeldus: lisada pärast tegelikku kontrolli.
```

После выполнения замени NOT RUN настоящими результатами. Ссылку на доказательство добавляй только после создания файла. Отчёт объясняет, что сделали и почему; лог подтверждает результат; конфиг описывает реализацию. Это три разных вещи.

## 2.6 Commit & push

```bash
git status
git diff
git add configs/ssh/99-lab.conf docs/evidence/tp04/ssh-status.txt docs/report.md
git diff --cached
git diff --cached --check
git commit -m "feat(security): configure SSH authentication" -m "Refs #19"
git push
```

git add выбирает файлы для коммита. git diff --cached показывает именно будущий коммит, включая добавленные файлы. Commit — локальная версия изменений, push — передача коммитов на GitHub. Номер Issue условный для конкретной задачи; используй свой. Не закрывай Issue автоматически, пока все критерии не проверены.

Если используется отдельная ветка, первый push: `git push -u origin имя-ветки`. После этого можно открыть Pull Request, дождаться CI и выполнить merge. Для небольшого одиночного проекта допустим простой процесс, если правила репозитория разрешают.

## Источники

- [Pro Git](https://git-scm.com/book/en/v2)
- [PowerShell: Tee-Object](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/tee-object)
- [GNU Bash manual](https://www.gnu.org/software/bash/manual/)
- [GitHub: commit changes](https://docs.github.com/en/get-started/using-git/about-commits)

[Далее: тестирование](testing.md)


---
title: SSH и удалённое управление
lang: ru-RU
---

# 1. SSH и удалённое управление

SSH (Secure Shell) — протокол защищённого удалённого доступа. Клиент запускается на твоём компьютере, сервер sshd — внутри Linux. После аутентификации можно работать в интерактивной оболочке, передавать файлы или запускать команды без открытия терминала VM.

## 1.1 Где выполняется команда

```powershell
# Локально, в PowerShell
hostname
ssh lab-server "hostname"
ssh lab-server "uname -a"
```

Первая команда возвращает имя локального компьютера. Остальные — имя и сведения о ядре удалённой VM. SSH возвращает stdout, stderr и код завершения удалённой команды. Код 255 обычно означает ошибку самого SSH (например, невозможность подключиться).

Для интерактивной сессии:

```bash
ssh lab-server
whoami
hostname
exit
```

Внутри сессии команды выполняются на VM. После exit — снова локально. SSH не превращает локальные пути в удалённые.

## 1.2 Подготовка SSH-сервера

На гостевой Ubuntu, через консоль Proxmox:

```bash
sudo apt update
sudo apt install openssh-server
sudo systemctl enable --now ssh
systemctl is-active ssh
ip -br addr
ss -ltn
```

Запомни адрес нужного интерфейса. Выбери обычного пользователя с минимально необходимыми правами. Если в задании клиент должен быть доступен только из изолированной сети, не добавляй второй интерфейс без обоснования: это может изменить смысл проверки.

На Windows проверь наличие клиента командой `Get-Command ssh`; на macOS/Linux — `command -v ssh`.

## 1.3 Ключи и доверие

На локальном компьютере:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/ica0001_ed25519
```

Создаются приватный ключ и файл с расширением .pub. Приватный ключ остаётся локально и защищается парольной фразой. Публичный ключ устанавливается на VM в ~/.ssh/authorized_keys. Не перезаписывай существующие ключи.

На Linux/macOS, если доступна парольная аутентификация:

```bash
ssh-copy-id -i ~/.ssh/ica0001_ed25519.pub labuser@192.0.2.10
```

На Windows можно использовать PowerShell (адрес демонстрационный):

```powershell
Get-Content "$HOME/.ssh/ica0001_ed25519.pub" |
    ssh labuser@192.0.2.10 'umask 077; mkdir -p ~/.ssh; cat >> ~/.ssh/authorized_keys; chmod 600 ~/.ssh/authorized_keys'
```

До первого подключения сверь отпечаток ключа хоста по доверенной консоли VM:

```bash
sudo ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
```

Не отключай StrictHostKeyChecking. При изменении host key выясни причину. Не отключай парольную аутентификацию, пока не проверил новый сеанс с ключом и доступ через консоль. Ключ для доступа к VM и ключ для GitHub — разные роли; лучше использовать отдельные ключи.

## 1.4 SSH aliases

Файл `~/.ssh/config` (Windows: `$HOME\.ssh\config`):

```ssh-config
Host lab-client
    HostName 192.0.2.11
    User labuser
    IdentityFile ~/.ssh/ica0001_ed25519
    IdentitiesOnly yes

Host lab-server
    HostName 192.0.2.10
    User labuser
    IdentityFile ~/.ssh/ica0001_ed25519
    IdentitiesOnly yes

Host proxmox
    HostName 192.0.2.20
    User labadmin
```

192.0.2.0/24 — сеть для примеров, а не реальные адреса. Подставь свои. Аккаунт Proxmox должен действительно иметь право входа по SSH и нужные разрешения ОС; не предполагается, что такой пользователь уже существует.

```bash
ssh -G lab-server
ssh lab-server 'whoami; hostname'
```

Если VM доступна через уже разрешённый SSH bastion, можно использовать ProxyJump, но не включай agent forwarding без необходимости. Если сети нет, используй консоль Proxmox.

## 1.5 SCP: передача файлов

Синтаксис: `scp source destination`. Двоеточие после имени SSH-хоста обозначает удалённый путь.

```bash
# Выполняется локально из корня проекта
scp scripts/health/check.sh lab-server:~/check.sh
ssh lab-server 'bash ~/check.sh'

# Скопировать файл обратно в локальный проект
scp lab-server:~/check.sh scripts/health/check.sh
```

Для системных конфигов сначала копируй файл в домашнюю директорию VM, проверяй его, а затем устанавливай через sudo с нужными правами. Для чтения закрытых файлов обычный SCP не повышает привилегии автоматически. Не ослабляй права системного файла, чтобы его скачать.

## 1.6 Исполнение скрипта через stdin

Например, локальный файл `scripts/health/check.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail

hostname
uptime
free -h
df -h
```

В Linux/macOS:

```bash
ssh lab-server 'bash -s' < scripts/health/check.sh
```

В PowerShell:

```powershell
Get-Content -Raw .\scripts\health\check.sh |
    ssh lab-server 'bash -s'
```

В PowerShell для точной передачи файла и исключения проблем кодировки/переводов строк надёжнее SCP. Сохраняй Bash-файлы в UTF-8 без BOM и LF. Bash -s читает код из stdin, поэтому отдельный файл на сервере не создаётся. Если нужны аргументы, можно передать их после `bash -s --`; для сложных значений используй безопасную передачу аргументов, а не конкатенацию команд.

Не передавай секреты в командной строке. Для sudo, который запрашивает пароль или TTY, лучше использовать интерактивную SSH-сессию и ручное подтверждение. Не передавай пароль через stdin.

## 1.7 Proxmox CLI

Команды выполняются на гипервизоре, не в гостевой Ubuntu:

```bash
ssh proxmox 'qm list'
ssh proxmox 'qm status 100'
ssh proxmox 'qm config 100'
```

100 — пример VMID. Команды могут требовать повышенных полномочий. qm start, qm stop, qm set и операции с дисками изменяют состояние — используй их только для проверенной лабораторной VM с разрешением. Не давай агенту полный root-доступ к хосту.

## 1.8 Диагностика

| Симптом | Что проверить |
| --- | --- |
| Timeout | Маршрут, IP, firewall, доступность сети |
| Connection refused | Служба SSH и слушающий порт |
| Permission denied (publickey) | Пользователь, публичный ключ, права ~/.ssh, настройки сервера |
| Host key verification failed | Отпечаток хоста и возможная переустановка |
| sudo: a terminal is required | Нужен интерактивный сеанс или разрешённая политика sudo |
| bash: command not found / CRLF | ОС, путь, формат файла, перевод строки |

```powershell
ssh -v lab-server
Test-NetConnection 192.0.2.10 -Port 22
```

Отладочные логи могут содержать локальные пути, адреса и идентификаторы; не публикуй их без проверки.

## Источники

- [OpenSSH: ssh](https://man.openbsd.org/ssh)
- [OpenSSH: ssh_config](https://man.openbsd.org/ssh_config)
- [OpenSSH: scp](https://man.openbsd.org/scp)
- [Ubuntu: OpenSSH server](https://ubuntu.com/server/docs/how-to/security/openssh-server/)
- [Proxmox: qm](https://pve.proxmox.com/pve-docs/qm.1.html)

[Далее: Git и Evidence](git-evidence.md)


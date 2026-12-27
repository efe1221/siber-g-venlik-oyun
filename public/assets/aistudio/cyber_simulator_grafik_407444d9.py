import sys

config = sys.modules[__name__]

from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
MUSIC_DIR = BASE_DIR / "music"
LOGIN_BACKGROUND_PATH = BASE_DIR / "assets" / "images" / "a1.jpg"
LOGO_PATH = BASE_DIR / "assets" / "images" / "logo_32.png"
DB_PATH = DATA_DIR / "cyber_simulator.db"

APP_TITLE = "CYBER SIMULATOR // SOC Eğitim Platformu"
SCREEN_WIDTH = 1200
SCREEN_HEIGHT = 720
FPS = 60

COLOR_BG = (5, 18, 42)
COLOR_BG_DEEP = (3, 12, 30)
COLOR_CARD = (11, 38, 66)
COLOR_CARD_HOVER = (24, 72, 104)
COLOR_CARD_LOCKED = (12, 32, 58)
COLOR_BORDER = (62, 108, 145)
COLOR_BORDER_LOCKED = (45, 75, 106)

COLOR_TEXT = (242, 249, 255)
COLOR_MUTED = (184, 208, 230)
COLOR_GREEN = (80, 255, 190)
COLOR_CYAN = (65, 225, 255)
COLOR_YELLOW = (255, 219, 95)
COLOR_RED = (255, 105, 135)

LEVEL_THRESHOLDS = {
    1: 0,
    2: 200,
    3: 500,
    4: 900,
    5: 1400,
    6: 2000,
    7: 3500,
    8: 6500,
}

TOTAL_MISSIONS = 20
MAX_XP_DISPLAY = 9050

TERMINAL_FONT_NAMES = ("Consolas", "Cascadia Mono", "Courier New", "DejaVu Sans Mono")
FONT_SIZE_HERO = 30
FONT_SIZE_TITLE = 20
FONT_SIZE_BODY = 16
FONT_SIZE_SMALL = 14

from collections.abc import Callable


class Inventory:
    def __init__(self) -> None:
        self._items: list[str] = []

    def add_item(self, item: str) -> None:
        if item and item not in self._items:
            self._items.append(item)

    def list_items(self) -> list[str]:
        return list(self._items)


class Player:
    LEVEL_TITLES = {
        1: "Stajyer Analist",
        2: "Junior SOC Analisti",
        3: "Siber Tehdit Avcısı",
        4: "Kıdemli Güvenlik Uzmanı",
        5: "Olay Müdahale Lideri",
        6: "Baş Analist",
        7: "Tehdit İstihbarat Lideri",
        8: "SOC Direktörü",
    }

    def __init__(
        self,
        username: str,
        player_id: int | None = None,
        experience: int = 0,
        score: int = 0,
        completed_missions: list[str] | None = None,
    ) -> None:
        self.player_id = player_id
        self.username = username.strip() or "Analyst_01"
        self._experience = max(0, int(experience))
        self._score = max(0, int(score))
        self._level = 1
        self._completed_missions: list[str] = list(completed_missions) if completed_missions else []
        self._inventory = Inventory()
        self.update_level()

    @property
    def level(self) -> int:
        return self._level

    @property
    def experience(self) -> int:
        return self._experience

    @property
    def score(self) -> int:
        return self._score

    @property
    def inventory(self) -> Inventory:
        return self._inventory

    @property
    def completed_missions(self) -> tuple[str, ...]:
        return tuple(self._completed_missions)

    @property
    def rank(self) -> str:
        return self.LEVEL_TITLES.get(self._level, "Baş Analist")

    @property
    def unlocked_order(self) -> int:
        return min(TOTAL_MISSIONS, len(self._completed_missions) + 1)

    def has_completed(self, mission_id: str) -> bool:
        return mission_id in self._completed_missions

    def gain_experience(self, amount: int) -> bool:
        if amount <= 0:
            raise ValueError("Deneyim puanı pozitif olmalıdır.")
        self._experience += amount
        return self.update_level()

    def update_level(self) -> bool:
        calculated = 1
        for lvl, threshold in sorted(LEVEL_THRESHOLDS.items()):
            if self._experience >= threshold:
                calculated = lvl
        if calculated > self._level:
            self._level = calculated
            return True
        return False

    def xp_to_next_level(self) -> int:
        max_level = max(LEVEL_THRESHOLDS.keys())
        if self._level >= max_level:
            return 0
        return max(0, LEVEL_THRESHOLDS[self._level + 1] - self._experience)

    def complete_mission(self, mission_id: str, xp_reward: int, score_reward: int) -> bool:
        if mission_id in self._completed_missions:
            return False
        self._completed_missions.append(mission_id)
        self._score += max(0, score_reward)
        return self.gain_experience(xp_reward)

    def get_profile(self) -> dict:
        return {
            "username": self.username,
            "level": self._level,
            "rank": self.rank,
            "experience": self._experience,
            "xp_to_next_level": self.xp_to_next_level(),
            "score": self._score,
            "completed_count": len(self._completed_missions),
            "inventory_count": len(self._inventory.list_items()),
        }


class Achievement:
    def __init__(
        self,
        achievement_id: str,
        name: str,
        description: str,
        requirement: Callable[[Player], bool],
    ) -> None:
        self.achievement_id = achievement_id
        self.name = name
        self.description = description
        self._requirement = requirement
        self.is_unlocked = False

    def check_requirement(self, player: Player) -> bool:
        return bool(self._requirement(player))

    def unlock(self) -> bool:
        if not self.is_unlocked:
            self.is_unlocked = True
            return True
        return False


class AchievementManager:
    def __init__(self) -> None:
        self.achievements: list[Achievement] = [
            Achievement("ACH_01", "İlk Operasyon", "M01 SOC Terminaline Giriş görevini tamamla.", lambda p: p.has_completed("M01")),
            Achievement("ACH_02", "Gizli Dosya Avcısı", "M02 Gizli Yapılandırma Dosyası görevini çöz.", lambda p: p.has_completed("M02")),
            Achievement("ACH_03", "Tehdit Avcısı", "En az 5 siber güvenlik görevini başarıyla tamamla.", lambda p: len(p.completed_missions) >= 5),
            Achievement("ACH_04", "Güvenlik Duvarı Kalkanı", "M07 Brute-Force Saldırısını Engelleme görevini tamamla.", lambda p: p.has_completed("M07")),
            Achievement("ACH_05", "Temel Eğitim Sertifikası", "İlk 10 temel görevin tamamını bitir.", lambda p: len(p.completed_missions) >= 10),
            Achievement("ACH_06", "Boru Hattı Ustası", "M11 Log Havuzunda Saldırgan Avı görevini çöz.", lambda p: p.has_completed("M11")),
            Achievement("ACH_07", "Adli Zaman Çizelgesi Uzmanı", "M15 Adli Zaman Çizelgesi Analizini tamamla.", lambda p: p.has_completed("M15")),
            Achievement("ACH_08", "Kill-Chain Kırıcı", "M20 Tam Kill-Chain Operasyonunu tamamla.", lambda p: p.has_completed("M20")),
        ]

    def sync_unlocked(self, unlocked_names: list[str]) -> None:
        unlocked_set = set(unlocked_names)
        for ach in self.achievements:
            ach.is_unlocked = ach.name in unlocked_set

    def evaluate(self, player: Player) -> list[Achievement]:
        newly_unlocked: list[Achievement] = []
        for ach in self.achievements:
            if not ach.is_unlocked and ach.check_requirement(player):
                if ach.unlock():
                    newly_unlocked.append(ach)
        return newly_unlocked

from abc import ABC, abstractmethod



class ScoringStrategy(ABC):
    @abstractmethod
    def calculate(self, mission: "Mission", attempts: int = 1) -> int:
        pass


class StandardScoringStrategy(ScoringStrategy):
    def calculate(self, mission: "Mission", attempts: int = 1) -> int:
        return mission.calculate_base_score()


class AccuracyBonusStrategy(ScoringStrategy):
    def calculate(self, mission: "Mission", attempts: int = 1) -> int:
        base = mission.calculate_base_score()
        return int(base * 1.25) if attempts <= 4 else base


class ScoreManager:
    def __init__(self, strategy: ScoringStrategy | None = None) -> None:
        self._strategy: ScoringStrategy = strategy or AccuracyBonusStrategy()

    def set_strategy(self, strategy: ScoringStrategy) -> None:
        self._strategy = strategy

    def calculate_score(self, mission: "Mission", attempts: int = 1) -> int:
        return self._strategy.calculate(mission, attempts=attempts)

from abc import ABC, abstractmethod
import base64
import codecs
import hashlib
import ipaddress
import shlex


WRAP_WIDTH = 118
MAX_BUFFER_LINES = 1000


class VirtualFileSystem:
    def __init__(self, file_tree: dict, start_path: list[str] | None = None) -> None:
        self._root = file_tree
        self._path: list[str] = list(start_path) if start_path is not None else []

    @property
    def pwd(self) -> str:
        return "/" + "/".join(self._path)

    def _resolve_node(self, path_list: list[str]):
        node = self._root.get("/", {})
        for part in path_list:
            if isinstance(node, dict) and part in node:
                node = node[part]
            else:
                return None
        return node

    def _normalize(self, target: str) -> list[str]:
        base: list[str] = [] if target.startswith("/") else list(self._path)
        for part in target.split("/"):
            if part in ("", "."):
                continue
            if part == "..":
                if base:
                    base.pop()
            else:
                base.append(part)
        return base

    def absolute_path(self, target: str) -> str:
        return "/" + "/".join(self._normalize(target))

    def list_dir(self, show_hidden: bool = False, target: str | None = None) -> list[str] | None:
        path = self._normalize(target) if target else self._path
        node = self._resolve_node(path)
        if not isinstance(node, dict):
            return None
        result: list[str] = []
        for name, val in node.items():
            if not show_hidden and name.startswith("."):
                continue
            result.append(name + ("/" if isinstance(val, dict) else ""))
        return sorted(result)

    def change_dir(self, target: str) -> tuple[bool, str]:
        if target in ("", "/"):
            self._path = []
            return True, self.pwd
        candidate = self._normalize(target)
        if isinstance(self._resolve_node(candidate), dict):
            self._path = candidate
            return True, self.pwd
        return False, f"cd: {target}: Böyle bir dizin bulunamadı."

    def read_file(self, filename: str) -> tuple[bool, str]:
        path = self._normalize(filename)
        if not path:
            return False, f"cat: {filename}: Bu bir dizindir, dosya değil."
        node = self._resolve_node(path[:-1])
        name = path[-1]
        if isinstance(node, dict) and name in node:
            if isinstance(node[name], str):
                return True, node[name]
            return False, f"cat: {filename}: Bu bir dizindir, dosya değil."
        return False, f"cat: {filename}: Dosya bulunamadı."

    def remove_file(self, filename: str) -> bool:
        path = self._normalize(filename)
        if not path:
            return False
        node = self._resolve_node(path[:-1])
        if isinstance(node, dict) and isinstance(node.get(path[-1]), str):
            del node[path[-1]]
            return True
        return False

    def find(self, pattern: str, target: str | None = None) -> list[str]:
        start = self._normalize(target) if target else list(self._path)
        root = self._resolve_node(start)
        if not isinstance(root, dict):
            return []

        results: list[str] = []

        def walk(node: dict, prefix: list[str]) -> None:
            for name in sorted(node):
                full = prefix + [name]
                if pattern.lower() in name.lower():
                    results.append("/" + "/".join(full))
                if isinstance(node[name], dict):
                    walk(node[name], full)

        walk(root, start)
        return results


def _split_flags(args: list[str]) -> tuple[list[str], list[str]]:
    flags = [a for a in args if a.startswith("-") and len(a) > 1]
    positional = [a for a in args if not (a.startswith("-") and len(a) > 1)]
    return flags, positional


def _has_flag(flags: list[str], letter: str) -> bool:
    return any(letter in f[1:] for f in flags)


def _read_input(context: dict, filename: str | None) -> tuple[bool, str]:
    if filename:
        return context["vfs"].read_file(filename)
    stdin = context.get("stdin")
    if stdin is None:
        return False, "Girdi yok: bir dosya adı verin veya boru (|) kullanın."
    return True, stdin


def _text_argument(args: list[str], context: dict) -> str | None:
    if args:
        return " ".join(args)
    return context.get("stdin")


def _is_ip(value: str) -> bool:
    try:
        ipaddress.ip_address(value)
        return True
    except ValueError:
        return False


class CommandStrategy(ABC):
    @abstractmethod
    def execute(self, args: list[str], context: dict) -> str:
        pass


class HelpStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        return (
            "Kullanılabilir SOC Terminal Komutları (boru: komut1 | komut2):\n"
            "  DOSYA SİSTEMİ\n"
            "  ls [-a] [dizin]               Dizin içeriğini listeler (-a gizli dosyalar)\n"
            "  cd <dizin>  |  pwd            Dizin değiştirir / bulunduğun dizini gösterir\n"
            "  cat <dosya>                   Dosya içeriğini yazdırır\n"
            "  find <desen> [dizin]          Ada göre dosya arar (alt dizinler dahil)\n"
            "  sha256 <dosya>                Dosyanın SHA-256 özetini hesaplar\n"
            "  quarantine <dosya>            Dosyayı karantinaya alır\n"
            "  METİN İŞLEME\n"
            "  grep [-v] [-c] <kelime> [dosya]    Satır süzer (-v tersi, -c sayar)\n"
            "  head [-N] | tail [-N] [dosya]      İlk / son N satır\n"
            "  cut -d<ayraç> -f<alan> [dosya]     Alan çıkarır\n"
            "  sort [-r] [-n]  |  uniq [-c]  |  wc [-l]   Sırala / tekilleştir / say\n"
            "  KODLAMA\n"
            "  decode | hex | rot13 [metin]  Base64 / hex / ROT13 çözer (boru girdisi alır)\n"
            "  AĞ VE SÜREÇ\n"
            "  scan <ip>  |  netstat  |  whois <ip>   Port tarama / bağlantılar / IP sahibi\n"
            "  ps  |  kill <pid>             Süreçleri listeler / sonlandırır\n"
            "  block <ip>  |  unblock <ip>   Güvenlik duvarı kuralı ekler / kaldırır\n"
            "  RAPOR\n"
            "  submit <yanıt>                Bulguyu raporlar\n"
            "  profile | inventory | status | hint | clear"
        )


class LsStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        flags, positional = _split_flags(args)
        target = positional[0] if positional else None
        items = context["vfs"].list_dir(show_hidden=_has_flag(flags, "a"), target=target)
        if items is None:
            return f"ls: {target}: Böyle bir dizin bulunamadı."
        return "   ".join(items) if items else "(Dizin boş)"


class PwdStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        return context["vfs"].pwd


class CdStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        target = args[0] if args else "/"
        _, msg = context["vfs"].change_dir(target)
        return msg


class CatStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        if not args:
            return "Kullanım: cat <dosya_adi>"
        _, msg = context["vfs"].read_file(args[0])
        return msg


class FindStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        if not args:
            return "Kullanım: find <desen> [dizin]"
        matches = context["vfs"].find(args[0], args[1] if len(args) > 1 else None)
        if matches:
            return "\n".join(matches)
        return "" if context.get("in_pipeline") else "(Eşleşen dosya bulunamadı)"


class GrepStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        flags, positional = _split_flags(args)
        if not positional:
            return "Kullanım: grep [-v] [-c] <kelime> [dosya]"
        ok, content = _read_input(context, positional[1] if len(positional) > 1 else None)
        if not ok:
            return content
        invert = _has_flag(flags, "v")
        keyword = positional[0].lower()
        matched = [ln for ln in content.splitlines() if (keyword in ln.lower()) != invert]
        if _has_flag(flags, "c"):
            return str(len(matched))
        if matched:
            return "\n".join(matched)
        return "" if context.get("in_pipeline") else "(Eşleşen satır bulunamadı)"


def _line_limit(flags: list[str], default: int = 10) -> int:
    for flag in flags:
        if flag[1:].isdigit():
            return int(flag[1:])
    return default


class HeadStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        flags, positional = _split_flags(args)
        ok, content = _read_input(context, positional[0] if positional else None)
        if not ok:
            return content
        return "\n".join(content.splitlines()[: _line_limit(flags)])


class TailStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        flags, positional = _split_flags(args)
        ok, content = _read_input(context, positional[0] if positional else None)
        if not ok:
            return content
        return "\n".join(content.splitlines()[-_line_limit(flags):])


class WcStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        flags, positional = _split_flags(args)
        ok, content = _read_input(context, positional[0] if positional else None)
        if not ok:
            return content
        lines = len(content.splitlines())
        if _has_flag(flags, "l"):
            return str(lines)
        return f"{lines} satır  {len(content.split())} sözcük  {len(content)} karakter"


def _numeric_key(line: str) -> float:
    token = line.strip().split(" ", 1)[0] if line.strip() else ""
    try:
        return float(token)
    except ValueError:
        return 0.0


class SortStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        flags, positional = _split_flags(args)
        ok, content = _read_input(context, positional[0] if positional else None)
        if not ok:
            return content
        key = _numeric_key if _has_flag(flags, "n") else None
        return "\n".join(sorted(content.splitlines(), key=key, reverse=_has_flag(flags, "r")))


class UniqStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        flags, positional = _split_flags(args)
        ok, content = _read_input(context, positional[0] if positional else None)
        if not ok:
            return content
        groups: list[list] = []
        for line in content.splitlines():
            if groups and groups[-1][0] == line:
                groups[-1][1] += 1
            else:
                groups.append([line, 1])
        if _has_flag(flags, "c"):
            return "\n".join(f"{count:>4} {line}" for line, count in groups)
        return "\n".join(line for line, _ in groups)


class CutStrategy(CommandStrategy):
    USAGE = "Kullanım: cut -d<ayraç> -f<alan[,alan]> [dosya]"

    def execute(self, args: list[str], context: dict) -> str:
        delimiter = "\t"
        spec = ""
        filename: str | None = None
        i = 0
        while i < len(args):
            arg = args[i]
            if arg.startswith("-d"):
                if len(arg) > 2:
                    delimiter = arg[2:]
                elif i + 1 < len(args):
                    i += 1
                    delimiter = args[i]
            elif arg.startswith("-f"):
                if len(arg) > 2:
                    spec = arg[2:]
                elif i + 1 < len(args):
                    i += 1
                    spec = args[i]
            else:
                filename = arg
            i += 1

        fields = [int(x) for x in spec.split(",") if x.isdigit() and int(x) > 0]
        if not fields:
            return self.USAGE
        ok, content = _read_input(context, filename)
        if not ok:
            return content

        rows: list[str] = []
        for line in content.splitlines():
            parts = line.split(delimiter)
            rows.append(delimiter.join(parts[n - 1] for n in fields if n <= len(parts)))
        return "\n".join(rows)


class ScanStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        if not args:
            return "Kullanım: scan <ip_adresi>"
        ip = args[0]
        net_map = context.get("network_map", {})
        if ip in net_map:
            return f"[NMAP TARAMA SONUCU - {ip}]\n{net_map[ip]}"
        return f"Host {ip} yanıt vermiyor veya açık port bulunamadı."


class DecodeStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        raw = _text_argument(args, context)
        if raw is None:
            return "Kullanım: decode <base64_metni>"
        try:
            decoded = base64.b64decode(raw.strip(), validate=True).decode("utf-8")
        except Exception:
            return "Hata: Geçersiz Base64 şifreli metin formatı."
        return decoded if context.get("in_pipeline") else f"[DECODE BAŞARILI] Çözülen Veri: {decoded}"


class HexStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        raw = _text_argument(args, context)
        if raw is None:
            return "Kullanım: hex <hex_metni>"
        try:
            decoded = bytes.fromhex(raw.strip()).decode("utf-8")
        except ValueError:
            return "Hata: Geçersiz hex dizisi."
        return decoded if context.get("in_pipeline") else f"[HEX ÇÖZÜLDÜ] Çözülen Veri: {decoded}"


class Rot13Strategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        raw = _text_argument(args, context)
        if raw is None:
            return "Kullanım: rot13 <metin>"
        result = codecs.encode(raw, "rot_13")
        return result if context.get("in_pipeline") else f"[ROT13] Sonuç: {result}"


class Sha256Strategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        if not args:
            return "Kullanım: sha256 <dosya>"
        ok, content = context["vfs"].read_file(args[0])
        if not ok:
            return content
        digest = hashlib.sha256(content.encode("utf-8")).hexdigest()
        return f"{digest}  {context['vfs'].absolute_path(args[0])}"


class QuarantineStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        if not args:
            return "Kullanım: quarantine <dosya>"
        vfs = context["vfs"]
        absolute = vfs.absolute_path(args[0])
        if not vfs.remove_file(args[0]):
            return f"quarantine: {args[0]}: Dosya bulunamadı."
        context.setdefault("quarantined", set()).add(absolute)
        return f"[KARANTİNA] {absolute} izole edildi."


class BlockStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        if not args:
            return "Kullanım: block <ip_adresi>"
        ip = args[0]
        if not _is_ip(ip):
            return f"Hata: '{ip}' geçerli bir IP adresi değil."
        context["blocked_ips"].add(ip)
        return f"[FIREWALL] {ip} adresi kara listeye alındı ve bağlantısı kesildi!"


class UnblockStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        if not args:
            return "Kullanım: unblock <ip_adresi>"
        ip = args[0]
        if ip not in context["blocked_ips"]:
            return f"[FIREWALL] {ip} zaten kara listede değil."
        context["blocked_ips"].discard(ip)
        return f"[FIREWALL] {ip} kara listeden çıkarıldı."


class PsStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        processes = context.get("processes", {})
        if not processes:
            return "(Çalışan süreç yok)"
        lines = ["PID    KULLANICI   KOMUT"]
        for pid in sorted(processes, key=int):
            proc = processes[pid]
            lines.append(f"{pid:<6} {proc['user']:<11} {proc['cmd']}")
        return "\n".join(lines)


class NetstatStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        connections = context.get("connections", [])
        if not connections:
            return "(Aktif bağlantı yok)"
        return "PROTO DURUM        YEREL ADRES        YÖN / UZAK ADRES        SÜREÇ\n" + "\n".join(connections)


class WhoisStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        if not args:
            return "Kullanım: whois <ip_adresi>"
        record = context.get("whois", {}).get(args[0])
        return f"[WHOIS {args[0]}] {record}" if record else f"[WHOIS {args[0]}] Kayıt bulunamadı."


class KillStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        if not args:
            return "Kullanım: kill <pid>"
        pid = args[0]
        processes = context.get("processes", {})
        if pid not in processes:
            return f"kill: ({pid}): Böyle bir süreç yok."
        proc = processes.pop(pid)
        context.setdefault("killed_pids", set()).add(pid)
        return f"[KILL] PID {pid} ({proc['cmd'].split()[0]}) sonlandırıldı."


class SubmitStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        answer = " ".join(args).strip()
        if not answer:
            return "Kullanım: submit <yanıt>"
        context.setdefault("submitted", []).append(answer.lower())
        return f"[RAPOR] Yanıt kaydedildi: {answer}"


class ProfileStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        player = context.get("player")
        if player is None:
            return "Aktif analist oturumu bulunamadı."
        p = player.get_profile()
        return (
            f"[ANALİST PROFİLİ]\n"
            f"  Kullanıcı  : {p['username']} | Rütbe: {p['rank']} (Sv.{p['level']})\n"
            f"  XP / Puan  : {p['experience']} XP | {p['score']} Puan\n"
            f"  Görevler   : {p['completed_count']}/{config.TOTAL_MISSIONS} tamamlandı"
        )


class InventoryStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        player = context.get("player")
        if player is None:
            return "Aktif analist oturumu bulunamadı."
        items = player.inventory.list_items()
        if not items:
            return "[ENVANTER] Henüz araç veya sertifika kazanılmadı."
        return "[ENVANTER]\n  - " + "\n  - ".join(items)


class StatusStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        mission = context.get("mission")

        def show(key: str) -> str:
            values = sorted(context.get(key, set()))
            return ", ".join(values) if values else "Yok"

        return (
            f"[SİSTEM DURUMU]\n"
            f"  Aktif Görev       : {mission.mission_name if mission else 'Aktif görev yok'}\n"
            f"  Sanal Dizin       : {context['vfs'].pwd}\n"
            f"  Engellenen IP'ler : {show('blocked_ips')}\n"
            f"  Sonlandırılan PID : {show('killed_pids')}\n"
            f"  Karantinadakiler  : {show('quarantined')}"
        )


class HintStrategy(CommandStrategy):
    def execute(self, args: list[str], context: dict) -> str:
        mission = context.get("mission")
        if mission is None:
            return "[İPUCU] Aktif görev bulunamadı."
        return f"[İPUCU] {mission.hint}"


class CommandParser:
    def __init__(self) -> None:
        self._strategies: dict[str, CommandStrategy] = {
            "help": HelpStrategy(),
            "ls": LsStrategy(),
            "pwd": PwdStrategy(),
            "cd": CdStrategy(),
            "cat": CatStrategy(),
            "find": FindStrategy(),
            "grep": GrepStrategy(),
            "head": HeadStrategy(),
            "tail": TailStrategy(),
            "wc": WcStrategy(),
            "sort": SortStrategy(),
            "uniq": UniqStrategy(),
            "cut": CutStrategy(),
            "scan": ScanStrategy(),
            "decode": DecodeStrategy(),
            "hex": HexStrategy(),
            "rot13": Rot13Strategy(),
            "sha256": Sha256Strategy(),
            "quarantine": QuarantineStrategy(),
            "block": BlockStrategy(),
            "unblock": UnblockStrategy(),
            "ps": PsStrategy(),
            "netstat": NetstatStrategy(),
            "whois": WhoisStrategy(),
            "kill": KillStrategy(),
            "submit": SubmitStrategy(),
            "profile": ProfileStrategy(),
            "inventory": InventoryStrategy(),
            "status": StatusStrategy(),
            "hint": HintStrategy(),
        }

    def register_command(self, name: str, strategy: CommandStrategy) -> None:
        self._strategies[name.lower()] = strategy

    @staticmethod
    def _tokenize(segment: str) -> list[str]:
        try:
            return shlex.split(segment)
        except ValueError:
            return segment.split()

    def run_command(self, raw_input: str, context: dict) -> tuple[str, str]:
        cleaned = raw_input.strip()
        if not cleaned:
            return "", ""
        if cleaned.lower() == "clear":
            return "clear", "__CLEAR__"

        segments = [s.strip() for s in cleaned.split("|")]
        if any(not s for s in segments):
            return "hata", "Hata: Boru (|) işaretinin iki yanında da komut olmalı."

        context["in_pipeline"] = len(segments) > 1
        stdin: str | None = None
        cmd, output = "", ""
        try:
            for segment in segments:
                parts = self._tokenize(segment)
                cmd, args = parts[0].lower(), parts[1:]
                strategy = self._strategies.get(cmd)
                if strategy is None:
                    return cmd, f"Tanınmayan komut: '{cmd}'. Komut listesi için 'help' yazın."
                context["stdin"] = stdin
                output = strategy.execute(args, context)
                stdin = output
        finally:
            context["stdin"] = None
            context["in_pipeline"] = False
        return cmd, output


class Terminal:
    def __init__(self, parser: CommandParser | None = None) -> None:
        self.parser = parser or CommandParser()
        self.lines: list[tuple[str, tuple[int, int, int]]] = []
        self.cmd_history: list[str] = []
        self._history_idx: int = 0

    def display_output(self, text: str, color: tuple[int, int, int] = config.COLOR_TEXT) -> None:
        for line in text.splitlines() or [""]:
            chunks = [line[i:i + WRAP_WIDTH] for i in range(0, len(line), WRAP_WIDTH)] or [""]
            for chunk in chunks:
                self.lines.append((chunk, color))
        if len(self.lines) > MAX_BUFFER_LINES:
            del self.lines[:-MAX_BUFFER_LINES]

    def clear_terminal(self) -> None:
        self.lines.clear()

    def history_up(self) -> str | None:
        if not self.cmd_history:
            return None
        self._history_idx = max(0, self._history_idx - 1)
        return self.cmd_history[self._history_idx]

    def history_down(self) -> str:
        if not self.cmd_history:
            return ""
        self._history_idx = min(len(self.cmd_history), self._history_idx + 1)
        if self._history_idx < len(self.cmd_history):
            return self.cmd_history[self._history_idx]
        return ""

    def execute_command(
        self,
        raw_input: str,
        context: dict,
        username: str = "analyst",
    ) -> tuple[str, str]:
        cleaned = raw_input.strip()
        if not cleaned:
            return "", ""

        self.cmd_history.append(cleaned)
        self._history_idx = len(self.cmd_history)

        pwd = context["vfs"].pwd if "vfs" in context else "/"
        self.display_output(f"{username}@soc:{pwd}$ {cleaned}", config.COLOR_GREEN)

        cmd, output = self.parser.run_command(cleaned, context)
        if output == "__CLEAR__":
            self.clear_terminal()
            return cmd, ""

        if output:
            color = config.COLOR_RED if output.startswith(("Hata:", "Tanınmayan komut")) else config.COLOR_TEXT
            self.display_output(output, color)

        return cmd, output

from abc import ABC, abstractmethod
from copy import deepcopy
import json
from pathlib import Path



def _state(context: dict, key: str) -> set:
    return set(context.get(key, set()))


class Mission(ABC):
    SOLUTION_KEYS = {"blocked": "blocked_ips", "killed": "killed_pids", "quarantined": "quarantined"}

    def __init__(
        self,
        mission_id: str,
        order: int,
        mission_name: str,
        description: str,
        objective: str,
        hint: str,
        difficulty: int,
        reward_xp: int,
        reward_score: int,
        reward_item: str = "",
        scenario_data: dict | None = None,
    ) -> None:
        self.mission_id = mission_id
        self.order = order
        self.mission_name = mission_name
        self.description = description
        self.objective = objective
        self.hint = hint
        self.difficulty = difficulty
        self.reward_xp = reward_xp
        self.reward_score = reward_score
        self.reward_item = reward_item
        self._scenario_data = scenario_data or {}
        self.solution: dict = self._scenario_data.get("solution", {})

    def build_context(self, player=None) -> dict:
        data = self._scenario_data
        vfs = VirtualFileSystem(
            deepcopy(data.get("file_tree", {"/": {}})),
            list(data.get("start_path", [])),
        )
        return {
            "vfs": vfs,
            "network_map": dict(data.get("network_map", {})),
            "processes": deepcopy(data.get("processes", {})),
            "connections": list(data.get("connections", [])),
            "whois": dict(data.get("whois", {})),
            "blocked_ips": set(),
            "killed_pids": set(),
            "quarantined": set(),
            "submitted": [],
            "mission": self,
            "player": player,
        }

    def is_unlocked_for(self, unlocked_order: int) -> bool:
        return self.order <= unlocked_order

    def calculate_base_score(self) -> int:
        return max(0, self.reward_score * self.difficulty)

    def _matches_solution(self, context: dict, *keys: str) -> bool:
        return all(_state(context, self.SOLUTION_KEYS[k]) == set(self.solution[k]) for k in keys)

    def _answered(self, context: dict) -> bool:
        return self.solution["answer"] in context.get("submitted", [])

    @abstractmethod
    def validate_step(self, cmd: str, output: str, context: dict) -> bool:
        pass


class TerminalBasicsMission(Mission):
    def validate_step(self, cmd: str, output: str, context: dict) -> bool:
        return "SOC-2026" in output


class HiddenConfigMission(Mission):
    def validate_step(self, cmd: str, output: str, context: dict) -> bool:
        return "KEY_ALPHA_99" in output


class AuthLogAnalysisMission(Mission):
    def validate_step(self, cmd: str, output: str, context: dict) -> bool:
        return cmd == "grep" and "185.220.101.45" in output


class PortDiscoveryMission(Mission):
    def validate_step(self, cmd: str, output: str, context: dict) -> bool:
        return cmd == "scan" and "telnet" in output.lower()


class ServiceAuditMission(Mission):
    def validate_step(self, cmd: str, output: str, context: dict) -> bool:
        return "BACKDOOR_CVE_2011" in output


class PayloadDecodeMission(Mission):
    def validate_step(self, cmd: str, output: str, context: dict) -> bool:
        return cmd == "decode" and "C2_INDIR_10.0.0.9" in output


class BruteForceBlockMission(Mission):
    def validate_step(self, cmd: str, output: str, context: dict) -> bool:
        return "45.33.22.11" in context.get("blocked_ips", set())


class MalwareIoCMission(Mission):
    def validate_step(self, cmd: str, output: str, context: dict) -> bool:
        return "Trojan.Linux.Agent.X" in output


class LateralMovementMission(Mission):
    def validate_step(self, cmd: str, output: str, context: dict) -> bool:
        return "172.16.9.9" in context.get("blocked_ips", set())


class C2TakedownMission(Mission):
    def validate_step(self, cmd: str, output: str, context: dict) -> bool:
        return "91.198.174.192" in context.get("blocked_ips", set())


class TopAttackerMission(Mission):
    def validate_step(self, cmd: str, output: str, context: dict) -> bool:
        return self._matches_solution(context, "blocked")


class ExfiltrationMission(Mission):
    def validate_step(self, cmd: str, output: str, context: dict) -> bool:
        return self._matches_solution(context, "killed", "blocked")


class LayeredEncodingMission(Mission):
    def validate_step(self, cmd: str, output: str, context: dict) -> bool:
        return self._matches_solution(context, "blocked")


class FileIntegrityMission(Mission):
    def validate_step(self, cmd: str, output: str, context: dict) -> bool:
        return self._matches_solution(context, "quarantined")


class TimelineForensicsMission(Mission):
    def validate_step(self, cmd: str, output: str, context: dict) -> bool:
        return self._answered(context)


class RansomwareResponseMission(Mission):
    def validate_step(self, cmd: str, output: str, context: dict) -> bool:
        return self._matches_solution(context, "killed", "blocked")


class SqlInjectionTraceMission(Mission):
    def validate_step(self, cmd: str, output: str, context: dict) -> bool:
        return self._matches_solution(context, "blocked") and self._answered(context)


class PersistenceHuntMission(Mission):
    def validate_step(self, cmd: str, output: str, context: dict) -> bool:
        return self._matches_solution(context, "quarantined", "blocked")


class PivotChainMission(Mission):
    def validate_step(self, cmd: str, output: str, context: dict) -> bool:
        return self._matches_solution(context, "blocked")


class KillChainMission(Mission):
    def validate_step(self, cmd: str, output: str, context: dict) -> bool:
        return self._matches_solution(context, "blocked", "killed", "quarantined")

    def calculate_base_score(self) -> int:
        return super().calculate_base_score() + 500


class MissionManager:
    CLASS_REGISTRY: dict[str, type[Mission]] = {
        cls.__name__: cls
        for cls in (
            TerminalBasicsMission,
            HiddenConfigMission,
            AuthLogAnalysisMission,
            PortDiscoveryMission,
            ServiceAuditMission,
            PayloadDecodeMission,
            BruteForceBlockMission,
            MalwareIoCMission,
            LateralMovementMission,
            C2TakedownMission,
            TopAttackerMission,
            ExfiltrationMission,
            LayeredEncodingMission,
            FileIntegrityMission,
            TimelineForensicsMission,
            RansomwareResponseMission,
            SqlInjectionTraceMission,
            PersistenceHuntMission,
            PivotChainMission,
            KillChainMission,
        )
    }

    def __init__(self, data_dir: Path | None = None) -> None:
        self.data_dir = data_dir or config.DATA_DIR
        self._missions: list[Mission] = []
        self._missions_by_id: dict[str, Mission] = {}
        self.active_mission: Mission | None = None
        self.load()

    def load(self) -> list[Mission]:
        missions_path = self.data_dir / "missions.json"
        scenarios_path = self.data_dir / "scenarios.json"

        with missions_path.open("r", encoding="utf-8") as mf:
            entries = json.load(mf).get("missions", [])

        scenarios: dict[str, dict] = {}
        if scenarios_path.exists():
            with scenarios_path.open("r", encoding="utf-8") as sf:
                scenarios = json.load(sf)

        self._missions.clear()
        self._missions_by_id.clear()

        for entry in entries:
            cls_name = entry["class"]
            mission_cls = self.CLASS_REGISTRY.get(cls_name)
            if mission_cls is None:
                raise ValueError(f"Tanımsız görev sınıfı: {cls_name}")

            mid = entry["id"]
            mission = mission_cls(
                mission_id=mid,
                order=entry["order"],
                mission_name=entry["name"],
                description=entry["description"],
                objective=entry["objective"],
                hint=entry["hint"],
                difficulty=entry["difficulty"],
                reward_xp=entry["reward_xp"],
                reward_score=entry["reward_score"],
                reward_item=entry.get("reward_item", ""),
                scenario_data=scenarios.get(mid, {}),
            )
            self._missions.append(mission)
            self._missions_by_id[mid] = mission

        self._missions.sort(key=lambda m: m.order)
        return list(self._missions)

    def get_all(self) -> list[Mission]:
        return list(self._missions)

    def get(self, mission_id: str) -> Mission | None:
        return self._missions_by_id.get(mission_id)

    def start(self, mission_id: str) -> Mission:
        mission = self.get(mission_id)
        if mission is None:
            raise KeyError(f"Görev bulunamadı: {mission_id}")
        self.active_mission = mission
        return mission

from contextlib import contextmanager
from datetime import datetime, timezone
import hashlib
import hmac
from pathlib import Path
import secrets
import sqlite3


SCHEMA_STATEMENTS: tuple[str, ...] = (
    """
    CREATE TABLE IF NOT EXISTS Players (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        level INTEGER NOT NULL DEFAULT 1,
        experience INTEGER NOT NULL DEFAULT 0,
        score INTEGER NOT NULL DEFAULT 0
    )
    """,
    """
    CREATE TABLE IF NOT EXISTS Missions (
        id TEXT PRIMARY KEY,
        mission_order INTEGER NOT NULL,
        mission_name TEXT NOT NULL,
        difficulty INTEGER NOT NULL,
        reward_xp INTEGER NOT NULL,
        reward_score INTEGER NOT NULL
    )
    """,
    """
    CREATE TABLE IF NOT EXISTS Player_Missions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        player_id INTEGER NOT NULL,
        mission_id TEXT NOT NULL,
        completion_date TEXT NOT NULL,
        UNIQUE(player_id, mission_id),
        FOREIGN KEY (player_id) REFERENCES Players(id) ON DELETE CASCADE,
        FOREIGN KEY (mission_id) REFERENCES Missions(id) ON DELETE CASCADE
    )
    """,
    """
    CREATE TABLE IF NOT EXISTS Achievements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        player_id INTEGER NOT NULL,
        achievement_name TEXT NOT NULL,
        unlock_date TEXT NOT NULL,
        UNIQUE(player_id, achievement_name),
        FOREIGN KEY (player_id) REFERENCES Players(id) ON DELETE CASCADE
    )
    """,
    """
    CREATE TABLE IF NOT EXISTS Settings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        player_id INTEGER UNIQUE NOT NULL,
        sound_enabled INTEGER NOT NULL DEFAULT 1,
        track_index INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (player_id) REFERENCES Players(id) ON DELETE CASCADE
    )
    """,
    """
    CREATE TABLE IF NOT EXISTS Command_Logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        player_id INTEGER NOT NULL,
        mission_id TEXT NOT NULL,
        command TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (player_id) REFERENCES Players(id) ON DELETE CASCADE,
        FOREIGN KEY (mission_id) REFERENCES Missions(id) ON DELETE CASCADE
    )
    """,
)


class DatabaseManager:
    PBKDF2_ITERATIONS = 100_000

    def __init__(self, db_path: Path | str | None = None) -> None:
        self.db_path = Path(db_path) if db_path is not None else config.DB_PATH
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        with self._connect() as conn:
            for statement in SCHEMA_STATEMENTS:
                conn.execute(statement)

    @contextmanager
    def _connect(self):
        conn = sqlite3.connect(str(self.db_path))
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON;")
        try:
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    @classmethod
    def hash_password(cls, password: str, salt_hex: str | None = None) -> str:
        salt = bytes.fromhex(salt_hex) if salt_hex else secrets.token_bytes(16)
        dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, cls.PBKDF2_ITERATIONS)
        return f"pbkdf2_sha256${salt.hex()}${dk.hex()}"

    @classmethod
    def verify_password(cls, password: str, stored_hash: str) -> bool:
        try:
            scheme, salt_hex, expected_hex = stored_hash.split("$", 2)
            if scheme != "pbkdf2_sha256":
                return False
            candidate = cls.hash_password(password, salt_hex=salt_hex).split("$", 2)[2]
            return hmac.compare_digest(candidate, expected_hex)
        except ValueError:
            return False

    def sync_missions_catalog(self, missions: list) -> None:
        with self._connect() as conn:
            for mission in missions:
                conn.execute(
                    """
                    INSERT INTO Missions
                        (id, mission_order, mission_name, difficulty, reward_xp, reward_score)
                    VALUES (?, ?, ?, ?, ?, ?)
                    ON CONFLICT(id) DO UPDATE SET
                        mission_order = excluded.mission_order,
                        mission_name = excluded.mission_name,
                        difficulty = excluded.difficulty,
                        reward_xp = excluded.reward_xp,
                        reward_score = excluded.reward_score
                    """,
                    (
                        mission.mission_id,
                        mission.order,
                        mission.mission_name,
                        mission.difficulty,
                        mission.reward_xp,
                        mission.reward_score,
                    ),
                )

    def login_or_register(self, username: str, password: str) -> tuple[bool, str, Player | None]:
        clean_user = username.strip()
        clean_pass = password

        if len(clean_user) < 3 or len(clean_pass) < 3:
            return False, "Kullanıcı adı ve şifre en az 3 karakter olmalıdır.", None

        with self._connect() as conn:
            row = conn.execute("SELECT * FROM Players WHERE username = ?", (clean_user,)).fetchone()
            if row is None:
                pw_hash = self.hash_password(clean_pass)
                cur = conn.execute(
                    "INSERT INTO Players (username, password_hash, level, experience, score) VALUES (?, ?, 1, 0, 0)",
                    (clean_user, pw_hash),
                )
                player_id = cur.lastrowid
                conn.execute(
                    "INSERT INTO Settings (player_id, sound_enabled, track_index) VALUES (?, 1, 0)",
                    (player_id,),
                )
                return True, "Yeni analist hesabı oluşturuldu.", Player(username=clean_user, player_id=player_id)

            if not self.verify_password(clean_pass, row["password_hash"]):
                return False, "Hatalı parola! Lütfen tekrar deneyin.", None

            completed = self.load_progress(row["id"])
            player = Player(
                username=row["username"],
                player_id=row["id"],
                experience=row["experience"],
                score=row["score"],
                completed_missions=completed,
            )
            return True, "Giriş başarılı!", player

    def save_progress(self, player: Player, mission_id: str) -> None:
        if player.player_id is None:
            return
        now_iso = datetime.now(timezone.utc).isoformat(timespec="seconds")
        with self._connect() as conn:
            conn.execute(
                "INSERT OR IGNORE INTO Player_Missions (player_id, mission_id, completion_date) VALUES (?, ?, ?)",
                (player.player_id, mission_id, now_iso),
            )
            conn.execute(
                "UPDATE Players SET level = ?, experience = ?, score = ? WHERE id = ?",
                (player.level, player.experience, player.score, player.player_id),
            )

    def load_progress(self, player_id: int) -> list[str]:
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT mission_id FROM Player_Missions WHERE player_id = ? ORDER BY mission_id",
                (player_id,),
            ).fetchall()
            return [r["mission_id"] for r in rows]

    def unlock_achievement(self, player_id: int, achievement_name: str) -> None:
        now_iso = datetime.now(timezone.utc).isoformat(timespec="seconds")
        with self._connect() as conn:
            conn.execute(
                "INSERT OR IGNORE INTO Achievements (player_id, achievement_name, unlock_date) VALUES (?, ?, ?)",
                (player_id, achievement_name, now_iso),
            )

    def load_achievements(self, player_id: int) -> list[str]:
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT achievement_name FROM Achievements WHERE player_id = ? ORDER BY id",
                (player_id,),
            ).fetchall()
            return [r["achievement_name"] for r in rows]

    def save_settings(self, player_id: int, sound_enabled: bool, track_index: int) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO Settings (player_id, sound_enabled, track_index)
                VALUES (?, ?, ?)
                ON CONFLICT(player_id) DO UPDATE SET
                    sound_enabled = excluded.sound_enabled,
                    track_index = excluded.track_index
                """,
                (player_id, int(sound_enabled), int(track_index)),
            )

    def load_settings(self, player_id: int) -> tuple[bool, int]:
        with self._connect() as conn:
            row = conn.execute(
                "SELECT sound_enabled, track_index FROM Settings WHERE player_id = ?",
                (player_id,),
            ).fetchone()
            if row is None:
                return True, 0
            return bool(row["sound_enabled"]), int(row["track_index"])

    def log_command(self, player_id: int, mission_id: str, command: str) -> None:
        now_iso = datetime.now(timezone.utc).isoformat(timespec="seconds")
        with self._connect() as conn:
            conn.execute(
                "INSERT INTO Command_Logs (player_id, mission_id, command, created_at) VALUES (?, ?, ?, ?)",
                (player_id, mission_id, command, now_iso),
            )

    def get_command_log_count(self, player_id: int) -> int:
        with self._connect() as conn:
            row = conn.execute(
                "SELECT COUNT(*) AS cnt FROM Command_Logs WHERE player_id = ?",
                (player_id,),
            ).fetchone()
            return int(row["cnt"]) if row else 0

from abc import ABC, abstractmethod
from enum import Enum
from typing import Any


class GameState(Enum):
    LOGIN = "login"
    OPERATIONS = "operations"
    TERMINAL = "terminal"
    PROFILE = "profile"


class Scene(ABC):
    def on_enter(self, **kwargs: Any) -> None:
        pass

    def on_exit(self) -> None:
        pass

    @abstractmethod
    def handle_event(self, event: Any) -> None:
        pass

    @abstractmethod
    def update(self, dt: float) -> None:
        pass

    @abstractmethod
    def draw(self, surface: Any) -> None:
        pass


class SceneManager:
    def __init__(self) -> None:
        self._scenes: dict[GameState, Scene] = {}
        self._current_state: GameState | None = None

    @property
    def current_state(self) -> GameState | None:
        return self._current_state

    @property
    def current_scene(self) -> Scene | None:
        if self._current_state is None:
            return None
        return self._scenes.get(self._current_state)

    def register(self, state: GameState, scene: Scene) -> None:
        if not isinstance(scene, Scene):
            raise TypeError("Sahne Scene sınıfından türemelidir.")
        self._scenes[state] = scene

    def switch_to(self, state: GameState, **kwargs: Any) -> None:
        if state not in self._scenes:
            raise KeyError(f"Kayıtlı olmayan sahne: {state}")
        if self.current_scene is not None:
            self.current_scene.on_exit()
        self._current_state = state
        self._scenes[state].on_enter(**kwargs)

    def handle_event(self, event: Any) -> None:
        if self.current_scene is not None:
            self.current_scene.handle_event(event)

    def update(self, dt: float) -> None:
        if self.current_scene is not None:
            self.current_scene.update(dt)

    def draw(self, surface: Any) -> None:
        if self.current_scene is not None:
            self.current_scene.draw(surface)

from pathlib import Path
import pygame



class FontManager:
    def __init__(self) -> None:
        self._fonts: dict[tuple[int, bool], pygame.font.Font] = {}
        self._font_name: str | None = None

    def load(self) -> None:
        if not pygame.font.get_init():
            pygame.font.init()

        available = set(pygame.font.get_fonts())
        for candidate in config.TERMINAL_FONT_NAMES:
            if candidate.lower().replace(" ", "") in available:
                self._font_name = candidate
                break

    def get(self, size: int = config.FONT_SIZE_BODY, bold: bool = False) -> pygame.font.Font:
        key = (size, bold)
        if key not in self._fonts:
            if not pygame.font.get_init():
                pygame.font.init()
            name = self._font_name or "monospace"
            self._fonts[key] = pygame.font.SysFont(name, size, bold=bold)
        return self._fonts[key]


def load_cover_background(path: Path, width: int, height: int) -> pygame.Surface:
    for candidate in (path, BASE_DIR / "a1.jpg"):
        try:
            source = pygame.image.load(str(candidate)).convert()
            break
        except (OSError, pygame.error):
            continue
    else:
        source = pygame.Surface((width, height))
        source.fill(config.COLOR_BG)
    scale = max(width / source.get_width(), height / source.get_height())
    scaled_size = (
        round(source.get_width() * scale),
        round(source.get_height() * scale),
    )
    scaled = pygame.transform.smoothscale(source, scaled_size)
    background = pygame.Surface((width, height))
    background.blit(
        scaled,
        (
            -(scaled_size[0] - width) // 2,
            -(scaled_size[1] - height) // 2,
        ),
    )
    return background


def fit_text(font: pygame.font.Font, text: str, max_width: int) -> str:
    if font.size(text)[0] <= max_width:
        return text
    ellipsis = "..."
    trimmed = text
    while trimmed and font.size(trimmed + ellipsis)[0] > max_width:
        trimmed = trimmed[:-1]
    return trimmed.rstrip() + ellipsis


from functools import lru_cache


@lru_cache(maxsize=32)
def _panel_skin(size, color, radius, opacity):
    layer = pygame.Surface(size, pygame.SRCALPHA)
    pygame.draw.rect(layer, (*color, opacity), layer.get_rect(), border_radius=radius)
    return layer


def _panel(target, rect, color, radius=8, opacity=237):
    target.blit(_panel_skin(rect.size, color, radius, opacity), rect.topleft)


@lru_cache(maxsize=6)
def _ui_font(size, bold=False):
    return pygame.font.SysFont("segoeui,dejavusans,arial", size, bold=bold)


class MatrixRainRenderer:
    def __init__(self, width: int, height: int) -> None:
        self.width = width
        self.height = height
        self._surface: pygame.Surface | None = None
        self._glyphs: dict[tuple[str, int], pygame.Surface] = {}
        self._elapsed_ms: float = 0.0

    def _ensure_cache(self, font: pygame.font.Font) -> None:
        if self._surface is None:
            self._surface = pygame.Surface((self.width, self.height), pygame.SRCALPHA)
        if not self._glyphs:
            for row_idx in range(15):
                color = (96, 245, 255) if row_idx == 0 else (34, 112 + row_idx * 7, 154)
                self._glyphs[("1", row_idx)] = font.render("1", True, color)
                self._glyphs[("0", row_idx)] = font.render("0", True, color)

    def update(self, dt: float) -> None:
        self._elapsed_ms += dt * 1000.0

    def draw(self, target: pygame.Surface, top_y: int, font: pygame.font.Font) -> None:
        self._ensure_cache(font)
        assert self._surface is not None

        self._surface.fill((0, 0, 0, 0))
        ticks = int(self._elapsed_ms)

        for col_idx, x_pos in enumerate(range(3, self.width, 8)):
            speed = 24 + (col_idx * 17) % 52
            stream_height = 120 + (col_idx * 53) % 260
            row_count = 5 + (col_idx * 7) % 14
            row_spacing = 10 + (col_idx * 3) % 8
            x_jitter = (col_idx * 5) % 5
            y_start = (
                (ticks // speed + col_idx * 43) % (self.height + stream_height)
                - stream_height
            )
            for row_idx in range(row_count):
                y_pos = y_start + row_idx * row_spacing
                if 0 <= y_pos < self.height:
                    val = "1" if (col_idx * 7 + row_idx * 11 + ticks // 270) % 5 != 0 else "0"
                    glyph_row = row_idx % 15
                    self._surface.blit(
                        self._glyphs[(val, glyph_row)],
                        (x_pos + x_jitter, y_pos + ((row_idx + col_idx) % 3)),
                    )

        self._surface.set_alpha(52)
        target.blit(self._surface, (0, top_y))


class AudioController:
    TRACK_LABELS: tuple[str, ...] = (
        "01 CYBER PULSE",
        "02 NEON MATRIX",
        "03 DATA STREAM",
    )

    def __init__(self, music_dir: Path | None = None) -> None:
        self.music_dir = music_dir or config.MUSIC_DIR
        self.tracks: list[Path] = self._discover_tracks()
        self.current_index: int = 0
        self.is_muted: bool = False
        self._mixer_ready: bool = False

    def _discover_tracks(self) -> list[Path]:
        if not self.music_dir.exists():
            return []
        filenames = ("01_cyber_pulse.mp3", "02_neon_matrix.mp3", "03_data_stream.mp3")
        return [self.music_dir / name for name in filenames if (self.music_dir / name).is_file()]

    def init_audio(self) -> None:
        try:
            if not pygame.mixer.get_init():
                pygame.mixer.pre_init(22050, -16, 2, 512)
                pygame.mixer.init()
            self._mixer_ready = True
            self.play_current()
        except pygame.error:
            self._mixer_ready = False

    def apply_settings(self, sound_enabled: bool, track_index: int) -> None:
        self.is_muted = not sound_enabled
        if self.tracks:
            self.current_index = track_index % len(self.tracks)
        self.play_current()

    def play_current(self) -> None:
        if not self._mixer_ready or not self.tracks:
            return
        try:
            track = self.tracks[self.current_index % len(self.tracks)]
            pygame.mixer.music.load(str(track))
            pygame.mixer.music.set_volume(0.0 if self.is_muted else 0.32)
            pygame.mixer.music.play(-1)
        except pygame.error:
            pass

    def select_track(self, index: int) -> None:
        if not self.tracks:
            return
        self.current_index = index % len(self.tracks)
        self.play_current()

    def next_track(self) -> None:
        if not self.tracks:
            return
        self.select_track(self.current_index + 1)

    def toggle_mute(self) -> None:
        self.is_muted = not self.is_muted
        if self._mixer_ready:
            try:
                pygame.mixer.music.set_volume(0.0 if self.is_muted else 0.32)
            except pygame.error:
                pass

import pygame




class LoginScene(Scene):
    def __init__(self, game: "Game") -> None:
        self.game = game
        self.login_user: str = ""
        self.login_pass: str = ""
        self.active_field: str = "USER"
        self.feedback: tuple[str, tuple[int, int, int]] = ("", config.COLOR_MUTED)
        self._cursor_timer: float = 0.0
        self._cursor_visible: bool = True
        self._rain = MatrixRainRenderer(config.SCREEN_WIDTH, config.SCREEN_HEIGHT)
        self._background = self._load_background().copy()
        # Stretch a narrow opacity ramp once, keeping the skyline visible.
        shade = pygame.Surface((256, 1), pygame.SRCALPHA)
        for x in range(256):
            shade.set_at((x, 0), (2, 12, 30, int(32 + 182 / (1 + ((x / 150) ** 6)))))
        self._background.blit(pygame.transform.scale(shade, self._background.get_size()), (0, 0))

        self._card = pygame.Rect(680, 110, 440, 520)
        self._user_box = pygame.Rect(720, 290, 360, 44)
        self._pass_box = pygame.Rect(720, 380, 360, 44)
        self._btn_box = pygame.Rect(720, 455, 360, 48)

    def _load_background(self) -> pygame.Surface:
        if self.game.background is not None:
            return self.game.background
        return load_cover_background(
            config.LOGIN_BACKGROUND_PATH,
            config.SCREEN_WIDTH,
            config.SCREEN_HEIGHT,
        )

    def on_enter(self, **kwargs) -> None:
        self.login_pass = ""
        self.active_field = "USER"
        self._cursor_timer = 0.0
        self._cursor_visible = True
        if "message" in kwargs:
            self.feedback = (kwargs["message"], config.COLOR_CYAN)

    def _attempt_login(self) -> None:
        ok, msg, player = self.game.db.login_or_register(self.login_user, self.login_pass)
        if not ok or player is None:
            self.feedback = (msg, config.COLOR_RED)
            return

        self.game.set_active_player(player)
        self.feedback = (msg, config.COLOR_GREEN)
        self.game.scene_manager.switch_to(GameState.OPERATIONS)

    def handle_event(self, event: pygame.event.Event) -> None:
        if event.type == pygame.MOUSEBUTTONDOWN and event.button == 1:
            if self._user_box.collidepoint(event.pos):
                self.active_field = "USER"
            elif self._pass_box.collidepoint(event.pos):
                self.active_field = "PASS"
            elif self._btn_box.collidepoint(event.pos):
                self._attempt_login()

        elif event.type == pygame.KEYDOWN:
            if event.key == pygame.K_TAB:
                self.active_field = "PASS" if self.active_field == "USER" else "USER"
            elif event.key == pygame.K_RETURN:
                if self.active_field == "USER":
                    self.active_field = "PASS"
                else:
                    self._attempt_login()
            elif event.key == pygame.K_BACKSPACE:
                if self.active_field == "USER":
                    self.login_user = self.login_user[:-1]
                else:
                    self.login_pass = self.login_pass[:-1]
            elif event.unicode and event.unicode.isprintable():
                if self.active_field == "USER" and len(self.login_user) < 18:
                    self.login_user += event.unicode
                elif self.active_field == "PASS" and len(self.login_pass) < 18:
                    self.login_pass += event.unicode

    def update(self, dt: float) -> None:
        self._rain.update(dt)
        self._cursor_timer += dt
        if self._cursor_timer >= 0.5:
            self._cursor_timer = 0.0
            self._cursor_visible = not self._cursor_visible

    def draw(self, surface: pygame.Surface) -> None:
        font_hero = _ui_font(37, True)
        font_title = _ui_font(20, True)
        font_normal = self.game.fonts.get(config.FONT_SIZE_BODY)
        font_small = _ui_font(14)

        surface.blit(self._background, (0, 0))
        self._rain.draw(surface, 0, font_small)

        shadow = pygame.Surface((self._card.width + 28, self._card.height + 28), pygame.SRCALPHA)
        pygame.draw.rect(shadow, (0, 8, 22, 65), shadow.get_rect(), border_radius=18)
        surface.blit(shadow, (self._card.x - 14, self._card.y - 14))

        _panel(surface, self._card, (5, 22, 43), 12, 229)
        pygame.draw.rect(surface, (80, 143, 176), self._card, width=1, border_radius=12)

        pygame.draw.line(surface, config.COLOR_CYAN, (88, 115), (142, 115), 3)
        brand = font_title.render("SİBER SİMÜLATÖR", True, config.COLOR_CYAN)
        surface.blit(brand, (88, 132))
        subtitle = font_small.render("Siber Güvenlik Operasyon ve Terminal Simülasyonu", True, config.COLOR_MUTED)
        surface.blit(subtitle, (88, 160))

        hero_lines = (
            "Komut satırından siber",
            "saldırı ve savunma",
            "operasyonlarını yönetin.",
        )
        hero_y = 220
        for line in hero_lines:
            hero = font_hero.render(line, True, config.COLOR_CYAN if hero_y == 270 else config.COLOR_TEXT)
            surface.blit(hero, (88, hero_y))
            hero_y += 50

        description = (
            "Kendi operatör hesabınla giriş yaparak kaldığın yerden devam et.",
            "20 seviyelik gerçek komut satırı operasyonları, canlı ağ topolojisi",
            "ve rozet sistemiyle siber reflekslerini geliştir.",
        )
        desc_y = 390
        for line in description:
            desc = font_small.render(line, True, (190, 205, 215))
            surface.blit(desc, (88, desc_y))
            desc_y += 24

        card_title = _ui_font(26, True).render("GİRİŞ YAP", True, config.COLOR_TEXT)
        surface.blit(card_title, (720, 155))
        card_sub = font_small.render("Kişisel operatör hesabına eriş", True, config.COLOR_MUTED)
        surface.blit(card_sub, (720, 193))

        surface.blit(font_small.render("Kullanıcı Adı", True, config.COLOR_TEXT), (720, 265))
        u_border = config.COLOR_CYAN if self.active_field == "USER" else config.COLOR_BORDER
        pygame.draw.rect(surface, (8, 20, 31), self._user_box, border_radius=6)
        pygame.draw.rect(surface, u_border, self._user_box, width=2, border_radius=6)
        cursor_u = "|" if self.active_field == "USER" and self._cursor_visible else ""
        user_text = self.login_user
        user_color = config.COLOR_TEXT if self.login_user else config.COLOR_MUTED
        surface.blit(font_normal.render(user_text, True, user_color), (732, 302))
        if self.active_field == "USER" and self._cursor_visible:
            cursor_x = 732 + font_normal.size(user_text)[0]
            surface.blit(font_normal.render(cursor_u, True, config.COLOR_CYAN), (cursor_x, 302))

        surface.blit(font_small.render("Şifre", True, config.COLOR_TEXT), (720, 355))
        p_border = config.COLOR_CYAN if self.active_field == "PASS" else config.COLOR_BORDER
        pygame.draw.rect(surface, (8, 20, 31), self._pass_box, border_radius=6)
        pygame.draw.rect(surface, p_border, self._pass_box, width=2, border_radius=6)
        masked = "*" * len(self.login_pass)
        cursor_p = "|" if self.active_field == "PASS" and self._cursor_visible else ""
        pass_text = masked
        pass_color = config.COLOR_TEXT if self.login_pass else config.COLOR_MUTED
        surface.blit(font_normal.render(pass_text, True, pass_color), (732, 392))
        if self.active_field == "PASS" and self._cursor_visible:
            cursor_x = 732 + font_normal.size(pass_text)[0]
            surface.blit(font_normal.render(cursor_p, True, config.COLOR_CYAN), (cursor_x, 392))

        mx, my = pygame.mouse.get_pos()
        btn_col = (47, 172, 222) if self._btn_box.collidepoint(mx, my) else config.COLOR_CYAN
        pygame.draw.rect(surface, btn_col, self._btn_box, border_radius=6)
        btn_lbl = font_title.render("OTURUMU AÇ", True, (2, 20, 30))
        surface.blit(btn_lbl, (self._btn_box.centerx - btn_lbl.get_width() // 2, 466))

        msg_text, msg_color = self.feedback
        if msg_text:
            msg_surf = font_small.render(fit_text(font_small, msg_text, 350), True, msg_color)
            surface.blit(msg_surf, (self._card.centerx - msg_surf.get_width() // 2, 540))

import pygame



MISSIONS_PER_PAGE = 10


class OperationsScene(Scene):
    def __init__(self, game: "Game") -> None:
        self.game = game
        self._rain = MatrixRainRenderer(config.SCREEN_WIDTH, config.SCREEN_HEIGHT - 112)
        self._enter_elapsed: float = 0.0
        self._pulse_elapsed: float = 0.0
        self._page: int = 0
        self._mission_card_rects: list[tuple[pygame.Rect, Mission]] = []
        self._music_rects: list[pygame.Rect] = []
        self._page_rects: list[pygame.Rect] = [
            pygame.Rect(405, 78, 130, 32),
            pygame.Rect(545, 78, 130, 32),
        ]
        self._music_mute_rect = pygame.Rect(1150, 121, 20, 20)
        self._profile_rect = pygame.Rect(config.SCREEN_WIDTH - 365, 26, 165, 36)
        self._logout_rect = pygame.Rect(config.SCREEN_WIDTH - 190, 26, 150, 36)
        self._glow_surface = pygame.Surface((575, 126), pygame.SRCALPHA)

    def on_enter(self, **kwargs) -> None:
        self._enter_elapsed = 0.0
        if self.game.player and self.game.player.unlocked_order > MISSIONS_PER_PAGE:
            self._page = 1

    def _switch_page(self, page: int) -> None:
        if page != self._page:
            self._page = page
            self._enter_elapsed = 0.0

    def handle_event(self, event: pygame.event.Event) -> None:
        player = self.game.player
        if player is None:
            return

        if event.type == pygame.MOUSEWHEEL:
            if event.y < 0:
                self._switch_page(1)
            elif event.y > 0:
                self._switch_page(0)
            return

        if event.type == pygame.MOUSEBUTTONDOWN and event.button == 1:
            mx, my = event.pos

            for idx, rect in enumerate(self._page_rects):
                if rect.collidepoint(mx, my):
                    self._switch_page(idx)
                    return

            if self._music_mute_rect.collidepoint(mx, my):
                self.game.audio.toggle_mute()
                self.game.save_audio_settings()
                return

            for index, rect in enumerate(self._music_rects):
                if rect.collidepoint(mx, my):
                    self.game.audio.select_track(index)
                    self.game.save_audio_settings()
                    return

            if self._profile_rect.collidepoint(mx, my):
                self.game.scene_manager.switch_to(GameState.PROFILE)
                return

            if self._logout_rect.collidepoint(mx, my):
                self.game.logout_player()
                self.game.scene_manager.switch_to(GameState.LOGIN, message="Oturum kapatıldı.")
                return

            for rect, mission in self._mission_card_rects:
                if rect.collidepoint(mx, my) and (
                    player.has_completed(mission.mission_id) or mission.is_unlocked_for(player.unlocked_order)
                ):
                    self.game.scene_manager.switch_to(GameState.TERMINAL, mission_id=mission.mission_id)
                    return

        elif event.type == pygame.KEYDOWN:
            if event.key == pygame.K_m:
                self.game.audio.toggle_mute()
                self.game.save_audio_settings()
            elif event.key == pygame.K_n:
                self.game.audio.next_track()
                self.game.save_audio_settings()
            elif event.key == pygame.K_p:
                self.game.scene_manager.switch_to(GameState.PROFILE)
            elif event.key in (pygame.K_RIGHT, pygame.K_PAGEDOWN, pygame.K_2):
                self._switch_page(1)
            elif event.key in (pygame.K_LEFT, pygame.K_PAGEUP, pygame.K_1):
                self._switch_page(0)

    def update(self, dt: float) -> None:
        self._enter_elapsed += dt
        self._pulse_elapsed += dt
        self._rain.update(dt)

    def draw(self, surface: pygame.Surface) -> None:
        player = self.game.player
        if player is None:
            return

        font_title = _ui_font(20, True)
        font_card_title = _ui_font(17, True)
        font_small = _ui_font(14)
        font_desc = _ui_font(14)

        mx, my = pygame.mouse.get_pos()
        enter_ms = self._enter_elapsed * 1000.0

        _panel(surface, surface.get_rect(), (2, 12, 29), 0, 155)
        self._rain.draw(surface, 112, font_small)

        header_rect = pygame.Rect(30, 20, config.SCREEN_WIDTH - 60, 50)
        header_slide = max(0.0, 1.0 - enter_ms / 280.0)
        header_rect.x -= int(header_slide * 100)
        _panel(surface, header_rect, config.COLOR_CARD)
        pygame.draw.rect(surface, config.COLOR_BORDER, header_rect, width=1, border_radius=8)

        surface.blit(font_small.render(f"ANALİST: {player.username}", True, config.COLOR_CYAN), (50, 28))
        surface.blit(font_small.render(f"RÜTBE: {player.rank}", True, config.COLOR_MUTED), (50, 47))
        stats = (
            f"XP: {player.experience}  |  PUAN: {player.score}  |  "
            f"TAMAMLANAN: {len(player.completed_missions)}/{config.TOTAL_MISSIONS}"
        )
        stats = fit_text(font_small, stats, 390)
        surface.blit(font_small.render(stats, True, config.COLOR_TEXT), (395, 36))

        prof_hover = self._profile_rect.collidepoint(mx, my)
        pygame.draw.rect(surface, (36, 56, 72) if prof_hover else (26, 36, 46), self._profile_rect, border_radius=6)
        pygame.draw.rect(surface, config.COLOR_CYAN, self._profile_rect, width=1, border_radius=6)
        prof_lbl = font_small.render("PROFİL & ROZET", True, config.COLOR_CYAN)
        surface.blit(prof_lbl, (self._profile_rect.centerx - prof_lbl.get_width() // 2, self._profile_rect.centery - prof_lbl.get_height() // 2))

        logout_hover = self._logout_rect.collidepoint(mx, my)
        pygame.draw.rect(surface, (148, 48, 73) if logout_hover else (85, 36, 59), self._logout_rect, border_radius=6)
        if logout_hover:
            pygame.draw.rect(surface, (255, 255, 255), self._logout_rect, width=1, border_radius=6)
        logout_lbl = font_small.render("OTURUMU KAPAT", True, (255, 255, 255))
        surface.blit(logout_lbl, (self._logout_rect.centerx - logout_lbl.get_width() // 2, self._logout_rect.centery - logout_lbl.get_height() // 2))

        subtitle = font_title.render("OPERASYON MERKEZİ", True, config.COLOR_TEXT)
        subtitle_y = 80 - int(max(0.0, 1.0 - enter_ms / 320.0) * 12)
        surface.blit(subtitle, (30, subtitle_y))

        page_labels = ("01-10 TEMEL", "11-20 ZOR")
        for idx, rect in enumerate(self._page_rects):
            active = idx == self._page
            accent = config.COLOR_YELLOW if idx == 1 else config.COLOR_CYAN
            pygame.draw.rect(surface, (17, 61, 84) if active else (13, 34, 56), rect, border_radius=6)
            pygame.draw.rect(surface, accent if active else config.COLOR_BORDER, rect, width=1, border_radius=6)
            lbl = font_small.render(page_labels[idx], True, accent if active else config.COLOR_MUTED)
            surface.blit(lbl, (rect.centerx - lbl.get_width() // 2, rect.centery - lbl.get_height() // 2))

        progress_x, progress_y, progress_w = 30, 126, 620
        surface.blit(font_small.render(f"XP İLERLEMESİ  {player.experience} / {config.MAX_XP_DISPLAY}", True, config.COLOR_CYAN), (progress_x, progress_y - 18))
        pygame.draw.rect(surface, (38, 45, 54), (progress_x, progress_y, progress_w, 7), border_radius=4)
        xp_ratio = min(1.0, max(0.0, player.experience / config.MAX_XP_DISPLAY))
        pygame.draw.rect(surface, config.COLOR_CYAN, (progress_x, progress_y, int(progress_w * xp_ratio), 7), border_radius=4)

        self._music_rects.clear()
        for index, name in enumerate(AudioController.TRACK_LABELS):
            rect = pygame.Rect(690 + index * 160, 80, 150, 32)
            self._music_rects.append(rect)
            active = index == self.game.audio.current_index and bool(self.game.audio.tracks)
            pygame.draw.rect(surface, (34, 48, 58) if active else (13, 34, 56), rect, border_radius=6)
            pygame.draw.rect(surface, config.COLOR_CYAN if active else config.COLOR_BORDER, rect, width=1, border_radius=6)
            lbl = font_small.render(name, True, config.COLOR_CYAN if active else config.COLOR_MUTED)
            surface.blit(lbl, (rect.centerx - lbl.get_width() // 2, rect.centery - lbl.get_height() // 2))

        mute_lbl = font_small.render(
            "SES (M):" if not self.game.audio.is_muted else "SESSİZ (M):",
            True,
            config.COLOR_MUTED,
        )
        surface.blit(mute_lbl, (1142 - mute_lbl.get_width(), 123))
        pygame.draw.rect(surface, config.COLOR_GREEN if not self.game.audio.is_muted else config.COLOR_RED, self._music_mute_rect, border_radius=10)

        self._mission_card_rects.clear()
        all_missions = self.game.mission_manager.get_all()
        start = self._page * MISSIONS_PER_PAGE
        visible_missions = all_missions[start : start + MISSIONS_PER_PAGE]

        for idx, mission in enumerate(visible_missions):
            col, row = idx % 2, idx // 2
            card_w, card_h = 555, 102
            rect = pygame.Rect(30 + col * (card_w + 30), 146 + row * (card_h + 9), card_w, card_h)

            is_completed = player.has_completed(mission.mission_id)
            is_unlocked = is_completed or mission.is_unlocked_for(player.unlocked_order)
            hovered = is_unlocked and rect.collidepoint(mx, my)

            draw_rect = rect.copy()
            entrance = max(0.0, min(1.0, (enter_ms - idx * 55) / 320.0))
            draw_rect.y += int((1.0 - entrance) ** 3 * 17)
            if hovered:
                draw_rect = draw_rect.inflate(8, 6)
            self._mission_card_rects.append((draw_rect, mission))

            bg = config.COLOR_CARD_HOVER if hovered else (config.COLOR_CARD if is_unlocked else config.COLOR_CARD_LOCKED)
            unlocked_col = config.COLOR_YELLOW if mission.order > 10 else config.COLOR_CYAN
            border_col = (
                (105, 215, 255)
                if hovered
                else (config.COLOR_GREEN if is_completed else (unlocked_col if is_unlocked else config.COLOR_BORDER_LOCKED))
            )

            if is_unlocked:
                pulse = int(self._pulse_elapsed * 40) % 100
                glow_alpha = 12 + int(abs(50 - pulse) / 50 * 14)
                self._glow_surface.fill((0, 0, 0, 0))
                glow_rect = pygame.Rect(0, 0, draw_rect.w + 8, draw_rect.h + 8)
                pygame.draw.rect(self._glow_surface, (*border_col, glow_alpha), glow_rect, width=3, border_radius=10)
                surface.blit(self._glow_surface, (draw_rect.x - 4, draw_rect.y - 4), area=glow_rect)

            _panel(surface, draw_rect, bg, opacity=239 if is_unlocked else 214)
            pygame.draw.rect(surface, border_col, draw_rect, width=2 if is_unlocked else 1, border_radius=8)

            if hovered:
                pygame.draw.rect(surface, (180, 235, 255), pygame.Rect(draw_rect.x + 8, draw_rect.y + 8, 5, draw_rect.h - 16), border_radius=3)
                for dot_y in range(draw_rect.y + 18, draw_rect.bottom - 14, 18):
                    pygame.draw.circle(surface, (90, 205, 255), (draw_rect.right - 15, dot_y), 2)

            status_badge = "TAMAMLANDI" if is_completed else ("AÇIK - OYNA" if is_unlocked else "KİLİTLİ")
            badge_color = config.COLOR_GREEN if is_completed else (unlocked_col if is_unlocked else (161, 183, 207))

            number_box = pygame.Rect(draw_rect.x + 14, draw_rect.y + 15, 54, 54)
            pygame.draw.rect(surface, (15, 56, 80) if is_unlocked else (18, 40, 63), number_box, border_radius=8)
            pygame.draw.rect(surface, border_col, number_box, width=1, border_radius=8)
            num_surf = font_title.render(f"{mission.order:02d}", True, unlocked_col if is_unlocked else (143, 170, 200))
            surface.blit(num_surf, (number_box.centerx - num_surf.get_width() // 2, number_box.centery - num_surf.get_height() // 2))

            text_x = draw_rect.x + 82
            max_text_w = draw_rect.w - 106
            surface.blit(
                font_card_title.render(fit_text(font_card_title, mission.mission_name, max_text_w), True, config.COLOR_TEXT if is_unlocked else config.COLOR_MUTED),
                (text_x, draw_rect.y + 13),
            )
            surface.blit(
                font_small.render(f"{status_badge}  |  +{mission.reward_xp} XP  |  Zorluk {mission.difficulty}/5", True, badge_color),
                (text_x, draw_rect.y + 40),
            )
            pygame.draw.line(surface, (43, 69, 93), (text_x, draw_rect.y + 62), (draw_rect.right - 22, draw_rect.y + 62), 1)
            surface.blit(
                font_desc.render(fit_text(font_desc, mission.description, max_text_w), True, config.COLOR_MUTED),
                (text_x, draw_rect.y + 72),
            )

import pygame




class ProfileScene(Scene):
    def __init__(self, game: "Game") -> None:
        self.game = game
        self._cmd_count: int = 0
        self._back_btn_rect = pygame.Rect(config.SCREEN_WIDTH - 235, 25, 205, 38)

    def on_enter(self, **kwargs) -> None:
        if self.game.player and self.game.player.player_id is not None:
            self._cmd_count = self.game.db.get_command_log_count(self.game.player.player_id)
        else:
            self._cmd_count = 0

    def handle_event(self, event: pygame.event.Event) -> None:
        if event.type == pygame.KEYDOWN and event.key == pygame.K_ESCAPE:
            self.game.scene_manager.switch_to(GameState.OPERATIONS)
        elif event.type == pygame.MOUSEBUTTONDOWN and event.button == 1:
            if self._back_btn_rect.collidepoint(event.pos):
                self.game.scene_manager.switch_to(GameState.OPERATIONS)

    def update(self, dt: float) -> None:
        pass

    def draw(self, surface: pygame.Surface) -> None:
        player = self.game.player
        if player is None:
            return

        font_title = _ui_font(20, True)
        font_body = self.game.fonts.get(config.FONT_SIZE_BODY)
        font_small = _ui_font(14)

        top_bar = pygame.Rect(20, 18, config.SCREEN_WIDTH - 40, 52)
        _panel(surface, top_bar, config.COLOR_CARD)
        pygame.draw.rect(surface, config.COLOR_BORDER, top_bar, width=1, border_radius=8)
        surface.blit(font_title.render("ANALİST PROFİLİ, ENVANTER & BAŞARI ROZETLERİ", True, config.COLOR_CYAN), (36, 33))

        mx, my = pygame.mouse.get_pos()
        pygame.draw.rect(surface, (62, 74, 88) if self._back_btn_rect.collidepoint(mx, my) else config.COLOR_BORDER, self._back_btn_rect, border_radius=6)
        back_lbl = font_small.render("<- GÖREV LİSTESİNE DÖN", True, config.COLOR_TEXT)
        surface.blit(back_lbl, (self._back_btn_rect.centerx - back_lbl.get_width() // 2, self._back_btn_rect.centery - back_lbl.get_height() // 2))

        profile = player.get_profile()
        prof_card = pygame.Rect(20, 88, 560, 290)
        _panel(surface, prof_card, config.COLOR_CARD)
        pygame.draw.rect(surface, config.COLOR_CYAN, prof_card, width=1, border_radius=8)
        surface.blit(font_title.render("OTURUM & İSTATİSTİKLER", True, config.COLOR_CYAN), (40, 106))

        rows = (
            ("Analist", profile["username"]),
            ("Rütbe / Seviye", f"{profile['rank']} (Sv.{profile['level']})"),
            ("Toplam Deneyim", f"{profile['experience']} XP"),
            ("Sonraki Rütbe", f"{profile['xp_to_next_level']} XP"),
            ("Toplam Puan", f"{profile['score']} Puan"),
            ("Tamamlanan Görev", f"{profile['completed_count']} / {config.TOTAL_MISSIONS}"),
            ("Kayıtlı Komut", f"{self._cmd_count} komut"),
        )
        y = 148
        for label, value in rows:
            label_surf = font_small.render(label.upper(), True, config.COLOR_MUTED)
            value_surf = font_body.render(str(value), True, config.COLOR_TEXT)
            surface.blit(label_surf, (40, y))
            surface.blit(value_surf, (210, y - 2))
            pygame.draw.line(surface, (38, 48, 58), (40, y + 25), (560, y + 25), 1)
            y += 31

        inv_card = pygame.Rect(20, 396, 560, 304)
        _panel(surface, inv_card, config.COLOR_CARD)
        pygame.draw.rect(surface, config.COLOR_GREEN, inv_card, width=1, border_radius=8)
        surface.blit(font_title.render("ENVANTER — KAZANILAN ARAÇLAR", True, config.COLOR_GREEN), (40, 414))

        items = player.inventory.list_items()
        if not items:
            surface.blit(font_small.render("Henüz araç kazanılmadı.", True, config.COLOR_MUTED), (40, 460))
        else:
            for idx, item in enumerate(items[:20]):
                col = idx // 10
                row = idx % 10
                ix = 36 + col * 268
                iy = 448 + row * 24
                label = fit_text(font_small, f"▸ {item}", 252)
                surface.blit(font_small.render(label, True, config.COLOR_TEXT), (ix, iy))
                
        ach_card = pygame.Rect(600, 88, 580, 612)
        _panel(surface, ach_card, config.COLOR_CARD)
        pygame.draw.rect(surface, config.COLOR_YELLOW, ach_card, width=1, border_radius=8)
        surface.blit(font_title.render("BAŞARI ROZETLERİ", True, config.COLOR_YELLOW), (620, 106))

        ay = 148
        for ach in self.game.achievement_manager.achievements:
            box = pygame.Rect(620, ay, 540, 62)
            pygame.draw.rect(surface, (9, 51, 56) if ach.is_unlocked else config.COLOR_BG, box, border_radius=8)
            pygame.draw.rect(surface, config.COLOR_GREEN if ach.is_unlocked else config.COLOR_BORDER, box, width=2 if ach.is_unlocked else 1, border_radius=8)
            badge = "[AÇIK]" if ach.is_unlocked else "[KİLİTLİ]"
            surface.blit(_ui_font(14, True).render(f"{badge}  {ach.name}", True, config.COLOR_GREEN if ach.is_unlocked else config.COLOR_MUTED), (636, ay + 10))
            surface.blit(font_small.render(fit_text(font_small, ach.description, 505), True, config.COLOR_MUTED), (636, ay + 34))
            ay += 69

import pygame



VISIBLE_LINES = 20
LINE_HEIGHT = 26


class TerminalScene(Scene):
    def __init__(self, game: "Game") -> None:
        self.game = game
        self.current_mission: Mission | None = None
        self.context: dict = {}
        self.terminal_input: str = ""
        self._attempts: int = 0
        self._mission_solved: bool = False
        self._cursor_timer: float = 0.0
        self._cursor_visible: bool = True
        self._scroll_offset: int = 0
        self._dragging_scroll: bool = False
        self._back_btn_rect = pygame.Rect(config.SCREEN_WIDTH - 235, 25, 205, 38)
        self._term_rect = pygame.Rect(20, 84, config.SCREEN_WIDTH - 40, config.SCREEN_HEIGHT - 104)
        self._scrollbar_track = pygame.Rect(self._term_rect.right - 16, self._term_rect.y + 12, 8, self._term_rect.height - 64)
        self._scroll_thumb = pygame.Rect(self._scrollbar_track)

    @property
    def max_scroll(self) -> int:
        return max(0, len(self.game.terminal.lines) - VISIBLE_LINES)

    def scroll_by(self, delta: int) -> None:
        self._scroll_offset = max(0, min(self.max_scroll, self._scroll_offset + delta))

    def scroll_to_bottom(self) -> None:
        self._scroll_offset = 0

    def on_enter(self, **kwargs) -> None:
        mission = self.game.mission_manager.start(kwargs.get("mission_id", "M01"))
        self.current_mission = mission
        self.context = mission.build_context(self.game.player)
        self.terminal_input = ""
        self._attempts = 0
        self._mission_solved = False
        self._cursor_timer = 0.0
        self._cursor_visible = True
        self._scroll_offset = 0
        self._dragging_scroll = False

        term = self.game.terminal
        term.clear_terminal()
        term.display_output(f"=== {mission.order:02d}. {mission.mission_name} ===", config.COLOR_CYAN)
        term.display_output(f"SENARYO: {mission.description}", config.COLOR_TEXT)
        term.display_output(f"HEDEF  : {mission.objective}", config.COLOR_YELLOW)
        term.display_output("Yardım için 'help', ipucu için 'hint', kaydırma için Fare Tekerleği / PgUp-PgDn.", config.COLOR_MUTED)
        term.display_output("-" * 86, config.COLOR_BORDER)

    def _submit_command(self) -> None:
        player = self.game.player
        mission = self.current_mission
        if player is None or mission is None:
            return

        raw = self.terminal_input.strip()
        self.terminal_input = ""
        if not raw:
            return

        self._attempts += 1
        if player.player_id is not None:
            self.game.db.log_command(player.player_id, mission.mission_id, raw)

        cmd, output = self.game.terminal.execute_command(raw, self.context, username=player.username)
        self.scroll_to_bottom()
        if not cmd:
            return

        if not self._mission_solved and mission.validate_step(cmd, output, self.context):
            self._mission_solved = True
            self._complete_active_mission(mission)
            self.scroll_to_bottom()

    def _complete_active_mission(self, mission: Mission) -> None:
        player = self.game.player
        if player is None:
            return
        term = self.game.terminal

        if not player.has_completed(mission.mission_id):
            score_gain = self.game.score_manager.calculate_score(mission, attempts=self._attempts)
            leveled_up = player.complete_mission(mission.mission_id, mission.reward_xp, score_gain)
            if mission.reward_item:
                player.inventory.add_item(mission.reward_item)

            self.game.db.save_progress(player, mission.mission_id)

            term.display_output("", config.COLOR_TEXT)
            term.display_output(
                f"[GÖREV TAMAMLANDI] +{mission.reward_xp} XP | +{score_gain} Puan kazandınız!",
                config.COLOR_GREEN,
            )
            if mission.reward_item:
                term.display_output(f"[ENVANTER] Kazanılan Araç: {mission.reward_item}", config.COLOR_CYAN)
            if leveled_up:
                term.display_output(f"[TERFİ] Yeni Rütbeniz: {player.rank} (Seviye {player.level})", config.COLOR_CYAN)

            for ach in self.game.achievement_manager.evaluate(player):
                if player.player_id is not None:
                    self.game.db.unlock_achievement(player.player_id, ach.name)
                term.display_output(f"[ROZET AÇILDI] {ach.name} — {ach.description}", config.COLOR_YELLOW)
        else:
            term.display_output("[TEKRAR TAMAMLANDI] Bu görevi daha önce tamamlamıştınız.", config.COLOR_CYAN)

        term.display_output("Görev listesine dönmek için sağ üstteki butona tıklayın veya ESC'ye basın.", config.COLOR_YELLOW)

    def _update_scroll_from_mouse_y(self, mouse_y: int) -> None:
        max_sc = self.max_scroll
        if max_sc <= 0:
            self._scroll_offset = 0
            return
        track = self._scrollbar_track
        ratio = max(0.0, min(1.0, (mouse_y - track.y) / max(1, track.height)))
        self._scroll_offset = int(round((1.0 - ratio) * max_sc))

    def handle_event(self, event: pygame.event.Event) -> None:
        if event.type == pygame.MOUSEWHEEL:
            self.scroll_by(event.y * 3)
            return

        if event.type == pygame.MOUSEBUTTONDOWN:
            if event.button == 4:
                self.scroll_by(3)
                return
            if event.button == 5:
                self.scroll_by(-3)
                return
            if event.button == 1:
                if self._back_btn_rect.collidepoint(event.pos):
                    self.game.scene_manager.switch_to(GameState.OPERATIONS)
                    return
                if self.max_scroll > 0 and self._scrollbar_track.inflate(14, 6).collidepoint(event.pos):
                    self._dragging_scroll = True
                    self._update_scroll_from_mouse_y(event.pos[1])
                    return

        elif event.type == pygame.MOUSEBUTTONUP and event.button == 1:
            self._dragging_scroll = False

        elif event.type == pygame.MOUSEMOTION and self._dragging_scroll:
            self._update_scroll_from_mouse_y(event.pos[1])

        elif event.type == pygame.KEYDOWN:
            if event.key == pygame.K_ESCAPE:
                self.game.scene_manager.switch_to(GameState.OPERATIONS)
            elif event.key == pygame.K_PAGEUP:
                self.scroll_by(VISIBLE_LINES // 2)
            elif event.key == pygame.K_PAGEDOWN:
                self.scroll_by(-(VISIBLE_LINES // 2))
            elif event.key == pygame.K_HOME and (event.mod & pygame.KMOD_CTRL):
                self._scroll_offset = self.max_scroll
            elif event.key == pygame.K_END and (event.mod & pygame.KMOD_CTRL):
                self.scroll_to_bottom()
            elif event.key == pygame.K_RETURN:
                self._submit_command()
            elif event.key == pygame.K_BACKSPACE:
                self.terminal_input = self.terminal_input[:-1]
            elif event.key == pygame.K_UP:
                prev = self.game.terminal.history_up()
                if prev is not None:
                    self.terminal_input = prev
            elif event.key == pygame.K_DOWN:
                self.terminal_input = self.game.terminal.history_down()
            elif event.unicode and event.unicode.isprintable():
                self.terminal_input += event.unicode

    def update(self, dt: float) -> None:
        self._cursor_timer += dt
        if self._cursor_timer >= 0.5:
            self._cursor_timer = 0.0
            self._cursor_visible = not self._cursor_visible

    def draw(self, surface: pygame.Surface) -> None:
        player = self.game.player
        mission = self.current_mission
        if player is None or mission is None:
            return

        font_title = _ui_font(20, True)
        font_normal = self.game.fonts.get(config.FONT_SIZE_BODY)
        font_small = _ui_font(14)

        top_bar = pygame.Rect(20, 18, config.SCREEN_WIDTH - 40, 52)
        _panel(surface, top_bar, config.COLOR_CARD)
        pygame.draw.rect(surface, config.COLOR_BORDER, top_bar, width=1, border_radius=8)

        head = f"{mission.order:02d}. {mission.mission_name}  |  {player.rank} ({player.experience} XP • {player.score} Puan)"
        head = fit_text(font_title, head, config.SCREEN_WIDTH - 300)
        surface.blit(font_title.render(head, True, config.COLOR_CYAN), (36, 33))

        mx, my = pygame.mouse.get_pos()
        pygame.draw.rect(surface, (62, 74, 88) if self._back_btn_rect.collidepoint(mx, my) else config.COLOR_BORDER, self._back_btn_rect, border_radius=6)
        back_lbl = font_small.render("<- GÖREV LİSTESİNE DÖN", True, config.COLOR_TEXT)
        surface.blit(back_lbl, (self._back_btn_rect.centerx - back_lbl.get_width() // 2, self._back_btn_rect.centery - back_lbl.get_height() // 2))

        _panel(surface, self._term_rect, (3, 14, 30), opacity=239)
        pygame.draw.rect(surface, config.COLOR_BORDER, self._term_rect, width=2, border_radius=8)

        pygame.draw.rect(surface, (11, 40, 60), (29, 654, 1142, 37), border_radius=6)
        pygame.draw.rect(surface, config.COLOR_GREEN, (29, 659, 3, 27), border_radius=1)
        lines = self.game.terminal.lines
        total = len(lines)
        self._scroll_offset = max(0, min(self.max_scroll, self._scroll_offset))
        end_idx = total - self._scroll_offset
        start_idx = max(0, end_idx - VISIBLE_LINES)

        y = 100
        for line, color in lines[start_idx:end_idx]:
            line = fit_text(font_normal, line, self._term_rect.width - 72)
            surface.blit(font_normal.render(line, True, color), (36, y))
            y += LINE_HEIGHT

        if self.max_scroll > 0:
            track = self._scrollbar_track
            pygame.draw.rect(surface, (30, 38, 48), track, border_radius=4)
            thumb_h = max(28, int(track.height * (VISIBLE_LINES / total)))
            pos_ratio = 1.0 - (self._scroll_offset / self.max_scroll)
            thumb_y = track.y + int((track.height - thumb_h) * pos_ratio)
            self._scroll_thumb = pygame.Rect(track.x, thumb_y, track.width, thumb_h)
            thumb_col = config.COLOR_CYAN if self._dragging_scroll or self._scroll_offset > 0 else (84, 102, 122)
            pygame.draw.rect(surface, thumb_col, self._scroll_thumb, border_radius=4)

            if self._scroll_offset > 0:
                ind = font_small.render(f"↑ {self._scroll_offset} satır yukarıda (En alta: PgDn / Ctrl+End)", True, config.COLOR_YELLOW)
                surface.blit(ind, (self._term_rect.right - ind.get_width() - 28, config.SCREEN_HEIGHT - 53))

        cursor = "_" if self._cursor_visible else " "
        pwd = self.context["vfs"].pwd if "vfs" in self.context else "/"
        prompt = f"{player.username}@soc:{pwd}$ {self.terminal_input}{cursor}"
        prompt = fit_text(font_normal, prompt, self._term_rect.width - 72)
        surface.blit(font_normal.render(prompt, True, config.COLOR_GREEN), (36, config.SCREEN_HEIGHT - 55))

from collections.abc import Callable, Iterable
from typing import Any
import pygame



class EventManager:
    def __init__(self, quit_event_type: int | None = None) -> None:
        self._quit_event_type = quit_event_type

    def _quit_type(self) -> int:
        if self._quit_event_type is not None:
            return self._quit_event_type
        return pygame.QUIT

    def process_events(
        self,
        events: Iterable[Any],
        on_quit: Callable[[], None],
        scene_manager: SceneManager,
    ) -> None:
        quit_code = self._quit_type()
        for event in events:
            if getattr(event, "type", None) == quit_code:
                on_quit()
            else:
                scene_manager.handle_event(event)

    def poll_and_dispatch(self, on_quit: Callable[[], None], scene_manager: SceneManager) -> None:
        self.process_events(pygame.event.get(), on_quit, scene_manager)


class Game:
    def __init__(self, db_path: str | None = None) -> None:
        self.is_running: bool = False
        self.screen: pygame.Surface | None = None
        self.clock: pygame.time.Clock | None = None

        self.mission_manager = MissionManager()
        self.db = DatabaseManager(db_path=db_path)
        self.db.sync_missions_catalog(self.mission_manager.get_all())

        self.score_manager = ScoreManager()
        self.achievement_manager = AchievementManager()
        self.terminal = Terminal()
        self.audio = AudioController()
        self.scene_manager = SceneManager()
        self.event_manager = EventManager()
        self.fonts = FontManager()
        self.player: Player | None = None
        self.background: pygame.Surface | None = None

    def set_active_player(self, player: Player) -> None:
        self.player = player
        for mission_id in player.completed_missions:
            mission = self.mission_manager.get(mission_id)
            if mission and mission.reward_item:
                player.inventory.add_item(mission.reward_item)

        if player.player_id is not None:
            unlocked = self.db.load_achievements(player.player_id)
            self.achievement_manager.sync_unlocked(unlocked)
            for ach in self.achievement_manager.evaluate(player):
                self.db.unlock_achievement(player.player_id, ach.name)

            sound_enabled, track_index = self.db.load_settings(player.player_id)
            self.audio.apply_settings(sound_enabled=sound_enabled, track_index=track_index)

    def save_audio_settings(self) -> None:
        if self.player and self.player.player_id is not None:
            self.db.save_settings(
                self.player.player_id,
                sound_enabled=not self.audio.is_muted,
                track_index=self.audio.current_index,
            )

    def logout_player(self) -> None:
        self.save_audio_settings()
        self.player = None

    def _init_pygame(self) -> None:
        pygame.init()
        pygame.display.set_caption(config.APP_TITLE)
        pygame.display.set_icon(pygame.image.load(str(config.LOGO_PATH)))
        self.screen = pygame.display.set_mode((config.SCREEN_WIDTH, config.SCREEN_HEIGHT))
        self.clock = pygame.time.Clock()
        self.fonts.load()
        self.audio.init_audio()
        self.background = load_cover_background(
            config.LOGIN_BACKGROUND_PATH,
            config.SCREEN_WIDTH,
            config.SCREEN_HEIGHT,
        )

    def _register_scenes(self) -> None:
        self.scene_manager.register(GameState.LOGIN, LoginScene(self))
        self.scene_manager.register(GameState.OPERATIONS, OperationsScene(self))
        self.scene_manager.register(GameState.TERMINAL, TerminalScene(self))
        self.scene_manager.register(GameState.PROFILE, ProfileScene(self))
        self.scene_manager.switch_to(GameState.LOGIN)

    def run(self) -> None:
        try:
            self._init_pygame()
            self._register_scenes()
            self.is_running = True
            while self.is_running:
                dt = self.clock.tick(config.FPS) / 1000.0 if self.clock else 0.016
                self.event_manager.poll_and_dispatch(self.stop, self.scene_manager)
                self.scene_manager.update(dt)
                self.draw()
        finally:
            pygame.quit()

    def draw(self) -> None:
        if self.screen is None:
            return
        if self.background is None:
            self.screen.fill(config.COLOR_BG)
        else:
            self.screen.blit(self.background, (0, 0))
        self.scene_manager.draw(self.screen)
        pygame.display.flip()

    def stop(self) -> None:
        self.save_audio_settings()
        self.is_running = False

def main() -> None:
    Game().run()


if __name__ == "__main__":
    main()

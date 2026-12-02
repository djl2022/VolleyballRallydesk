"""Run with Python 3 to share RallyDesk on a local network."""

import argparse
import copy
import hmac
import json
import os
import re
import secrets
import socket
import sys
import tempfile
import threading
import webbrowser
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit


ROOT = Path(__file__).resolve().parent
MAX_BYTES = 16 * 1024 * 1024
MAX_INT = 2**53 - 1
STATS = {
    "serve", "ace", "serveErr", "receive", "receiveErr", "receiveHalf", "receiveGood", "receivePerfect",
    "attack", "kill", "attackErr", "dig", "block", "blockTouch", "foul",
}
POSITIONS = {"S", "OH", "OPP", "MB", "L", "DS"}
RESERVED_IDS = {
    "constructor", "__proto__", "hasOwnProperty", "isPrototypeOf", "propertyIsEnumerable",
    "toLocaleString", "toString", "valueOf", "__defineGetter__", "__defineSetter__",
    "__lookupGetter__", "__lookupSetter__",
}


EN_MESSAGES = {
    "本局轮次或换人记录无效。": "The set contains an invalid rotation or substitution.",
    "请刷新到支持轮次的记分页面后再录入。": "Reload the rotation-aware scoring desk before recording this rally.",
    "界面语言": "Interface language",
    "此文件夹内已有联机记分窗口在运行。": "A RallyDesk host is already running in this folder.",
    "JSON 含有无效数值。": "The JSON contains an invalid number.",
    "队伍信息无效。": "Invalid team details.",
    "队伍缺少名单。": "A team roster is missing.",
    "队员信息无效。": "Invalid player details.",
    "队员代号或位置无效。": "Invalid player code or position.",
    "队伍中有重复队员。": "The roster contains duplicate players.",
    "比赛记录版本无效。": "Unsupported match data version.",
    "判分规则版本无效。": "Unsupported scoring rules version.",
    "比赛记录无效。": "Invalid match data.",
    "队伍或队员标识重复。": "A team or player ID is already in use.",
    "局信息无效。": "Invalid set details.",
    "对阵双方信息无效。": "The matchup contains invalid team details.",
    "缺少出场名单。": "Set rosters are missing.",
    "出场名单无效。": "Invalid set roster.",
    "缺少逐分记录。": "Rally records are missing.",
    "逐分记录无效。": "Invalid rally record.",
    "得分队无效。": "Invalid point winner.",
    "缺少逐分计数。": "Rally counts are missing.",
    "逐分队员信息无效。": "Invalid player details in a rally record.",
    "计数无效。": "Invalid statistic or count.",
    "逐分标识或状态无效。": "Invalid rally ID or status.",
    "这局比赛已变更，请重新选择。": "The set has changed. Select it again.",
    "这一分的状态已变更，请重新核对。": "The rally status has changed. Review the current rally.",
    "这一分双方合计只能发球一次。请先减去原有发球记录，再更换队员或结果。": "Only one serve is allowed per rally across both teams. Remove the existing serve before changing the server or result.",
    "这一分双方合计只能记一次一传。请先减去原有一传记录，再更换队员或结果。": "Only one reception is allowed per rally across both teams. Remove the existing reception before changing the receiver or result.",
    "同一分的发球队和一传队必须是对手，请核对两队记录。": "The serving and receiving teams must be opponents. Check both teams’ entries.",
    "发球失误直接结束这一分，不能同时记录一传。": "A service error ends the rally. Remove the reception or correct the serve.",
    "点选指令无效。": "Invalid counter update.",
    "这名队员没有参加本局。": "This player is not on a roster for this set.",
    "此项计数已到达边界。": "This count has reached its limit.",
    "请先减去对应的技术结果，再调整总数。": "Subtract the recorded outcome before reducing the total.",
    "此项已被其他记录员调整，请核对后修正。": "Another scorer changed this count. Review it before making a correction.",
    "本地联机存档无效。": "The saved LAN match data is invalid.",
    "比赛存档超过 16 MB。": "The match data exceeds 16 MB.",
    "同步指令无效。": "Invalid sync request.",
    "缺少有效版本号。": "A valid revision number is required.",
    "其他记录员已更新数据，请核对最新记录。": "Another scorer has updated the match. Review the latest entries.",
    "撤销凭据无效。": "Invalid undo token.",
    "此操作的撤销记录已失效，请核对当前数据。": "This action can no longer be undone. Review the latest entries.",
    "撤销记录与当前分不一致，请核对。": "The undo record belongs to a different rally.",
    "此项已被后续操作修改，请先核对最新记录。": "This count was changed later. Review the latest entries before undoing.",
    "未知同步指令。": "Unknown sync request.",
    "请打开主持人提供的完整房间链接。": "Open the complete room link provided by the host.",
    "页面不存在。": "Page not found.",
    "请求来源无效。": "Invalid request origin.",
    "需要 JSON 同步指令。": "Send sync requests as JSON.",
    "同步请求为空或超过 16 MB。": "The sync request is empty or exceeds 16 MB.",
    "无法读取 JSON 同步指令。": "Could not read the JSON sync request.",
    "未能完成写入，请检查主持人电脑的存储空间和文件权限。": "Could not save the match. Check disk space and file permissions on the host computer.",
    "在同一局域网内共享 RallyDesk 排球技术统计。": "Share RallyDesk volleyball statistics on a local network.",
    "监听端口（默认 8765）": "Listening port (default 8765)",
    "监听地址（默认局域网，127.0.0.1 仅本机）": "Listening address (all LAN interfaces by default, 127.0.0.1 for this computer only)",
    "仅打印房间链接": "Print the room links without opening a browser",
    "主持人本机 ": "Open on the host computer: ",
    "同一局域网的记录员打开 http://": "Other scorers on the same network can open http://",
    "比赛数据自动保存于 ": "Match data saves automatically to ",
    "保持此窗口开启，按 Ctrl+C 结束联机。": "Keep this window open while scoring. Press Ctrl+C to stop the host.",
    "无法启动联机记分：": "Unable to start the RallyDesk host: ",
}


def localize(message, language):
    return EN_MESSAGES.get(message, message) if language == "en" else message


class Invalid(ValueError):
    pass


class Conflict(ValueError):
    pass


@contextmanager
def exclusive_host(directory):
    # Atomic rename protects each file write. The held lock also prevents two
    # separately launched servers from replacing each other's valid snapshots.
    with (directory / ".rallydesk-host.lock").open("a+b") as handle:
        if handle.tell() == 0:
            handle.write(b"1")
            handle.flush()
        handle.seek(0)
        try:
            if os.name == "nt":
                import msvcrt
                msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl
                fcntl.flock(handle.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError as exc:
            raise Invalid("此文件夹内已有联机记分窗口在运行。") from exc
        yield


def require(ok, message):
    if not ok:
        raise Invalid(message)


def is_id(value):
    return isinstance(value, str) and re.fullmatch(r"[A-Za-z0-9_-]+", value) and value not in RESERVED_IDS


def is_count(value):
    return type(value) is int and 0 <= value <= MAX_INT


def is_text(value):
    return isinstance(value, str) and bool(value.strip())


def encode(value):
    return json.dumps(value, ensure_ascii=False, allow_nan=False, separators=(",", ":")).encode("utf-8")


def decode(raw):
    def invalid_constant(_value):
        raise Invalid("JSON 含有无效数值。")
    return json.loads(raw.decode("utf-8-sig"), parse_constant=invalid_constant)


def validate_team(team):
    require(isinstance(team, dict) and is_id(team.get("id")) and is_text(team.get("name")), "队伍信息无效。")
    roster = team.get("players")
    require(isinstance(roster, list) and roster, "队伍缺少名单。")
    ids = set()
    codes = set()
    for player in roster:
        require(isinstance(player, dict) and is_id(player.get("id")), "队员信息无效。")
        require(is_text(player.get("code")) and isinstance(player.get("pos"), str)
                and player["pos"] in POSITIONS, "队员代号或位置无效。")
        code = player["code"].strip().lower()
        require(player["id"] not in ids and code not in codes, "队伍中有重复队员。")
        ids.add(player["id"])
        codes.add(code)
    return ids


def validate_lineup(game):
    rotation = game.get("rotation")
    error = "本局轮次或换人记录无效。"
    if rotation is None:
        require(not any(point.get("substitutions") for point in game["points"]), error)
        return
    require(isinstance(rotation, dict) and rotation.get("firstServe") in game["teamIds"], error)
    sides = rotation.get("sides")
    require(isinstance(sides, list) and len(sides) == 2, error)
    rosters = [{p["id"] for p in team["players"]} for team in game["rosters"]]
    for side, roster in zip(sides, rosters):
        require(isinstance(side, dict), error)
        positions = side.get("positions")
        require(isinstance(positions, list) and len(positions) == 6
                and all(is_id(pid) and pid in roster for pid in positions)
                and len(set(positions)) == 6, error)
        libero = side.get("libero")
        require(libero is None or (is_id(libero) and libero in roster and libero not in positions), error)
    for point in game["points"]:
        subs = point.get("substitutions", [])
        require(isinstance(subs, list), error)
        for sub in subs:
            require(isinstance(sub, dict) and type(sub.get("side")) is int and sub["side"] in (0, 1), error)
            roster = rosters[sub["side"]]
            require(all(is_id(sub.get(k)) and sub[k] in roster for k in ("in", "out"))
                    and sub["in"] != sub["out"], error)


def validate_state(state):
    require(isinstance(state, dict) and type(state.get("version")) is int and state["version"] == 1,
            "比赛记录版本无效。")
    rule_version = state.get("scoringVersion", 1)
    require(type(rule_version) is int and rule_version in (1, 2), "判分规则版本无效。")
    require(isinstance(state.get("teams"), list) and isinstance(state.get("sets"), list), "比赛记录无效。")
    team_ids = set()
    team_names = set()
    player_ids = set()
    for team in state["teams"]:
        players = validate_team(team)
        name = team["name"].strip().lower()
        require(team["id"] not in team_ids and name not in team_names and not players & player_ids,
                "队伍或队员标识重复。")
        team_ids.add(team["id"])
        team_names.add(name)
        player_ids.update(players)
    set_ids = set()
    for game in state["sets"]:
        require(isinstance(game, dict) and is_id(game.get("id")) and game["id"] not in set_ids
                and type(game.get("closed")) is bool, "局信息无效。")
        set_ids.add(game["id"])
        sides = game.get("teamIds")
        require(isinstance(sides, list) and len(sides) == 2 and all(is_id(x) and x in team_ids for x in sides)
                and sides[0] != sides[1], "对阵双方信息无效。")
        rosters = game.get("rosters")
        require(isinstance(rosters, list) and len(rosters) == 2, "缺少出场名单。")
        players = set()
        for team_id, roster in zip(sides, rosters):
            squad = validate_team(roster)
            require(roster["id"] == team_id and not squad & players, "出场名单无效。")
            players.update(squad)
        points = game.get("points")
        require(isinstance(points, list) and points, "缺少逐分记录。")
        point_ids = set()
        for point in points:
            require(isinstance(point, dict) and is_id(point.get("id")) and point["id"] not in point_ids
                    and type(point.get("confirmed")) is bool, "逐分记录无效。")
            point_ids.add(point["id"])
            require("winner" in point and (point["winner"] is None or point["winner"] in sides), "得分队无效。")
            settled = point.get("settledReceptionWinner")
            require(settled is None or (point["confirmed"] and settled in sides), "得分队无效。")
            rows = point.get("counts")
            require(isinstance(rows, dict), "缺少逐分计数。")
            for player, row in rows.items():
                require(player in players and isinstance(row, dict), "逐分队员信息无效。")
                require(all(key in STATS and is_count(value) for key, value in row.items()), "计数无效。")
        validate_lineup(game)


def upgrade_scoring_rules(state):
    """Keep already-confirmed legacy scores when a reception error was the only outcome."""
    if state.get("scoringVersion") == 2:
        return False
    outcomes = ("ace", "kill", "block", "serveErr", "attackErr", "foul")
    for game in state["sets"]:
        for point in game["points"]:
            if not point["confirmed"] or point["winner"] or point.get("settledReceptionWinner"):
                continue
            counts = point["counts"]
            if any(row.get(field) for row in counts.values() for field in outcomes):
                continue
            receivers = [side for side, team in enumerate(game["rosters"])
                         if any(counts.get(p["id"], {}).get("receiveErr") for p in team["players"])]
            if len(receivers) == 1:
                point["settledReceptionWinner"] = game["teamIds"][1 - receivers[0]]
    state["scoringVersion"] = 2
    return True


ATTEMPTS = {
    "serve": ("serve", "ace", "serveErr"),
    "receive": ("receive", "receiveErr", "receiveHalf", "receiveGood", "receivePerfect"),
    "attack": ("attack", "kill", "attackErr"),
}
GROUPS = {stat: fields for fields in ATTEMPTS.values() for stat in fields}
SINGLETONS = ("serve", "receive")
RALLY_FIELDS = ATTEMPTS["serve"] + ATTEMPTS["receive"]


def find_point(state, command):
    require(is_id(command.get("setId")) and is_id(command.get("pointId"))
            and type(command.get("confirmed")) is bool, "逐分标识或状态无效。")
    game = next((g for g in (state or {}).get("sets", []) if g["id"] == command["setId"]), None)
    if not game:
        raise Conflict("这局比赛已变更，请重新选择。")
    point = next((p for p in game["points"] if p["id"] == command["pointId"]), None)
    if not point or point["confirmed"] != command["confirmed"]:
        raise Conflict("这一分的状态已变更，请重新核对。")
    return game, point


def write_group(point, player, values):
    row = dict(point["counts"].get(player, {}))
    for key, value in values.items():
        if value:
            row[key] = value
        else:
            row.pop(key, None)
    if row:
        point["counts"][player] = row
    else:
        point["counts"].pop(player, None)


def rally_violation(game, point, category):
    totals = []
    service_errors = 0
    for team in game["rosters"]:
        side = {"serve": 0, "receive": 0}
        for player in team["players"]:
            row = point["counts"].get(player["id"], {})
            for group in SINGLETONS:
                # Legacy imports may have outcomes but no total for the attempt.
                classified = sum(row.get(k, 0) for k in ATTEMPTS[group][1:])
                side[group] += max(row.get(group, 0), classified)
            service_errors += row.get("serveErr", 0)
        totals.append(side)
    if sum(side[category] for side in totals) > 1:
        if category == "serve":
            return "这一分双方合计只能发球一次。请先减去原有发球记录，再更换队员或结果。"
        return "这一分双方合计只能记一次一传。请先减去原有一传记录，再更换队员或结果。"
    if any(side["serve"] and side["receive"] for side in totals):
        return "同一分的发球队和一传队必须是对手，请核对两队记录。"
    if service_errors and any(side["receive"] for side in totals):
        return "发球失误直接结束这一分，不能同时记录一传。"
    return None


def legacy_peers(point, player, fields):
    peers = []
    for pid, row in sorted(point["counts"].items()):
        values = [0 if pid == player and k in fields else row.get(k, 0) for k in RALLY_FIELDS]
        if any(values):
            peers.append([pid, *values])
    return peers


def apply_bump(state, command):
    player, stat, delta = command.get("playerId"), command.get("key"), command.get("delta")
    require(is_id(player) and isinstance(stat, str) and stat in STATS
            and type(delta) is int and delta in (-1, 1), "点选指令无效。")
    game, point = find_point(state, command)
    if game.get("rotation"):
        raise Conflict("请刷新到支持轮次的记分页面后再录入。")
    if not any(p["id"] == player for team in game["rosters"] for p in team["players"]):
        raise Conflict("这名队员没有参加本局。")
    fields = GROUPS.get(stat, (stat,))
    total = fields[0]
    row = point["counts"].get(player, {})
    before = {k: row.get(k, 0) for k in fields}
    after = before.copy()
    after[stat] += delta
    if not is_count(after[stat]):
        raise Conflict("此项计数已到达边界。")
    if stat != total:
        if delta < 0:
            after[total] = max(0, before[total] - 1)
        elif total == "attack":
            after[total] += 1
        else:
            after[total] = max(1, before[total])
    elif delta < 0 and after[total] < sum(after[k] for k in fields[1:]):
        raise Conflict("请先减去对应的技术结果，再调整总数。")
    if not is_count(after[total]):
        raise Conflict("此项计数已到达边界。")
    receipt = {"playerId": player, "key": stat, "before": before, "after": after}
    if total in SINGLETONS and rally_violation(game, point, total):
        receipt["legacyPeers"] = legacy_peers(point, player, fields)
    write_group(point, player, after)
    if total in SINGLETONS and delta > 0:
        problem = rally_violation(game, point, total)
        if problem:
            write_group(point, player, before)
            raise Conflict(problem)
    return receipt


def apply_undo(state, command, receipt):
    game, point = find_point(state, command)
    player = receipt["playerId"]
    row = point["counts"].get(player, {})
    if any(row.get(k, 0) != value for k, value in receipt["after"].items()):
        raise Conflict("此项已被其他记录员调整，请核对后修正。")
    fields = GROUPS.get(receipt["key"], (receipt["key"],))
    write_group(point, player, receipt["before"])
    if fields[0] in SINGLETONS:
        problem = rally_violation(game, point, fields[0])
        if problem and receipt.get("legacyPeers") != legacy_peers(point, player, fields):
            write_group(point, player, receipt["after"])
            raise Conflict(problem)


class Room:
    def __init__(self, path):
        self.path = path
        self.lock = threading.Lock()
        # Tokens are handed only to the client that made the click. Their
        # per-group chain lets other players' edits proceed independently.
        self.undo_records = {}
        self.group_heads = {}
        if path.exists():
            data = decode(path.read_bytes())
            require(isinstance(data, dict) and is_id(data.get("room")) and is_count(data.get("rev"))
                    and "state" in data, "本地联机存档无效。")
            if data["state"] is not None:
                validate_state(data["state"])
            self.token = data["room"]
            self.rev, self.state = data["rev"], data["state"]
            if self.state is not None and upgrade_scoring_rules(self.state):
                self.rev += 1
                self.persist(self.rev, self.state)
        else:
            self.token = secrets.token_urlsafe(32)
            self.rev, self.state = 0, None
            self.persist(self.rev, self.state)

    def persist(self, rev, state):
        payload = encode({"room": self.token, "rev": rev, "state": state})
        require(len(payload) <= MAX_BYTES, "比赛存档超过 16 MB。")
        tmp = tempfile.NamedTemporaryFile(dir=self.path.parent, prefix=".rallydesk-", delete=False)
        try:
            tmp_path = Path(tmp.name)
            with tmp:
                tmp.write(payload)
                tmp.flush()
                os.fsync(tmp.fileno())
            os.replace(tmp_path, self.path)
        finally:
            if tmp_path.exists():
                tmp_path.unlink()

    def reply(self, error=None):
        result = {"rev": self.rev, "state": self.state}
        if error:
            result["error"] = error
        return result

    def snapshot(self, error=None):
        with self.lock:
            return self.reply(error)

    def apply(self, command):
        require(isinstance(command, dict), "同步指令无效。")
        with self.lock:
            try:
                if command.get("op") == "replace":
                    require(is_count(command.get("rev")), "缺少有效版本号。")
                    if command["rev"] != self.rev:
                        raise Conflict("其他记录员已更新数据，请核对最新记录。")
                    next_state = command.get("state")
                    validate_state(next_state)
                    upgrade_scoring_rules(next_state)
                elif command.get("op") == "bump":
                    next_state = copy.deepcopy(self.state)
                    receipt = apply_bump(next_state, command)
                    category = GROUPS.get(receipt["key"], (receipt["key"],))[0]
                    group = (command["setId"], command["pointId"], receipt["playerId"], category)
                    token = secrets.token_urlsafe(18)
                elif command.get("op") == "undo":
                    token = command.get("undoToken")
                    require(is_id(token), "撤销凭据无效。")
                    record = self.undo_records.get(token)
                    if record is None:
                        raise Conflict("此操作的撤销记录已失效，请核对当前数据。")
                    group, expected_confirmed, receipt, previous = record
                    if ((command.get("setId"), command.get("pointId")) != group[:2]
                            or command.get("confirmed") is not expected_confirmed):
                        raise Conflict("撤销记录与当前分不一致，请核对。")
                    if self.group_heads.get(group) != token:
                        raise Conflict("此项已被后续操作修改，请先核对最新记录。")
                    next_state = copy.deepcopy(self.state)
                    apply_undo(next_state, command, receipt)
                else:
                    raise Invalid("未知同步指令。")
                self.persist(self.rev + 1, next_state)
                self.rev += 1
                self.state = next_state
                # Only consume or issue tokens after the corresponding durable write.
                if command["op"] == "bump":
                    self.undo_records[token] = (group, command["confirmed"], receipt, self.group_heads.get(group))
                    self.group_heads[group] = token
                    return 200, {**self.reply(), "receipt": receipt, "undoToken": token}
                if command["op"] == "undo":
                    del self.undo_records[token]
                    if previous:
                        self.group_heads[group] = previous
                    else:
                        del self.group_heads[group]
                else:
                    self.undo_records.clear()
                    self.group_heads.clear()
            except Conflict as exc:
                return 409, self.reply(str(exc))
            return 200, self.reply()


class Handler(BaseHTTPRequestHandler):
    server_version = "RallyDesk"

    def log_request(self, *args):
        # Room invitation URLs include the shared secret.
        pass

    def send_bytes(self, status, mime, payload):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.end_headers()
        try:
            self.wfile.write(payload)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass

    def send_json(self, status, payload):
        if "error" in payload:
            query_language = parse_qs(urlsplit(self.path).query).get("lang", [""])[0].lower()
            language = query_language
            if language not in ("zh", "en"):
                preferred = self.headers.get("Accept-Language", "").split(",")[0].split(";")[0].strip().lower()
                language = preferred.split("-")[0] or getattr(self.server, "language", "zh")
            payload = {**payload, "error": localize(payload["error"], language)}
        self.send_bytes(status, "application/json; charset=utf-8", encode(payload))

    def authorized(self):
        query = parse_qs(urlsplit(self.path).query)
        keys = query.get("room", [])
        if len(keys) == 1 and hmac.compare_digest(keys[0].encode(), self.server.room.token.encode()):
            return True
        self.send_json(403, {"error": "请打开主持人提供的完整房间链接。"})
        return False

    def do_GET(self):
        path = urlsplit(self.path).path
        if path not in ("/", "/api/state"):
            self.send_json(404, {"error": "页面不存在。"})
            return
        if not self.authorized():
            return
        if path == "/":
            self.send_bytes(200, "text/html; charset=utf-8", self.server.page)
        else:
            self.send_json(200, self.server.room.snapshot())

    def do_POST(self):
        if urlsplit(self.path).path != "/api/state":
            self.send_json(404, {"error": "页面不存在。"})
            return
        if not self.authorized():
            return
        origin = self.headers.get("Origin")
        if origin is not None and origin != "http://" + (self.headers.get("Host") or ""):
            self.send_json(403, {"error": "请求来源无效。"})
            return
        room = self.server.room
        try:
            require(self.headers.get_content_type() == "application/json", "需要 JSON 同步指令。")
            length = int(self.headers.get("Content-Length", "0"))
            require(0 < length <= MAX_BYTES, "同步请求为空或超过 16 MB。")
            self.connection.settimeout(10)
            command = decode(self.rfile.read(length))
            status, response = room.apply(command)
        except Invalid as exc:
            status, response = 400, room.snapshot(str(exc))
        except (ValueError, UnicodeError, RecursionError):
            status, response = 400, room.snapshot("无法读取 JSON 同步指令。")
        except OSError:
            status, response = 500, room.snapshot("未能完成写入，请检查主持人电脑的存储空间和文件权限。")
        self.send_json(status, response)


def startup_language():
    language = argparse.ArgumentParser(add_help=False)
    language.add_argument("--lang", choices=("zh", "en"), default="zh")
    args, _ = language.parse_known_args()
    return args.lang


def main(language=None):
    if language is None:
        language = startup_language()

    def text(message):
        return localize(message, language)

    parser = argparse.ArgumentParser(description=text("在同一局域网内共享 RallyDesk 排球技术统计。"))
    parser.add_argument("--lang", choices=("zh", "en"), default=language, help=text("界面语言"))
    parser.add_argument("--port", type=int, default=8765, help=text("监听端口（默认 8765）"))
    parser.add_argument("--bind", default="0.0.0.0", help=text("监听地址（默认局域网，127.0.0.1 仅本机）"))
    parser.add_argument("--no-browser", action="store_true", help=text("仅打印房间链接"))
    args = parser.parse_args()
    # Only the running LAN server enables room API requests. The downloadable
    # standalone HTML and the static site use local storage.
    page = (ROOT / "RallyDesk.html").read_bytes().replace(b"<html ", b"<html data-lan-host ", 1)
    with exclusive_host(ROOT), ThreadingHTTPServer((args.bind, args.port), Handler) as server:
        server.language = language
        server.page = page
        server.room = Room(ROOT / "RallyDesk-data.json")
        port = server.server_address[1]
        suffix = f":{port}/?room={server.room.token}"
        if language == "en":
            suffix += "&lang=en"
        local = "http://127.0.0.1" + suffix
        print(text("主持人本机 ") + local, flush=True)
        try:
            addresses = socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET)
        except socket.gaierror:
            addresses = []
        for address in sorted({entry[4][0] for entry in addresses}):
            if not address.startswith("127.") and args.bind in ("0.0.0.0", address):
                print(text("同一局域网的记录员打开 http://") + address + suffix, flush=True)
        print(text("比赛数据自动保存于 ") + str(server.room.path), flush=True)
        print(text("保持此窗口开启，按 Ctrl+C 结束联机。"), flush=True)
        if not args.no_browser:
            webbrowser.open(local)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    language = startup_language()
    try:
        main(language)
    except (OSError, ValueError) as exc:
        sys.exit(localize("无法启动联机记分：", language) + localize(str(exc), language))

"""Smoke test the installed release APK on a disposable, offline Android emulator."""
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET


def adb(*args):
    return subprocess.check_output(["adb", *map(str, args)], text=True, errors="replace")


def locate(label, prefix=False):
    deadline = time.monotonic() + 45
    tree = ET.Element("empty")
    while time.monotonic() < deadline:
        try:
            adb("shell", "uiautomator", "dump", "/sdcard/window.xml")
            tree = ET.fromstring(adb("shell", "cat", "/sdcard/window.xml").strip())
        except (subprocess.CalledProcessError, ET.ParseError):
            time.sleep(0.5)
            continue
        for node in tree.iter("node"):
            names = [node.get("text", ""), node.get("content-desc", "")]
            if any(name == label or (prefix and name.startswith(label)) for name in names):
                x1, y1, x2, y2 = map(int, re.findall(r"-?\d+", node.get("bounds")))
                if x2 > x1 and y2 > y1:
                    return ((x1+x2)//2, (y1+y2)//2)
        time.sleep(0.4)
    raise AssertionError(f"Missing {label!r}: {ET.tostring(tree, encoding='unicode')[-16000:]}")


def tap(label, prefix=False):
    adb("shell", "input", "tap", *locate(label, prefix))


adb("shell", "svc", "wifi", "disable")
adb("shell", "svc", "data", "disable")
adb("shell", "am", "start", "-n", "kr.eodigaji.app/.MainActivity")
tap("데모 계정으로 시작", True)
upgrade = "--upgrade" in sys.argv


def scroll_down():
    adb("shell", "input", "swipe", 525, 1650, 525, 400, 400)


if upgrade:
    tap("자연", True)
    tap("여행지 보기", True)
    tap("안목해변 찜하기", True)
    locate("안목해변 찜 취소", True)
    tap("안목해변 상세 보기", True)
    locate("장소 방문 후기", True)
    scroll_down()
    tap("데모 후기 작성", True)
    time.sleep(0.5)
    scroll_down()
    tap("5점", True)
    tap("후기 본문", True)
    adb("shell", "input", "text", "UpgradeCheck")
    adb("shell", "input", "keyevent", 4)
    scroll_down()
    tap("후기 저장", True)
    locate("UpgradeCheck", True)
    adb("shell", "am", "force-stop", "kr.eodigaji.app")
    adb("install", "-r", "eodigaji.apk")
    adb("shell", "am", "start", "-n", "kr.eodigaji.app/.MainActivity")

package = adb("shell", "dumpsys", "package", "kr.eodigaji.app")
installed_name = re.search(r"versionName=(\S+)", package).group(1)
installed_code = re.search(r"versionCode=(\d+)", package).group(1)


def check_account_version():
    tap("내 계정", True)
    locate("로그아웃", True)
    adb("shell", "input", "swipe", 500, 1700, 500, 550, 380)
    locate(f"어디가지? v{installed_name} ({installed_code})")


check_account_version()
adb("shell", "am", "force-stop", "kr.eodigaji.app")
adb("shell", "am", "start", "-n", "kr.eodigaji.app/.MainActivity")
check_account_version()
tap("업데이트 확인")
locate("업데이트를 확인하지 못했어요.", True)
tap("다시 확인", True)
locate("업데이트를 확인하지 못했어요.", True)
tap("닫기")
locate("업데이트 확인")
adb("shell", "input", "swipe", 500, 550, 500, 1700, 380)
tap("여행 계속하기", True)
print(f"Verified installed version {installed_name} ({installed_code}) and offline update recovery.")
tap("자연", True)
tap("여행지 보기", True)
locate("안목해변 상세 보기", True)
if upgrade:
    locate("안목해변 찜 취소", True)
tap("안목해변 상세 보기", True)
locate("장소 방문 후기", True)
if upgrade:
    scroll_down()
    locate("UpgradeCheck", True)
    print("Upgrade retained demo sign-in, saved place and written review.")
adb("shell", "input", "keyevent", 4)
locate("여행지명 검색", True)
tap("‹ 홈", True)
tap("Map", True)
# A clickable HTML marker confirms that the offline map painted inside the real WebView.
locate("제주 지역 ", True)
x, y = locate("장소 정보 펼치기", True)
adb("shell", "input", "swipe", x, y, x, y-180, 350)
x, y_open = locate("장소 정보 접기", True)
assert y_open < y-50, "Drawer did not expand"
adb("shell", "input", "swipe", x, y_open, x, y_open+180, 350)
locate("장소 정보 펼치기", True)
tap("제주 지역 ", True)
tap("제주특별자치도 제주시", True)
tap("장소 정보 펼치기", True)
tap("동네 코스 보기", True)
locate("김만덕기념관 주변", True)
print("Release APK passed offline map rendering, touch drawer, province and district course.")

tap("R")
tap("여행 카드 섞기", True)
locate("여행 카드 5번", True)
time.sleep(2)
tap("여행 카드 3번", True)
locate("이번 여행은 여기로!", True)
locate("추천 이력", True)
locate("이번 여행은 여기로!", True)
print("Android touch: waited after shuffle, chose card 3, reached result.")

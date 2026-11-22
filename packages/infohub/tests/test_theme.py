"""REQ-026：信息中枢 QSS 的编辑部配色与对比度守卫。"""

from infohub.ui.theme import QSS


def _luminance(color: str) -> float:
    channels = []
    for i in (1, 3, 5):
        value = int(color[i : i + 2], 16) / 255
        channels.append(value / 12.92 if value <= 0.03928 else ((value + 0.055) / 1.055) ** 2.4)
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]


def _contrast(fg: str, bg: str) -> float:
    a, b = _luminance(fg), _luminance(bg)
    if a < b:
        a, b = b, a
    return (a + 0.05) / (b + 0.05)


def test_no_generic_blue_and_editorial_tokens_present():
    # 旧 #2f6fed / 蓝软底 #eaf1ff / hover #2560d4 / disabled #a9c0f5 一处都不能留
    for blue in ("#2f6fed", "#eaf1ff", "#2560d4", "#a9c0f5"):
        assert blue not in QSS
    for token in ("#f5f2ea", "#fbfaf7", "#2a2822", "#e3ded1", "#a63d2e", "#9a5a33"):
        assert token in QSS
    assert "QLabel#brand" in QSS
    assert "QPushButton#primary" in QSS


def test_small_text_contrast_is_at_least_4_5():
    pairs = (
        ("#a63d2e", "#fbfaf7"),  # brand / topbar
        ("#a63d2e", "#f5f2ea"),  # QTabBar::tab:selected / paper
        ("#6e695e", "#f5f2ea"),  # sectionTitle / hint / paper
        ("#6e695e", "#fbfaf7"),  # statusbar / panel
        ("#6e695e", "#f0ece1"),  # muted / button hover
        ("#a63d2e", "#f2ded4"),  # checked / seal soft
        ("#ffffff", "#a63d2e"),  # primary button
        ("#ffffff", "#8d3325"),  # primary hover
        ("#5a554c", "#e3ded1"),  # disabled primary
    )
    for fg, bg in pairs:
        assert _contrast(fg, bg) >= 4.5, f"{fg} on {bg} = {_contrast(fg, bg):.2f}:1"

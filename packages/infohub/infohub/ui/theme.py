"""Infohub 的 Qt 样式表：和鸣暖纸朱砂编辑部美学（REQ-026）。

与 `packages/web/src/index.css`、`packages/setup/renderer/styles.css` 共用同一套语义：
纸底 #f5f2ea、面板 #fbfaf7、墨 #2a2822、发丝线 #e3ded1、朱砂 #a63d2e、铜棕 #9a5a33。
泛蓝 #2f6fed 及其蓝色软底已全部下线。

小字号文字的对比度实测（WCAG 2.1，详见 tests/test_theme.py）：
brand #a63d2e / panel #fbfaf7 = 6.04:1；sectionTitle #6e695e / paper #f5f2ea = 4.88:1；
primary 白字 / #a63d2e = 6.31:1；checked #a63d2e / #f2ded4 = 4.86:1。
"""

QSS = """
QMainWindow, QWidget { background: #f5f2ea; color: #2a2822; }
QFrame#topbar { background: #fbfaf7; border-bottom: 1px solid #e3ded1; }
QLabel#brand { color: #a63d2e; font-size: 15px; font-weight: 600; }
QLabel#sectionTitle { color: #6e695e; font-size: 11px; font-weight: 600; }
QLabel#convTitle { font-size: 17px; font-weight: 600; color: #2a2822; }
QLabel#convMeta { color: #6e695e; font-size: 11px; }
QLineEdit { border: 1px solid #d9d3c4; border-radius: 7px; padding: 7px 11px; background: #fbfaf7; selection-background-color: #e8c9b8; selection-color: #2a2822; }
QLineEdit:focus { border-color: #a63d2e; }
QPushButton { border: 1px solid #d9d3c4; background: #fbfaf7; border-radius: 7px; padding: 7px 13px; }
QPushButton:hover { background: #f0ece1; }
QPushButton:pressed { background: #e7e1d3; }
QPushButton:disabled { color: #5a554c; background: #e3ded1; }
QPushButton:checked { background: #f2ded4; border-color: #a63d2e; color: #a63d2e; font-weight: 600; }
QPushButton#primary { background: #a63d2e; border: none; color: #ffffff; font-weight: 600; }
QPushButton#primary:hover { background: #8d3325; }
QPushButton#primary:disabled { background: #e3ded1; color: #5a554c; }
QComboBox { border: 1px solid #d9d3c4; border-radius: 7px; padding: 6px 10px; background: #fbfaf7; min-width: 76px; }
QComboBox::drop-down { border: none; width: 18px; }
QListWidget { border: none; background: #fbfaf7; outline: none; }
QListWidget::item { border-bottom: 1px solid #e3ded1; }
QListWidget::item:selected { background: #f2ded4; }
QListWidget::item:hover { background: #f0ece1; }
QTextBrowser { border: none; background: #fbfaf7; }
QStatusBar { background: #fbfaf7; border-top: 1px solid #e3ded1; }
QStatusBar QLabel { color: #6e695e; font-size: 11px; }
QProgressBar { border: none; background: #e3ded1; border-radius: 3px; max-height: 6px; min-height: 6px; }
QProgressBar::chunk { background: #a63d2e; border-radius: 3px; }
QScrollBar:vertical { background: transparent; width: 10px; margin: 0; }
QScrollBar::handle:vertical { background: #d9d3c4; border-radius: 5px; min-height: 30px; }
QScrollBar::handle:vertical:hover { background: #9a5a33; }
QScrollBar::add-line:vertical, QScrollBar::sub-line:vertical { height: 0; }
QScrollBar::add-page:vertical, QScrollBar::sub-page:vertical { background: transparent; }
QSpinBox { border: 1px solid #d9d3c4; border-radius: 7px; padding: 5px 8px; background: #fbfaf7; }
QCheckBox { spacing: 7px; }
QLabel#hint { color: #6e695e; font-size: 11px; }
QTabWidget::pane { border: 1px solid #e3ded1; border-radius: 8px; top: -1px; }
QTabBar::tab { background: transparent; color: #6e695e; padding: 8px 16px; border-bottom: 2px solid transparent; }
QTabBar::tab:selected { color: #a63d2e; border-bottom: 2px solid #a63d2e; font-weight: 600; }
QGroupBox { border: 1px solid #e3ded1; border-radius: 8px; margin-top: 14px; padding: 12px 10px 8px 10px; }
QGroupBox::title { subcontrol-origin: margin; left: 10px; padding: 0 4px; color: #6e695e; font-size: 11px; font-weight: 600; }
"""

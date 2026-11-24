"""选择类控件的离屏绘制测试（UPG-INFO-SELECT-001）。

Qt 样式表没有 `transition`，也没有画图能力，所以下拉箭头 / 勾选框对勾 / 数值框
上下箭头都由 `controls.py` 用 `QPainter` 现画。这里不比对像素，只确认「能画出来、
尺寸对、状态切换有差异」——离屏环境没有真机 DPI，像素级比对没有意义。
"""

from __future__ import annotations

import os

os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")

from PySide6.QtWidgets import QApplication

from infohub.ui import theme
from infohub.ui.controls import (
    CONTROL_MIN_HEIGHT,
    ChevronComboBox,
    SealCheckBox,
    SmoothSpinBox,
    SmoothTimeEdit,
)

APP = QApplication.instance() or QApplication([])


def test_chevron_combo_paints_its_own_arrow():
    """下拉框自绘箭头：能渲出非空位图，且最小高度与主 Web 控件对齐。"""
    APP.setStyleSheet(theme.QSS)
    combo = ChevronComboBox()
    combo.addItems(["全部来源", "QQ", "微信"])
    combo.resize(150, CONTROL_MIN_HEIGHT)
    combo.show()
    pixmap = combo.grab()
    assert not pixmap.isNull()
    assert pixmap.size().width() == combo.width()
    assert combo.minimumHeight() >= CONTROL_MIN_HEIGHT


def test_seal_checkbox_draws_a_check_mark_when_checked():
    """勾选态比未勾选多出朱砂底与对勾，两张位图不应相同。"""
    APP.setStyleSheet(theme.QSS)
    box = SealCheckBox("启用 AI 分析报告")
    box.resize(240, 26)
    box.show()
    box.setChecked(False)
    unchecked = box.grab().toImage()
    box.setChecked(True)
    checked = box.grab().toImage()
    assert not checked.isNull()
    assert checked != unchecked
    assert box.minimumHeight() >= 26


def test_spin_and_time_edits_paint_chevrons():
    """数值框与时间框都能画出上下箭头，且不低于 36px。"""
    APP.setStyleSheet(theme.QSS)
    for cls in (SmoothSpinBox, SmoothTimeEdit):
        widget = cls()
        widget.resize(120, CONTROL_MIN_HEIGHT)
        widget.show()
        assert not widget.grab().isNull()
        assert widget.minimumHeight() >= CONTROL_MIN_HEIGHT


def test_controls_still_paint_under_the_dark_stylesheet():
    """暗色主题下自绘箭头/对勾用暗色令牌，仍然能正常渲染。"""
    APP.setStyleSheet(theme.QSS_DARK)
    combo = ChevronComboBox()
    combo.addItem("深色")
    combo.resize(150, CONTROL_MIN_HEIGHT)
    combo.show()
    assert not combo.grab().isNull()
    box = SealCheckBox("深色勾选")
    box.resize(200, 26)
    box.setChecked(True)
    box.show()
    assert not box.grab().isNull()
    APP.setStyleSheet(theme.QSS)

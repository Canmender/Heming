//go:build nogui

package clistyle

import (
	"io"
	"unicode/utf8"
)

// AdaptiveColor keeps the source-level shape of lipgloss's type so CLI files
// compile unchanged under the nogui tag.
type AdaptiveColor struct{ Light, Dark string }

// Style is a plain-text style: the slim core writes to pipes/logs, not a TTY.
type Style struct{}

func NewStyle() Style { return Style{} }

func (Style) Bold(bool) Style { return Style{} }

func (Style) Foreground(AdaptiveColor) Style { return Style{} }

func (Style) Render(s string) string { return s }

func Width(s string) int { return utf8.RuneCountInString(s) }

// PointRenderer is a no-op: there is no terminal renderer in this build.
func PointRenderer(io.Writer) {}

//go:build !nogui

// Package clistyle is the terminal styling used by magpie's CLI. In a GUI
// build it is lipgloss; in a nogui build (the slim gateway core) it is a tiny
// no-ANSI shim, so theme rendering does not drag the whole TUI stack into the
// linked binary. Gateway, routing, OAuth and speed-test behaviour is shared.
package clistyle

import (
	"io"

	"github.com/charmbracelet/lipgloss"
)

type Style = lipgloss.Style
type AdaptiveColor = lipgloss.AdaptiveColor

func NewStyle() Style { return lipgloss.NewStyle() }

func Width(s string) int { return lipgloss.Width(s) }

func PointRenderer(out io.Writer) {
	lipgloss.DefaultRenderer().SetOutput(lipgloss.NewRenderer(out).Output())
}

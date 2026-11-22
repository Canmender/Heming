//go:build nogui

package tuishim

import (
	"errors"
	"path/filepath"

	"github.com/yetone/magpie/internal/appdir"
)

var errNoTui = errors.New("magpie: the interactive TUI is not included in this build")

func Run(func()) error { return errNoTui }

func BackgroundLog() string { return filepath.Join(appdir.Cache(), "serve.log") }

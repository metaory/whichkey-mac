NAME    := WhichKey
ID      := dev.whichkey
APP     := $(NAME).app
BIN     := $(APP)/Contents/MacOS/whichkey
PLIST   := $(APP)/Contents/Info.plist
WEB     := index.html style.css keys.js app.js view.js
DEST    := $(HOME)/Applications/$(APP)
AGENT   := $(HOME)/Library/LaunchAgents/$(ID).plist
DOMAIN  := gui/$(shell id -u)

.PHONY: all run install uninstall clean

all: $(BIN) $(PLIST) $(addprefix $(APP)/Contents/Resources/web/,$(WEB))

$(BIN): main.swift
	mkdir -p $(@D)
	swiftc -O -swift-version 5 $< -o $@

$(PLIST):
	mkdir -p $(@D)
	plutil -create xml1 $@
	plutil -insert CFBundleExecutable -string whichkey $@
	plutil -insert CFBundleIdentifier -string $(ID) $@
	plutil -insert CFBundleName -string $(NAME) $@
	plutil -insert LSUIElement -bool YES $@

$(APP)/Contents/Resources/web/%: %
	mkdir -p $(@D)
	cp $< $@

run: all
	@pkill -x whichkey; while pgrep -x whichkey >/dev/null; do sleep 0.1; done
	@open -n $(APP)

install: all
	-launchctl bootout $(DOMAIN) $(AGENT)
	rm -rf $(DEST) && mkdir -p $(dir $(DEST)) && cp -R $(APP) $(DEST)
	plutil -create xml1 $(AGENT)
	plutil -insert Label -string $(ID) $(AGENT)
	plutil -insert ProgramArguments -json '["$(DEST)/Contents/MacOS/whichkey"]' $(AGENT)
	plutil -insert RunAtLoad -bool YES $(AGENT)
	launchctl bootstrap $(DOMAIN) $(AGENT)

uninstall:
	-launchctl bootout $(DOMAIN) $(AGENT)
	rm -rf $(DEST) $(AGENT)

clean:
	rm -rf $(APP)

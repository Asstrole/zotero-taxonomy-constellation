# Build:   make
# Test:    make test
# Install: make install PROFILE=~/.zotero/zotero/<profile>.default
PROFILE ?= $(ZOTERO_PROFILE)

.PHONY: all build test pii install clean

all: build

build:
	python3 build.py

test:
	node --test test/*.test.js

pii:
	node scripts/pii-gate.mjs

install:
	python3 build.py --install "$(PROFILE)"

clean:
	rm -f zotero-taxonomy-constellation.xpi

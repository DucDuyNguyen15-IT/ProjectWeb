# make: tạo 24120288-24120294_slides.pdf (tên file nộp PA#6). Cần tectonic, hoặc latexmk -xelatex.
MAIN := 24120288-24120294_slides
TECTONIC ?= $(shell command -v tectonic 2>/dev/null || echo $(HOME)/.local/bin/tectonic)

$(MAIN).pdf: $(MAIN).tex beamerthemeFIT.sty
	$(TECTONIC) $(MAIN).tex

class Whichkey < Formula
  desc "Show the keyboard shortcuts on this Mac"
  homepage "https://github.com/metaory/whichkey-mac"
  license "MIT"
  head "https://github.com/metaory/whichkey-mac.git", branch: "master"

  depends_on :macos

  def install
    system "make"
    prefix.install "WhichKey.app"
  end

  service do
    run [opt_prefix/"WhichKey.app/Contents/MacOS/whichkey"]
    keep_alive true
    process_type :interactive
  end

  def caveats
    <<~EOS
      If WhichKey was installed with `make install`, run `make uninstall` first.
      Both launch agents register the same hotkey.
    EOS
  end
end

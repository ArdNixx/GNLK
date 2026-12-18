# ============================================================
# baslat.ps1 — Uygulamayı bu bilgisayarda açar.
# Sadece bu bilgisayardan erişilebilen (localhost) küçük bir sunucu başlatır.
# Ağdaki başka cihazlar bağlanamaz. Kapatmak için pencerede Ctrl+C.
# ============================================================
param([int]$Port = 8765)

[Console]::OutputEncoding = [Text.Encoding]::UTF8
$kok = $PSScriptRoot
$turler = @{
  ".html" = "text/html; charset=utf-8"; ".css" = "text/css; charset=utf-8"
  ".js" = "text/javascript; charset=utf-8"; ".json" = "application/json; charset=utf-8"
  ".svg" = "image/svg+xml"; ".png" = "image/png"; ".ico" = "image/x-icon"
  ".woff2" = "font/woff2"
}

$dinleyici = New-Object System.Net.HttpListener
$dinleyici.Prefixes.Add("http://localhost:$Port/")
$dinleyici.Start()
Write-Host "Günlüğüm çalışıyor: http://localhost:$Port/  (kapatmak için Ctrl+C)"

try {
  while ($dinleyici.IsListening) {
    $baglam = $dinleyici.GetContext()
    $yol = [Uri]::UnescapeDataString($baglam.Request.Url.AbsolutePath).TrimStart("/")
    if ($yol -eq "") { $yol = "index.html" }
    $dosya = [IO.Path]::GetFullPath((Join-Path $kok $yol))
    $yanit = $baglam.Response

    try {
      # Güvenlik: proje klasörünün dışındaki dosyalar asla verilmez
      if ($dosya.StartsWith($kok) -and [IO.File]::Exists($dosya)) {
        $bayt = [IO.File]::ReadAllBytes($dosya)
        $tur = $turler[[IO.Path]::GetExtension($dosya).ToLower()]
        if ($tur) { $yanit.ContentType = $tur }
        $yanit.Headers.Add("Cache-Control", "no-cache")
        if ($baglam.Request.HttpMethod -ne "HEAD") {
          $yanit.OutputStream.Write($bayt, 0, $bayt.Length)
        }
      } else {
        $yanit.StatusCode = 404
      }
    } catch {
      Write-Host "Hata ($yol): $($_.Exception.Message)"
    } finally {
      try { $yanit.Close() } catch {}
    }
  }
} finally {
  $dinleyici.Stop()
}

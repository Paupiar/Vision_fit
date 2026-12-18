$ErrorActionPreference = "Stop"
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
Add-Type -AssemblyName System.Speech
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$es = $s.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Culture.Name -like "es-*" } | Select-Object -First 1
if ($es) { $s.SelectVoice($es.VoiceInfo.Name) }
$fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(22050, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
$log = @()
Get-Content -Encoding UTF8 (Join-Path $dir "frases.txt") | Where-Object { $_.Trim() -ne "" } | ForEach-Object {
  $p = $_.Split("|", 4)
  $id = $p[0]; $rate = [int]$p[1]; $pitch = $p[2]; $txt = $p[3]
  $s.Rate = $rate
  $s.SetOutputToWaveFile((Join-Path $dir ($id + ".wav")), $fmt)
  $esc = [System.Security.SecurityElement]::Escape($txt)
  $ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='es-ES'><prosody pitch='$pitch'>$esc</prosody></speak>"
  try { $s.SpeakSsml($ssml); $log += "$id ssml" } catch { $s.Speak($txt); $log += "$id plano" }
}
$s.SetOutputToNull()
$log | Out-File -Encoding UTF8 (Join-Path $dir "log.txt")
"ok " + (Get-Date) | Out-File -Encoding UTF8 (Join-Path $dir "listo.txt")
